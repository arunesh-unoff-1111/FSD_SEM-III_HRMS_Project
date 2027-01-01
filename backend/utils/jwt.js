const crypto = require("crypto");
const jwt = require("jsonwebtoken");

// Use configured JWT_SECRET when set, or an ephemeral per-process secret for local boot
const EPHEMERAL_SECRET = crypto.randomBytes(32).toString("hex");
let warnedMissingSecret = false;

const getJwtSecret = () => {
    if (process.env.JWT_SECRET && process.env.JWT_SECRET.trim().length > 0) {
        return process.env.JWT_SECRET.trim();
    }
    if (!warnedMissingSecret) {
        console.warn("[HRMS] JWT_SECRET is not set — using an ephemeral in-memory signing secret for this process.");
        warnedMissingSecret = true;
    }
    return EPHEMERAL_SECRET;
};

const signToken = (payload, expiresIn = "1d") => {
    return jwt.sign(payload, getJwtSecret(), { expiresIn });
};

const verifyToken = (token) => {
    return jwt.verify(token, getJwtSecret());
};

module.exports = {
    getJwtSecret,
    signToken,
    verifyToken
};
