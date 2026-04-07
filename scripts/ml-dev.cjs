/**
 * Start ml-service with repo-local venv. Port: ML_SERVICE_PORT or default 8765.
 */
const { spawnSync } = require("child_process");
const path = require("path");

const root = path.join(process.cwd(), "ml-service");
const port = process.env.ML_SERVICE_PORT || "8765";
const py = path.join(root, ".venv", "bin", "python");
const r = spawnSync(
  py,
  ["-m", "uvicorn", "main:app", "--host", "127.0.0.1", "--port", String(port)],
  { cwd: root, stdio: "inherit" },
);
process.exit(r.status === null ? 1 : r.status);
