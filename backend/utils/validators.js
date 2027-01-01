const mongoose = require("mongoose");

const isValidObjectId = (id) => {
    return typeof id === "string" && mongoose.Types.ObjectId.isValid(id) && String(new mongoose.Types.ObjectId(id)) === id;
};

const cleanString = (value, maxLength = 500) => {
    if (typeof value !== "string") return "";
    return value.trim().slice(0, maxLength);
};

const isValidEmail = (email) => {
    if (typeof email !== "string") return false;
    const normalized = email.trim().toLowerCase();
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized) && normalized.length <= 254;
};

const isSafeImageUrl = (url) => {
    if (!url) return true;
    if (typeof url !== "string") return false;
    const trimmed = url.trim();
    if (!trimmed) return true;
    try {
        const parsed = new URL(trimmed);
        return parsed.protocol === "http:" || parsed.protocol === "https:";
    } catch {
        return false;
    }
};

const toFiniteNumber = (value, fallback = 0) => {
    const num = Number(value);
    return Number.isFinite(num) ? num : fallback;
};

const escapeRegex = (text) => {
    if (typeof text !== "string") return "";
    return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};

const formatDateKey = (date = new Date()) => {
    const d = new Date(date);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
};

const parseValidDate = (value) => {
    if (!value) return null;
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? null : d;
};

module.exports = {
    isValidObjectId,
    cleanString,
    isValidEmail,
    isSafeImageUrl,
    toFiniteNumber,
    escapeRegex,
    formatDateKey,
    parseValidDate
};
