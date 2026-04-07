/**
 * GET /api/v1/ml-health — reachability + model status of the Python ML service.
 */
const mlHealthHandler = async (req, res, next) => {
  const base = (process.env.ML_SERVICE_URL || "http://127.0.0.1:8765").replace(/\/$/, "");
  const url = `${base}/health`;

  const ac = new AbortController();
  const t = setTimeout(() => ac.abort(), 4000);
  try {
    const response = await fetch(url, {
      method: "GET",
      signal: ac.signal,
    });
    const data = await response.json().catch(() => ({}));

    return res.status(200).json({
      success: true,
      data: {
        reachable: response.ok,
        serviceUrl: base,
        healthUrl: url,
        modelsLoaded: Boolean(data.models_loaded),
        modelsDir: data.models_dir ?? null,
        status: data.status ?? null,
        raw: data,
      },
    });
  } catch (err) {
    const code = err?.cause?.code || err?.code;
    const refused = code === "ECONNREFUSED" || err?.name === "AbortError";
    return res.status(200).json({
      success: true,
      data: {
        reachable: false,
        serviceUrl: base,
        healthUrl: url,
        modelsLoaded: false,
        error: refused
          ? "Connection refused — start the ML service (see dev:ml in repo root package.json)."
          : err?.message || String(err),
        hint:
          "From repo root: python3 -m venv ml-service/.venv (once), then npm run dev:ml:deps && npm run dev:ml. " +
          "Default listen port is 8765 — set ML_SERVICE_URL in Backend/.env to the same URL (e.g. http://127.0.0.1:8765). " +
          "If you use ML_SERVICE_PORT=9342 when starting ML, match that port in ML_SERVICE_URL.",
      },
    });
  } finally {
    clearTimeout(t);
  }
};

module.exports = { mlHealthHandler };
