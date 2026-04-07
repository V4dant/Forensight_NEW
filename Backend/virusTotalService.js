const https = require("https");
const net = require("net");

// ── Constants ─────────────────────────────────────────────────────────────────

const VT_BASE_URL = "https://www.virustotal.com/api/v3";

/** Max distinct public IPs to query per alert (VT rate limits). */
const MAX_VT_IPS = 5;

/**
 * VT "malicious" flag: require multiple engine agreement or strong community score
 * to reduce false positives from a single dissenting engine.
 */
const MALICIOUS_MIN_ENGINES = 3;
const MALICIOUS_COMMUNITY_STRONG = -25;

const IPV4_RE =
  /\b(25[0-5]|2[0-4]\d|1\d{2}|[1-9]\d|\d)(\.(25[0-5]|2[0-4]\d|1\d{2}|[1-9]\d|\d)){3}\b/g;

const IPV6_RE =
  /\b(?:([0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,7}:|:(?:[0-9a-fA-F]{1,4}:){1,7}[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,6}:[0-9a-fA-F]{1,4})\b/gi;

// ── Helpers ───────────────────────────────────────────────────────────────────

/**
 * True if the address is globally routable (not RFC1918, loopback, link-local, ULA, etc.).
 */
const isPublicIP = (ip) => {
  const v = net.isIP(ip);
  if (v === 4) return isPublicIPv4(ip);
  if (v === 6) return isPublicIPv6(ip);
  return false;
};

const isPublicIPv4 = (ip) => {
  const parts = ip.split(".").map(Number);
  if (parts.length !== 4 || parts.some((n) => n > 255)) return false;
  const [a, b] = parts;
  if (a === 10) return false;
  if (a === 172 && b >= 16 && b <= 31) return false;
  if (a === 192 && b === 168) return false;
  if (a === 127) return false;
  if (a === 169 && b === 254) return false;
  if (a === 0) return false;
  if (a === 100 && b >= 64 && b <= 127) return false; // CGNAT
  if (a === 192 && b === 0 && parts[2] === 0) return false;
  if (a === 192 && b === 0 && parts[2] === 2) return false; // TEST-NET-1
  if (a === 198 && (b === 18 || b === 19)) return false;
  if (a >= 224) return false; // multicast + reserved
  return true;
};

/** First 16-bit group of an IPv6 address (handles :: compression roughly). */
const ipv6FirstHextet = (ip) => {
  const s = ip.toLowerCase();
  const head = s.split("::")[0];
  const first = head && head.split(":").filter(Boolean)[0];
  if (first) return parseInt(first, 16);
  const tail = s.includes("::") ? s.split("::")[1] : "";
  const tailFirst = tail.split(":").filter(Boolean)[0];
  if (tailFirst) return parseInt(tailFirst, 16);
  return null;
};

const isPublicIPv6 = (ip) => {
  const s = ip.toLowerCase().trim();
  const mapped = /^::ffff:(\d{1,3}(?:\.\d{1,3}){3})$/i.exec(s);
  if (mapped) return isPublicIPv4(mapped[1]);

  if (s === "::1") return false;

  const first = ipv6FirstHextet(ip);
  if (first !== null && !Number.isNaN(first)) {
    if (first >= 0xfe80 && first <= 0xfebf) return false; // link-local
    if (first >= 0xfc00 && first <= 0xfdff) return false; // ULA
    if (first >= 0xff00) return false; // multicast & reserved
  }
  return true;
};

/**
 * All unique IPv4/IPv6 addresses in document order (validated with net.isIP).
 * @param {string} text
 * @returns {string[]}
 */
const extractAllIPs = (text) => {
  const seen = new Set();
  const ordered = [];
  const add = (addr) => {
    if (!addr || seen.has(addr)) return;
    seen.add(addr);
    ordered.push(addr);
  };

  let m;
  IPV4_RE.lastIndex = 0;
  while ((m = IPV4_RE.exec(text)) !== null) {
    if (net.isIP(m[0]) === 4) add(m[0]);
  }

  IPV6_RE.lastIndex = 0;
  while ((m = IPV6_RE.exec(text)) !== null) {
    const candidate = m[0].trim();
    if (net.isIP(candidate) === 6) add(candidate);
  }

  return ordered;
};

/**
 * Extracts the first valid IPv4 or IPv6 address from a string.
 * Prefers the first **public** address if any appear; otherwise the first address.
 *
 * @param {string} text
 * @returns {string|null}
 */
const extractIP = (text) => {
  const all = extractAllIPs(text);
  if (!all.length) return null;
  const pub = all.find(isPublicIP);
  return pub ?? all[0];
};

/**
 * Makes a GET request to the VirusTotal v3 API.
 * Returns the parsed JSON body.
 *
 * @param {string} path    - API path (e.g. "/ip_addresses/1.2.3.4")
 * @returns {Promise<object>}
 */
const vtGet = (path) =>
  new Promise((resolve, reject) => {
    const apiKey = process.env.VIRUSTOTAL_API_KEY;

    if (!apiKey) {
      return reject(
        new Error(
          "[ForenSight] Missing VirusTotal credentials.\n" +
            "Set VIRUSTOTAL_API_KEY in your .env file."
        )
      );
    }

    const options = {
      hostname: "www.virustotal.com",
      path: `/api/v3${path}`,
      method: "GET",
      headers: {
        "x-apikey": apiKey,
        Accept: "application/json",
      },
    };

    const req = https.request(options, (res) => {
      let data = "";
      res.on("data", (chunk) => (data += chunk));
      res.on("end", () => {
        try {
          const parsed = JSON.parse(data);
          if (res.statusCode >= 400) {
            const msg =
              parsed?.error?.message || `VirusTotal API error ${res.statusCode}`;
            const err = new Error(msg);
            err.status = res.statusCode;
            return reject(err);
          }
          resolve(parsed);
        } catch {
          reject(new Error("Failed to parse VirusTotal response."));
        }
      });
    });

    req.on("error", reject);
    req.end();
  });

// ── Service ───────────────────────────────────────────────────────────────────

/**
 * Checks the reputation of an IP address via VirusTotal.
 *
 * @param {string} ip
 * @returns {{
 *   ip: string,
 *   is_malicious: boolean,
 *   reputation_score: number,
 *   malicious_votes: number,
 *   harmless_votes: number,
 *   suspicious_votes: number,
 *   community_score: number
 * }}
 */
const checkIPReputation = async (ip) => {
  const body = await vtGet(`/ip_addresses/${encodeURIComponent(ip)}`);

  const stats = body?.data?.attributes?.last_analysis_stats ?? {};
  const communityScore = body?.data?.attributes?.reputation ?? 0;

  const maliciousVotes  = stats.malicious   ?? 0;
  const harmlessVotes   = stats.harmless    ?? 0;
  const suspiciousVotes = stats.suspicious  ?? 0;

  // Total engines that returned a result
  const totalVotes = maliciousVotes + harmlessVotes + suspiciousVotes + (stats.undetected ?? 0);

  // Reputation score: percentage of engines flagging it as clean (0–100)
  // Higher = safer. Negative community scores are also a red flag.
  const reputationScore =
    totalVotes > 0
      ? Math.round(((harmlessVotes) / totalVotes) * 100)
      : 50; // unknown → neutral

  const isMalicious =
    maliciousVotes >= MALICIOUS_MIN_ENGINES ||
    communityScore <= MALICIOUS_COMMUNITY_STRONG;

  return {
    ip,
    is_malicious: isMalicious,
    reputation_score: reputationScore,
    malicious_votes: maliciousVotes,
    harmless_votes: harmlessVotes,
    suspicious_votes: suspiciousVotes,
    community_score: communityScore,
  };
};

/** Prefer a flagged IP for the summary card; otherwise first result (document order among public). */
const pickPrimaryVtResult = (results) => {
  if (!results?.length) return null;
  const malicious = results.find((r) => r.is_malicious);
  return malicious || results[0];
};

/**
 * VirusTotal lookups for up to {@link MAX_VT_IPS} distinct **public** IPs (parallel).
 * @param {string[]} ips — usually from {@link extractAllIPs}
 * @returns {Promise<{ results: object[], failures: { ip: string, message: string }[] }>}
 */
const checkPublicIPReputations = async (ips) => {
  const publicOrdered = [];
  const seen = new Set();
  for (const ip of ips) {
    if (!isPublicIP(ip) || seen.has(ip)) continue;
    seen.add(ip);
    publicOrdered.push(ip);
    if (publicOrdered.length >= MAX_VT_IPS) break;
  }

  const failures = [];
  const settled = await Promise.allSettled(
    publicOrdered.map((ip) => checkIPReputation(ip))
  );

  const results = [];
  settled.forEach((out, i) => {
    const ip = publicOrdered[i];
    if (out.status === "fulfilled") {
      results.push(out.value);
    } else {
      const msg = out.reason?.message || String(out.reason);
      failures.push({ ip, message: msg });
      console.warn(`[VirusTotal] Could not check IP ${ip}: ${msg}`);
    }
  });

  return { results, failures };
};

module.exports = {
  extractIP,
  extractAllIPs,
  isPublicIP,
  checkIPReputation,
  checkPublicIPReputations,
  pickPrimaryVtResult,
};
