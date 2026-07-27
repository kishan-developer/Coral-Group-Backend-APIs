const express = require("express");
const { getAnalytics } = require("../controller/analytics.controller");
const { protect, authorize } = require("../middleware/auth.middleware");

const router = express.Router();

// All analytics routes require authentication
router.use(protect);

// @route   GET /api/v1/analytics
// @access  Private (Admin/Manager/Superadmin)
router.get("/", authorize("admin", "manager", "super_admin"), getAnalytics);

module.exports = router;
