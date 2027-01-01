const Payroll = require("../models/payroll");
const Employee = require("../models/employee");
const { createNotification } = require("../utils/notificationHelper");
const { isValidObjectId, cleanString, toFiniteNumber, parseValidDate } = require("../utils/validators");

// @desc    Create payroll record (Admin only)
// @route   POST /api/payroll
// @access  Private (Admin)
const createPayroll = async (req, res, next) => {
    try {
        const employeeId = req.body.employee ? String(req.body.employee).trim() : "";
        const month = parseInt(req.body.month, 10);
        const year = parseInt(req.body.year, 10);
        const basicSalary = Math.max(0, toFiniteNumber(req.body.basicSalary, -1));
        const allowances = Math.max(0, toFiniteNumber(req.body.allowances, 0));
        const bonuses = Math.max(0, toFiniteNumber(req.body.bonuses, 0));
        const deductions = Math.max(0, toFiniteNumber(req.body.deductions, 0));
        const tax = Math.max(0, toFiniteNumber(req.body.tax, 0));
        const status = ["draft", "processed", "paid"].includes(req.body.status) ? req.body.status : "draft";
        const notes = cleanString(req.body.notes, 400);
        const paymentDate = status === "paid" ? (parseValidDate(req.body.paymentDate) || new Date()) : parseValidDate(req.body.paymentDate);

        if (!isValidObjectId(employeeId) || !(month >= 1 && month <= 12) || !(year >= 2000 && year <= 2100) || basicSalary < 0) {
            return res.status(400).json({
                success: false,
                message: "Please provide valid employee, month (1-12), year, and basic salary."
            });
        }

        const employee = await Employee.findById(employeeId).populate("user", "_id name email");
        if (!employee) {
            return res.status(404).json({ success: false, message: "Employee not found." });
        }

        const existing = await Payroll.findOne({ employee: employeeId, month, year }).select("_id");
        if (existing) {
            return res.status(409).json({
                success: false,
                message: `Payroll record already exists for ${month}/${year}.`
            });
        }

        const netSalary = Math.round((basicSalary + allowances + bonuses - deductions - tax) * 100) / 100;

        const record = await Payroll.create({
            employee: employeeId,
            month,
            year,
            basicSalary,
            allowances,
            bonuses,
            deductions,
            tax,
            netSalary,
            status,
            paymentDate,
            notes,
            generatedBy: req.user._id
        });

        if (employee.user?._id && status !== "draft") {
            await createNotification({
                recipient: employee.user._id,
                title: "Payroll Generated",
                message: `Your salary slip for ${month}/${year} (${status}) is ready.`,
                type: "payroll",
                link: "/payroll"
            });
        }

        const populated = await Payroll.findById(record._id)
            .populate({
                path: "employee",
                select: "employeeId designation department user",
                populate: [
                    { path: "user", select: "name email" },
                    { path: "department", select: "name" }
                ]
            })
            .populate("generatedBy", "name email");

        res.status(201).json({
            success: true,
            message: "Payroll record created successfully.",
            payroll: populated
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get current user's payroll records
// @route   GET /api/payroll/my
// @access  Private
const getMyPayroll = async (req, res, next) => {
    try {
        const employee = await Employee.findOne({ user: req.user._id });
        if (!employee) {
            return res.status(200).json({ success: true, count: 0, payrolls: [] });
        }

        const payrolls = await Payroll.find({ employee: employee._id })
            .populate({
                path: "employee",
                select: "employeeId designation department dateOfJoining user",
                populate: [
                    { path: "user", select: "name email" },
                    { path: "department", select: "name" }
                ]
            })
            .sort({ year: -1, month: -1 });

        res.status(200).json({
            success: true,
            count: payrolls.length,
            payrolls
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get payroll records (Admin all, Employee/Manager own only)
// @route   GET /api/payroll
// @access  Private
const getPayrolls = async (req, res, next) => {
    try {
        const filter = {};
        const month = parseInt(req.query.month, 10);
        const year = parseInt(req.query.year, 10);

        if (month >= 1 && month <= 12) filter.month = month;
        if (year >= 2000 && year <= 2100) filter.year = year;
        if (["draft", "processed", "paid"].includes(req.query.status)) {
            filter.status = req.query.status;
        }

        if (req.user.role !== "admin") {
            const employee = await Employee.findOne({ user: req.user._id }).select("_id");
            if (!employee) return res.status(200).json({ success: true, count: 0, payrolls: [], summary: { totalNet: 0, totalGross: 0 } });
            filter.employee = employee._id;
        } else if (req.query.employee && isValidObjectId(String(req.query.employee))) {
            filter.employee = req.query.employee;
        }

        const payrolls = await Payroll.find(filter)
            .populate({
                path: "employee",
                select: "employeeId designation department dateOfJoining user",
                populate: [
                    { path: "user", select: "name email" },
                    { path: "department", select: "name" }
                ]
            })
            .populate("generatedBy", "name email")
            .sort({ year: -1, month: -1, createdAt: -1 });

        const summary = payrolls.reduce(
            (acc, item) => {
                acc.totalNet += item.netSalary || 0;
                acc.totalGross += (item.basicSalary || 0) + (item.allowances || 0) + (item.bonuses || 0);
                acc.totalDeductions += (item.deductions || 0) + (item.tax || 0);
                return acc;
            },
            { totalNet: 0, totalGross: 0, totalDeductions: 0 }
        );

        res.status(200).json({
            success: true,
            count: payrolls.length,
            summary,
            payrolls
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get single payroll / salary slip (Admin or owner)
// @route   GET /api/payroll/:id
// @access  Private
const getPayrollById = async (req, res, next) => {
    try {
        if (!isValidObjectId(req.params.id)) {
            return res.status(400).json({ success: false, message: "Invalid payroll ID." });
        }

        const payroll = await Payroll.findById(req.params.id)
            .populate({
                path: "employee",
                select: "employeeId designation department dateOfJoining phone address user",
                populate: [
                    { path: "user", select: "name email" },
                    { path: "department", select: "name" }
                ]
            })
            .populate("generatedBy", "name email");

        if (!payroll) {
            return res.status(404).json({ success: false, message: "Payroll record not found." });
        }

        if (req.user.role !== "admin") {
            const isOwner = payroll.employee?.user && String(payroll.employee.user._id) === String(req.user._id);
            if (!isOwner) {
                return res.status(403).json({
                    success: false,
                    message: "Access denied. You can only view your own salary slip."
                });
            }
        }

        res.status(200).json({
            success: true,
            payroll
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Update payroll record (Admin only)
// @route   PUT /api/payroll/:id
// @access  Private (Admin)
const updatePayroll = async (req, res, next) => {
    try {
        if (!isValidObjectId(req.params.id)) {
            return res.status(400).json({ success: false, message: "Invalid payroll ID." });
        }

        const payroll = await Payroll.findById(req.params.id).populate({
            path: "employee",
            populate: { path: "user", select: "_id name" }
        });

        if (!payroll) {
            return res.status(404).json({ success: false, message: "Payroll record not found." });
        }

        const prevStatus = payroll.status;

        if (req.body.basicSalary !== undefined) payroll.basicSalary = Math.max(0, toFiniteNumber(req.body.basicSalary, payroll.basicSalary));
        if (req.body.allowances !== undefined) payroll.allowances = Math.max(0, toFiniteNumber(req.body.allowances, payroll.allowances));
        if (req.body.bonuses !== undefined) payroll.bonuses = Math.max(0, toFiniteNumber(req.body.bonuses, payroll.bonuses));
        if (req.body.deductions !== undefined) payroll.deductions = Math.max(0, toFiniteNumber(req.body.deductions, payroll.deductions));
        if (req.body.tax !== undefined) payroll.tax = Math.max(0, toFiniteNumber(req.body.tax, payroll.tax));
        if (req.body.notes !== undefined) payroll.notes = cleanString(req.body.notes, 400);
        if (["draft", "processed", "paid"].includes(req.body.status)) {
            payroll.status = req.body.status;
            if (req.body.status === "paid" && !payroll.paymentDate) {
                payroll.paymentDate = parseValidDate(req.body.paymentDate) || new Date();
            }
        }
        if (req.body.paymentDate) {
            const parsed = parseValidDate(req.body.paymentDate);
            if (parsed) payroll.paymentDate = parsed;
        }

        await payroll.save();

        if (prevStatus !== payroll.status && payroll.status !== "draft" && payroll.employee?.user?._id) {
            await createNotification({
                recipient: payroll.employee.user._id,
                title: payroll.status === "paid" ? "Salary Paid" : "Payroll Processed",
                message: `Your payroll for ${payroll.month}/${payroll.year} has been marked as ${payroll.status}.`,
                type: "payroll",
                link: "/payroll"
            });
        }

        const populated = await Payroll.findById(payroll._id)
            .populate({
                path: "employee",
                select: "employeeId designation department user",
                populate: [
                    { path: "user", select: "name email" },
                    { path: "department", select: "name" }
                ]
            })
            .populate("generatedBy", "name email");

        res.status(200).json({
            success: true,
            message: "Payroll record updated successfully.",
            payroll: populated
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Delete payroll record (Admin only)
// @route   DELETE /api/payroll/:id
// @access  Private (Admin)
const deletePayroll = async (req, res, next) => {
    try {
        if (!isValidObjectId(req.params.id)) {
            return res.status(400).json({ success: false, message: "Invalid payroll ID." });
        }

        const payroll = await Payroll.findByIdAndDelete(req.params.id);
        if (!payroll) {
            return res.status(404).json({ success: false, message: "Payroll record not found." });
        }

        res.status(200).json({
            success: true,
            message: "Payroll record deleted successfully."
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    createPayroll,
    getMyPayroll,
    getPayrolls,
    getPayrollById,
    updatePayroll,
    deletePayroll
};
