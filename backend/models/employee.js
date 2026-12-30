
const mongoose = require("mongoose");

const employeeSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            unique: true
        },

        employeeId: {
            type: String,
            required: true,
            unique: true,
            trim: true
        },

        department: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Department",
            default: null
        },

        designation: {
            type: String,
            required: true,
            trim: true
        },

        phone: {
            type: String,
            required: true,
            trim: true
        },

        dateOfJoining: {
            type: Date,
            required: true
        },

        employmentStatus: {
            type: String,
            enum: ["active", "inactive", "on-leave"],
            default: "active"
        },

        address: {
            type: String,
            trim: true,
            default: ""
        }
    },
    {
        timestamps: true
    }
);

const Employee = mongoose.models.Employee || mongoose.model("Employee", employeeSchema);

module.exports = Employee;