
import { Router } from "express";

import { requireAuth } from "../middleware/authMiddleware.js";

import {
  getIncidents,
  getIncidentById,
  updateIncidentStatus,
} from "../controllers/incidentController.js";

const router = Router();

// Protect all incident routes
router.use(requireAuth);

// Get all incidents with optional filters
router.get("/", getIncidents);

// Get individual incident details
router.get("/:id", getIncidentById);

// Update incident status
router.patch("/:id/status", updateIncidentStatus);

export default router;
