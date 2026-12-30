
const Employee = require("../models/Employee");
const User = require("../models/User");

// Create employee
const createEmployee = async (req, res) => {
    try {
        const {
            name,
            email,
            password,
            employeeId,
            department,
            designation,
            phone,
            dateOfJoining,
            address
        } = req.body;

        if (
            !name || !email || !password ||
            !employeeId || !designation ||
            !phone || !dateOfJoining
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide all required fields."
            });
        }

        const existingUser = await User.findOne({
            email: email.toLowerCase()
        });

        if (existingUser) {
            return res.status(400).json({
                success: false,
                message: "Email already exists."
            });
        }

        const existingEmployee = await Employee.findOne({ employeeId });

        if (existingEmployee) {
            return res.status(400).json({
                success: false,
                message: "Employee ID already exists."
            });
        }

        const bcrypt = require("bcrypt");

        const hashedPassword = await bcrypt.hash(password, 10);

        const user = await User.create({
            name,
            email,
            password: hashedPassword,
            role: "employee"
        });

        const employee = await Employee.create({
            user: user._id,
            employeeId,
            department: department || null,
            designation,
            phone,
            dateOfJoining,
            address
        });

        res.status(201).json({
            success: true,
            message: "Employee created successfully.",
            employee
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// Get all employees with search and filters
const getEmployees = async (req, res) => {
    try {
        const { search, department, status } = req.query;

        let filter = {};

        if (department) {
            filter.department = department;
        }

        if (status) {
            filter.employmentStatus = status;
        }

        let employees = await Employee.find(filter)
            .populate("user", "name email role")
            .populate("department", "name")
            .sort({ createdAt: -1 });

        if (search) {
            const searchText = search.toLowerCase();

            employees = employees.filter(employee =>
                employee.user.name.toLowerCase().includes(searchText) ||
                employee.user.email.toLowerCase().includes(searchText) ||
                employee.employeeId.toLowerCase().includes(searchText) ||
                employee.designation.toLowerCase().includes(searchText)
            );
        }

        res.status(200).json({
            success: true,
            count: employees.length,
            employees
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// Get single employee
const getEmployeeById = async (req, res) => {
    try {
        const employee = await Employee.findById(req.params.id)
            .populate("user", "name email role")
            .populate("department", "name");

        if (!employee) {
            return res.status(404).json({
                success: false,
                message: "Employee not found."
            });
        }

        res.status(200).json({
            success: true,
            employee
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// Update employee
const updateEmployee = async (req, res) => {
    try {
        const {
            name,
            email,
            employeeId,
            department,
            designation,
            phone,
            dateOfJoining,
            employmentStatus,
            address
        } = req.body;

        const employee = await Employee.findById(req.params.id);

        if (!employee) {
            return res.status(404).json({
                success: false,
                message: "Employee not found."
            });
        }

        if (employeeId) {
            const duplicate = await Employee.findOne({
                employeeId,
                _id: { $ne: employee._id }
            });

            if (duplicate) {
                return res.status(400).json({
                    success: false,
                    message: "Employee ID already exists."
                });
            }

            employee.employeeId = employeeId;
        }

        const user = await User.findById(employee.user);

        if (user) {
            if (name) user.name = name;

            if (email) {
                const duplicateEmail = await User.findOne({
                    email: email.toLowerCase(),
                    _id: { $ne: user._id }
                });

                if (duplicateEmail) {
                    return res.status(400).json({
                        success: false,
                        message: "Email already exists."
                    });
                }

                user.email = email;
            }

            await user.save();
        }

        employee.department = department || null;
        employee.designation = designation || employee.designation;
        employee.phone = phone || employee.phone;
        employee.dateOfJoining = dateOfJoining || employee.dateOfJoining;
        employee.employmentStatus = employmentStatus || employee.employmentStatus;
        employee.address = address ?? employee.address;

        await employee.save();

        res.status(200).json({
            success: true,
            message: "Employee updated successfully.",
            employee
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// Delete employee
const deleteEmployee = async (req, res) => {
    try {
        const employee = await Employee.findById(req.params.id);

        if (!employee) {
            return res.status(404).json({
                success: false,
                message: "Employee not found."
            });
        }

        await User.findByIdAndDelete(employee.user);
        await employee.deleteOne();

        res.status(200).json({
            success: true,
            message: "Employee deleted successfully."
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


module.exports = {
    createEmployee,
    getEmployees,
    getEmployeeById,
    updateEmployee,
    deleteEmployee
};
