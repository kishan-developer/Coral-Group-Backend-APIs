const asyncHandler = require("express-async-handler");
const Notification = require("../model/Notification.model");

// @desc    Create a new notification
// @route   POST /api/v1/notifications
// @access  Private (Admin/Manager)
const createNotification = asyncHandler(async (req, res) => {
    const { userId, title, message, type, link, entityId, entityType } = req.body;

    const notification = await Notification.create({
        userId,
        title,
        message,
        type: type || "info",
        link,
        entityId,
        entityType,
    });

    res.status(201).json({
        success: true,
        data: notification
    });
});

// @desc    Get all notifications for a user
// @route   GET /api/v1/notifications
// @access  Private
const getNotifications = asyncHandler(async (req, res) => {
    const { unreadOnly, page = 1, limit = 20 } = req.query;
    
    let filter = { userId: req.user._id };
    
    if (unreadOnly === "true") {
        filter.isRead = false;
    }

    const skip = (page - 1) * limit;

    const notifications = await Notification.find(filter)
        .sort("-createdAt")
        .skip(skip)
        .limit(parseInt(limit));

    const total = await Notification.countDocuments(filter);
    const unreadCount = await Notification.countDocuments({ userId: req.user._id, isRead: false });

    res.status(200).json({
        success: true,
        count: notifications.length,
        total,
        unreadCount,
        page: parseInt(page),
        limit: parseInt(limit),
        data: notifications
    });
});

// @desc    Get single notification
// @route   GET /api/v1/notifications/:id
// @access  Private
const getNotification = asyncHandler(async (req, res) => {
    const notification = await Notification.findById(req.params.id);

    if (!notification) {
        return res.status(404).json({
            success: false,
            message: "Notification not found"
        });
    }

    // Check if user owns this notification or is admin
    if (notification.userId.toString() !== req.user._id.toString() && req.user.role !== "admin" && req.user.role !== "super_admin") {
        return res.status(403).json({
            success: false,
            message: "Not authorized to access this notification"
        });
    }

    res.status(200).json({
        success: true,
        data: notification
    });
});

// @desc    Mark notification as read
// @route   PATCH /api/v1/notifications/:id/read
// @access  Private
const markAsRead = asyncHandler(async (req, res) => {
    const notification = await Notification.findById(req.params.id);

    if (!notification) {
        return res.status(404).json({
            success: false,
            message: "Notification not found"
        });
    }

    // Check if user owns this notification or is admin
    if (notification.userId.toString() !== req.user._id.toString() && req.user.role !== "admin" && req.user.role !== "super_admin") {
        return res.status(403).json({
            success: false,
            message: "Not authorized to update this notification"
        });
    }

    notification.isRead = true;
    await notification.save();

    res.status(200).json({
        success: true,
        data: notification
    });
});

// @desc    Mark all notifications as read
// @route   PATCH /api/v1/notifications/read-all
// @access  Private
const markAllAsRead = asyncHandler(async (req, res) => {
    await Notification.updateMany(
        { userId: req.user._id, isRead: false },
        { isRead: true }
    );

    res.status(200).json({
        success: true,
        message: "All notifications marked as read"
    });
});

// @desc    Delete notification
// @route   DELETE /api/v1/notifications/:id
// @access  Private
const deleteNotification = asyncHandler(async (req, res) => {
    const notification = await Notification.findById(req.params.id);

    if (!notification) {
        return res.status(404).json({
            success: false,
            message: "Notification not found"
        });
    }

    // Check if user owns this notification or is admin
    if (notification.userId.toString() !== req.user._id.toString() && req.user.role !== "admin" && req.user.role !== "super_admin") {
        return res.status(403).json({
            success: false,
            message: "Not authorized to delete this notification"
        });
    }

    await notification.deleteOne();

    res.status(200).json({
        success: true,
        message: "Notification deleted successfully"
    });
});

// @desc    Get unread count
// @route   GET /api/v1/notifications/unread-count
// @access  Private
const getUnreadCount = asyncHandler(async (req, res) => {
    const count = await Notification.countDocuments({
        userId: req.user._id,
        isRead: false
    });

    res.status(200).json({
        success: true,
        count
    });
});

module.exports = {
    createNotification,
    getNotifications,
    getNotification,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    getUnreadCount
};
