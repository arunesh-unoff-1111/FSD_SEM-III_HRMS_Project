require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("../models/user");
const Department = require("../models/department");
const Employee = require("../models/employee");

// Secure admin bootstrap script — credentials come strictly from environment variables
const run = async () => {
    const mongoUri = process.env.MONGO_URI;
    const adminEmail = (process.env.SEED_ADMIN_EMAIL || "").trim().toLowerCase();
    const adminPassword = process.env.SEED_ADMIN_PASSWORD || "";
    const adminName = (process.env.SEED_ADMIN_NAME || "HR Administrator").trim();

    if (!mongoUri) {
        console.error("MONGO_URI is required in your environment to run the seed script.");
        process.exit(1);
    }

    if (!adminEmail || adminPassword.length < 8) {
        console.error("Please set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD (min 8 chars) in your environment.");
        process.exit(1);
    }

    await mongoose.connect(mongoUri);
    console.log("Connected to MongoDB.");

    // Ensure initial admin account
    let admin = await User.findOne({ email: adminEmail });
    if (!admin) {
        const hashedPassword = await bcrypt.hash(adminPassword, 10);
        admin = await User.create({
            name: adminName,
            email: adminEmail,
            password: hashedPassword,
            role: "admin",
            isActive: true
        });
        console.log(`Created admin user: ${admin.email}`);
    } else {
        console.log(`Admin user already exists: ${admin.email}`);
    }

    // Ensure baseline departments if none exist yet
    const existingDeptCount = await Department.countDocuments();
    if (existingDeptCount === 0) {
        const defaults = [
            { name: "Human Resources", description: "Talent acquisition, onboarding, payroll, and employee relations." },
            { name: "Engineering", description: "Product development, platform architecture, and quality engineering." },
            { name: "Finance", description: "Accounting, budgeting, tax compliance, and payroll audits." },
            { name: "Operations", description: "Workplace coordination, vendor management, and daily operations." }
        ];
        await Department.insertMany(defaults);
        console.log(`Seeded ${defaults.length} default departments.`);
    }

    // Ensure admin has a linked Employee profile if none exists
    const adminEmp = await Employee.findOne({ user: admin._id });
    if (!adminEmp) {
        const hrDept = await Department.findOne({ name: "Human Resources" });
        await Employee.create({
            user: admin._id,
            employeeId: "EMP001",
            department: hrDept ? hrDept._id : null,
            designation: "Head of Human Resources",
            phone: "0000000000",
            dateOfJoining: new Date(),
            employmentStatus: "active",
            address: "Head Office"
        });
        console.log("Created linked employee profile (EMP001) for admin.");
    }

    await mongoose.disconnect();
    console.log("Seed completed successfully.");
};

run().catch((err) => {
    console.error("Seed failed:", err.message);
    process.exit(1);
});
