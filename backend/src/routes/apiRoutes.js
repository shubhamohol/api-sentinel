
import { Router } from "express";

import { requireAuth } from "../middleware/authMiddleware.js";

import {
  createEndpoint,
  getEndpoints,
  getEndpointById,
  updateEndpoint,
  deleteEndpoint,
} from "../controllers/apiController.js";

const router = Router();

// Protect all endpoint management routes
router.use(requireAuth);

// Register a new API endpoint
router.post("/", createEndpoint);

// Fetch all active endpoints belonging to the logged-in user
router.get("/", getEndpoints);

// Fetch individual endpoint details
router.get("/:id", getEndpointById);

// Update endpoint configuration
router.patch("/:id", updateEndpoint);

// Deactivate an endpoint
router.delete("/:id", deleteEndpoint);

export default router;
