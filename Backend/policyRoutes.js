const { Router } = require("express");
const {
  getPoliciesHandler,
  putPoliciesHandler,
  resetPoliciesHandler,
} = require("./policyController");
const auth = require("./authMiddleware");

const router = Router();

router.get("/", auth, getPoliciesHandler);
router.put("/", auth, putPoliciesHandler);
router.post("/reset", auth, resetPoliciesHandler);

module.exports = router;
