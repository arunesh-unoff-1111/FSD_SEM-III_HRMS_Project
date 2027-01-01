const Notification = require("../models/notification");
const User = require("../models/user");

const createNotification = async ({ recipient, title, message, type = "system", link = "/notifications" }) => {
    try {
        if (!recipient || !title || !message) return null;
        return await Notification.create({
            recipient,
            title,
            message,
            type,
            link
        });
    } catch (error) {
        console.warn("[HRMS] Failed to create notification:", error.message);
        return null;
    }
};

const notifyAdmins = async ({ title, message, type = "system", link = "/notifications", excludeUserId = null }) => {
    try {
        const filter = { role: "admin", isActive: true };
        if (excludeUserId) {
            filter._id = { $ne: excludeUserId };
        }
        const admins = await User.find(filter).select("_id");
        if (!admins.length) return [];
        const docs = admins.map((admin) => ({
            recipient: admin._id,
            title,
            message,
            type,
            link
        }));
        return await Notification.insertMany(docs);
    } catch (error) {
        console.warn("[HRMS] Failed to notify admins:", error.message);
        return [];
    }
};

module.exports = {
    createNotification,
    notifyAdmins
};
