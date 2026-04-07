/**
 * Built-in default policies (used when no file exists at policyStore path).
 * Runtime edits from the dashboard are saved to Backend/config/policies.json (or POLICIES_JSON_PATH).
 *
 * Conditions (all AND):
 *   - Plain values: equality (strings case-insensitive; numbers strict)
 *   - Objects: { op: "eq"|"ne"|"gt"|"gte"|"lt"|"lte"|"regex", value: any }
 * Reserved computed fields (evaluated by the engine):
 *   - _bytesPerSecond: { op: "gt"|"gte", value: number }  → max(sentbyte,rcvdbyte)/duration
 */

/** @typedef {"low"|"medium"|"high"} PolicySeverity */

/**
 * @type {Array<{
 *   id: string,
 *   name: string,
 *   description: string,
 *   conditions: Record<string, unknown>,
 *   severity: PolicySeverity,
 *   score: number,
 *   enabled: boolean,
 * }>}
 */
const builtinPolicies = [
  {
    id: "RDP_OUTBOUND",
    name: "Suspicious RDP to WAN",
    description:
      "Outbound-style session to Remote Desktop (3389) with destination interface role WAN — common lateral movement / remote-access abuse pattern.",
    conditions: {
      dstport: 3389,
      dstintfrole: "wan",
    },
    severity: "medium",
    score: 3,
    enabled: true,
  },
  {
    id: "DATA_EXFIL_VOLUME_RATE",
    name: "High volume transfer rate",
    description:
      "Bytes per second (max of sent/received over duration) exceeds configured threshold — may indicate bulk exfiltration or a logging artifact.",
    conditions: {
      _bytesPerSecond: { op: "gt", value: 50_000_000 },
    },
    severity: "high",
    score: 4,
    enabled: true,
  },
  {
    id: "PHONE_RDP",
    name: "Unusual device for RDP",
    description:
      "Phone or tablet class device involved with RDP destination port — verify asset inventory and intent.",
    conditions: {
      devtype: { op: "regex", value: "phone|tablet" },
      dstport: 3389,
    },
    severity: "medium",
    score: 2,
    enabled: true,
  },
  {
    id: "EXTERNAL_DST_COUNTRY",
    name: "Non-local destination country",
    description:
      "Destination country field is present and not marked as local — external geography in scope.",
    conditions: {
      dstcountry: { op: "ne", value: "local" },
    },
    severity: "low",
    score: 1,
    enabled: true,
  },
];

module.exports = { builtinPolicies };
