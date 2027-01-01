const mongoose = require("mongoose");

const attendanceSchema = new mongoose.Schema(
    {
        employee: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Employee",
            required: true
        },

        date: {
            type: String, // YYYY-MM-DD for exact daily uniqueness
            required: true,
            match: /^\d{4}-\d{2}-\d{2}$/
        },

        checkIn: {
            type: Date,
            default: null
        },

        checkOut: {
            type: Date,
            default: null
        },

        workingHours: {
            type: Number,
            default: 0,
            min: 0
        },

        status: {
            type: String,
            enum: ["present", "absent", "late", "half-day", "on-leave"],
            default: "present"
        },

        notes: {
            type: String,
            trim: true,
            default: "",
            maxlength: 300
        }
    },
    {
        timestamps: true
    }
);

attendanceSchema.index({ employee: 1, date: 1 }, { unique: true });
attendanceSchema.index({ date: 1, status: 1 });

const Attendance = mongoose.models.Attendance || mongoose.model("Attendance", attendanceSchema);

module.exports = Attendance;
