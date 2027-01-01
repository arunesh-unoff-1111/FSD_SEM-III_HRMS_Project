const bcrypt = require("bcryptjs");
const Employee = require("../models/employee");
const User = require("../models/user");
const Department = require("../models/department");
const Attendance = require("../models/attendance");
const Leave = require("../models/leave");
const { getManagedDepartmentIds } = require("../utils/departmentScope");
const { createNotification } = require("../utils/notificationHelper");
const {
    isValidObjectId,
    cleanString,
    isValidEmail,
    isSafeImageUrl,
    toFiniteNumber,
    parseValidDate
} = require("../utils/validators");

// Create employee (Admin only)
const createEmployee = async (req, res, next) => {
    let createdUserId = null;
    try {
        const name = cleanString(req.body.name, 120);
        const email = cleanString(req.body.email, 254).toLowerCase();
        const password = typeof req.body.password === "string" ? req.body.password : "";
        const employeeId = cleanString(req.body.employeeId, 30).toUpperCase();
        const department = req.body.department ? String(req.body.department).trim() : null;
        const designation = cleanString(req.body.designation, 120);
        const phone = cleanString(req.body.phone, 25);
        const dateOfJoining = parseValidDate(req.body.dateOfJoining);
        const address = cleanString(req.body.address, 400);
        const profileImage = cleanString(req.body.profileImage, 500);
        const baseSalary = Math.max(0, toFiniteNumber(req.body.baseSalary, 0));
        const employmentStatus = ["active", "inactive", "on-leave"].includes(req.body.employmentStatus)
            ? req.body.employmentStatus
            : "active";
        const role = ["employee", "manager"].includes(req.body.role) ? req.body.role : "employee";

        if (!name || !email || !password || !employeeId || !designation || !phone || !dateOfJoining) {
            return res.status(400).json({
                success: false,
                message: "Please provide all required fields (name, email, password, employeeId, designation, phone, dateOfJoining)."
            });
        }

        if (!isValidEmail(email)) {
            return res.status(400).json({ success: false, message: "Please provide a valid email address." });
        }

        if (password.length < 6) {
            return res.status(400).json({ success: false, message: "Password must be at least 6 characters long." });
        }

        if (!isSafeImageUrl(profileImage)) {
            return res.status(400).json({ success: false, message: "Profile image URL must start with http:// or https://." });
        }

        if (department) {
            if (!isValidObjectId(department)) {
                return res.status(400).json({ success: false, message: "Invalid department ID." });
            }
            const deptExists = await Department.findById(department).select("_id");
            if (!deptExists) {
                return res.status(404).json({ success: false, message: "Selected department not found." });
            }
        }

        const existingUser = await User.findOne({ email }).select("_id");
        if (existingUser) {
            return res.status(409).json({ success: false, message: "Email already exists." });
        }

        const existingEmployee = await Employee.findOne({ employeeId }).select("_id");
        if (existingEmployee) {
            return res.status(409).json({ success: false, message: "Employee ID already exists." });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const user = await User.create({
            name,
            email,
            password: hashedPassword,
            role,
            isActive: employmentStatus !== "inactive"
        });
        createdUserId = user._id;

        const employee = await Employee.create({
            user: user._id,
            employeeId,
            department: department || null,
            designation,
            phone,
            dateOfJoining,
            employmentStatus,
            address,
            profileImage,
            baseSalary
        });

        await createNotification({
            recipient: user._id,
            title: "Welcome to HRMS",
            message: `Your employee profile (${employeeId}) has been created.`,
            type: "system",
            link: "/settings"
        });

        const populated = await Employee.findById(employee._id)
            .populate("user", "name email role isActive")
            .populate("department", "name");

        res.status(201).json({
            success: true,
            message: "Employee created successfully.",
            employee: populated
        });
    } catch (error) {
        if (createdUserId) {
            await User.findByIdAndDelete(createdUserId).catch(() => {});
        }
        next(error);
    }
};

// Get own employee profile
const getMyEmployeeProfile = async (req, res, next) => {
    try {
        const employee = await Employee.findOne({ user: req.user._id })
            .populate("user", "name email role isActive")
            .populate("department", "name description head");

        res.status(200).json({
            success: true,
            employee: employee || null
        });
    } catch (error) {
        next(error);
    }
};

// Get all employees with search, filters, sorting, pagination & manager scoping
const getEmployees = async (req, res, next) => {
    try {
        const search = cleanString(req.query.search, 120).toLowerCase();
        const department = req.query.department ? String(req.query.department).trim() : "";
        const status = req.query.status ? String(req.query.status).trim() : "";
        const sortBy = ["createdAt", "employeeId", "dateOfJoining", "designation"].includes(req.query.sortBy)
            ? req.query.sortBy
            : "createdAt";
        const sortOrder = req.query.sortOrder === "asc" ? 1 : -1;
        const page = Math.max(1, parseInt(req.query.page, 10) || 1);
        const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 50));

        const filter = {};

        // Manager scoping: only show employees in managed department(s)
        if (req.user.role === "manager") {
            const deptIds = await getManagedDepartmentIds(req.user._id);
            if (deptIds.length === 0) {
                return res.status(200).json({
                    success: true,
                    count: 0,
                    total: 0,
                    page,
                    totalPages: 0,
                    employees: []
                });
            }
            if (department) {
                if (!isValidObjectId(department) || !deptIds.some((id) => String(id) === department)) {
                    return res.status(200).json({
                        success: true,
                        count: 0,
                        total: 0,
                        page,
                        totalPages: 0,
                        employees: []
                    });
                }
                filter.department = department;
            } else {
                filter.department = { $in: deptIds };
            }
        } else if (department) {
            if (department === "unassigned") {
                filter.department = null;
            } else if (isValidObjectId(department)) {
                filter.department = department;
            } else {
                return res.status(400).json({ success: false, message: "Invalid department filter." });
            }
        }

        if (["active", "inactive", "on-leave"].includes(status)) {
            filter.employmentStatus = status;
        }

        let employees = await Employee.find(filter)
            .populate("user", "name email role isActive")
            .populate("department", "name")
            .sort({ [sortBy]: sortOrder });

        if (search) {
            employees = employees.filter((employee) => {
                const userName = employee.user?.name?.toLowerCase() || "";
                const userEmail = employee.user?.email?.toLowerCase() || "";
                const empId = employee.employeeId?.toLowerCase() || "";
                const desig = employee.designation?.toLowerCase() || "";
                const deptName = employee.department?.name?.toLowerCase() || "";
                return (
                    userName.includes(search) ||
                    userEmail.includes(search) ||
                    empId.includes(search) ||
                    desig.includes(search) ||
                    deptName.includes(search)
                );
            });
        }

        const total = employees.length;
        const totalPages = Math.ceil(total / limit) || 1;
        const startIndex = (page - 1) * limit;
        const paginated = employees.slice(startIndex, startIndex + limit);

        res.status(200).json({
            success: true,
            count: paginated.length,
            total,
            page,
            totalPages,
            employees: paginated
        });
    } catch (error) {
        next(error);
    }
};

