const Employee = require("../models/employee");
const Department = require("../models/department");
const Attendance = require("../models/attendance");
const Leave = require("../models/leave");
const Payroll = require("../models/payroll");
const Notification = require("../models/notification");
const { getManagedDepartmentIds } = require("../utils/departmentScope");
const { formatDateKey } = require("../utils/validators");

// Helper: build last N date keys (YYYY-MM-DD)
const getRecentDateKeys = (days = 7) => {
    const keys = [];
    for (let i = days - 1; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        keys.push(formatDateKey(d));
    }
    return keys;
};

// @desc    Admin / HR dashboard metrics & chart aggregations
// @route   GET /api/dashboard/admin
// @access  Private (Admin)
const getAdminDashboard = async (req, res, next) => {
    try {
        const now = new Date();
        const todayKey = formatDateKey(now);
        const currentMonth = now.getMonth() + 1;
        const currentYear = now.getFullYear();
        const last7Days = getRecentDateKeys(7);

        const [
            totalEmployees,
            activeEmployees,
            inactiveEmployees,
            onLeaveEmployees,
            totalDepartments,
            todayAttendance,
            pendingLeaves,
            monthlyPayrollAgg,
            departmentDistribution,
            leaveStats,
            recentAttendanceDocs,
            recentLeaves
        ] = await Promise.all([
            Employee.countDocuments(),
            Employee.countDocuments({ employmentStatus: "active" }),
            Employee.countDocuments({ employmentStatus: "inactive" }),
            Employee.countDocuments({ employmentStatus: "on-leave" }),
            Department.countDocuments(),
            Attendance.find({ date: todayKey }).select("status"),
            Leave.countDocuments({ status: "pending" }),
            Payroll.aggregate([
                { $match: { month: currentMonth, year: currentYear } },
                {
                    $group: {
                        _id: null,
                        totalNet: { $sum: "$netSalary" },
                        totalRecords: { $sum: 1 },
                        paidCount: { $sum: { $cond: [{ $eq: ["$status", "paid"] }, 1, 0] } }
                    }
                }
            ]),
            Employee.aggregate([
                {
                    $lookup: {
                        from: "departments",
                        localField: "department",
                        foreignField: "_id",
                        as: "dept"
                    }
                },
                {
                    $group: {
                        _id: { $ifNull: [{ $arrayElemAt: ["$dept.name", 0] }, "Unassigned"] },
                        count: { $sum: 1 }
                    }
                },
                { $sort: { count: -1 } }
            ]),
            Leave.aggregate([
                { $group: { _id: "$status", count: { $sum: 1 } } }
            ]),
            Attendance.find({ date: { $in: last7Days } }).select("date status"),
            Leave.find()
                .populate({
                    path: "employee",
                    select: "employeeId user",
                    populate: { path: "user", select: "name" }
                })
                .sort({ createdAt: -1 })
                .limit(6)
        ]);

        const todaySummary = { present: 0, late: 0, halfDay: 0, absent: 0, onLeave: 0 };
        for (const rec of todayAttendance) {
            if (rec.status === "present") todaySummary.present += 1;
            else if (rec.status === "late") todaySummary.late += 1;
            else if (rec.status === "half-day") todaySummary.halfDay += 1;
            else if (rec.status === "absent") todaySummary.absent += 1;
            else if (rec.status === "on-leave") todaySummary.onLeave += 1;
        }

        const trendMap = new Map(last7Days.map((date) => [date, { date: date.slice(5), present: 0, late: 0, absent: 0 }]));
        for (const rec of recentAttendanceDocs) {
            const entry = trendMap.get(rec.date);
            if (!entry) continue;
            if (rec.status === "present" || rec.status === "half-day") entry.present += 1;
            else if (rec.status === "late") entry.late += 1;
            else if (rec.status === "absent") entry.absent += 1;
        }

        const payrollSummary = monthlyPayrollAgg[0] || { totalNet: 0, totalRecords: 0, paidCount: 0 };

        res.status(200).json({
            success: true,
            stats: {
                totalEmployees,
                activeEmployees,
                inactiveEmployees,
                onLeaveEmployees,
                totalDepartments,
                pendingLeaves,
                todayPresent: todaySummary.present + todaySummary.late + todaySummary.halfDay,
                todayAbsent: Math.max(0, activeEmployees - (todaySummary.present + todaySummary.late + todaySummary.halfDay + todaySummary.onLeave)),
                todaySummary,
                monthlyPayroll: payrollSummary
            },
            charts: {
                departmentDistribution: departmentDistribution.map((d) => ({ name: d._id, count: d.count })),
                attendanceTrend: Array.from(trendMap.values()),
                leaveStats: leaveStats.map((l) => ({ name: l._id, value: l.count }))
            },
            recentLeaves
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Manager dashboard metrics (department-scoped)
// @route   GET /api/dashboard/manager
// @access  Private (Manager, Admin)
const getManagerDashboard = async (req, res, next) => {
    try {
        const deptIds = await getManagedDepartmentIds(req.user._id);
        const todayKey = formatDateKey(new Date());
        const last7Days = getRecentDateKeys(7);

        const departments = await Department.find({ _id: { $in: deptIds } }).select("name description");
        const employees = await Employee.find({ department: { $in: deptIds } })
            .populate("user", "name email")
            .populate("department", "name");
        const empIds = employees.map((e) => e._id);

        const [todayAttendance, pendingLeaves, recentLeaves, trendRecords] = await Promise.all([
            Attendance.find({ employee: { $in: empIds }, date: todayKey }).select("status"),
            Leave.countDocuments({ department: { $in: deptIds }, status: "pending" }),
            Leave.find({ department: { $in: deptIds } })
                .populate({
                    path: "employee",
                    select: "employeeId designation user",
                    populate: { path: "user", select: "name" }
                })
                .sort({ createdAt: -1 })
                .limit(6),
            Attendance.find({ employee: { $in: empIds }, date: { $in: last7Days } }).select("date status")
        ]);

        const trendMap = new Map(last7Days.map((date) => [date, { date: date.slice(5), present: 0, late: 0 }]));
        for (const rec of trendRecords) {
            const entry = trendMap.get(rec.date);
            if (!entry) continue;
            if (rec.status === "present" || rec.status === "half-day") entry.present += 1;
            else if (rec.status === "late") entry.late += 1;
        }

        const todayPresent = todayAttendance.filter((a) => ["present", "late", "half-day"].includes(a.status)).length;

        res.status(200).json({
            success: true,
            departments,
            stats: {
                teamSize: employees.length,
                todayPresent,
                todayAbsent: Math.max(0, employees.length - todayPresent),
                pendingLeaves
            },
            charts: {
                attendanceTrend: Array.from(trendMap.values())
            },
            recentLeaves,
            team: employees.slice(0, 8)
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Employee personal dashboard
// @route   GET /api/dashboard/employee
// @access  Private
const getEmployeeDashboard = async (req, res, next) => {
    try {
        const employee = await Employee.findOne({ user: req.user._id })
            .populate("department", "name description")
            .populate("user", "name email role");

        const todayKey = formatDateKey(new Date());

        if (!employee) {
            const unreadNotifications = await Notification.countDocuments({ recipient: req.user._id, isRead: false });
            return res.status(200).json({
                success: true,
                hasEmployeeProfile: false,
                employee: null,
                todayAttendance: null,
                leaveBalance: { casual: 0, sick: 0, earned: 0 },
                recentLeaves: [],
                recentAttendance: [],
                latestPayroll: null,
                unreadNotifications
            });
        }

        const [todayAttendance, recentLeaves, recentAttendance, latestPayroll, unreadNotifications] = await Promise.all([
            Attendance.findOne({ employee: employee._id, date: todayKey }),
            Leave.find({ employee: employee._id }).sort({ createdAt: -1 }).limit(5),
            Attendance.find({ employee: employee._id }).sort({ date: -1 }).limit(7),
            Payroll.findOne({ employee: employee._id }).sort({ year: -1, month: -1 }),
            Notification.countDocuments({ recipient: req.user._id, isRead: false })
        ]);

        res.status(200).json({
            success: true,
            hasEmployeeProfile: true,
            employee,
            todayAttendance,
            leaveBalance: employee.leaveBalance,
            recentLeaves,
            recentAttendance,
            latestPayroll,
            unreadNotifications
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Comprehensive HR Reports (Admin, Manager)
// @route   GET /api/dashboard/reports
// @access  Private (Admin, Manager)
const getReportsData = async (req, res, next) => {
    try {
        const now = new Date();
        const year = Math.min(2100, Math.max(2000, parseInt(req.query.year, 10) || now.getFullYear()));
        const month = Math.min(12, Math.max(1, parseInt(req.query.month, 10) || now.getMonth() + 1));

        let deptFilter = {};
        let empMatch = {};
        if (req.user.role === "manager") {
            const deptIds = await getManagedDepartmentIds(req.user._id);
            deptFilter = { _id: { $in: deptIds } };
            empMatch = { department: { $in: deptIds } };
        }

        const [departments, employees, leavesByType, payrollByMonth] = await Promise.all([
            Department.find(deptFilter).select("name"),
            Employee.find(empMatch).select("department employmentStatus"),
            Leave.aggregate([
                ...(req.user.role === "manager" ? [{ $match: empMatch }] : []),
                {
                    $group: {
                        _id: { type: "$leaveType", status: "$status" },
                        totalDays: { $sum: "$totalDays" },
                        count: { $sum: 1 }
                    }
                }
            ]),
            req.user.role === "admin"
                ? Payroll.aggregate([
                    { $match: { year } },
                    {
                        $group: {
                            _id: "$month",
                            totalNet: { $sum: "$netSalary" },
                            totalGross: { $sum: { $add: ["$basicSalary", "$allowances", "$bonuses"] } },
                            count: { $sum: 1 }
                        }
                    },
                    { $sort: { _id: 1 } }
                ])
                : Promise.resolve([])
        ]);

        const deptMap = new Map(departments.map((d) => [String(d._id), { name: d.name, active: 0, inactive: 0, onLeave: 0, total: 0 }]));
        for (const emp of employees) {
            const key = emp.department ? String(emp.department) : null;
            if (key && deptMap.has(key)) {
                const entry = deptMap.get(key);
                entry.total += 1;
                if (emp.employmentStatus === "active") entry.active += 1;
                else if (emp.employmentStatus === "inactive") entry.inactive += 1;
                else if (emp.employmentStatus === "on-leave") entry.onLeave += 1;
            }
        }

        const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

        res.status(200).json({
            success: true,
            year,
            month,
            departmentBreakdown: Array.from(deptMap.values()),
            leaveBreakdown: leavesByType.map((item) => ({
                type: item._id.type,
                status: item._id.status,
                totalDays: item.totalDays,
                count: item.count
            })),
            payrollTrend: payrollByMonth.map((item) => ({
                month: monthNames[item._id - 1] || String(item._id),
                totalNet: Math.round(item.totalNet * 100) / 100,
                totalGross: Math.round(item.totalGross * 100) / 100,
                count: item.count
            }))
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getAdminDashboard,
    getManagerDashboard,
    getEmployeeDashboard,
    getReportsData
};
