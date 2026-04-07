const path = require("path");
const express = require("express");
const dotenv = require("dotenv");

// Load .env before any module that reads process.env (e.g. supabase.js).
// override: true — shell/Conda-exported OPENAI_* etc. must not shadow Backend/.env (common 401 cause).
dotenv.config({ path: path.join(__dirname, ".env"), override: true });

const healthRoutes = require("./healthRoutes");
const alertAnalysisRoutes = require("./alertAnalysisRoutes");
const mlRoutes = require("./mlRoutes");
const mlHealthRoutes = require("./mlHealthRoutes");
const policyRoutes = require("./policyRoutes");
const bodyParser = require("./bodyParser");
const requestLogger = require("./requestLogger");
const errorHandler = require("./errorHandler");

const app = express();

app.use(express.json());
// app.use(bodyParser); // If standard bodyParser middleware
// app.use(requestLogger); // If there's a custom requestLogger

// ── Register feature routers ──────────────────────────────────────────────────
app.use("/api/v1/health",         healthRoutes);
app.use("/api/v1/analyze-alert",  alertAnalysisRoutes);
app.use("/api/v1/ml-detect",      mlRoutes);
app.use("/api/v1/ml-health",      mlHealthRoutes);
app.use("/api/v1/policies",       policyRoutes);

app.use(errorHandler);

const PORT = Number(process.env.PORT) || 5000;
const server = app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
server.on("error", (err) => {
  if (err.code === "EADDRINUSE") {
    console.error(
      `[ForenSight] Port ${PORT} is already in use. Stop the other process or set PORT in Backend/.env.\n` +
        `  Example: lsof -ti :${PORT} | xargs kill -9`
    );
    process.exit(1);
  }
  throw err;
});

module.exports = app;
