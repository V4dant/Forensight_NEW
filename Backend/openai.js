const path = require("path");
require("dotenv").config({
  path: path.join(__dirname, ".env"),
  override: true,
});

const OpenAI = require("openai");

/**
 * Strips BOM, whitespace, and accidental wrapping quotes from .env values.
 */
function normalizeSecret(raw) {
  if (!raw || typeof raw !== "string") return "";
  let s = raw.trim();
  if (s.charCodeAt(0) === 0xfeff) s = s.slice(1).trim();
  if (
    (s.startsWith('"') && s.endsWith('"')) ||
    (s.startsWith("'") && s.endsWith("'"))
  ) {
    s = s.slice(1, -1).trim();
  }
  return s;
}

/**
 * LLM client for alert analysis.
 * - Default: OpenAI Cloud (requires OPENAI_API_KEY).
 * - Custom model: set OPENAI_BASE_URL to any OpenAI-compatible server (Ollama, LM Studio,
 *   vLLM, Azure OpenAI, your own gateway) and OPENAI_MODEL to your model id.
 *   API key is optional for many local servers; use a placeholder if the server ignores it.
 */
const baseURL = process.env.OPENAI_BASE_URL?.trim() || undefined;
const apiKey = normalizeSecret(process.env.OPENAI_API_KEY || "");

if (!baseURL && !apiKey) {
  throw new Error(
    "[ForenSight] Set OPENAI_API_KEY for OpenAI, or set OPENAI_BASE_URL for your own " +
      "OpenAI-compatible endpoint (and OPENAI_MODEL). See Backend/.env.example."
  );
}

if (!baseURL && apiKey && !apiKey.startsWith("sk-")) {
  console.warn(
    "[ForenSight] OPENAI_API_KEY should start with sk- — fix Backend/.env or you will get 401s."
  );
}

const openai = new OpenAI({
  apiKey: apiKey || "not-needed",
  baseURL: baseURL || undefined,
});

if (baseURL && process.env.NODE_ENV !== "production") {
  const model = process.env.OPENAI_MODEL || "(default)";
  console.log(`[ForenSight] LLM: ${baseURL} · model ${model}`);
}

module.exports = openai;
