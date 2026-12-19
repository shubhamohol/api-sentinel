
import axios from "axios";
import http from "node:http";
import https from "node:https";
import { performance } from "node:perf_hooks";

import { pool } from "../config/db.js";
import { validateMonitorTarget } from "../utils/urlSafety.js";

const MAX_RESPONSE_BYTES = 64 * 1024;


// Create, update or resolve incidents based on monitoring results.

async function syncIncident(endpoint, checkResultId, result) {
  const activeStatuses = ["DOWN", "TIMEOUT", "ERROR", "SLOW"];

  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    // Lock endpoint to coordinate incident updates.
    await connection.execute(
      `SELECT id
       FROM monitored_apis
       WHERE id = ?
       FOR UPDATE`,
      [endpoint.id]
    );

    // Find existing active incident.
    const [existingIncidents] = await connection.execute(
      `SELECT id
       FROM incidents
       WHERE monitored_api_id = ?
         AND status IN ('OPEN', 'ACKNOWLEDGED')
       ORDER BY started_at DESC
       LIMIT 1
       FOR UPDATE`,
      [endpoint.id]
    );

    // API RECOVERY
    if (result.status === "UP") {
      if (existingIncidents.length > 0) {
        const incidentId = existingIncidents[0].id;

        // Resolve existing incident.
        await connection.execute(
          `UPDATE incidents
           SET status = 'RESOLVED',
               resolved_at = CURRENT_TIMESTAMP(3)
           WHERE id = ?`,
          [incidentId]
        );

        // Create recovery notification.
        await connection.execute(
          `INSERT INTO notifications
           (
             user_id,
             incident_id,
             notification_type,
             title,
             message
           )
           VALUES (?, ?, 'INCIDENT_RESOLVED', ?, ?)`,
          [
            endpoint.user_id,
            incidentId,
            `API Recovered: ${endpoint.name}`.slice(0, 200),
            `Your API "${endpoint.name}" has recovered and is responding successfully. Response time: ${result.responseTimeMs} ms.`,
          ]
        );
      }
    }

    // API FAILURE
    else if (activeStatuses.includes(result.status)) {
      const severity =
        result.status === "SLOW" ? "MEDIUM" : "HIGH";

      const title =
        `${endpoint.name} - ${result.status}`.slice(0, 200);

      const description = [
        `Monitoring status: ${result.status}`,
        `HTTP status: ${result.httpStatusCode ?? "Unavailable"}`,
        `Response time: ${result.responseTimeMs} ms`,
        `Expected HTTP status: ${endpoint.expected_status_code}`,
        `Error: ${result.errorMessage || "No additional error details"}`,
      ].join("\n");

      if (existingIncidents.length > 0) {
        // Update existing incident without creating duplicate notifications.
        await connection.execute(
          `UPDATE incidents
           SET check_result_id = ?,
               title = ?,
               description = ?,
               severity = ?
           WHERE id = ?`,
          [
            checkResultId,
            title,
            description,
            severity,
            existingIncidents[0].id,
          ]
        );
      } else {
        // Create a new incident.
        const [incidentResult] = await connection.execute(
          `INSERT INTO incidents
           (
             monitored_api_id,
             check_result_id,
             title,
             description,
             severity,
             status,
             started_at
           )
           VALUES (?, ?, ?, ?, ?, 'OPEN', CURRENT_TIMESTAMP(3))`,
          [
            endpoint.id,
            checkResultId,
            title,
            description,
            severity,
          ]
        );

        // Create incident notification only once.
        await connection.execute(
          `INSERT INTO notifications
           (
             user_id,
             incident_id,
             notification_type,
             title,
             message
           )
           VALUES (?, ?, 'INCIDENT_OPENED', ?, ?)`,
          [
            endpoint.user_id,
            incidentResult.insertId,
            `New API Incident: ${endpoint.name}`.slice(0, 200),
            `Your API "${endpoint.name}" reported ${result.status}. Severity: ${severity}. HTTP status: ${result.httpStatusCode ?? "Unavailable"}.`,
          ]
        );
      }
    }

    await connection.commit();

  } catch (error) {
    await connection.rollback();
    throw error;

  } finally {
    connection.release();
  }
}

