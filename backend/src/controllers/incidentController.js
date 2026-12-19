
import { pool } from "../config/db.js";

const VALID_STATUSES = [
  "OPEN",
  "ACKNOWLEDGED",
  "RESOLVED",
];

const VALID_SEVERITIES = [
  "LOW",
  "MEDIUM",
  "HIGH",
  "CRITICAL",
];

// GET ALL INCIDENTS
export async function getIncidents(req, res) {
  try {
    const { status, severity } = req.query;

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

    if (status && !VALID_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid incident status",
      });
    }

    if (severity && !VALID_SEVERITIES.includes(severity)) {
      return res.status(400).json({
        success: false,
        message: "Invalid incident severity",
      });
    }

    let query = `
      SELECT
        i.id,
        i.monitored_api_id,
        i.check_result_id,
        i.title,
        i.description,
        i.severity,
        i.status,
        i.started_at,
        i.resolved_at,
        i.created_at,
        i.updated_at,
        m.name AS endpoint_name,
        m.url AS endpoint_url,
        cr.result_status,
        cr.http_status_code,
        cr.response_time_ms,
        cr.error_message

      FROM incidents AS i

      INNER JOIN monitored_apis AS m
        ON m.id = i.monitored_api_id

      LEFT JOIN check_results AS cr
        ON cr.id = i.check_result_id

      WHERE m.user_id = ?
    `;

    const params = [req.user.id];

    if (status) {
      query += " AND i.status = ?";
      params.push(status);
    }

    if (severity) {
      query += " AND i.severity = ?";
      params.push(severity);
    }

    query += " ORDER BY i.started_at DESC LIMIT ?";
    params.push(limit);

    const [incidents] = await pool.execute(query, params);

    return res.status(200).json({
      success: true,
      count: incidents.length,
      incidents,
    });

  } catch (error) {
    console.error("Get incidents error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve incidents",
    });
  }
}

// GET SINGLE INCIDENT
export async function getIncidentById(req, res) {
  try {
    const incidentId = Number(req.params.id);

    if (!Number.isSafeInteger(incidentId) || incidentId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid incident ID",
      });
    }

    const [incidents] = await pool.execute(
      `SELECT
         i.*,
         m.name AS endpoint_name,
         m.url AS endpoint_url,
         cr.result_status,
         cr.http_status_code,
         cr.response_time_ms,
         cr.error_message

       FROM incidents AS i

       INNER JOIN monitored_apis AS m
         ON m.id = i.monitored_api_id

       LEFT JOIN check_results AS cr
         ON cr.id = i.check_result_id

       WHERE i.id = ?
         AND m.user_id = ?

       LIMIT 1`,
      [incidentId, req.user.id]
    );

    if (incidents.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Incident not found",
      });
    }

    return res.status(200).json({
      success: true,
      incident: incidents[0],
    });

  } catch (error) {
    console.error("Get incident error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve incident",
    });
  }
}

// UPDATE INCIDENT STATUS
export async function updateIncidentStatus(req, res) {
  let connection;
  let transactionStarted = false;

  try {
    const incidentId = Number(req.params.id);
    const { status } = req.body;

    if (!Number.isSafeInteger(incidentId) || incidentId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid incident ID",
      });
    }

    if (!VALID_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid incident status",
      });
    }

    connection = await pool.getConnection();

    await connection.beginTransaction();
    transactionStarted = true;

    // Verify ownership and lock the incident.
    const [incidents] = await connection.execute(
      `SELECT
         i.id,
         i.status,
         m.name AS endpoint_name

       FROM incidents AS i

       INNER JOIN monitored_apis AS m
         ON m.id = i.monitored_api_id

       WHERE i.id = ?
         AND m.user_id = ?

       LIMIT 1
       FOR UPDATE`,
      [incidentId, req.user.id]
    );

    if (incidents.length === 0) {
      await connection.rollback();
      transactionStarted = false;

      return res.status(404).json({
        success: false,
        message: "Incident not found",
      });
    }

    const incident = incidents[0];
    const previousStatus = incident.status;

    // Update incident only when its status changes.
    if (previousStatus !== status) {
      await connection.execute(
        `UPDATE incidents
         SET
           status = ?,
           resolved_at = CASE
             WHEN ? = 'RESOLVED'
               THEN CURRENT_TIMESTAMP(3)
             ELSE NULL
           END
         WHERE id = ?`,
        [status, status, incidentId]
      );
    }

    let notificationCreated = false;

    // Ensure a resolution notification exists.
    if (status === "RESOLVED") {

      let shouldCreateNotification =
        previousStatus !== "RESOLVED";

      // Repair older resolved incidents that have no notification.
      if (!shouldCreateNotification) {
        const [existingNotifications] =
          await connection.execute(
            `SELECT id
             FROM notifications
             WHERE user_id = ?
               AND incident_id = ?
               AND notification_type = 'INCIDENT_RESOLVED'
             LIMIT 1
             FOR UPDATE`,
            [req.user.id, incidentId]
          );

        shouldCreateNotification =
          existingNotifications.length === 0;
      }

      if (shouldCreateNotification) {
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
            req.user.id,
            incidentId,
            `Incident Resolved: ${incident.endpoint_name}`.slice(0, 200),
            `Incident #${incidentId} for API "${incident.endpoint_name}" has been resolved.`,
          ]
        );

        notificationCreated = true;
      }
    }

    await connection.commit();
    transactionStarted = false;

    return res.status(200).json({
      success: true,
      message: previousStatus === status
        ? "Incident status verified successfully"
        : "Incident status updated successfully",

      incidentId,
      previousStatus,
      status,
      notificationCreated,
    });

  } catch (error) {
    if (connection && transactionStarted) {
      try {
        await connection.rollback();
      } catch (rollbackError) {
        console.error(
          "Incident rollback error:",
          rollbackError.message
        );
      }
    }

    console.error(
      "Update incident status error:",
      error.message
    );

    return res.status(500).json({
      success: false,
      message: "Unable to update incident status",
    });

  } finally {
    if (connection) {
      connection.release();
    }
  }
}
