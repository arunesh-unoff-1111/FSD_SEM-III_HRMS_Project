# Northstar HR — Human Resource Management System (HRMS)

A full-stack **MERN** Human Resource Management System built strictly with **JavaScript & JSX** (zero TypeScript). It centralizes employee records, departments, daily attendance, leave workflows, monthly payroll with printable salary slips, notifications, and role-based analytics dashboards.

---

## 1. Project Overview

Northstar HR serves three distinct user roles with strict server-side authorization:

| Role | Access & Responsibilities |
|---|---|
| **Admin / HR** | Full system access: manage employees, departments, attendance records, leave approvals, payroll generation, salary slips, analytics dashboards, and reports. |
| **Manager** | View and manage assigned department team members, department attendance, department leave approvals/rejections, and departmental reports. |
| **Employee** | Self-service workspace: personal profile, daily check-in/check-out, attendance history, leave application & balance tracking, personal salary slips, and notifications. |

---

## 2. Technology Stack (JavaScript Only)

- **Frontend (`frontend/`)**: React 19 (JSX), Vite 6, React Router DOM 7, Axios, Tailwind CSS v4, Recharts, Lucide React, Context API
- **Backend (`backend/`)**: Node.js, Express 5 (CommonJS), Mongoose 9, JWT (`jsonwebtoken`), password hashing (`bcryptjs`), Helmet, CORS, dotenv
- **Database**: MongoDB Atlas

---

## 3. Project Structure

```text
├── backend/
│   ├── config/db.js               # Mongoose connection (fast-fail offline handling)
│   ├── controllers/               # Auth, Employee, Department, Attendance, Leave, Payroll, Notification, Dashboard
│   ├── middleware/                # JWT auth/RBAC & centralized error handler
│   ├── models/                    # 7 Mongoose collections
│   ├── routes/                    # REST API routers
│   ├── scripts/seed.js            # Env-driven initial admin & department bootstrap
│   ├── utils/                     # JWT helper, validators, department scope, notifications
│   ├── server.js                  # Express 5 entry point
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── assets/                # Architectural visual for auth pages
│   │   ├── components/            # Modal, ConfirmDialog, StatusLabel, StatCard, ProtectedRoute
│   │   ├── context/               # AuthContext (in-memory JWT), ToastContext
│   │   ├── layouts/               # AppLayout (collapsible sidebar, header, bell & profile menu)
│   │   ├── pages/                 # Auth, Dashboard, Employees, Departments, Attendance, Leaves, Payroll, Reports, Notifications, Settings
│   │   ├── services/              # Axios client & API service functions
│   │   ├── utils/                 # Formatting, CSV export, date math, safe URL validation
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── index.html
│   ├── vite.config.js
│   ├── vercel.json
│   ├── .env.example
│   └── package.json
├── render.yaml                    # Render blueprint for backend deployment
├── .env.example
└── package.json                   # Root workspace scripts
```

---

## 4. Installation & Local Setup

### Prerequisites
- Node.js 18+ (recommended Node 22) and npm
- A **MongoDB Atlas** cluster (or local MongoDB server)

### Option A: Run Backend & Frontend Separately

1. **Install dependencies from root**:
   ```bash
   npm install
   ```

2. **Configure environment variables** in `backend/.env` (copy from `backend/.env.example`):
   ```env
   PORT=5000
   MONGO_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/hrms?retryWrites=true&w=majority
   JWT_SECRET=<generate-a-long-random-secret>
   CLIENT_URL=http://localhost:5173
   NODE_ENV=development
   ```

3. **Optional — Bootstrap initial Admin & default departments**:
   ```bash
   SEED_ADMIN_NAME="HR Admin" SEED_ADMIN_EMAIL="admin@company.com" SEED_ADMIN_PASSWORD="StrongPassword123" npm run seed
   ```
   *(Alternatively, open `/login` with an empty database and click **First-time Admin Setup** — the one-time setup endpoint automatically locks itself once an Admin account exists.)*

4. **Start the Backend API**:
   ```bash
   npm run dev:backend
   ```

5. **Start the React Frontend (in a second terminal)**:
   ```bash
   npm run dev:frontend
   ```
   Visit `http://localhost:5173`. Vite proxies `/api` requests to `http://localhost:5000`.

### Option B: Single-Process Production Mode
```bash
npm run build
npm start
```
The Express backend serves the compiled React app from `frontend/dist` alongside `/api/*`.

---

## 5. Database Schema Documentation (7 Collections)

