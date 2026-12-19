
import { Router } from "express";

import { requireAuth } from "../middleware/authMiddleware.js";

import {
  analyzeIncident,
  getIncidentAnalyses,
} from "../controllers/aiController.js";

const router = Router();

// Protect all AI routes
router.use(requireAuth);

// Retrieve saved AI analysis history
router.get(
  "/incidents/:id/analyses",
  getIncidentAnalyses
);

// Generate a new AI analysis
router.post(
  "/incidents/:id/analyze",
  analyzeIncident
);

export default router;
