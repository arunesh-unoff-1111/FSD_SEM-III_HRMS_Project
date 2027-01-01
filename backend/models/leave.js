const mongoose = require("mongoose");

const leaveSchema = new mongoose.Schema(
    {
        employee: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Employee",
            required: true
        },

        department: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Department",
            default: null
        },

        leaveType: {
            type: String,
            enum: ["casual", "sick", "earned"],
            required: [true, "Leave type is required."]
        },

        startDate: {
            type: Date,
            required: [true, "Start date is required."]
        },

        endDate: {
            type: Date,
            required: [true, "End date is required."]
        },

        totalDays: {
            type: Number,
            required: true,
            min: 1
        },

        reason: {
            type: String,
            required: [true, "Reason is required."],
            trim: true,
            maxlength: 600
        },

        status: {
            type: String,
            enum: ["pending", "approved", "rejected"],
            default: "pending"
        },

        reviewedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        },

        reviewRemarks: {
            type: String,
            trim: true,
            default: "",
            maxlength: 500
        },

        reviewedAt: {
            type: Date,
            default: null
        }
    },
    {
        timestamps: true
    }
);

leaveSchema.index({ employee: 1, startDate: 1, endDate: 1 });
leaveSchema.index({ department: 1, status: 1 });

const Leave = mongoose.models.Leave || mongoose.model("Leave", leaveSchema);

module.exports = Leave;
