
import cron from "node-cron";

import { pool } from "../config/db.js";
import { executeEndpointCheck } from "../services/monitoringService.js";

let monitoringTask = null;
let isRunning = false;

// Find endpoints that are due for their next monitoring check.
async function runDueChecks() {
  if (isRunning) {
    return;
  }

  isRunning = true;

  try {
    const [endpoints] = await pool.execute(
      `SELECT api.*
       FROM monitored_apis AS api
       LEFT JOIN (
         SELECT
           monitored_api_id,
           MAX(checked_at) AS last_checked_at
         FROM check_results
         GROUP BY monitored_api_id
       ) AS last_check
       ON last_check.monitored_api_id = api.id
       WHERE api.is_active = TRUE
       AND (
         last_check.last_checked_at IS NULL
         OR TIMESTAMPDIFF(
           SECOND,
           last_check.last_checked_at,
           CURRENT_TIMESTAMP(3)
         ) >= api.interval_seconds
       )
       ORDER BY api.id ASC`
    );

    for (const endpoint of endpoints) {
      try {
        const result = await executeEndpointCheck(endpoint);

        console.log(
          `[Monitoring] Endpoint ${endpoint.id}: ${result.status}, ${result.responseTimeMs} ms`
        );
      } catch (error) {
        console.error(
          `[Monitoring] Endpoint ${endpoint.id} failed:`,
          error.message
        );
      }
    }
  } catch (error) {
    console.error("[Monitoring] Scheduler error:", error.message);
  } finally {
    isRunning = false;
  }
}

// Start automated monitoring.
export function startMonitoringJob() {
  if (monitoringTask) {
    return monitoringTask;
  }

  monitoringTask = cron.schedule(
    "*/30 * * * * *",
    runDueChecks
  );

  console.log(
    "[Monitoring] Automated monitoring scheduler started."
  );

  return monitoringTask;
}
