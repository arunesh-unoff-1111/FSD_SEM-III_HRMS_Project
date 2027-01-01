const User = require("../models/user");
const { verifyToken } = require("../utils/jwt");

// Verify JWT token from Authorization header
const protect = async (req, res, next) => {
    try {
        let token;

        if (
            req.headers.authorization &&
            req.headers.authorization.startsWith("Bearer ")
        ) {
            token = req.headers.authorization.split(" ")[1];
        }

        if (!token) {
            return res.status(401).json({
                success: false,
                message: "Not authorized. Please log in first."
            });
        }

        const decoded = verifyToken(token);

        const user = await User.findById(decoded.id).select("-password");

        if (!user || !user.isActive) {
            return res.status(401).json({
                success: false,
                message: "User not found or account is inactive."
            });
        }

        // Invalidate tokens issued before password change
        if (user.passwordChangedAt && decoded.iat) {
            const changedTimestamp = Math.floor(user.passwordChangedAt.getTime() / 1000);
            if (decoded.iat < changedTimestamp) {
                return res.status(401).json({
                    success: false,
                    message: "Password was recently changed. Please log in again."
                });
            }
        }

        req.user = user;
        next();
    } catch (error) {
        if (
            error.name === "MongooseError" ||
            error.name === "MongoNetworkError" ||
            error.name === "MongoServerSelectionError"
        ) {
            return next(error);
        }
        return res.status(401).json({
            success: false,
            message: "Invalid or expired token."
        });
    }
};

// Check user role authorization
const authorizeRoles = (...roles) => {
    return (req, res, next) => {
        if (!req.user || !roles.includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                message: "Access denied. You do not have permission to perform this action."
            });
        }
        next();
    };
};

module.exports = {
    protect,
    authorizeRoles
};
