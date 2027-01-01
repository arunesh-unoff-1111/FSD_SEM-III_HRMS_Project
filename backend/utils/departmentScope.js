const Department = require("../models/department");
const Employee = require("../models/employee");

// Resolves all department IDs managed by a given manager user
const getManagedDepartmentIds = async (userId) => {
    const departments = await Department.find({ head: userId }).select("_id");
    const ids = departments.map((dept) => dept._id);

    // Fallback: include the manager's own assigned department if none explicitly headed yet
    if (ids.length === 0) {
        const ownEmployee = await Employee.findOne({ user: userId }).select("department");
        if (ownEmployee && ownEmployee.department) {
            ids.push(ownEmployee.department);
        }
    }

    return ids;
};

const getManagedEmployeeIds = async (userId) => {
    const deptIds = await getManagedDepartmentIds(userId);
    if (deptIds.length === 0) return { deptIds: [], employeeIds: [] };
    const employees = await Employee.find({ department: { $in: deptIds } }).select("_id");
    return {
        deptIds,
        employeeIds: employees.map((e) => e._id)
    };
};

module.exports = {
    getManagedDepartmentIds,
    getManagedEmployeeIds
};
