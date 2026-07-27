const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        title: {
            type: String,
            required: true,
        },
        message: {
            type: String,
            required: true,
        },
        type: {
            type: String,
            enum: ["info", "success", "warning", "error", "query", "brochure", "user"],
            default: "info",
        },
        link: {
            type: String,
        },
        isRead: {
            type: Boolean,
            default: false,
        },
        entityId: {
            type: mongoose.Schema.Types.ObjectId,
        },
        entityType: {
            type: String,
        },
    },
    { timestamps: true }
);

// Index for efficient queries
notificationSchema.index({ userId: 1, createdAt: -1 });
notificationSchema.index({ isRead: 1, createdAt: -1 });

const Notification = mongoose.model("Notification", notificationSchema);

module.exports = Notification;
