const { getHealthStatus } = require("./healthService");

/**
 * Controller: GET /health
 * Returns server + database health status.
 */
const healthCheck = async (req, res, next) => {
  try {
    const health = await getHealthStatus();
    res.status(200).json(health);
  } catch (err) {
    next(err);
  }
};

module.exports = { healthCheck };
