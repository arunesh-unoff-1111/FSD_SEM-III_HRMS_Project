const Attendance = require("../models/attendance");
const Employee = require("../models/employee");
const { getManagedEmployeeIds } = require("../utils/departmentScope");
const { createNotification } = require("../utils/notificationHelper");
const { isValidObjectId, cleanString, formatDateKey, parseValidDate } = require("../utils/validators");

// Helper: 9:30 AM cutoff for late arrival
const LATE_CUTOFF_MINUTES = 9 * 60 + 30;

// @desc    Employee check-in
// @route   POST /api/attendance/check-in  (alias: /checkin)
// @access  Private
const checkIn = async (req, res, next) => {
    try {
        const employee = await Employee.findOne({ user: req.user._id });
        if (!employee) {
            return res.status(404).json({
                success: false,
                message: "No employee profile linked to your account. Contact HR to create one."
            });
        }

        const now = new Date();
        const todayKey = formatDateKey(now);

        const existing = await Attendance.findOne({ employee: employee._id, date: todayKey });
        if (existing) {
            if (existing.status === "on-leave") {
                return res.status(409).json({
                    success: false,
                    message: "You are marked on approved leave today."
                });
            }
            return res.status(409).json({
                success: false,
                message: "You have already checked in today."
            });
        }

        const minutesOfDay = now.getHours() * 60 + now.getMinutes();
        const status = minutesOfDay > LATE_CUTOFF_MINUTES ? "late" : "present";

        const record = await Attendance.create({
            employee: employee._id,
            date: todayKey,
            checkIn: now,
            status,
            notes: cleanString(req.body.notes, 300)
        });

        res.status(201).json({
            success: true,
            message: status === "late" ? "Checked in (marked as Late)." : "Checked in successfully.",
            attendance: record
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Employee check-out
// @route   POST /api/attendance/check-out  (alias: /checkout)
// @access  Private
const checkOut = async (req, res, next) => {
    try {
        const employee = await Employee.findOne({ user: req.user._id });
        if (!employee) {
            return res.status(404).json({
                success: false,
                message: "No employee profile linked to your account."
            });
        }

        const now = new Date();
        const todayKey = formatDateKey(now);

        const record = await Attendance.findOne({ employee: employee._id, date: todayKey });
        if (!record || !record.checkIn) {
            return res.status(400).json({
                success: false,
                message: "Cannot check out before checking in today."
            });
        }

        if (record.checkOut) {
            return res.status(409).json({
                success: false,
                message: "You have already checked out today."
            });
        }

        const hours = Math.max(0, (now.getTime() - new Date(record.checkIn).getTime()) / (1000 * 60 * 60));
        const roundedHours = Math.round(hours * 100) / 100;

        record.checkOut = now;
        record.workingHours = roundedHours;
        if (roundedHours < 4 && record.status !== "late") {
            record.status = "half-day";
        }
        if (req.body.notes) {
            record.notes = cleanString(req.body.notes, 300);
        }

        await record.save();

        res.status(200).json({
            success: true,
            message: `Checked out successfully. Total hours: ${roundedHours.toFixed(2)}h`,
            attendance: record
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get current user's today status
// @route   GET /api/attendance/today
// @access  Private
const getTodayAttendance = async (req, res, next) => {
    try {
        const employee = await Employee.findOne({ user: req.user._id });
        if (!employee) {
            return res.status(200).json({ success: true, attendance: null, hasEmployeeProfile: false });
        }
        const todayKey = formatDateKey(new Date());
        const record = await Attendance.findOne({ employee: employee._id, date: todayKey });
        res.status(200).json({ success: true, attendance: record || null, hasEmployeeProfile: true });
    } catch (error) {
        next(error);
    }
};

// @desc    Get current user's attendance history
// @route   GET /api/attendance/my
// @access  Private
const getMyAttendance = async (req, res, next) => {
    try {
        const employee = await Employee.findOne({ user: req.user._id });
        if (!employee) {
            return res.status(200).json({ success: true, count: 0, attendance: [] });
        }

        const filter = { employee: employee._id };
        const month = parseInt(req.query.month, 10);
        const year = parseInt(req.query.year, 10);

        if (month >= 1 && month <= 12 && year >= 2000 && year <= 2100) {
            const prefix = `${year}-${String(month).padStart(2, "0")}`;
            filter.date = { $regex: `^${prefix}` };
        }

        const attendance = await Attendance.find(filter).sort({ date: -1 });
        res.status(200).json({
            success: true,
            count: attendance.length,
            attendance
        });
    } catch (error) {
        next(error);
    }
};

// @desc    List attendance records (Admin all, Manager department-scoped)
// @route   GET /api/attendance
// @access  Private (Admin, Manager)
const getAllAttendance = async (req, res, next) => {
    try {
        const filter = {};
        const { date, month, year, status, department, employeeId } = req.query;

        if (date && /^\d{4}-\d{2}-\d{2}$/.test(String(date))) {
            filter.date = String(date);
        } else if (month && year) {
            const m = parseInt(month, 10);
            const y = parseInt(year, 10);
            if (m >= 1 && m <= 12 && y >= 2000 && y <= 2100) {
                filter.date = { $regex: `^${y}-${String(m).padStart(2, "0")}` };
            }
        }

        if (["present", "absent", "late", "half-day", "on-leave"].includes(status)) {
            filter.status = status;
        }

        if (req.user.role === "manager") {
            const { employeeIds } = await getManagedEmployeeIds(req.user._id);
            if (employeeIds.length === 0) {
                return res.status(200).json({ success: true, count: 0, attendance: [] });
            }
            filter.employee = { $in: employeeIds };
        } else if (department && isValidObjectId(String(department))) {
            const deptEmps = await Employee.find({ department }).select("_id");
            filter.employee = { $in: deptEmps.map((e) => e._id) };
        }

        if (employeeId && isValidObjectId(String(employeeId))) {
            if (filter.employee && filter.employee.$in) {
                const allowed = filter.employee.$in.some((id) => String(id) === String(employeeId));
                if (!allowed) {
                    return res.status(200).json({ success: true, count: 0, attendance: [] });
                }
            }
            filter.employee = employeeId;
        }

        const attendance = await Attendance.find(filter)
            .populate({
                path: "employee",
                select: "employeeId designation department user",
                populate: [
                    { path: "user", select: "name email" },
                    { path: "department", select: "name" }
                ]
            })
            .sort({ date: -1, createdAt: -1 })
            .limit(300);

        res.status(200).json({
            success: true,
            count: attendance.length,
            attendance
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Admin manual attendance mark/create
// @route   POST /api/attendance
// @access  Private (Admin)
const markAttendance = async (req, res, next) => {
    try {
        const employeeId = req.body.employee ? String(req.body.employee).trim() : "";
        const dateKey = typeof req.body.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(req.body.date)
            ? req.body.date
            : formatDateKey(new Date());
        const status = ["present", "absent", "late", "half-day", "on-leave"].includes(req.body.status)
            ? req.body.status
            : "present";
        const notes = cleanString(req.body.notes, 300);

        if (!isValidObjectId(employeeId)) {
            return res.status(400).json({ success: false, message: "Valid employee ID is required." });
        }

        const employee = await Employee.findById(employeeId).populate("user", "_id name");
        if (!employee) {
            return res.status(404).json({ success: false, message: "Employee not found." });
        }

        const checkIn = parseValidDate(req.body.checkIn);
        const checkOut = parseValidDate(req.body.checkOut);
        let workingHours = 0;
        if (checkIn && checkOut) {
            if (checkOut < checkIn) {
                return res.status(400).json({ success: false, message: "Check-out cannot be before check-in." });
            }
            workingHours = Math.round(((checkOut - checkIn) / (1000 * 60 * 60)) * 100) / 100;
        } else if (req.body.workingHours !== undefined) {
            workingHours = Math.max(0, Number(req.body.workingHours) || 0);
        }

        const existing = await Attendance.findOne({ employee: employeeId, date: dateKey });
        let record;
        if (existing) {
            existing.status = status;
            existing.checkIn = checkIn ?? existing.checkIn;
            existing.checkOut = checkOut ?? existing.checkOut;
            existing.workingHours = workingHours || existing.workingHours;
            existing.notes = notes;
            record = await existing.save();
        } else {
            record = await Attendance.create({
                employee: employeeId,
                date: dateKey,
                checkIn,
                checkOut,
                workingHours,
                status,
                notes
            });
        }

        if (employee.user?._id) {
            await createNotification({
                recipient: employee.user._id,
                title: "Attendance Updated",
                message: `Your attendance for ${dateKey} was recorded as ${status}.`,
                type: "attendance",
                link: "/attendance"
            });
        }

        res.status(200).json({
            success: true,
            message: "Attendance saved successfully.",
            attendance: record
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Monthly attendance report summary
// @route   GET /api/attendance/report
// @access  Private (Admin, Manager)
const getMonthlyReport = async (req, res, next) => {
    try {
        const now = new Date();
        const month = Math.min(12, Math.max(1, parseInt(req.query.month, 10) || now.getMonth() + 1));
        const year = Math.min(2100, Math.max(2000, parseInt(req.query.year, 10) || now.getFullYear()));
        const prefix = `${year}-${String(month).padStart(2, "0")}`;

        const match = { date: { $regex: `^${prefix}` } };
        if (req.user.role === "manager") {
            const { employeeIds } = await getManagedEmployeeIds(req.user._id);
            match.employee = { $in: employeeIds };
        }

        const records = await Attendance.find(match).populate({
            path: "employee",
            select: "employeeId designation department user",
            populate: [
                { path: "user", select: "name email" },
                { path: "department", select: "name" }
            ]
        });

        const byEmployee = new Map();
        const statusTotals = { present: 0, late: 0, "half-day": 0, absent: 0, "on-leave": 0 };

        for (const rec of records) {
            if (!rec.employee) continue;
            const key = String(rec.employee._id);
            if (!byEmployee.has(key)) {
                byEmployee.set(key, {
                    employeeId: rec.employee.employeeId,
                    name: rec.employee.user?.name || "Unknown",
                    department: rec.employee.department?.name || "Unassigned",
                    present: 0,
                    late: 0,
                    halfDay: 0,
                    absent: 0,
                    onLeave: 0,
                    totalHours: 0
                });
            }
            const entry = byEmployee.get(key);
            if (statusTotals[rec.status] !== undefined) statusTotals[rec.status] += 1;
            if (rec.status === "present") entry.present += 1;
            else if (rec.status === "late") entry.late += 1;
            else if (rec.status === "half-day") entry.halfDay += 1;
            else if (rec.status === "absent") entry.absent += 1;
            else if (rec.status === "on-leave") entry.onLeave += 1;
            entry.totalHours = Math.round((entry.totalHours + (rec.workingHours || 0)) * 100) / 100;
        }

        res.status(200).json({
            success: true,
            month,
            year,
            statusTotals,
            employees: Array.from(byEmployee.values())
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    checkIn,
    checkOut,
    getTodayAttendance,
    getMyAttendance,
    getAllAttendance,
    markAttendance,
    getMonthlyReport
};
