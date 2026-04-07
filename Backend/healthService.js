const supabase = require("./supabase");

/**
 * Service: health check logic.
 * Pings Supabase to verify DB connectivity.
 */
const getHealthStatus = async () => {
  let dbStatus = "connected";

  try {
    // Lightweight query – returns nothing but confirms the connection
    const { error } = await supabase.from("_health_check").select("*").limit(1);

    // Table won't exist in a fresh project – that's fine, connection still worked
    if (error && error.code !== "42P01") {
      dbStatus = `degraded: ${error.message}`;
    }
  } catch (err) {
    dbStatus = `unreachable: ${err.message}`;
  }

  return {
    status: "ok",
    message: "Server running",
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || "development",
    database: dbStatus,
  };
};

module.exports = { getHealthStatus };
