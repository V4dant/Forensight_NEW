/**
 * Global error-handling middleware.
 *
 * Handles:
 *   - Custom app errors  (err.status / err.statusCode)
 *   - JSON parse errors  (SyntaxError from body-parser)
 *   - JWT / auth errors  (pass 401 from authMiddleware)
 *   - Unexpected crashes (fallback 500)
 *
 * Must be registered LAST in the Express middleware chain.
 *
 * Usage in any controller or service:
 *   const err = new Error("Something went wrong");
 *   err.status = 400;
 *   return next(err);
 */
// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  // ── Determine HTTP status ─────────────────────────────────────────────────
  let status = err.status || err.statusCode || 500;
  let message = err.message || "Internal Server Error";

  // Body-parser sends SyntaxError when JSON is malformed
  if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
    status = 400;
    message = "Invalid JSON in request body.";
  }

  // ── Log to console (with colour coding) ──────────────────────────────────
  const level = status >= 500 ? "ERROR" : "WARN";
  console[status >= 500 ? "error" : "warn"](
    `[${level}] ${req.method} ${req.originalUrl} → ${status}: ${message}`
  );

  // ── Send JSON response ────────────────────────────────────────────────────
  res.status(status).json({
    success: false,
    error: {
      message,
      // Only expose stack traces in development — never in production
      ...(process.env.NODE_ENV === "development" && { stack: err.stack }),
    },
  });
};

module.exports = errorHandler;
