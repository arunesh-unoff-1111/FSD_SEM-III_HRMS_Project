const express = require("express");
const router = express.Router();

const {
    getSetupStatus,
    setupInitialAdmin,
    registerUser,
    loginUser,
    logoutUser,
    getMe,
    updateProfile,
    changePassword,
    forgotPassword,
    resetPassword,
    listUsers
} = require("../controllers/authController");

const { protect, authorizeRoles } = require("../middleware/authMiddleware");

// First-run status & one-time admin setup
router.get("/setup-status", getSetupStatus);
router.post("/setup-admin", setupInitialAdmin);

// Public authentication routes
router.post("/register", registerUser);
router.post("/login", loginUser);
router.post("/forgot-password", forgotPassword);
router.post("/reset-password", resetPassword);

// Protected routes
router.post("/logout", protect, logoutUser);
router.get("/me", protect, getMe);
router.put("/profile", protect, updateProfile);
router.put("/change-password", protect, changePassword);

// Admin user listing (for assigning department heads)
router.get("/users", protect, authorizeRoles("admin"), listUsers);

module.exports = router;
