/**
 * Internal call to the Python ML inference service (same contract as POST /api/v1/ml-detect).
 * @param {Record<string, number>} features
 * @returns {Promise<object|null>}
 */
const predictMl = async (features) => {
  const base = (process.env.ML_SERVICE_URL || "http://127.0.0.1:8765").replace(/\/$/, "");
  try {
    const res = await fetch(`${base}/predict`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ features }),
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
};

module.exports = { predictMl };
