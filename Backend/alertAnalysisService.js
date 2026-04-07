const openai = require("./openai");
const {
  extractAllIPs,
  isPublicIP,
  checkPublicIPReputations,
  pickPrimaryVtResult,
} = require("./virusTotalService");
const { evaluatePolicies } = require("./policyEngine");
const { mapLogToMlFeatures, deriveMlScoreFromResponse, hybridRiskLevelFromFinalScore } = require("./mlFeatureMapper");
const { predictMl } = require("./mlClient");

// ── Constants ─────────────────────────────────────────────────────────────────

/** Model id for alert analysis: OpenAI id, fine-tune id, or name on your own OpenAI-compatible server. */
const OPENAI_MODEL = process.env.OPENAI_MODEL || "gpt-4o-mini";

const VALID_RISK_LEVELS = ["low", "medium", "high", "critical"];

const SYSTEM_PROMPT = `
You are ForenSight, a senior SOC analyst. Behaviour-based policy findings and ML scores are primary;
IP reputation (if present) is secondary context only.

Rules:
- Respond ONLY with valid JSON — no markdown, no code fences, no extra text.
- Required keys:
    "attack_type"    : string — concise threat category grounded in findings (not generic labels)
    "risk_level"     : one of: low | medium | high | critical
    "recommendation" : string — actionable guidance (1–3 sentences)

Risk calibration:
- You will receive a suggested hybrid tier from policy + ML scoring. Set "risk_level" to at least that tier
  unless the raw log clearly contradicts it (e.g. obvious test/simulation). You may go one level higher
  if VT or narrative strongly supports it.
- Do not rely on IP reputation alone for attack_type or risk_level.
- For RDP (3389) or remote-access patterns, avoid labelling "malware transmission" unless logs indicate malware or file transfer.
`.trim();

// ── Helpers ───────────────────────────────────────────────────────────────────

/**
 * Safely parse the JSON response from the model.
 */
const parseAnalysis = (raw) => {
  const cleaned = raw
    .trim()
    .replace(/^```(?:json)?/i, "")
    .replace(/```$/, "")
    .trim();

  const parsed = JSON.parse(cleaned);

  if (!parsed.attack_type || !parsed.risk_level || !parsed.recommendation) {
    throw new Error("AI response is missing required fields.");
  }

  if (!VALID_RISK_LEVELS.includes(parsed.risk_level.toLowerCase())) {
    throw new Error(`Invalid risk_level value: "${parsed.risk_level}"`);
  }

  return {
    attack_type: String(parsed.attack_type).trim(),
    risk_level: parsed.risk_level.toLowerCase(),
    recommendation: String(parsed.recommendation).trim(),
  };
};

const toReputationPayload = (vt) => ({
  ip: vt.ip,
  is_malicious: vt.is_malicious,
  reputation_score: vt.reputation_score,
  malicious_votes: vt.malicious_votes,
  suspicious_votes: vt.suspicious_votes,
  harmless_votes: vt.harmless_votes,
  community_score: vt.community_score,
});

const riskOrder = { low: 0, medium: 1, high: 2, critical: 3 };

const maxRisk = (a, b) => (riskOrder[a] >= riskOrder[b] ? a : b);

/**
 * @param {string} rawMessage
 * @param {ReturnType<typeof evaluatePolicies>} policyEval
 * @param {{ ml_score: number, ml_details: object | null }} mlPart
 * @param {object[]} vtResults
 * @param {string[]} privateIPs
 * @param {{ ip: string, message: string }[]} vtFailures
 * @param {string} hybridRiskLevel
 */