| Collection | Key Fields & Constraints |
|---|---|
| `users` | `name`, `email` (unique, lowercase), `password` (bcrypt hash, `select: false`), `role` (`admin \| manager \| employee`), `isActive`, `passwordChangedAt`, `resetPasswordToken`, `resetPasswordExpires`, timestamps |
| `employees` | `user` (ObjectId → `User`, unique), `employeeId` (unique, uppercase), `department` (ObjectId → `Department`), `designation`, `phone`, `dateOfJoining`, `employmentStatus` (`active \| inactive \| on-leave`), `address`, `profileImage`, `baseSalary`, `leaveBalance` (`casual: 12`, `sick: 10`, `earned: 15`), timestamps |
| `departments` | `name` (unique), `description`, `head` (ObjectId → `User`), `isActive`, timestamps |
| `attendance` | `employee` (ObjectId → `Employee`), `date` (`YYYY-MM-DD`), `checkIn`, `checkOut`, `workingHours`, `status` (`present \| absent \| late \| half-day \| on-leave`), `notes`, unique index `(employee, date)` |
| `leaves` | `employee` (ObjectId → `Employee`), `department` (ObjectId → `Department`), `leaveType` (`casual \| sick \| earned`), `startDate`, `endDate`, `totalDays`, `reason`, `status` (`pending \| approved \| rejected`), `reviewedBy` (ObjectId → `User`), `reviewRemarks`, `reviewedAt` |
| `payroll` | `employee` (ObjectId → `Employee`), `month` (1–12), `year`, `basicSalary`, `allowances`, `bonuses`, `deductions`, `tax`, `netSalary` (auto-calculated server-side), `status` (`draft \| processed \| paid`), `paymentDate`, `notes`, `generatedBy`, unique index `(employee, month, year)` |
| `notifications` | `recipient` (ObjectId → `User`), `title`, `message`, `type` (`leave \| attendance \| payroll \| system`), `link`, `isRead`, timestamps |

**Payroll Formula:**
```
Net Salary = Basic Salary + Allowances + Bonuses - Deductions - Tax
```

---

## 6. Entity-Relationship (ER) Diagram

```mermaid
erDiagram
    USERS ||--o| EMPLOYEES : "links to"
    USERS ||--o{ DEPARTMENTS : "heads (manager)"
    USERS ||--o{ LEAVES : "reviews"
    USERS ||--o{ PAYROLL : "generates"
    USERS ||--o{ NOTIFICATIONS : "receives"
    DEPARTMENTS ||--o{ EMPLOYEES : "contains"
    DEPARTMENTS ||--o{ LEAVES : "scoped to"
    EMPLOYEES ||--o{ ATTENDANCE : "logs"
    EMPLOYEES ||--o{ LEAVES : "applies for"
    EMPLOYEES ||--o{ PAYROLL : "paid via"

    USERS {
        ObjectId _id PK
        string name
        string email UK
        string password
        string role
        boolean isActive
    }
    DEPARTMENTS {
        ObjectId _id PK
        string name UK
        string description
        ObjectId head FK
    }
    EMPLOYEES {
        ObjectId _id PK
        ObjectId user FK
        string employeeId UK
        ObjectId department FK
        string designation
        string employmentStatus
        number baseSalary
    }
    ATTENDANCE {
        ObjectId _id PK
        ObjectId employee FK
        string date
        date checkIn
        date checkOut
        number workingHours
        string status
    }
    LEAVES {
        ObjectId _id PK
        ObjectId employee FK
        ObjectId department FK
        string leaveType
        date startDate
        date endDate
        number totalDays
        string status
    }
    PAYROLL {
        ObjectId _id PK
        ObjectId employee FK
        number month
        number year
        number basicSalary
        number netSalary
        string status
    }
    NOTIFICATIONS {
        ObjectId _id PK
        ObjectId recipient FK
        string title
        string type
        boolean isRead
    }
```

---

## 7. REST API Documentation

All protected endpoints require `Authorization: Bearer <JWT>`.

