
import jwt from "jsonwebtoken";
import { pool } from "../config/db.js";
import { AUTH_COOKIE_NAME } from "../utils/auth.js";

export async function requireAuth(req, res, next) {
  try {
    const token = req.cookies?.[AUTH_COOKIE_NAME];

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET,
      {
        issuer: "api-sentinel",
        audience: "api-sentinel-client",
      }
    );

    if (typeof decoded.sub !== "string") {
      return res.status(401).json({
        success: false,
        message: "Invalid authentication token",
      });
    }

    const [users] = await pool.execute(
      `SELECT id, full_name, email, is_active
       FROM users
       WHERE id = ?
       LIMIT 1`,
      [decoded.sub]
    );

    const user = users[0];

    if (!user || !user.is_active) {
      return res.status(401).json({
        success: false,
        message: "User account is unavailable",
      });
    }

    req.user = user;
    next();
  } catch (error) {
    if (
      error instanceof jwt.JsonWebTokenError ||
      error instanceof jwt.TokenExpiredError
    ) {
      return res.status(401).json({
        success: false,
        message: "Invalid or expired authentication token",
      });
    }

    console.error("Authentication error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Authentication could not be verified",
    });
  }
}
