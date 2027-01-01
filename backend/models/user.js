const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: [true, "Name is required."],
            trim: true,
            maxlength: 120
        },

        email: {
            type: String,
            required: [true, "Email is required."],
            unique: true,
            lowercase: true,
            trim: true,
            maxlength: 254
        },

        password: {
            type: String,
            required: [true, "Password is required."],
            minlength: 6,
            select: false
        },

        role: {
            type: String,
            enum: ["admin", "manager", "employee"],
            default: "employee"
        },

        isActive: {
            type: Boolean,
            default: true
        },

        passwordChangedAt: {
            type: Date,
            default: null
        },

        resetPasswordToken: {
            type: String,
            select: false,
            default: null
        },

        resetPasswordExpires: {
            type: Date,
            select: false,
            default: null
        }
    },
    {
        timestamps: true
    }
);

const User = mongoose.models.User || mongoose.model("User", userSchema);

module.exports = User;