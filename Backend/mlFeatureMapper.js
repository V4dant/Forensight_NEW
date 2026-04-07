/**
 * Best-effort mapping from parsed firewall/SIEM fields to CICIDS-style feature names
 * expected by the Python ML service. Missing values default to 0 at inference.
 */

/**
 * @param {Record<string, string|number>} fields — lowercased keys from parseLogFields
 */
const mapLogToMlFeatures = (fields) => {
  const f = fields || {};
  const num = (k, d = 0) => {
    const v = f[k];
    if (v == null) return d;
    const n = Number(v);
    return Number.isFinite(n) ? n : d;
  };

  const dstport = num("dstport", 0);
  const srcport = num("srcport", 0);
  const duration = num("duration", 0);
  const sentbyte = num("sentbyte", 0);
  const rcvdbyte = num("rcvdbyte", 0);
  const sentpkt = num("sentpkt", 0);
  const rcvdpkt = num("rcvdpkt", 0);

  const totalPackets = sentpkt + rcvdpkt || 1;
  const avgPkt = totalPackets > 0 ? (sentbyte + rcvdbyte) / totalPackets : 0;

  return {
    Destination_Port: dstport,
    Source_Port: srcport,
    Flow_Duration: duration > 0 ? duration * 1_000_000 : 0,
    Total_Fwd_Packets: sentpkt || Math.max(1, Math.round(totalPackets / 2)),
    Total_Backward_Packets: rcvdpkt || Math.max(1, Math.round(totalPackets / 2)),
    Total_Length_of_Fwd_Packets: sentbyte || 0,
    Total_Length_of_Bwd_Packets: rcvdbyte || 0,
    Average_Packet_Size: avgPkt,
  };
};

const deriveMlScoreFromResponse = (mlJson) => {
  if (!mlJson || typeof mlJson !== "object") {
    return { ml_score: 0, ml_details: null };
  }

  const prob = Number(mlJson.meta_probability_attack);
  const p = Number.isFinite(prob) ? prob : 0;
  let ml_score = Math.round(p * 10 * 10) / 10;

  if (mlJson.hybrid_attack) ml_score = Math.max(ml_score, 7);
  else if (mlJson.lof_flags_anomaly && p >= 0.35) ml_score = Math.max(ml_score, 4);

  return {
    ml_score: Math.min(10, ml_score),
    ml_details: {
      lof_flags_anomaly: mlJson.lof_flags_anomaly,
      meta_probability_attack: p,
      hybrid_attack: mlJson.hybrid_attack,
      risk_level: mlJson.risk_level,
      summary: mlJson.summary,
    },
  };
};

/**
 * Map combined policy + ML score to a coarse hybrid tier (behavior-first).
 * @param {number} finalScore — policy_score + ml_score
 */
const hybridRiskLevelFromFinalScore = (finalScore) => {
  if (!Number.isFinite(finalScore)) return "low";
  if (finalScore <= 6) return "low";
  if (finalScore <= 12) return "medium";
  return "high";
};

module.exports = {
  mapLogToMlFeatures,
  deriveMlScoreFromResponse,
  hybridRiskLevelFromFinalScore,
};
