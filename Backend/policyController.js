const {
  getPolicies,
  savePolicies,
  resetPolicies,
  getStorageMeta,
  builtinPolicies,
} = require("./policyStore");

/**
 * GET /api/v1/policies
 */
const getPoliciesHandler = async (req, res, next) => {
  try {
    const meta = getStorageMeta();
    const policies = getPolicies();
    return res.status(200).json({
      success: true,
      data: {
        policies,
        builtinPolicies,
        storagePath: meta.storagePath,
        persisted: meta.persisted,
        envOverride: meta.envOverride,
      },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * PUT /api/v1/policies
 * Body: { "policies": [ ... ] }
 */
const putPoliciesHandler = async (req, res, next) => {
  try {
    const { policies } = req.body;
    if (!policies) {
      const err = new Error('Request body must include a "policies" array.');
      err.status = 400;
      throw err;
    }
    savePolicies(policies);
    const meta = getStorageMeta();
    return res.status(200).json({
      success: true,
      data: {
        policies: getPolicies(),
        storagePath: meta.storagePath,
        persisted: true,
        envOverride: meta.envOverride,
      },
    });
  } catch (err) {
    if (!err.status) err.status = 400;
    next(err);
  }
};

/**
 * POST /api/v1/policies/reset
 */
const resetPoliciesHandler = async (req, res, next) => {
  try {
    resetPolicies();
    const meta = getStorageMeta();
    return res.status(200).json({
      success: true,
      data: {
        policies: getPolicies(),
        storagePath: meta.storagePath,
        persisted: false,
        envOverride: meta.envOverride,
        message: "Restored built-in default policies (persisted file removed).",
      },
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getPoliciesHandler,
  putPoliciesHandler,
  resetPoliciesHandler,
};