const buildUserPrompt = (rawMessage, policyEval, mlPart, vtResults, privateIPs, vtFailures, hybridRiskLevel) => {
  const parts = [
    `Raw alert:\n${rawMessage.trim()}`,
    `Parsed log fields (JSON):\n${JSON.stringify(policyEval.fields)}`,
    `Policy engine — matched policies (${policyEval.matched_policies.length}):`,
    policyEval.matched_policies.length
      ? JSON.stringify(policyEval.matched_policies, null, 2)
      : "(none)",
    `Policy score sum: ${policyEval.total_score} (policy-only tier: ${policyEval.policy_risk_level})`,
    `Findings (from policies):\n${policyEval.findings.length ? policyEval.findings.map((f, i) => `${i + 1}. ${f}`).join("\n") : "(none)"}`,
    `Hybrid scoring: policy_score=${policyEval.total_score}, ml_score=${mlPart.ml_score}, final_score=${policyEval.total_score + mlPart.ml_score}, suggested hybrid tier: ${hybridRiskLevel}`,
  ];

  if (mlPart.ml_details) {
    parts.push(
      `ML flow model:\n${JSON.stringify(mlPart.ml_details, null, 2)}`
    );
  } else {
    parts.push("ML flow model: (unavailable or skipped — treat as no ML signal)");
  }

  if (privateIPs.length) {
    parts.push(
      `Private or non-routable IPs (not queried on VirusTotal): ${privateIPs.join(", ")}`
    );
  }

  if (vtFailures?.length) {
    parts.push(
      `VirusTotal lookup failed for: ${vtFailures.map((f) => `${f.ip} (${f.message})`).join("; ")}`
    );
  }

  for (const vt of vtResults) {
    parts.push(
      `VirusTotal IP Intelligence (${vt.ip}):\n` +
        `- Malicious engine votes : ${vt.malicious_votes}\n` +
        `- Suspicious engine votes: ${vt.suspicious_votes}\n` +
        `- Harmless engine votes  : ${vt.harmless_votes}\n` +
        `- Community score        : ${vt.community_score}\n` +
        `- Reputation score       : ${vt.reputation_score}/100 (higher ≈ more benign engines)\n` +
        `- High-confidence VT flag (multi-engine / strong community): ${vt.is_malicious}`
    );
  }

  parts.push(
    "Explain the security risk using the findings above. Prioritize behaviour (policies, ML) over IP reputation. " +
      "Use VT only as supporting context; mid-range reputation is ambiguous."
  );

  return parts.join("\n\n");
};

// ── Service ───────────────────────────────────────────────────────────────────

/**
 * @param {string} message
 * @param {{ skipMl?: boolean }} [options]
 */
const analyzeAlert = async (message, options = {}) => {
  if (!message || typeof message !== "string" || !message.trim()) {
    const err = new Error("Alert message must be a non-empty string.");
    err.status = 400;
    throw err;
  }

  const skipMl = options.skipMl === true;

  const policyEval = evaluatePolicies(message);

  let mlPart = { ml_score: 0, ml_details: null };
  if (!skipMl) {
    const features = mapLogToMlFeatures(policyEval.fields);
    const mlJson = await predictMl(features);
    mlPart = deriveMlScoreFromResponse(mlJson);
  }

  const finalScore = policyEval.total_score + mlPart.ml_score;
  const hybridRiskLevel = hybridRiskLevelFromFinalScore(finalScore);

  const allIPs = extractAllIPs(message);
  const privateIPs = allIPs.filter((ip) => !isPublicIP(ip));

  let vtResults = [];
  let vtFailures = [];
  if (allIPs.some(isPublicIP)) {
    const out = await checkPublicIPReputations(allIPs);
    vtResults = out.results;
    vtFailures = out.failures;
  }

  const primaryVt = pickPrimaryVtResult(vtResults);

  const completion = await openai.chat.completions.create({
    model: OPENAI_MODEL,
    temperature: 0.2,
    max_tokens: 450,
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      {
        role: "user",
        content: buildUserPrompt(
          message,
          policyEval,
          mlPart,
          vtResults,
          privateIPs,
          vtFailures,
          hybridRiskLevel
        ),
      },
    ],
  });

  const raw = completion.choices?.[0]?.message?.content;
  if (!raw) throw new Error("Empty response received from OpenAI.");

  const analysis = parseAnalysis(raw);

  const findings = [...policyEval.findings];
  if (mlPart.ml_details?.hybrid_attack) {
    findings.push("[ML] Hybrid model indicates high-confidence attack-like flow pattern.");
  } else if (mlPart.ml_details?.lof_flags_anomaly && (mlPart.ml_details?.meta_probability_attack ?? 0) >= 0.35) {
    findings.push("[ML] Anomalous flow characteristics (LOF + elevated meta probability).");
  } else if (mlPart.ml_details?.lof_flags_anomaly) {
    findings.push("[ML] Flow anomaly flagged by LOF — review context.");
  }

  const risk_level = maxRisk(analysis.risk_level, hybridRiskLevel);

  return {
    attack_type: analysis.attack_type,
    risk_level,
    recommendation: analysis.recommendation,
    findings,
    matched_policies: policyEval.matched_policies,
    policy_score: policyEval.total_score,
    policy_risk_level: policyEval.policy_risk_level,
    ml_score: mlPart.ml_score,
    final_score: finalScore,
    hybrid_risk_level: hybridRiskLevel,
    ml_details: mlPart.ml_details,
    ip_reputation: primaryVt ? toReputationPayload(primaryVt) : null,
    ip_reputations: vtResults.map(toReputationPayload),
  };
};

module.exports = { analyzeAlert };
