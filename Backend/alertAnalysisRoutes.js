const { Router } = require("express");
const { analyzeAlertHandler } = require("./alertAnalysisController");
const auth = require("./authMiddleware");

const router = Router();

/**
 * POST /api/v1/analyze-alert
 * Protected — requires a valid Supabase JWT in the Authorization header.
 *
 * Header:  Authorization: Bearer <supabase_access_token>
 * Body:    { "message": "Suspicious traffic from 45.33.32.156" }
 */
router.post("/", auth, analyzeAlertHandler);

module.exports = router;
