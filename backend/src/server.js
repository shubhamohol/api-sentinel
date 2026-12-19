
import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { rateLimit } from "express-rate-limit";

import { pool } from "./config/db.js";
import authRoutes from "./routes/authRoutes.js";
import apiRoutes from "./routes/apiRoutes.js";
import monitoringRoutes from "./routes/monitoringRoutes.js";
import { startMonitoringJob } from "./jobs/monitoringJob.js";
import incidentRoutes from "./routes/incidentRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";
import aiRoutes from "./routes/aiRoutes.js";

const app = express();
const PORT = Number(process.env.PORT) || 5000;

app.use(helmet());

app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:5173",
    credentials: true,
  })
);

app.use(
  "/api",
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 100,
    standardHeaders: "draft-8",
    legacyHeaders: false,
  })
);

app.use(express.json({ limit: "10kb" }));
app.use(cookieParser());

// Root route
app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "Welcome to API Sentinel Backend",
  });
});

// Backend health check
app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "API Sentinel backend is running",
    timestamp: new Date().toISOString(),
  });
});

// MySQL health check
app.get("/api/health/db", async (req, res) => {
  try {
    const [rows] = await pool.query(
      "SELECT DATABASE() AS databaseName, VERSION() AS mysqlVersion"
    );

    res.status(200).json({
      success: true,
      message: "MySQL connection successful",
      database: rows[0].databaseName,
      version: rows[0].mysqlVersion,
    });
  } catch (error) {
    console.error("Database connection failed:", error.message);

    res.status(503).json({
      success: false,
      message: "Database connection failed",
    });
  }
});

// Authentication routes
app.use("/api/auth", authRoutes);

// API endpoint management routes
app.use("/api/endpoints", apiRoutes);

// Manual API monitoring routes
app.use("/api/monitoring", monitoringRoutes);

app.use("/api/incidents", incidentRoutes);

app.use("/api/notifications", notificationRoutes);

app.use("/api/ai", aiRoutes);

// Unknown route handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found",
  });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error("Server error:", err);

  res.status(500).json({
    success: false,
    message: "Internal server error",
  });
});

app.listen(PORT, () => {
  console.log(`API Sentinel backend running on port ${PORT}`);

  // Start automated API monitoring
  startMonitoringJob();
});
