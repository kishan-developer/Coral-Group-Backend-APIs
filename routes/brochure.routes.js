const express = require("express");
const router = express.Router();
const brochureController = require("../controller/brochure.controller");
const { protect, authorize } = require("../middleware/auth.middleware");

// Public routes
router.post("/request", brochureController.submitBrochureRequest);

// All other routes require authentication
router.use(protect);

// @route   GET /api/v1/brochure
// @access  Private (Admin/Manager/Superadmin)
router.get("/", authorize("admin", "manager", "super_admin"), brochureController.getBrochureRequests);

// @route   GET /api/v1/brochure/stats
// @access  Private (Admin/Manager/Superadmin)
router.get("/stats", authorize("admin", "manager", "super_admin"), brochureController.getBrochureStats);

// @route   GET /api/v1/brochure/export
// @access  Private (Admin/Manager/Superadmin)
router.get("/export", authorize("admin", "manager", "super_admin"), brochureController.exportBrochureRequests);

// @route   GET /api/v1/brochure/:id
// @access  Private (Admin/Manager/Superadmin)
router.get("/:id", authorize("admin", "manager", "super_admin"), brochureController.getBrochureRequest);

// @route   PATCH /api/v1/brochure/:id
// @access  Private (Admin/Manager/Superadmin)
router.patch("/:id", authorize("admin", "manager", "super_admin"), brochureController.updateBrochureRequest);

// @route   DELETE /api/v1/brochure/:id
// @access  Private (Admin/Superadmin)
router.delete("/:id", authorize("admin", "super_admin"), brochureController.deleteBrochureRequest);

module.exports = router;
