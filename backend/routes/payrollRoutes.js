const express = require("express");
const router = express.Router();

const {
    createPayroll,
    getMyPayroll,
    getPayrolls,
    getPayrollById,
    updatePayroll,
    deletePayroll
} = require("../controllers/payrollController");

const { protect, authorizeRoles } = require("../middleware/authMiddleware");

router.get("/my", protect, getMyPayroll);
router.get("/", protect, getPayrolls);
router.get("/:id", protect, getPayrollById);
router.post("/", protect, authorizeRoles("admin"), createPayroll);
router.put("/:id", protect, authorizeRoles("admin"), updatePayroll);
router.delete("/:id", protect, authorizeRoles("admin"), deletePayroll);

module.exports = router;
