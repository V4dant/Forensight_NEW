/**
 * Kill process listening on ML_SERVICE_PORT (default 8765). macOS/Linux (lsof).
 */
const { execSync } = require("child_process");

const port = process.env.ML_SERVICE_PORT || "8765";
try {
  const out = execSync(`lsof -tiTCP:${port} -sTCP:LISTEN`, { encoding: "utf8" }).trim();
  if (!out) process.exit(0);
  for (const pid of out.split(/\n/).filter(Boolean)) {
    try {
      process.kill(pid.trim());
    } catch (_) {
      /* ignore */
    }
  }
} catch (_) {
  /* nothing listening */
}
