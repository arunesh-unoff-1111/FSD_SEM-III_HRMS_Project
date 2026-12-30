
const express = require("express");

const router = express.Router();

const {
    createEmployee,
    getEmployees,
    getEmployeeById,
    updateEmployee,
    deleteEmployee
} = require("../controllers/employeeController");

const { protect, authorizeRoles } = require("../middleware/authMiddleware");

// Only Admin and HR can manage employees
router.post(
    "/",
    protect,
    authorizeRoles("admin"),
    createEmployee
);

router.get(
    "/",
    protect,
    authorizeRoles("admin", "manager"),
    getEmployees
);

router.get(
    "/:id",
    protect,
    authorizeRoles("admin", "manager"),
    getEmployeeById
);

router.put(
    "/:id",
    protect,
    authorizeRoles("admin"),
    updateEmployee
);

router.delete(
    "/:id",
    protect,
    authorizeRoles("admin"),
    deleteEmployee
);

module.exports = router;
