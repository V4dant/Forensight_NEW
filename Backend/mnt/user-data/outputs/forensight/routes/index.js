const { Router } = require("express");
const healthRoutes = require("./healthRoutes");

const router = Router();

// ── Feature routes ────────────────────────────────────────────────────────────
router.use("/health", healthRoutes);

// Future routes go here, e.g.:
// router.use("/alerts",   alertRoutes);
// router.use("/events",   eventRoutes);
// router.use("/users",    userRoutes);

module.exports = router;
