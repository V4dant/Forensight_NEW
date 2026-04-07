const fs = require("fs");
const path = require("path");
const { builtinPolicies } = require("./policies");

const CONFIG_DIR = path.join(__dirname, "config");
const DEFAULT_POLICIES_FILE = path.join(CONFIG_DIR, "policies.json");

/**
 * Effective path: POLICIES_JSON_PATH env, else dashboard-managed file under Backend/config/.
 */
const getPoliciesFilePath = () => {
  const env = process.env.POLICIES_JSON_PATH;
  if (env && String(env).trim()) return path.resolve(String(env).trim());
  return DEFAULT_POLICIES_FILE;
};

const SEVERITIES = new Set(["low", "medium", "high"]);

/**
 * @param {unknown} p
 * @returns {asserts p is object}
 */
const validatePolicy = (p) => {
  if (!p || typeof p !== "object" || Array.isArray(p)) {
    throw new Error("Each policy must be an object.");
  }
  const o = /** @type {Record<string, unknown>} */ (p);
  if (!o.id || typeof o.id !== "string" || !o.id.trim()) throw new Error('Policy missing string "id".');
  if (!o.name || typeof o.name !== "string") throw new Error(`Policy ${o.id}: missing "name".`);
  if (!o.description || typeof o.description !== "string") throw new Error(`Policy ${o.id}: missing "description".`);
  if (!o.conditions || typeof o.conditions !== "object" || Array.isArray(o.conditions)) {
    throw new Error(`Policy ${o.id}: "conditions" must be an object.`);
  }
  if (!SEVERITIES.has(String(o.severity))) {
    throw new Error(`Policy ${o.id}: "severity" must be low, medium, or high.`);
  }
  if (typeof o.score !== "number" || !Number.isFinite(o.score) || o.score < 0) {
    throw new Error(`Policy ${o.id}: "score" must be a non-negative number.`);
  }
  if (typeof o.enabled !== "boolean") throw new Error(`Policy ${o.id}: "enabled" must be boolean.`);
};

/**
 * @param {unknown[]} arr
 */
const validatePoliciesArray = (arr) => {
  if (!Array.isArray(arr)) throw new Error("Body must be a JSON array of policies.");
  if (arr.length > 200) throw new Error("Too many policies (max 200).");
  arr.forEach(validatePolicy);
};

/**
 * Active policies: on-disk file if present and valid, otherwise built-in defaults.
 * @returns {typeof builtinPolicies}
 */
const getPolicies = () => {
  const fp = getPoliciesFilePath();
  if (!fs.existsSync(fp)) return builtinPolicies.map((x) => ({ ...x }));

  try {
    const raw = JSON.parse(fs.readFileSync(fp, "utf8"));
    if (!Array.isArray(raw)) throw new Error("Not an array");
    raw.forEach(validatePolicy);
    return raw;
  } catch (e) {
    console.warn("[ForenSight] policies file unreadable — using built-in policies.", e?.message || e);
    return builtinPolicies.map((x) => ({ ...x }));
  }
};

/**
 * Persist policies to disk (creates directory as needed).
 * @param {unknown[]} policies
 */
const savePolicies = (policies) => {
  validatePoliciesArray(policies);
  const fp = getPoliciesFilePath();
  const dir = path.dirname(fp);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(fp, JSON.stringify(policies, null, 2), "utf8");
};

/** Remove persisted file so the engine falls back to built-in defaults. */
const resetPolicies = () => {
  const fp = getPoliciesFilePath();
  if (fs.existsSync(fp)) fs.unlinkSync(fp);
};

/**
 * @returns {{ storagePath: string, persisted: boolean, envOverride: boolean }}
 */
const getStorageMeta = () => {
  const storagePath = getPoliciesFilePath();
  const envOverride = Boolean(process.env.POLICIES_JSON_PATH && String(process.env.POLICIES_JSON_PATH).trim());
  return {
    storagePath,
    persisted: fs.existsSync(storagePath),
    envOverride,
  };
};

module.exports = {
  getPolicies,
  savePolicies,
  resetPolicies,
  getPoliciesFilePath,
  getStorageMeta,
  validatePoliciesArray,
  builtinPolicies,
};
