/**
 * Extract key=value pairs from syslog / FortiGate-style raw lines into a flat object.
 * Keys are lowercased; numeric values are parsed as numbers.
 *
 * @param {string|Record<string, unknown>} raw
 * @returns {Record<string, string|number>}
 */
const parseLogFields = (raw) => {
  if (raw !== null && typeof raw === "object" && !Array.isArray(raw)) {
    const out = {};
    for (const [k, v] of Object.entries(raw)) {
      const key = String(k).toLowerCase();
      if (typeof v === "number" && Number.isFinite(v)) out[key] = v;
      else if (typeof v === "string") {
        const n = Number(v);
        out[key] = v !== "" && Number.isFinite(n) && /^-?\d+(\.\d+)?$/.test(v.trim()) ? n : v;
      } else if (v != null) out[key] = v;
    }
    return out;
  }

  const t = String(raw ?? "");
  const fields = {};
  const re = /(?:^|[\s\]])([a-zA-Z_][a-zA-Z0-9_]*)=([^\s\]]+)/g;
  let m;
  while ((m = re.exec(t)) !== null) {
    const key = m[1].toLowerCase();
    let val = m[2];
    if (/^-?\d+(\.\d+)?([eE][+-]?\d+)?$/.test(val)) {
      const n = parseFloat(val);
      if (Number.isFinite(n)) fields[key] = n;
      else fields[key] = val;
    } else {
      fields[key] = val;
    }
  }
  return fields;
};

module.exports = { parseLogFields };