// Pin DNS resolution to the IP addresses already validated by urlSafety.js.
function createPinnedLookup(addresses) {
  return (hostname, options, callback) => {
    if (typeof options === "function") {
      callback = options;
      options = {};
    }

    const candidates = options?.family
      ? addresses.filter((item) => item.family === options.family)
      : addresses;

    if (candidates.length === 0) {
      return callback(new Error("No approved IP for requested address family"));
    }

    if (options?.all) {
      return callback(null, candidates);
    }

    return callback(
      null,
      candidates[0].address,
      candidates[0].family
    );
  };
}

// Execute one health check for a registered endpoint.
export async function executeEndpointCheck(endpoint) {
  // Validate destination before making any network request.
  const target = await validateMonitorTarget(endpoint.url);

  const pinnedLookup = createPinnedLookup(target.addresses);

  const httpAgent = new http.Agent({
    keepAlive: false,
    lookup: pinnedLookup,
  });

  const httpsAgent = new https.Agent({
    keepAlive: false,
    lookup: pinnedLookup,
  });

  const startedAt = performance.now();

  let response = null;
  let errorMessage = null;
  let responseTimeMs = 0;
  let resultStatus = "ERROR";

  try {
    response = await axios.request({
      url: target.url.href,
      method: endpoint.method.toLowerCase(),

      timeout: endpoint.timeout_ms,

      // Never follow redirects to invalidated destinations.
      maxRedirects: 0,

      // Return HTTP error responses for explicit status evaluation.
      validateStatus: () => true,

      // Limit response size.
      maxContentLength: MAX_RESPONSE_BYTES,
      maxBodyLength: 16 * 1024,

      responseType: "text",
      transformResponse: [(data) => data],

      headers: {
        "User-Agent": "API-Sentinel-Monitor/1.0",
        Accept: "*/*",
      },

      // Prevent environment proxy configuration from bypassing
      // our validated direct connection.
      proxy: false,

      httpAgent,
      httpsAgent,
    });

    responseTimeMs = Math.round(performance.now() - startedAt);

    if (response.status !== endpoint.expected_status_code) {
      resultStatus = "DOWN";
    } else if (responseTimeMs > endpoint.slow_threshold_ms) {
      resultStatus = "SLOW";
    } else {
      resultStatus = "UP";
    }
  } catch (error) {
    responseTimeMs = Math.round(performance.now() - startedAt);

    const isTimeout =
      error.code === "ECONNABORTED" ||
      error.code === "ETIMEDOUT";

    resultStatus = isTimeout ? "TIMEOUT" : "ERROR";

    errorMessage = String(error.message).slice(0, 1000);
  } finally {
    httpAgent.destroy();
    httpsAgent.destroy();
  }


  // Save the monitoring result in MySQL.
  const [insertResult] = await pool.execute(
    `INSERT INTO check_results
    (
      monitored_api_id,
      result_status,
      http_status_code,
      response_time_ms,
      error_message
    )
    VALUES (?, ?, ?, ?, ?)`,
    [
      endpoint.id,
      resultStatus,
      response?.status ?? null,
      Math.min(responseTimeMs, 4294967295),
      errorMessage,
    ]
  );

  // Prepare monitoring result.
  const result = {
    endpointId: endpoint.id,
    status: resultStatus,
    httpStatusCode: response?.status ?? null,
    responseTimeMs,
    errorMessage,
    checkedAt: new Date().toISOString(),
  };

  // Synchronize incident creation or recovery.
  await syncIncident(endpoint, insertResult.insertId, result);

  return result;
}
