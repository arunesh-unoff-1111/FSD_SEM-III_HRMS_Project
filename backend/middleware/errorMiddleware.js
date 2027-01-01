const notFound = (req, res, next) => {
    if (req.originalUrl.startsWith("/api/")) {
        return res.status(404).json({
            success: false,
            message: `API endpoint not found: ${req.method} ${req.originalUrl}`
        });
    }
    next();
};

const errorHandler = (err, req, res, _next) => {
    // Database offline / connection unavailable
    if (
        err.name === "MongooseError" ||
        err.name === "MongoNetworkError" ||
        err.name === "MongoServerSelectionError" ||
        (err.message && (
            err.message.includes("buffering timed out") ||
            err.message.includes("before initial connection is complete")
        ))
    ) {
        return res.status(503).json({
            success: false,
            code: "DB_OFFLINE",
            message: "Database connection unavailable. Please configure MONGO_URI and ensure MongoDB Atlas is reachable."
        });
    }

    // Invalid MongoDB ObjectId
    if (err.name === "CastError") {
        return res.status(400).json({
            success: false,
            message: "Invalid identifier format provided."
        });
    }

    // Mongoose duplicate key error
    if (err.code === 11000) {
        const fields = Object.keys(err.keyPattern || {});
        const fieldName = fields[0] || "record";
        return res.status(409).json({
            success: false,
            message: `A record with that ${fieldName} already exists.`
        });
    }

    // Mongoose validation error
    if (err.name === "ValidationError") {
        const messages = Object.values(err.errors || {}).map((e) => e.message);
        return res.status(400).json({
            success: false,
            message: messages.join(" ") || "Validation failed."
        });
    }

    // JWT errors
    if (err.name === "JsonWebTokenError" || err.name === "TokenExpiredError") {
        return res.status(401).json({
            success: false,
            message: "Invalid or expired authentication token."
        });
    }

    const statusCode = res.statusCode && res.statusCode >= 400 ? res.statusCode : 500;
    res.status(statusCode).json({
        success: false,
        message: statusCode === 500 ? "An unexpected server error occurred." : err.message
    });
};

module.exports = {
    notFound,
    errorHandler
};