### Health & Authentication
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/health` | Public | Server & DB connection status |
| `GET` | `/api/auth/setup-status` | Public | Checks DB status & whether first-run admin setup is available |
| `POST` | `/api/auth/setup-admin` | Public (one-time) | Creates first Admin account (locked once any Admin exists) |
| `POST` | `/api/auth/register` | Public | Registers an `employee` role account |
| `POST` | `/api/auth/login` | Public | Authenticates user and returns JWT + profile |
| `POST` | `/api/auth/logout` | Authenticated | Signs out current session |
| `GET` | `/api/auth/me` | Authenticated | Fetches user + linked employee profile |
| `PUT` | `/api/auth/profile` | Authenticated | Updates own name, phone, address |
| `PUT` | `/api/auth/change-password` | Authenticated | Verifies old password, updates hash, rotates JWT |
| `POST` | `/api/auth/forgot-password` | Public | Issues 15-min password reset token |
| `POST` | `/api/auth/reset-password` | Public | Resets password using valid token |
| `GET` | `/api/auth/users` | Admin | Lists users for department head assignment |

### Employees & Departments
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/employees/me` | Authenticated | Own employee record |
| `GET` | `/api/employees` | Admin, Manager | Search, filter, sort, paginate (manager dept-scoped) |
| `POST` | `/api/employees` | Admin | Creates linked User + Employee record |
| `GET` | `/api/employees/:id` | Admin, Manager, Self | Employee profile + recent attendance & leaves |
| `PUT` | `/api/employees/:id` | Admin | Updates employee & linked account details |
| `DELETE` | `/api/employees/:id` | Admin | Deletes employee & cleans up related records |
| `GET` | `/api/departments` | Authenticated | Lists departments with live employee counts |
| `GET` | `/api/departments/:id` | Admin, Manager | Department details + team roster |
| `POST` | `/api/departments` | Admin | Creates department |
| `PUT` | `/api/departments/:id` | Admin | Updates department & promotes assigned head to `manager` |
| `DELETE` | `/api/departments/:id` | Admin | Safe delete (blocked while employees remain assigned) |

### Attendance, Leaves, Payroll, Notifications & Analytics
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/api/attendance/check-in` (`/checkin`) | Authenticated | Daily check-in (duplicate guarded, late detection after 9:30 AM) |
| `POST` | `/api/attendance/check-out` (`/checkout`) | Authenticated | Daily check-out & working hours calculation |
| `GET` | `/api/attendance/today` | Authenticated | Current user's today status |
| `GET` | `/api/attendance/my` | Authenticated | Personal monthly attendance history |
| `GET` | `/api/attendance` | Admin, Manager | Filtered attendance log (manager dept-scoped) |
| `POST` | `/api/attendance` | Admin | Manual mark/update attendance entry |
| `GET` | `/api/attendance/report` | Admin, Manager | Monthly attendance summary by employee |
| `GET` | `/api/leaves/balance` | Authenticated | Casual/Sick/Earned leave balances |
| `GET` | `/api/leaves/my` | Authenticated | Own leave history |
| `GET` | `/api/leaves` | Authenticated | Role-scoped leave list |
| `POST` | `/api/leaves` | Authenticated | Apply for leave (overlap & balance validated) |
| `PUT` | `/api/leaves/:id/status` | Admin, Manager | Approve/reject with remarks & balance deduction |
| `GET` | `/api/payroll/my` | Authenticated | Own salary history |
| `GET` | `/api/payroll` | Authenticated | Admin all / Employee & Manager self-only |
| `GET` | `/api/payroll/:id` | Admin, Owner | Salary slip detail |
| `POST` | `/api/payroll` | Admin | Generate monthly payroll (server computes net salary) |
| `PUT` | `/api/payroll/:id` | Admin | Update amounts/status & notify employee |
| `DELETE` | `/api/payroll/:id` | Admin | Delete payroll record |
| `GET` | `/api/notifications` | Authenticated | List notifications + unread count |
| `PATCH` | `/api/notifications/:id/read` | Authenticated | Mark single notification read |
| `PATCH` | `/api/notifications/read-all` | Authenticated | Mark all read |
| `DELETE` | `/api/notifications/:id` | Authenticated | Delete notification |
| `GET` | `/api/dashboard/admin` | Admin | Live org KPIs, charts & recent leaves |
| `GET` | `/api/dashboard/manager` | Manager, Admin | Department-scoped KPIs & trend chart |
| `GET` | `/api/dashboard/employee` | Authenticated | Self-service summary |
| `GET` | `/api/dashboard/reports` | Admin, Manager | Department & payroll trend aggregations |

---

## 8. Deployment Guide

### 1. Database — MongoDB Atlas
1. Create a free M0 cluster on MongoDB Atlas.
2. Create a database user with read/write privileges and allow network access (`0.0.0.0/0` for Render, or specific IPs).
3. Copy your `mongodb+srv://...` connection string.

### 2. Backend — Render
1. Push this repo to GitHub.
2. On Render, create a new **Web Service** (or use `render.yaml` Blueprint) with **Root Directory:** `backend`.
3. Build command: `npm install`, Start command: `node server.js`.
4. Add Environment Variables: `MONGO_URI`, `JWT_SECRET`, `CLIENT_URL` (your Vercel URL), `NODE_ENV=production`.
5. Verify `GET https://<your-render-url>/api/health` returns `databaseConnected: true`.

