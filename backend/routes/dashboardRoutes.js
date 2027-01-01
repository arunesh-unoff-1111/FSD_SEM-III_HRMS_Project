const express = require("express");
const router = express.Router();

const {
    getAdminDashboard,
    getManagerDashboard,
    getEmployeeDashboard,
    getReportsData
} = require("../controllers/dashboardController");

const { protect, authorizeRoles } = require("../middleware/authMiddleware");

router.get("/admin", protect, authorizeRoles("admin"), getAdminDashboard);
router.get("/manager", protect, authorizeRoles("manager", "admin"), getManagerDashboard);
router.get("/employee", protect, getEmployeeDashboard);
router.get("/reports", protect, authorizeRoles("admin", "manager"), getReportsData);

module.exports = router;