// Get single employee (Admin, Manager in dept, or self)
const getEmployeeById = async (req, res, next) => {
    try {
        if (!isValidObjectId(req.params.id)) {
            return res.status(400).json({ success: false, message: "Invalid employee ID." });
        }

        const employee = await Employee.findById(req.params.id)
            .populate("user", "name email role isActive createdAt")
            .populate("department", "name description head");

        if (!employee) {
            return res.status(404).json({ success: false, message: "Employee not found." });
        }

        if (req.user.role === "manager") {
            const deptIds = await getManagedDepartmentIds(req.user._id);
            const belongsToDept = employee.department && deptIds.some((id) => String(id) === String(employee.department._id));
            const isSelf = employee.user && String(employee.user._id) === String(req.user._id);
            if (!belongsToDept && !isSelf) {
                return res.status(403).json({
                    success: false,
                    message: "Access denied. This employee is outside your department."
                });
            }
        } else if (req.user.role === "employee") {
            if (!employee.user || String(employee.user._id) !== String(req.user._id)) {
                return res.status(403).json({
                    success: false,
                    message: "Access denied. You can only view your own profile."
                });
            }
        }

        const [recentAttendance, recentLeaves] = await Promise.all([
            Attendance.find({ employee: employee._id }).sort({ date: -1 }).limit(10),
            Leave.find({ employee: employee._id }).sort({ createdAt: -1 }).limit(5)
        ]);

        res.status(200).json({
            success: true,
            employee,
            recentAttendance,
            recentLeaves
        });
    } catch (error) {
        next(error);
    }
};