### 3. Frontend — Vercel
1. Import the same GitHub repository into Vercel with **Root Directory:** `frontend`.
2. Framework preset: **Vite**, Build command: `npm run build`, Output directory: `dist`.
3. Add Environment Variable: `VITE_API_URL=https://<your-render-url>/api`.
4. Deploy (`frontend/vercel.json` handles SPA route rewrites automatically).

---

## 9. Testing Checklist

- [ ] Admin login, invalid login error, logout, protected route redirects
- [ ] First-time Admin setup locks automatically after creation
- [ ] Public registration creates `employee` role (never `admin`)
- [ ] Employee CRUD, duplicate email/ID rejection, search, department/status filters, pagination, CSV export
- [ ] Department CRUD, head assignment auto-promotes to `manager`, delete blocked when employees assigned
- [ ] Attendance check-in/out, duplicate check-in blocked, late status after 9:30 AM, working hours calculated
- [ ] Leave apply, date/overlap validation, balance deduction on approve, self-approval blocked for managers
- [ ] Payroll creation, Net Salary formula check, status transition notifications, printable PDF salary slip
- [ ] Role-based dashboard charts match real database records
- [ ] Notification read/unread, mark all read, delete
- [ ] Profile update & password change invalidates prior tokens
- [ ] Mobile responsive sidebar drawer & horizontal table scrolling

### Screenshots Checklist (for submission)
1. Login & First-time Admin Setup screen
2. Admin Dashboard (KPIs + Recharts graphs)
3. Employees directory & Add Employee modal
4. Employee Profile detail page
5. Departments cards & Team Roster modal
6. Attendance check-in/out widget & monthly log
7. Leave Management balances & approval modal
8. Payroll table & printable Salary Slip preview
9. Reports & Analytics charts
10. Mobile viewport screenshot

---

## 10. Final Project Report Outline

1. Title Page, Certificate & Abstract
2. Introduction, Problem Statement & Objectives
3. Requirement Analysis (Functional & Non-Functional, Role Matrix)
4. System Architecture (MERN stack diagram, JWT auth flow)
5. Database Design (Collections, Indexes, ER Diagram)
6. Module-wise Implementation & API Reference
7. Security Considerations (bcrypt, JWT, RBAC, Validation, CORS, Helmet)
8. Testing & Verification Results
9. Screenshots & Deployment Setup
10. Limitations, Future Scope & Conclusion

---

## 11. Viva Questions & Answers

1. **Why did you use MongoDB + Mongoose?**
   MongoDB provides flexible JSON-like documents ideal for nested leave balances and evolving HR schemas, while Mongoose adds schema validation, ObjectId references, unique compound indexes (e.g., `employee + date`), and `pre("validate")` hooks.
2. **How is password security implemented?**
   Passwords are never stored in plain text or returned in API responses (`select: false` on the Mongoose schema). They are hashed with `bcryptjs` (salt rounds = 10) before saving.
3. **How does JWT authentication and RBAC work?**
   Upon login, the server signs a JWT containing `{ id, role }` expiring in 1 day. The client sends `Authorization: Bearer <token>` held in React memory (not `localStorage`). `protect` verifies the signature, checks `isActive` and `passwordChangedAt`, and `authorizeRoles(...)` restricts endpoints by role.
4. **How do you prevent privilege escalation during public signup?**
   `POST /api/auth/register` ignores any `role` sent by the client and hardcodes `role: "employee"`. Admin accounts can only be created via the env-driven `seed.js` script or the one-time locked `setup-admin` endpoint.
5. **How is duplicate attendance or invalid check-out prevented?**
   A compound unique index `{ employee: 1, date: 1 }` prevents duplicate entries per day at the database level, and the controller checks for an existing check-in before allowing check-out.
6. **How is leave overlap handled?**
   Before saving a leave application, MongoDB queries for any `pending` or `approved` leave where `startDate <= requestedEnd && endDate >= requestedStart`.
7. **Where is Net Salary calculated?**
   Always server-side inside the Payroll controller and Mongoose `pre("validate")` hook (`Basic + Allowances + Bonuses - Deductions - Tax`), never trusting client-submitted totals.
8. **How are managers restricted to their own department?**
   `backend/utils/departmentScope.js` resolves the departments headed by the logged-in manager and filters employees, attendance, leaves, and reports using `$in: deptIds`.
9. **Why is `frontend/vercel.json` needed?**
   Because React Router handles paths like `/employees` and `/payroll` on the client side; rewriting unknown paths to `index.html` prevents 404 errors on browser refresh.
10. **What happens if MongoDB is deleted of a department that still has staff?**
    `deleteDepartment` counts assigned employees first and returns HTTP `409 Conflict` if any employees remain, preserving referential integrity.