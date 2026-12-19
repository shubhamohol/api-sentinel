
import { pool } from "../config/db.js";

// GET ALL NOTIFICATIONS
export async function getNotifications(req, res) {
  try {
    const rawLimit = req.query.limit;
    let limit = 20;

    // Validate requested limit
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

    // Optional unread-only filter
    const unreadOnly = req.query.unread_only;

    if (
      unreadOnly !== undefined &&
      unreadOnly !== "true" &&
      unreadOnly !== "false"
    ) {
      return res.status(400).json({
        success: false,
        message: "unread_only must be true or false",
      });
    }

    let query = `
      SELECT
        n.id,
        n.incident_id,
        n.notification_type,
        n.title,
        n.message,
        n.is_read,
        n.created_at,
        n.read_at,
        i.status AS incident_status,
        m.name AS endpoint_name

      FROM notifications AS n

      LEFT JOIN incidents AS i
        ON i.id = n.incident_id

      LEFT JOIN monitored_apis AS m
        ON m.id = i.monitored_api_id

      WHERE n.user_id = ?
    `;

    const params = [req.user.id];

    if (unreadOnly === "true") {
      query += " AND n.is_read = FALSE";
    }

    if (unreadOnly === "false") {
      query += " AND n.is_read = TRUE";
    }

    query += " ORDER BY n.created_at DESC, n.id DESC LIMIT ?";
    params.push(limit);

    const [notifications] = await pool.execute(query, params);

    // Get the total unread notification count
    const [countResult] = await pool.execute(
      `SELECT COUNT(*) AS unreadCount
       FROM notifications
       WHERE user_id = ? AND is_read = FALSE`,
      [req.user.id]
    );

    return res.status(200).json({
      success: true,
      count: notifications.length,
      unreadCount: Number(countResult[0].unreadCount),
      notifications,
    });

  } catch (error) {
    console.error("Get notifications error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve notifications",
    });
  }
}

// MARK ONE NOTIFICATION AS READ
export async function markNotificationRead(req, res) {
  try {
    const notificationId = Number(req.params.id);

    if (
      !Number.isSafeInteger(notificationId) ||
      notificationId <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid notification ID",
      });
    }

    // Verify notification ownership
    const [notifications] = await pool.execute(
      `SELECT id
       FROM notifications
       WHERE id = ? AND user_id = ?
       LIMIT 1`,
      [notificationId, req.user.id]
    );

    if (notifications.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Notification not found",
      });
    }

    await pool.execute(
      `UPDATE notifications
       SET is_read = TRUE,
           read_at = COALESCE(read_at, CURRENT_TIMESTAMP)
       WHERE id = ? AND user_id = ?`,
      [notificationId, req.user.id]
    );

    return res.status(200).json({
      success: true,
      message: "Notification marked as read",
      notificationId,
    });

  } catch (error) {
    console.error("Mark notification read error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to update notification",
    });
  }
}

// MARK ALL NOTIFICATIONS AS READ
export async function markAllNotificationsRead(req, res) {
  try {
    const [result] = await pool.execute(
      `UPDATE notifications
       SET is_read = TRUE,
           read_at = CURRENT_TIMESTAMP
       WHERE user_id = ? AND is_read = FALSE`,
      [req.user.id]
    );

    return res.status(200).json({
      success: true,
      message: "All notifications marked as read",
      updatedCount: result.affectedRows,
    });

  } catch (error) {
    console.error("Mark all notifications read error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to update notifications",
    });
  }
}