// Update employee (Admin only)
const updateEmployee = async (req, res, next) => {
    try {
        if (!isValidObjectId(req.params.id)) {
            return res.status(400).json({ success: false, message: "Invalid employee ID." });
        }

        const employee = await Employee.findById(req.params.id);
        if (!employee) {
            return res.status(404).json({ success: false, message: "Employee not found." });
        }

        const name = req.body.name !== undefined ? cleanString(req.body.name, 120) : undefined;
        const email = req.body.email !== undefined ? cleanString(req.body.email, 254).toLowerCase() : undefined;
        const employeeId = req.body.employeeId !== undefined ? cleanString(req.body.employeeId, 30).toUpperCase() : undefined;
        const department = req.body.department;
        const designation = req.body.designation !== undefined ? cleanString(req.body.designation, 120) : undefined;
        const phone = req.body.phone !== undefined ? cleanString(req.body.phone, 25) : undefined;
        const dateOfJoining = req.body.dateOfJoining !== undefined ? parseValidDate(req.body.dateOfJoining) : undefined;
        const employmentStatus = req.body.employmentStatus;
        const address = req.body.address !== undefined ? cleanString(req.body.address, 400) : undefined;
        const profileImage = req.body.profileImage !== undefined ? cleanString(req.body.profileImage, 500) : undefined;
        const baseSalary = req.body.baseSalary !== undefined ? Math.max(0, toFiniteNumber(req.body.baseSalary, employee.baseSalary)) : undefined;
        const role = req.body.role;

        if (employeeId) {
            const duplicate = await Employee.findOne({ employeeId, _id: { $ne: employee._id } }).select("_id");
            if (duplicate) {
                return res.status(409).json({ success: false, message: "Employee ID already exists." });
            }
            employee.employeeId = employeeId;
        }

        if (department !== undefined) {
            if (department === null || department === "") {
                employee.department = null;
            } else {
                if (!isValidObjectId(String(department))) {
                    return res.status(400).json({ success: false, message: "Invalid department ID." });
                }
                const deptExists = await Department.findById(department).select("_id");
                if (!deptExists) {
                    return res.status(404).json({ success: false, message: "Selected department not found." });
                }
                employee.department = department;
            }
        }

        if (profileImage !== undefined && !isSafeImageUrl(profileImage)) {
            return res.status(400).json({ success: false, message: "Profile image URL must start with http:// or https://." });
        }

        const user = await User.findById(employee.user);
        if (user) {
            if (name) user.name = name;
            if (email) {
                if (!isValidEmail(email)) {
                    return res.status(400).json({ success: false, message: "Invalid email format." });
                }
                const duplicateEmail = await User.findOne({ email, _id: { $ne: user._id } }).select("_id");
                if (duplicateEmail) {
                    return res.status(409).json({ success: false, message: "Email already exists." });
                }
                user.email = email;
            }
            if (["employee", "manager"].includes(role) && user.role !== "admin") {
                user.role = role;
            }
            if (["active", "inactive", "on-leave"].includes(employmentStatus)) {
                user.isActive = employmentStatus !== "inactive";
            }
            await user.save();
        }

        if (designation) employee.designation = designation;
        if (phone) employee.phone = phone;
        if (dateOfJoining) employee.dateOfJoining = dateOfJoining;
        if (["active", "inactive", "on-leave"].includes(employmentStatus)) {
            employee.employmentStatus = employmentStatus;
        }
        if (address !== undefined) employee.address = address;
        if (profileImage !== undefined) employee.profileImage = profileImage;
        if (baseSalary !== undefined) employee.baseSalary = baseSalary;

        await employee.save();

        const populated = await Employee.findById(employee._id)
            .populate("user", "name email role isActive")
            .populate("department", "name");

        res.status(200).json({
            success: true,
            message: "Employee updated successfully.",
            employee: populated
        });
    } catch (error) {
        next(error);
    }
};

// Delete employee (Admin only)
const deleteEmployee = async (req, res, next) => {
    try {
        if (!isValidObjectId(req.params.id)) {
            return res.status(400).json({ success: false, message: "Invalid employee ID." });
        }

        const employee = await Employee.findById(req.params.id);
        if (!employee) {
            return res.status(404).json({ success: false, message: "Employee not found." });
        }

        const linkedUser = await User.findById(employee.user).select("role");
        if (linkedUser && linkedUser.role === "admin" && String(linkedUser._id) === String(req.user._id)) {
            return res.status(400).json({ success: false, message: "You cannot delete your own admin account." });
        }

        // Unset department head reference if this user headed a department
        if (employee.user) {
            await Department.updateMany({ head: employee.user }, { $set: { head: null } });
            await User.findByIdAndDelete(employee.user);
        }

        await Promise.all([
            Attendance.deleteMany({ employee: employee._id }),
            Leave.deleteMany({ employee: employee._id }),
            employee.deleteOne()
        ]);

        res.status(200).json({
            success: true,
            message: "Employee deleted successfully."
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    createEmployee,
    getMyEmployeeProfile,
    getEmployees,
    getEmployeeById,
    updateEmployee,
    deleteEmployee
};
