const Department = require("../models/department");
const Employee = require("../models/employee");
const User = require("../models/user");
const { isValidObjectId, cleanString } = require("../utils/validators");

// @desc    Create a new department
// @route   POST /api/departments
// @access  Private (Admin)
const createDepartment = async (req, res, next) => {
    try {
        const name = cleanString(req.body.name, 100);
        const description = cleanString(req.body.description, 500);
        const head = req.body.head ? String(req.body.head).trim() : null;

        if (!name) {
            return res.status(400).json({ success: false, message: "Department name is required." });
        }

        const existing = await Department.findOne({ name: new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i") });
        if (existing) {
            return res.status(409).json({ success: false, message: "Department with this name already exists." });
        }

        if (head) {
            if (!isValidObjectId(head)) {
                return res.status(400).json({ success: false, message: "Invalid department head ID." });
            }
            const user = await User.findById(head).select("_id role");
            if (!user) {
                return res.status(404).json({ success: false, message: "Selected department head not found." });
            }
            if (user.role === "employee") {
                user.role = "manager";
                await user.save();
            }
        }

        const department = await Department.create({
            name,
            description,
            head: head || null
        });

        const populated = await Department.findById(department._id).populate("head", "name email role");

        res.status(201).json({
            success: true,
            message: "Department created successfully.",
            department: { ...populated.toObject(), employeeCount: 0 }
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get all departments with employee counts
// @route   GET /api/departments
// @access  Private
const getDepartments = async (req, res, next) => {
    try {
        const [departments, counts] = await Promise.all([
            Department.find().populate("head", "name email role").sort({ name: 1 }),
            Employee.aggregate([
                { $match: { department: { $ne: null } } },
                { $group: { _id: "$department", count: { $sum: 1 } } }
            ])
        ]);

        const countMap = new Map(counts.map((c) => [String(c._id), c.count]));

        const enriched = departments.map((dept) => ({
            ...dept.toObject(),
            employeeCount: countMap.get(String(dept._id)) || 0
        }));

        res.status(200).json({
            success: true,
            count: enriched.length,
            departments: enriched
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get single department with assigned employees
// @route   GET /api/departments/:id
// @access  Private (Admin, Manager)
const getDepartmentById = async (req, res, next) => {
    try {
        if (!isValidObjectId(req.params.id)) {
            return res.status(400).json({ success: false, message: "Invalid department ID." });
        }

        const department = await Department.findById(req.params.id)
            .populate("head", "name email role");

        if (!department) {
            return res.status(404).json({ success: false, message: "Department not found." });
        }

        const employees = await Employee.find({ department: department._id })
            .populate("user", "name email role isActive")
            .sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            department: { ...department.toObject(), employeeCount: employees.length },
            employees
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Update department
// @route   PUT /api/departments/:id
// @access  Private (Admin)
const updateDepartment = async (req, res, next) => {
    try {
        if (!isValidObjectId(req.params.id)) {
            return res.status(400).json({ success: false, message: "Invalid department ID." });
        }

        const department = await Department.findById(req.params.id);
        if (!department) {
            return res.status(404).json({ success: false, message: "Department not found." });
        }

        if (req.body.name !== undefined) {
            const name = cleanString(req.body.name, 100);
            if (!name) {
                return res.status(400).json({ success: false, message: "Department name cannot be empty." });
            }
            const duplicate = await Department.findOne({
                name: new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i"),
                _id: { $ne: department._id }
            });
            if (duplicate) {
                return res.status(409).json({ success: false, message: "Department name already exists." });
            }
            department.name = name;
        }

        if (req.body.description !== undefined) {
            department.description = cleanString(req.body.description, 500);
        }

        if (req.body.head !== undefined) {
            if (!req.body.head) {
                department.head = null;
            } else {
                const headId = String(req.body.head).trim();
                if (!isValidObjectId(headId)) {
                    return res.status(400).json({ success: false, message: "Invalid department head ID." });
                }
                const user = await User.findById(headId).select("_id role");
                if (!user) {
                    return res.status(404).json({ success: false, message: "Selected department head not found." });
                }
                if (user.role === "employee") {
                    user.role = "manager";
                    await user.save();
                }
                department.head = headId;
            }
        }

        if (typeof req.body.isActive === "boolean") {
            department.isActive = req.body.isActive;
        }

        await department.save();

        const [populated, employeeCount] = await Promise.all([
            Department.findById(department._id).populate("head", "name email role"),
            Employee.countDocuments({ department: department._id })
        ]);

        res.status(200).json({
            success: true,
            message: "Department updated successfully.",
            department: { ...populated.toObject(), employeeCount }
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Delete department (blocked if employees are still assigned)
// @route   DELETE /api/departments/:id
// @access  Private (Admin)
const deleteDepartment = async (req, res, next) => {
    try {
        if (!isValidObjectId(req.params.id)) {
            return res.status(400).json({ success: false, message: "Invalid department ID." });
        }

        const department = await Department.findById(req.params.id);
        if (!department) {
            return res.status(404).json({ success: false, message: "Department not found." });
        }

        const assignedCount = await Employee.countDocuments({ department: department._id });
        if (assignedCount > 0) {
            return res.status(409).json({
                success: false,
                message: `Cannot delete "${department.name}" because ${assignedCount} employee(s) are still assigned to it. Reassign them first.`
            });
        }

        await department.deleteOne();

        res.status(200).json({
            success: true,
            message: "Department deleted successfully."
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    createDepartment,
    getDepartments,
    getDepartmentById,
    updateDepartment,
    deleteDepartment
};
