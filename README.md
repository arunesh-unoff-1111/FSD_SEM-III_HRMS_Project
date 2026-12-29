# Human Resource Management System (HRMS)

A full-stack Human Resource Management System developed using the MERN stack (MongoDB, Express.js, React.js and Node.js).

## About the Project

The Human Resource Management System is a web-based application designed to simplify and centralize HR operations within an organization.
It provides a platform for managing employee records, departments, attendance, leave applications and payroll information.
The application supports three different user roles: Admin/HR, Manager and Employee. Each role has specific permissions and access to relevant functionalities.

## Project Objectives

- Centralize employee information.
- Manage departments and designations.
- Track employee attendance.
- Simplify leave application and approval.
- Manage employee payroll information.
- Provide dashboards and HR reports.
- Implement secure authentication and role-based authorization.

## Technology Stack

### Frontend
- React.js
- React Router DOM
- Axios
- Bootstrap

### Backend
- Node.js
- Express.js
- MongoDB
- Mongoose

### Authentication and Security
- JSON Web Token (JWT)
- bcrypt

### Development Tools
- Visual Studio Code
- Git and GitHub
- Postman
- MongoDB Atlas

## User Roles

### 1. Admin / HR
- Manage employee records.
- Create and manage departments.
- Manage attendance records.
- Monitor and manage leave requests.
- Manage payroll.
- View dashboard and reports.

### 2. Manager
- View team information.
- View team attendance.
- Approve or reject team leave requests.

### 3. Employee
- View personal profile.
- Mark check-in and check-out.
- Apply for leave.
- View leave history and balance.
- View permitted payroll information.

## Functional Modules

| Module | Description |
|---|---|
| Authentication | Login, registration and role-based access |
| Employee Management | Employee CRUD, search and filtering |
| Department Management | Department creation and management |
| Attendance Management | Check-in, check-out and attendance history |
| Leave Management | Leave application and approval workflow |
| Payroll Management | Salary calculation and salary history |
| Dashboard & Reports | Employee statistics and HR analytics |

## Project Structure

```text
HRMS/
│
├── backend/
│   ├── config/
│   ├── controllers/
│   ├── models/
│   ├── routes/
│   ├── middleware/
│   ├── server.js
│   └── package.json
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── layouts/
│   │   ├── services/
│   │   └── context/
│   └── package.json
│
└── README.md
```

## Installation and Setup

### Prerequisites

Make sure the following are installed:

- Node.js
- npm
- MongoDB Atlas account
- Git

### 1. Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd HRMS
```

### 2. Backend Setup

```bash
cd backend
npm install
```

Create a `.env` file inside the backend folder and configure:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_secret_key
```

### 3. Frontend Setup

Open another terminal:

```bash
cd frontend
npm install
```

### 4. Run the Application

Start the backend:

```bash
cd backend
npm run dev
```

Start the frontend in another terminal:

```bash
cd frontend
npm run dev
```

*The development commands and scripts will be configured during implementation.*

## Database Collections

The application will use the following MongoDB collections:

- Users
- Employees
- Departments
- Attendance
- Leaves
- Payroll
- Notifications

## Project Development Status

**Current Status: Initial Setup**

- [x] Project folder creation
- [x] Development environment setup
- [x] Project documentation started
- [ ] Backend configuration
- [ ] MongoDB connection
- [ ] Authentication and authorization
- [ ] Employee management
- [ ] Department management
- [ ] Attendance management
- [ ] Leave management
- [ ] Payroll management
- [ ] Dashboard and reports
- [ ] Testing
- [ ] Deployment

## Future Enhancements

- Email notifications for leave approvals.
- PDF salary slip generation.
- Employee document uploads.
- Export employee data to Excel.
- Interactive dashboard charts.
- Real-time notifications.

## Academic Project

This project is developed as part of the MERN Stack Project Assignment.

**Project:** Human Resource Management System

**Technology:** MERN Stack

**Development:** Individual Academic Project

**Repository:** GitHub

---

*Developed for learning and demonstrating full-stack web development using the MERN stack.*