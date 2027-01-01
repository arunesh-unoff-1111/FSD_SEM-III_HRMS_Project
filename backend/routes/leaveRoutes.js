const express = require("express");
const router = express.Router();

const {
    applyLeave,
    getLeaveBalance,
    getMyLeaves,
    getLeaves,
    updateLeaveStatus
} = require("../controllers/leaveController");

const { protect, authorizeRoles } = require("../middleware/authMiddleware");

router.get("/balance", protect, getLeaveBalance);
router.get("/my", protect, getMyLeaves);
router.get("/", protect, getLeaves);
router.post("/", protect, applyLeave);
router.put("/:id/status", protect, authorizeRoles("admin", "manager"), updateLeaveStatus);

module.exports = router;
