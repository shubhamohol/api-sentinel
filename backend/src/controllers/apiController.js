
import { z } from "zod";
import { pool } from "../config/db.js";

const endpointSchema = z.object({
  name: z.string().trim().min(2).max(120),

  url: z.string().trim().url().max(2048).refine((value) => {
    try {
      const parsed = new URL(value);

      return (
        ["http:", "https:"].includes(parsed.protocol) &&
        !parsed.username &&
        !parsed.password
      );
    } catch {
      return false;
    }
  }, "Only valid HTTP or HTTPS URLs are allowed"),

  method: z.enum([
    "GET", "POST", "PUT", "PATCH",
    "DELETE", "HEAD", "OPTIONS"
  ]).default("GET"),

  expected_status_code: z.number().int().min(100).max(599).default(200),

  timeout_ms: z.number().int().min(1000).max(120000).default(10000),

  slow_threshold_ms: z.number().int().min(100).max(120000).default(2000),

  interval_seconds: z.number().int().min(30).max(86400).default(300),
});

const updateSchema = endpointSchema.partial().refine(
  (data) => Object.keys(data).length > 0,
  "Provide at least one field to update"
);

function getValidId(value) {
  const id = Number(value);

  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

// GET ALL ENDPOINTS
export async function getEndpoints(req, res) {
  try {
    const [endpoints] = await pool.execute(
      `SELECT *
       FROM monitored_apis
       WHERE user_id = ? AND is_active = TRUE
       ORDER BY created_at DESC`,
      [req.user.id]
    );

    return res.status(200).json({
      success: true,
      count: endpoints.length,
      endpoints,
    });
  } catch (error) {
    console.error("Get endpoints error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch endpoints",
    });
  }
}

// ADD NEW ENDPOINT
export async function createEndpoint(req, res) {
  try {
    const validation = endpointSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid endpoint details",
        errors: validation.error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        })),
      });
    }

    const data = validation.data;

    const [result] = await pool.execute(
      `INSERT INTO monitored_apis
       (
         user_id, name, url, method,
         expected_status_code, timeout_ms,
         slow_threshold_ms, interval_seconds
       )
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        req.user.id,
        data.name,
        data.url,
        data.method,
        data.expected_status_code,
        data.timeout_ms,
        data.slow_threshold_ms,
        data.interval_seconds,
      ]
    );

    const [rows] = await pool.execute(
      `SELECT * FROM monitored_apis
       WHERE id = ? AND user_id = ?`,
      [result.insertId, req.user.id]
    );

    return res.status(201).json({
      success: true,
      message: "API endpoint registered successfully",
      endpoint: rows[0],
    });
  } catch (error) {
    console.error("Create endpoint error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to register API endpoint",
    });
  }
}

// GET SINGLE ENDPOINT
export async function getEndpointById(req, res) {
  try {
    const id = getValidId(req.params.id);

    if (!id) {
      return res.status(400).json({
        success: false,
        message: "Invalid endpoint ID",
      });
    }

    const [rows] = await pool.execute(
      `SELECT * FROM monitored_apis
       WHERE id = ? AND user_id = ? AND is_active = TRUE`,
      [id, req.user.id]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Endpoint not found",
      });
    }

    return res.status(200).json({
      success: true,
      endpoint: rows[0],
    });
  } catch (error) {
    console.error("Get endpoint error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch endpoint",
    });
  }
}

// UPDATE ENDPOINT
export async function updateEndpoint(req, res) {
  try {
    const id = getValidId(req.params.id);

    if (!id) {
      return res.status(400).json({
        success: false,
        message: "Invalid endpoint ID",
      });
    }

    const validation = updateSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid update details",
        errors: validation.error.issues,
      });
    }

    const data = validation.data;
    const fields = Object.keys(data);

    const setClause = fields
      .map((field) => `${field} = ?`)
      .join(", ");

    const values = fields.map((field) => data[field]);

    const [result] = await pool.execute(
      `UPDATE monitored_apis
       SET ${setClause}
       WHERE id = ? AND user_id = ? AND is_active = TRUE`,
      [...values, id, req.user.id]
    );

    const [rows] = await pool.execute(
      `SELECT * FROM monitored_apis
       WHERE id = ? AND user_id = ? AND is_active = TRUE`,
      [id, req.user.id]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Endpoint not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Endpoint updated successfully",
      endpoint: rows[0],
    });
  } catch (error) {
    console.error("Update endpoint error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to update endpoint",
    });
  }
}

// DEACTIVATE ENDPOINT
export async function deleteEndpoint(req, res) {
  try {
    const id = getValidId(req.params.id);

    if (!id) {
      return res.status(400).json({
        success: false,
        message: "Invalid endpoint ID",
      });
    }

    const [result] = await pool.execute(
      `UPDATE monitored_apis
       SET is_active = FALSE
       WHERE id = ? AND user_id = ? AND is_active = TRUE`,
      [id, req.user.id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "Endpoint not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Endpoint deactivated successfully",
    });
  } catch (error) {
    console.error("Deactivate endpoint error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to deactivate endpoint",
    });
  }
}
