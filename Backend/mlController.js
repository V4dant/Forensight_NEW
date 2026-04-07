/**
 * Proxies flow-feature JSON to the Python ML service (hybrid LOF + meta-classifier).
 */

const mlDetectHandler = async (req, res, next) => {
  try {
    const base = (process.env.ML_SERVICE_URL || "http://127.0.0.1:8765").replace(/\/$/, "");
    const url = `${base}/predict`;

    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(req.body),
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      const msg =
        data.detail ||
        data.message ||
        `ML service returned ${response.status}`;
      const err = new Error(msg);
      err.status = response.status >= 500 ? 503 : response.status;
      throw err;
    }

    res.json(data);
  } catch (err) {
    if (err.code === "ECONNREFUSED" || err.cause?.code === "ECONNREFUSED") {
      err.status = 503;
      err.message =
        "Cannot reach ML service. Start it from repo root: npm run dev:ml:deps && npm run dev:ml (needs model files under edit/models). " +
          "Default port is 8765 — ensure Backend/.env ML_SERVICE_URL matches (e.g. http://127.0.0.1:8765).";
    }
    next(err);
  }
};

module.exports = { mlDetectHandler };
