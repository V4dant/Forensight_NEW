const { Router } = require("express");
const { mlDetectHandler } = require("./mlController");
const auth = require("./authMiddleware");

const router = Router();

/**
 * POST /api/v1/ml-detect
 * Body: { "features": { "Destination_Port": 80, "Flow_Duration": 1.5, ... } }
 * CICIDS-style keys; missing keys are treated as 0 by the ML service.
 */
router.post("/", auth, mlDetectHandler);

module.exports = router;
