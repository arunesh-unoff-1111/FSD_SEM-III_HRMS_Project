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
            required: [true, "Employee ID is required."],
            unique: true,
            trim: true,
            uppercase: true,
            maxlength: 30
        },

        department: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Department",
            default: null
        },

        designation: {
            type: String,
            required: [true, "Designation is required."],
            trim: true,
            maxlength: 120
        },

        phone: {
            type: String,
            required: [true, "Phone number is required."],
            trim: true,
            maxlength: 25
        },

        dateOfJoining: {
            type: Date,
            required: [true, "Date of joining is required."]
        },

        employmentStatus: {
            type: String,
            enum: ["active", "inactive", "on-leave"],
            default: "active"
        },

        address: {
            type: String,
            trim: true,
            default: "",
            maxlength: 400
        },

        profileImage: {
            type: String,
            trim: true,
            default: ""
        },

        baseSalary: {
            type: Number,
            default: 0,
            min: 0
        },

        leaveBalance: {
            casual: { type: Number, default: 12, min: 0 },
            sick: { type: Number, default: 10, min: 0 },
            earned: { type: Number, default: 15, min: 0 }
        }
    },
    {
        timestamps: true
    }
);

employeeSchema.index({ department: 1, employmentStatus: 1 });

const Employee = mongoose.models.Employee || mongoose.model("Employee", employeeSchema);

module.exports = Employee;