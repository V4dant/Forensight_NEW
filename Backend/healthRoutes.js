const { Router } = require("express");
const { healthCheck } = require("./healthController");

const router = Router();

/**
 * GET /health
 * Public – no auth required.
 */
router.get("/", healthCheck);

module.exports = router;
