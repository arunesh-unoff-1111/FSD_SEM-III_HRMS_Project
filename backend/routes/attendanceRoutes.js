const express = require("express");
const router = express.Router();

const {
    checkIn,
    checkOut,
    getTodayAttendance,
    getMyAttendance,
    getAllAttendance,
    markAttendance,
    getMonthlyReport
} = require("../controllers/attendanceController");

const { protect, authorizeRoles } = require("../middleware/authMiddleware");

// Self-service attendance endpoints (support both dashed and assignment-PDF paths)
router.post("/check-in", protect, checkIn);
router.post("/checkin", protect, checkIn);
router.post("/check-out", protect, checkOut);
router.post("/checkout", protect, checkOut);
router.get("/today", protect, getTodayAttendance);
router.get("/my", protect, getMyAttendance);

// Reporting & admin/manager views
router.get("/report", protect, authorizeRoles("admin", "manager"), getMonthlyReport);
router.get("/", protect, authorizeRoles("admin", "manager"), getAllAttendance);
router.post("/", protect, authorizeRoles("admin"), markAttendance);

module.exports = router;
