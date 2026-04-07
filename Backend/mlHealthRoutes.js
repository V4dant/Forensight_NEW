const { Router } = require("express");
const { mlHealthHandler } = require("./mlHealthController");
const auth = require("./authMiddleware");

const router = Router();

router.get("/", auth, mlHealthHandler);

module.exports = router;
