const mongoose = require("mongoose");

mongoose.set("bufferCommands", false);

const connectDB = async () => {
    const mongoUri = process.env.MONGO_URI;

    if (!mongoUri) {
        console.warn("[AI Studio] MONGO_URI not set — MongoDB not connected; some features may not work.");
        return;
    }

    try {
        const connection = await mongoose.connect(mongoUri, {
            serverSelectionTimeoutMS: 2000
        });

        console.log(
            `MongoDB Connected: ${connection.connection.host}`
        );

    } catch (error) {
        console.warn("[AI Studio] MongoDB not connected — some features may not work:", error.message);
    }
};

module.exports = connectDB;

