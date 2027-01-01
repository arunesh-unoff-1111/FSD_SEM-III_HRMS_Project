const Leave = require("../models/leave");
const Employee = require("../models/employee");
const Department = require("../models/department");
const { getManagedDepartmentIds } = require("../utils/departmentScope");
const { createNotification, notifyAdmins } = require("../utils/notificationHelper");
const { isValidObjectId, cleanString, parseValidDate } = require("../utils/validators");

// Calculate inclusive calendar days between two dates
const calcTotalDays = (start, end) => {
    const startUTC = Date.UTC(start.getFullYear(), start.getMonth(), start.getDate());
    const endUTC = Date.UTC(end.getFullYear(), end.getMonth(), end.getDate());
    return Math.floor((endUTC - startUTC) / (1000 * 60 * 60 * 24)) + 1;
};

// @desc    Apply for leave
// @route   POST /api/leaves
// @access  Private
const applyLeave = async (req, res, next) => {
    try {
        const employee = await Employee.findOne({ user: req.user._id }).populate("user", "name");
        if (!employee) {
            return res.status(404).json({
                success: false,
                message: "No employee profile linked to your account. Contact HR to apply for leave."
            });
        }

        const leaveType = ["casual", "sick", "earned"].includes(req.body.leaveType) ? req.body.leaveType : "";
        const startDate = parseValidDate(req.body.startDate);
        const endDate = parseValidDate(req.body.endDate);
        const reason = cleanString(req.body.reason, 600);

        if (!leaveType || !startDate || !endDate || !reason) {
            return res.status(400).json({
                success: false,
                message: "Please provide leave type, start date, end date, and reason."
            });
        }

        if (endDate < startDate) {
            return res.status(400).json({
                success: false,
                message: "End date cannot be earlier than start date."
            });
        }

        const totalDays = calcTotalDays(startDate, endDate);
        if (totalDays > 60) {
            return res.status(400).json({
                success: false,
                message: "Leave requests cannot exceed 60 consecutive days."
            });
        }

        const available = employee.leaveBalance?.[leaveType] ?? 0;
        if (totalDays > available) {
            return res.status(400).json({
                success: false,
                message: `Insufficient ${leaveType} leave balance. Available: ${available} day(s), requested: ${totalDays} day(s).`
            });
        }

        // Prevent overlapping pending/approved leave requests
        const overlap = await Leave.findOne({
            employee: employee._id,
            status: { $in: ["pending", "approved"] },
            startDate: { $lte: endDate },
            endDate: { $gte: startDate }
        });

        if (overlap) {
            return res.status(409).json({
                success: false,
                message: "You already have a pending or approved leave request overlapping those dates."
            });
        }

        const leave = await Leave.create({
            employee: employee._id,
            department: employee.department || null,
            leaveType,
            startDate,
            endDate,
            totalDays,
            reason
        });

        // Notify admins and department head
        await notifyAdmins({
            title: "New Leave Request",
            message: `${employee.user?.name || "An employee"} applied for ${totalDays} day(s) of ${leaveType} leave.`,
            type: "leave",
            link: "/leaves",
            excludeUserId: req.user._id
        });

        if (employee.department) {
            const dept = await Department.findById(employee.department).select("head");
            if (dept?.head && String(dept.head) !== String(req.user._id)) {
                await createNotification({
                    recipient: dept.head,
                    title: "Department Leave Request",
                    message: `${employee.user?.name || "A team member"} applied for ${totalDays} day(s) of ${leaveType} leave.`,
                    type: "leave",
                    link: "/leaves"
                });
            }
        }

        const populated = await Leave.findById(leave._id)
            .populate({
                path: "employee",
                select: "employeeId designation department user",
                populate: [
                    { path: "user", select: "name email" },
                    { path: "department", select: "name" }
                ]
            });

        res.status(201).json({
            success: true,
            message: "Leave application submitted successfully.",
            leave: populated
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get current user's leave balance
// @route   GET /api/leaves/balance
// @access  Private
const getLeaveBalance = async (req, res, next) => {
    try {
        const employee = await Employee.findOne({ user: req.user._id }).select("leaveBalance");
        if (!employee) {
            return res.status(200).json({
                success: true,
                leaveBalance: { casual: 0, sick: 0, earned: 0 },
                hasEmployeeProfile: false
            });
        }
        res.status(200).json({
            success: true,
            leaveBalance: employee.leaveBalance,
            hasEmployeeProfile: true
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get current user's leave history
// @route   GET /api/leaves/my
// @access  Private
const getMyLeaves = async (req, res, next) => {
    try {
        const employee = await Employee.findOne({ user: req.user._id });
        if (!employee) {
            return res.status(200).json({ success: true, count: 0, leaves: [] });
        }
        const leaves = await Leave.find({ employee: employee._id })
            .populate("reviewedBy", "name email role")
            .sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            count: leaves.length,
            leaves
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get leave requests (Admin all, Manager department-scoped, Employee self)
// @route   GET /api/leaves
// @access  Private
const getLeaves = async (req, res, next) => {
    try {
        const filter = {};
        if (["pending", "approved", "rejected"].includes(req.query.status)) {
            filter.status = req.query.status;
        }
        if (["casual", "sick", "earned"].includes(req.query.leaveType)) {
            filter.leaveType = req.query.leaveType;
        }

        if (req.user.role === "employee") {
            const employee = await Employee.findOne({ user: req.user._id }).select("_id");
            if (!employee) return res.status(200).json({ success: true, count: 0, leaves: [] });
            filter.employee = employee._id;
        } else if (req.user.role === "manager") {
            const deptIds = await getManagedDepartmentIds(req.user._id);
            const ownEmployee = await Employee.findOne({ user: req.user._id }).select("_id");
            const orClauses = [];
            if (deptIds.length > 0) orClauses.push({ department: { $in: deptIds } });
            if (ownEmployee) orClauses.push({ employee: ownEmployee._id });
            if (orClauses.length === 0) {
                return res.status(200).json({ success: true, count: 0, leaves: [] });
            }
            filter.$or = orClauses;
        }

        const leaves = await Leave.find(filter)
            .populate({
                path: "employee",
                select: "employeeId designation department user leaveBalance",
                populate: [
                    { path: "user", select: "name email" },
                    { path: "department", select: "name" }
                ]
            })
            .populate("reviewedBy", "name email role")
            .sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            count: leaves.length,
            leaves
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Approve or reject a leave request
// @route   PUT /api/leaves/:id/status
// @access  Private (Admin, Manager)
const updateLeaveStatus = async (req, res, next) => {
    try {
        if (!isValidObjectId(req.params.id)) {
            return res.status(400).json({ success: false, message: "Invalid leave ID." });
        }

        const status = ["approved", "rejected"].includes(req.body.status) ? req.body.status : "";
        const remarks = cleanString(req.body.reviewRemarks, 500);

        if (!status) {
            return res.status(400).json({ success: false, message: "Status must be 'approved' or 'rejected'." });
        }

        const leave = await Leave.findById(req.params.id).populate({
            path: "employee",
            populate: { path: "user", select: "_id name email" }
        });

        if (!leave) {
            return res.status(404).json({ success: false, message: "Leave request not found." });
        }

        if (leave.status !== "pending") {
            return res.status(409).json({
                success: false,
                message: `This leave request has already been ${leave.status}.`
            });
        }

        // Manager cannot approve their own leave or outside their department
        if (req.user.role === "manager") {
            if (leave.employee?.user && String(leave.employee.user._id) === String(req.user._id)) {
                return res.status(403).json({
                    success: false,
                    message: "Managers cannot approve or reject their own leave request."
                });
            }
            const deptIds = await getManagedDepartmentIds(req.user._id);
            const inDept = leave.department && deptIds.some((id) => String(id) === String(leave.department));
            if (!inDept) {
                return res.status(403).json({
                    success: false,
                    message: "Access denied. This leave request is outside your department."
                });
            }
        }

        if (status === "approved" && leave.employee) {
            const currentBal = leave.employee.leaveBalance?.[leave.leaveType] ?? 0;
            if (leave.totalDays > currentBal) {
                return res.status(400).json({
                    success: false,
                    message: `Employee has insufficient ${leave.leaveType} leave balance (${currentBal} day(s) remaining).`
                });
            }
            leave.employee.leaveBalance[leave.leaveType] = currentBal - leave.totalDays;
            await leave.employee.save();
        }

        leave.status = status;
        leave.reviewRemarks = remarks;
        leave.reviewedBy = req.user._id;
        leave.reviewedAt = new Date();
        await leave.save();

        if (leave.employee?.user?._id) {
            await createNotification({
                recipient: leave.employee.user._id,
                title: `Leave Request ${status === "approved" ? "Approved" : "Rejected"}`,
                message: `Your ${leave.leaveType} leave (${leave.totalDays} day(s)) was ${status}.${remarks ? ` Remarks: ${remarks}` : ""}`,
                type: "leave",
                link: "/leaves"
            });
        }

        const populated = await Leave.findById(leave._id)
            .populate({
                path: "employee",
                select: "employeeId designation department user leaveBalance",
                populate: [
                    { path: "user", select: "name email" },
                    { path: "department", select: "name" }
                ]
            })
            .populate("reviewedBy", "name email role");

        res.status(200).json({
            success: true,
            message: `Leave request ${status} successfully.`,
            leave: populated
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    applyLeave,
    getLeaveBalance,
    getMyLeaves,
    getLeaves,
    updateLeaveStatus
};
