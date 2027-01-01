const mongoose = require("mongoose");

const payrollSchema = new mongoose.Schema(
    {
        employee: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Employee",
            required: true
        },

        month: {
            type: Number,
            required: true,
            min: 1,
            max: 12
        },

        year: {
            type: Number,
            required: true,
            min: 2000,
            max: 2100
        },

        basicSalary: {
            type: Number,
            required: true,
            min: 0
        },

        allowances: {
            type: Number,
            default: 0,
            min: 0
        },

        bonuses: {
            type: Number,
            default: 0,
            min: 0
        },

        deductions: {
            type: Number,
            default: 0,
            min: 0
        },

        tax: {
            type: Number,
            default: 0,
            min: 0
        },

        netSalary: {
            type: Number,
            required: true
        },

        status: {
            type: String,
            enum: ["draft", "processed", "paid"],
            default: "draft"
        },

        paymentDate: {
            type: Date,
            default: null
        },

        notes: {
            type: String,
            trim: true,
            default: "",
            maxlength: 400
        },

        generatedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        }
    },
    {
        timestamps: true
    }
);

payrollSchema.index({ employee: 1, month: 1, year: 1 }, { unique: true });

// Keep Net Salary formula consistent on every save
payrollSchema.pre("validate", function () {
    const basic = Number(this.basicSalary) || 0;
    const allowances = Number(this.allowances) || 0;
    const bonuses = Number(this.bonuses) || 0;
    const deductions = Number(this.deductions) || 0;
    const tax = Number(this.tax) || 0;
    this.netSalary = Math.round((basic + allowances + bonuses - deductions - tax) * 100) / 100;
});

const Payroll = mongoose.models.Payroll || mongoose.model("Payroll", payrollSchema);

module.exports = Payroll;
