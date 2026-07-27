const express = require("express");
const {
    createNotification,
    getNotifications,
    getNotification,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    getUnreadCount
} = require("../controller/notification.controller");
const { protect, authorize } = require("../middleware/auth.middleware");

const router = express.Router();

// All routes require authentication
router.use(protect);

// @route   POST /api/v1/notifications
// @access  Private (Admin/Manager)
router.post("/", authorize("admin", "manager", "super_admin"), createNotification);

// @route   GET /api/v1/notifications
// @access  Private
router.get("/", getNotifications);

// @route   GET /api/v1/notifications/unread-count
// @access  Private
router.get("/unread-count", getUnreadCount);

// @route   PATCH /api/v1/notifications/read-all
// @access  Private
router.patch("/read-all", markAllAsRead);

// @route   GET /api/v1/notifications/:id
// @access  Private
router.get("/:id", getNotification);

// @route   PATCH /api/v1/notifications/:id/read
// @access  Private
router.patch("/:id/read", markAsRead);

// @route   DELETE /api/v1/notifications/:id
// @access  Private
router.delete("/:id", deleteNotification);

module.exports = router;
