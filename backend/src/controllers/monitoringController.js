
import { pool } from "../config/db.js";
import { executeEndpointCheck } from "../services/monitoringService.js";

const TARGET_VALIDATION_ERRORS = new Set([
  "Invalid or oversized URL",
  "Invalid URL",
  "Only HTTP and HTTPS URLs are allowed",
  "URLs must not contain credentials",
  "Local and internal hostnames are not allowed",
  "Unable to resolve the destination hostname",
  "Destination hostname has no valid IP address",
  "Private, loopback or reserved IP addresses are not allowed",
]);

// Run a manual API health check
export async function testEndpoint(req, res) {
  try {
    const endpointId = Number(req.params.id);

    // Validate endpoint ID
    if (!Number.isSafeInteger(endpointId) || endpointId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid endpoint ID",
      });
    }

    // Find endpoint belonging to the authenticated user
    const [endpoints] = await pool.execute(
      `SELECT *
       FROM monitored_apis
       WHERE id = ? AND user_id = ? AND is_active = TRUE
       LIMIT 1`,
      [endpointId, req.user.id]
    );

    if (endpoints.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Active endpoint not found",
      });
    }

    const endpoint = endpoints[0];

    // Execute the actual HTTP health check
    const result = await executeEndpointCheck(endpoint);

    return res.status(200).json({
      success: true,
      message: "API check completed successfully",
      result,
    });

  } catch (error) {
    if (TARGET_VALIDATION_ERRORS.has(error.message)) {
      return res.status(422).json({
        success: false,
        message: error.message,
      });
    }

    console.error("Manual API check error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to complete API check",
    });
  }
}


// GET monitoring history for an endpoint
export async function getEndpointHistory(req, res) {
  try {
    const endpointId = Number(req.params.id);

    if (!Number.isSafeInteger(endpointId) || endpointId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid endpoint ID",
      });
    }

    // Verify endpoint ownership.
    // Allow history access even if the endpoint is deactivated.
    const [endpoints] = await pool.execute(
      `SELECT id
       FROM monitored_apis
       WHERE id = ? AND user_id = ?
       LIMIT 1`,
      [endpointId, req.user.id]
    );

    if (endpoints.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Endpoint not found",
      });
    }

const rawLimit = req.query.limit;
let limit = 20;

if (rawLimit !== undefined) {
  const requestedLimit = Number(rawLimit);

  if (!Number.isInteger(requestedLimit) || requestedLimit < 1) {
    return res.status(400).json({
      success: false,
      message: "Limit must be a positive integer",
    });
  }

  limit = Math.min(requestedLimit, 100);
}

    const [history] = await pool.execute(
      `SELECT
         id,
         result_status,
         http_status_code,
         response_time_ms,
         error_message,
         checked_at
       FROM check_results
       WHERE monitored_api_id = ?
       ORDER BY checked_at DESC, id DESC
       LIMIT ?`,
      [endpointId, limit]
    );

    return res.status(200).json({
      success: true,
      count: history.length,
      history,
    });

  } catch (error) {
    console.error("Monitoring history error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve monitoring history",
    });
  }
}
