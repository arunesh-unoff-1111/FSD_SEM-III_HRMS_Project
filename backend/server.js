require("dotenv").config();

const path = require("path");
const fs = require("fs");
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");

const connectDB = require("./config/db");
const { notFound, errorHandler } = require("./middleware/errorMiddleware");

const authRoutes = require("./routes/authRoutes");
const employeeRoutes = require("./routes/employeeRoutes");
const departmentRoutes = require("./routes/departmentRoutes");
const attendanceRoutes = require("./routes/attendanceRoutes");
const leaveRoutes = require("./routes/leaveRoutes");
const payrollRoutes = require("./routes/payrollRoutes");
const notificationRoutes = require("./routes/notificationRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");

const app = express();

// Security headers (CSP disabled for Vite + Recharts compatibility)
app.use(helmet({
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false
}));

// Restricted CORS allowlist (never wildcard on authenticated routes)
const configuredOrigins = (process.env.CLIENT_URL || "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

const defaultDevOrigins = [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "http://localhost:5173",
    "http://127.0.0.1:5173"
];

app.use(cors({
    origin: (origin, callback) => {
        // Allow same-origin / server-to-server requests with no Origin header
        if (!origin) return callback(null, true);
        if (configuredOrigins.includes(origin) || defaultDevOrigins.includes(origin)) {
            return callback(null, true);
        }
        try {
            const parsed = new URL(origin);
            if (parsed.hostname.endsWith(".run.app") || parsed.hostname.endsWith(".vercel.app")) {
                return callback(null, true);
            }
        } catch {
            return callback(null, false);
        }
        return callback(new Error("Origin not allowed by CORS policy"));
    },
    credentials: true
}));

app.use(express.json({ limit: "1mb" }));

// Health check route
app.get("/api/health", (req, res) => {
    const mongoose = require("mongoose");
    res.status(200).json({
        success: true,
        message: "HRMS API Server is running",
        databaseConnected: mongoose.connection.readyState === 1,
        timestamp: new Date().toISOString()
    });
});

// REST API routes
app.use("/api/auth", authRoutes);
app.use("/api/employees", employeeRoutes);
app.use("/api/departments", departmentRoutes);
app.use("/api/attendance", attendanceRoutes);
app.use("/api/leaves", leaveRoutes);
app.use("/api/payroll", payrollRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/dashboard", dashboardRoutes);

// Serve built React frontend when available (single-process hosting)
const frontendDist = path.resolve(__dirname, "..", "frontend", "dist");
if (fs.existsSync(frontendDist)) {
    app.use(express.static(frontendDist));
    app.get("/{*splat}", (req, res, next) => {
        if (req.originalUrl.startsWith("/api/")) return next();
        res.sendFile(path.join(frontendDist, "index.html"));
    });
} else {
    app.get("/", (req, res) => {
        res.status(200).json({
            success: true,
            message: "HRMS Backend Server is running!"
        });
    });
}

// 404 & centralized error handlers
app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 3000;

const startServer = async () => {
    try {
        await connectDB();

        app.listen(PORT, "0.0.0.0", () => {
            console.log(`Server running on http://0.0.0.0:${PORT}`);
        });
    } catch (error) {
        console.error("Server startup failed:", error.message);
        process.exit(1);
    }
};

startServer();
