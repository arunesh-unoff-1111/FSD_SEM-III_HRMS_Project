const mongoose = require("mongoose");

const departmentSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: [true, "Department name is required."],
            unique: true,
            trim: true,
            maxlength: 100
        },

        description: {
            type: String,
            trim: true,
            default: "",
            maxlength: 500
        },

        head: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        },

        isActive: {
            type: Boolean,
            default: true
        }
    },
    {
        timestamps: true
    }
);

const Department = mongoose.models.Department || mongoose.model("Department", departmentSchema);

module.exports = Department;
