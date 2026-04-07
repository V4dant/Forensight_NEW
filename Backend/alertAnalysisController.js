const { analyzeAlert } = require("./alertAnalysisService");

/**
 * POST /api/v1/analyze-alert
 *
 * Body: { "message": "Suspicious traffic from 192.168.1.105" }
 *
 * Response:
 * {
 *   "success": true,
 *   "data": {
 *     "attack_type": "Port Scan / Reconnaissance",
 *     "risk_level": "high",
 *     "recommendation": "...",
 *     "findings": string[],
 *     "matched_policies": { id, name, description, severity, score }[],
 *     "policy_score": number,
 *     "policy_risk_level": "low"|"medium"|"high",
 *     "ml_score": number,
 *     "final_score": number,
 *     "hybrid_risk_level": "low"|"medium"|"high",
 *     "ml_details": object | null,
 *     "ip_reputation": { ... } | null,
 *     "ip_reputations": [ { ... }, ... ]
 *   }
 * }
 *
 * Optional body: { "skipMl": true } to skip calling the Python ML service.
 *
 * ip_reputation: primary VT summary (malicious IP preferred, else first public result).
 * ip_reputations: all successful public-IP VT lookups (max 5). Both null/empty if no public IPs or VT off.
 */
const analyzeAlertHandler = async (req, res, next) => {
  try {
    const { message, skipMl } = req.body;

    if (!message) {
      const err = new Error('Request body must include a "message" field.');
      err.status = 400;
      return next(err);
    }

    const analysis = await analyzeAlert(message, { skipMl: skipMl === true });

    return res.status(200).json({
      success: true,
      data: analysis,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { analyzeAlertHandler };
