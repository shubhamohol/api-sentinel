
import { Router } from "express";

import { requireAuth } from "../middleware/authMiddleware.js";

import {
  testEndpoint,
  getEndpointHistory,
} from "../controllers/monitoringController.js";

const router = Router();

// Protect all monitoring routes
router.use(requireAuth);

// Manually test a registered API endpoint
router.post("/endpoints/:id/test", testEndpoint);

// Fetch monitoring history for an endpoint
router.get("/endpoints/:id/history", getEndpointHistory);

export default router;
