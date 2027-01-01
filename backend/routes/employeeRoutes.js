const express = require("express");
const router = express.Router();

const {
    createEmployee,
    getMyEmployeeProfile,
    getEmployees,
    getEmployeeById,
    updateEmployee,
    deleteEmployee
} = require("../controllers/employeeController");

const { protect, authorizeRoles } = require("../middleware/authMiddleware");

// Own profile route (must come before /:id)
router.get("/me", protect, getMyEmployeeProfile);

// Employee management routes
router.post("/", protect, authorizeRoles("admin"), createEmployee);
router.get("/", protect, authorizeRoles("admin", "manager"), getEmployees);
router.get("/:id", protect, authorizeRoles("admin", "manager", "employee"), getEmployeeById);
router.put("/:id", protect, authorizeRoles("admin"), updateEmployee);
router.delete("/:id", protect, authorizeRoles("admin"), deleteEmployee);

module.exports = router;
