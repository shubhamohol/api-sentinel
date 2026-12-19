
import { Router } from "express";

import { requireAuth } from "../middleware/authMiddleware.js";

import {
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
} from "../controllers/notificationController.js";

const router = Router();

// Protect all notification routes
router.use(requireAuth);

// Get notifications with optional filters
router.get("/", getNotifications);

// Mark all notifications as read
router.patch("/read-all", markAllNotificationsRead);

// Mark one notification as read
router.patch("/:id/read", markNotificationRead);

export default router;
