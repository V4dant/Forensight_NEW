const { getPolicies } = require("./policyStore");
const { parseLogFields } = require("./logFieldParser");

// ── Risk bands for raw policy score sum (before ML) ───────────────────────────

const policyScoreRiskLevel = (total) => {
  if (total <= 3) return "low";
  if (total <= 6) return "medium";
  return "high";
};

const cmpStr = (a, b) => String(a).toLowerCase() === String(b).toLowerCase();

/**
 * @param {number|null|undefined} a
 * @param {number|null|undefined} b
 */
const compareNum = (op, a, b) => {
  if (a == null || b == null || Number.isNaN(a) || Number.isNaN(b)) return false;
  switch (op) {
    case "gt":
      return a > b;
    case "gte":
      return a >= b;
    case "lt":
      return a < b;
    case "lte":
      return a <= b;
    default:
      return false;
  }
};

/**
 * @param {string|number} fieldVal
 * @param {{ op: string, value?: unknown }} spec
 */
const matchAtomic = (fieldVal, spec) => {
  if (spec === null || spec === undefined) return false;
  if (typeof spec !== "object" || Array.isArray(spec)) {
    if (typeof fieldVal === "number" && typeof spec === "number") return fieldVal === spec;
    if (typeof fieldVal === "string" && typeof spec === "string") return cmpStr(fieldVal, spec);
    if (typeof fieldVal === "number" && typeof spec === "number") return fieldVal === spec;
    return cmpStr(String(fieldVal), String(spec));
  }

  const op = spec.op;
  const val = spec.value;

  if (op === "eq") {
    if (typeof val === "number" && typeof fieldVal === "number") return fieldVal === val;
    return cmpStr(String(fieldVal), String(val));
  }
  if (op === "ne") {
    if (typeof val === "number" && typeof fieldVal === "number") return fieldVal !== val;
    return !cmpStr(String(fieldVal), String(val));
  }
  if (op === "gt" || op === "gte" || op === "lt" || op === "lte") {
    const n = Number(fieldVal);
    return compareNum(op, n, Number(val));
  }
  if (op === "regex" && val != null) {
    try {
      return new RegExp(String(val), "i").test(String(fieldVal ?? ""));
    } catch {
      return false;
    }
  }
  return false;
};

/**
 * @param {Record<string, string|number>} fields
 */
const computeBytesPerSecond = (fields) => {
  const duration = Number(fields.duration);
  const sent = Number(fields.sentbyte ?? 0);
  const rcvd = Number(fields.rcvdbyte ?? 0);
  if (!Number.isFinite(duration) || duration <= 0) return null;
  const maxB = Math.max(sent || 0, rcvd || 0);
  if (maxB <= 0) return null;
  return maxB / duration;
};

/**
 * @param {Record<string, string|number>} fields
 * @param {string} key
 * @param {unknown} cond
 * @param {number|null} bps
 */
const matchConditionKey = (fields, key, cond, bps) => {
  if (key === "_bytespersecond") {
    if (bps == null) return false;
    if (typeof cond === "object" && cond !== null && !Array.isArray(cond) && cond.op) {
      return matchAtomic(bps, /** @type {{ op: string, value: number }} */ (cond));
    }
    return false;
  }

  const raw = fields[key];
  if (raw === undefined) return false;
  return matchAtomic(raw, cond);
};

/**
 * @param {Record<string, string|number>} fields
 * @param {Record<string, unknown>} conditions
 */
const policyMatches = (fields, conditions) => {
  const lowerFields = {};
  for (const [k, v] of Object.entries(fields)) {
    lowerFields[k.toLowerCase()] = v;
  }

  const bps = computeBytesPerSecond(lowerFields);
  const condEntries = Object.entries(conditions || {});

  for (const [k, cond] of condEntries) {
    const key = k.toLowerCase();
    if (!matchConditionKey(lowerFields, key, cond, bps)) return false;
  }
  return condEntries.length > 0;
};

/**
 * @param {string|Record<string, unknown>} log
 * @returns {{
 *   fields: Record<string, string|number>,
 *   matched_policies: Array<{ id: string, name: string, description: string, severity: string, score: number }>,
 *   findings: string[],
 *   total_score: number,
 *   policy_risk_level: "low"|"medium"|"high",
 * }}
 */
const evaluatePolicies = (log) => {
  const fields = typeof log === "string" ? parseLogFields(log) : parseLogFields(log);

  const matched = [];
  const findings = [];
  let total = 0;

  for (const p of getPolicies()) {
    if (!p.enabled) continue;
    if (!policyMatches(fields, p.conditions)) continue;

    total += p.score;
    matched.push({
      id: p.id,
      name: p.name,
      description: p.description,
      severity: p.severity,
      score: p.score,
    });
    findings.push(`[${p.id}] ${p.name}: ${p.description}`);
  }

  return {
    fields,
    matched_policies: matched,
    findings,
    total_score: total,
    policy_risk_level: policyScoreRiskLevel(total),
  };
};

module.exports = {
  evaluatePolicies,
  policyScoreRiskLevel,
  computeBytesPerSecond,
};
