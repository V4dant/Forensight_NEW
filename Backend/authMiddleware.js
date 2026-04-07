const supabase = require("./supabase");

/**
 * JWT Auth Middleware — verifies Supabase Bearer tokens.
 *
 * How it works:
 *   1. Reads the Authorization header: "Bearer <token>"
 *   2. Asks Supabase to validate the token and return the user
 *   3. Attaches req.user so downstream controllers can use it
 *   4. Calls next() if valid, or returns 401/403 if not
 *
 * Usage — protect a route:
 *   const auth = require("../middleware/authMiddleware");
 *   router.get("/protected", auth, myController);
 */
const auth = async (req, res, next) => {
  try {
    // ── 1. Extract token from header ────────────────────────────────────────
    const authHeader = req.headers.authorization || "";

    if (!authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        error: { message: "Missing or malformed Authorization header. Expected: Bearer <token>" },
      });
    }

    const token = authHeader.split(" ")[1];

    // ── 2. Verify with Supabase ─────────────────────────────────────────────
    const { data, error } = await supabase.auth.getUser(token);

    if (error || !data?.user) {
      return res.status(401).json({
        success: false,
        error: { message: "Invalid or expired token. Please log in again." },
      });
    }

    // ── 3. Attach user to request ───────────────────────────────────────────
    req.user = data.user; // { id, email, role, ... }

    next();
  } catch (err) {
    // Unexpected error — pass to global error handler
    next(err);
  }
};

module.exports = auth;
