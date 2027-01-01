const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const User = require("../models/user");
const Employee = require("../models/employee");
const { signToken } = require("../utils/jwt");
const { cleanString, isValidEmail } = require("../utils/validators");

const formatUser = (user) => ({
    id: user._id,
    _id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    isActive: user.isActive,
    createdAt: user.createdAt
});

// @desc    Check database status & whether initial admin setup is needed
// @route   GET /api/auth/setup-status
// @access  Public
const getSetupStatus = async (req, res, next) => {
    try {
        const dbConnected = mongoose.connection.readyState === 1;
        if (!dbConnected) {
            return res.status(200).json({
                success: true,
                dbConnected: false,
                needsSetup: false
            });
        }
        const adminCount = await User.countDocuments({ role: "admin" });
        res.status(200).json({
            success: true,
            dbConnected: true,
            needsSetup: adminCount === 0
        });
    } catch (error) {
        next(error);
    }
};

// @desc    One-time initial admin account setup (locked once an admin exists)
// @route   POST /api/auth/setup-admin
// @access  Public (only when zero admins exist)
const setupInitialAdmin = async (req, res, next) => {
    try {
        const existingAdmin = await User.findOne({ role: "admin" }).select("_id");
        if (existingAdmin) {
            return res.status(403).json({
                success: false,
                message: "Initial admin setup has already been completed."
            });
        }

        const name = cleanString(req.body.name, 120);
        const email = cleanString(req.body.email, 254).toLowerCase();
        const password = typeof req.body.password === "string" ? req.body.password : "";

        if (!name || !isValidEmail(email) || password.length < 8) {
            return res.status(400).json({
                success: false,
                message: "Please provide a valid name, email, and a password of at least 8 characters."
            });
        }

        const duplicate = await User.findOne({ email }).select("_id");
        if (duplicate) {
            return res.status(409).json({
                success: false,
                message: "A user with this email already exists."
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const admin = await User.create({
            name,
            email,
            password: hashedPassword,
            role: "admin",
            isActive: true
        });

        const token = signToken({ id: admin._id, role: admin.role });

        res.status(201).json({
            success: true,
            message: "Initial admin account created successfully.",
            token,
            user: formatUser(admin)
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Register a new user (public registration strictly creates employee role)
// @route   POST /api/auth/register
// @access  Public
const registerUser = async (req, res, next) => {
    try {
        const name = cleanString(req.body.name, 120);
        const email = cleanString(req.body.email, 254).toLowerCase();
        const password = typeof req.body.password === "string" ? req.body.password : "";

        if (!name || !email || !password) {
            return res.status(400).json({
                success: false,
                message: "Please provide name, email and password."
            });
        }

        if (!isValidEmail(email)) {
            return res.status(400).json({
                success: false,
                message: "Please provide a valid email address."
            });
        }

        if (password.length < 6) {
            return res.status(400).json({
                success: false,
                message: "Password must be at least 6 characters long."
            });
        }

        const existingUser = await User.findOne({ email }).select("_id");
        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "User with this email already exists."
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const user = await User.create({
            name,
            email,
            password: hashedPassword,
            role: "employee"
        });

        const token = signToken({ id: user._id, role: user.role });

        res.status(201).json({
            success: true,
            message: "User registered successfully.",
            token,
            user: formatUser(user)
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
const loginUser = async (req, res, next) => {
    try {
        const email = cleanString(req.body.email, 254).toLowerCase();
        const password = typeof req.body.password === "string" ? req.body.password : "";

        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: "Please provide email and password."
            });
        }

        const user = await User.findOne({ email }).select("+password");

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password."
            });
        }

        if (!user.isActive) {
            return res.status(403).json({
                success: false,
                message: "Your account is inactive. Please contact HR."
            });
        }

        const isPasswordValid = await bcrypt.compare(password, user.password);

        if (!isPasswordValid) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password."
            });
        }

        const token = signToken({ id: user._id, role: user.role });

        const employee = await Employee.findOne({ user: user._id })
            .populate("department", "name");

        res.status(200).json({
            success: true,
            message: "Login successful.",
            token,
            user: formatUser(user),
            employee: employee || null
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Logout user
// @route   POST /api/auth/logout
// @access  Private
const logoutUser = async (req, res) => {
    res.status(200).json({
        success: true,
        message: "Logged out successfully."
    });
};

// @desc    Get current user profile + linked employee record
// @route   GET /api/auth/me
// @access  Private
const getMe = async (req, res, next) => {
    try {
        const employee = await Employee.findOne({ user: req.user._id })
            .populate("department", "name description");

        res.status(200).json({
            success: true,
            message: "User profile fetched successfully.",
            user: formatUser(req.user),
            employee: employee || null
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Update own profile info
// @route   PUT /api/auth/profile
// @access  Private
const updateProfile = async (req, res, next) => {
    try {
        const name = cleanString(req.body.name, 120);
        const phone = cleanString(req.body.phone, 25);
        const address = cleanString(req.body.address, 400);

        const user = await User.findById(req.user._id);
        if (!user) {
            return res.status(404).json({ success: false, message: "User not found." });
        }

        if (name) {
            user.name = name;
            await user.save();
        }

        let employee = await Employee.findOne({ user: user._id });
        if (employee) {
            if (req.body.phone !== undefined) employee.phone = phone || employee.phone;
            if (req.body.address !== undefined) employee.address = address;
            await employee.save();
            employee = await Employee.findById(employee._id).populate("department", "name description");
        }

        res.status(200).json({
            success: true,
            message: "Profile updated successfully.",
            user: formatUser(user),
            employee: employee || null
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Change password for signed-in user
// @route   PUT /api/auth/change-password
// @access  Private
const changePassword = async (req, res, next) => {
    try {
        const currentPassword = typeof req.body.currentPassword === "string" ? req.body.currentPassword : "";
        const newPassword = typeof req.body.newPassword === "string" ? req.body.newPassword : "";

        if (!currentPassword || !newPassword) {
            return res.status(400).json({
                success: false,
                message: "Current password and new password are required."
            });
        }

        if (newPassword.length < 6) {
            return res.status(400).json({
                success: false,
                message: "New password must be at least 6 characters long."
            });
        }

        const user = await User.findById(req.user._id).select("+password");
        if (!user) {
            return res.status(404).json({ success: false, message: "User not found." });
        }

        const isMatch = await bcrypt.compare(currentPassword, user.password);
        if (!isMatch) {
            return res.status(401).json({
                success: false,
                message: "Current password is incorrect."
            });
        }

        user.password = await bcrypt.hash(newPassword, 10);
        user.passwordChangedAt = new Date();
        await user.save();

        const token = signToken({ id: user._id, role: user.role });

        res.status(200).json({
            success: true,
            message: "Password updated successfully.",
            token
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Request password reset token (demo-safe: returns token notice only when SMTP not configured)
// @route   POST /api/auth/forgot-password
// @access  Public
const forgotPassword = async (req, res, next) => {
    try {
        const email = cleanString(req.body.email, 254).toLowerCase();
        if (!isValidEmail(email)) {
            return res.status(400).json({
                success: false,
                message: "Please provide a valid email address."
            });
        }

        const user = await User.findOne({ email });
        if (!user) {
            return res.status(200).json({
                success: true,
                message: "If an account with that email exists, reset instructions have been issued."
            });
        }

        const rawToken = crypto.randomBytes(20).toString("hex");
        const hashedToken = crypto.createHash("sha256").update(rawToken).digest("hex");

        user.resetPasswordToken = hashedToken;
        user.resetPasswordExpires = new Date(Date.now() + 15 * 60 * 1000);
        await user.save();

        const response = {
            success: true,
            message: "If an account with that email exists, reset instructions have been issued."
        };

        // Never expose reset tokens in production deployments
        if (process.env.NODE_ENV !== "production" && !process.env.SMTP_HOST) {
            response.devResetToken = rawToken;
        }

        res.status(200).json(response);
    } catch (error) {
        next(error);
    }
};

// @desc    Reset password with valid token
// @route   POST /api/auth/reset-password
// @access  Public
const resetPassword = async (req, res, next) => {
    try {
        const token = cleanString(req.body.token, 128);
        const newPassword = typeof req.body.newPassword === "string" ? req.body.newPassword : "";

        if (!token || newPassword.length < 6) {
            return res.status(400).json({
                success: false,
                message: "Valid reset token and a new password (min 6 characters) are required."
            });
        }

        const hashedToken = crypto.createHash("sha256").update(token).digest("hex");
        const user = await User.findOne({
            resetPasswordToken: hashedToken,
            resetPasswordExpires: { $gt: new Date() }
        }).select("+password +resetPasswordToken +resetPasswordExpires");

        if (!user) {
            return res.status(400).json({
                success: false,
                message: "Reset token is invalid or has expired."
            });
        }

        user.password = await bcrypt.hash(newPassword, 10);
        user.passwordChangedAt = new Date();
        user.resetPasswordToken = null;
        user.resetPasswordExpires = null;
        await user.save();

        res.status(200).json({
            success: true,
            message: "Password has been reset successfully. You can now log in."
        });
    } catch (error) {
        next(error);
    }
};

// @desc    List users eligible to be department managers (admin only)
// @route   GET /api/auth/users
// @access  Private (Admin)
const listUsers = async (req, res, next) => {
    try {
        const roleFilter = req.query.role;
        const filter = {};
        if (["admin", "manager", "employee"].includes(roleFilter)) {
            filter.role = roleFilter;
        }
        const users = await User.find(filter)
            .select("name email role isActive createdAt")
            .sort({ name: 1 });

        res.status(200).json({
            success: true,
            count: users.length,
            users
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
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
};
