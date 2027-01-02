import React from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./context/AuthContext.jsx";
import { ProtectedRoute } from "./components/ProtectedRoute.jsx";
import { AppLayout } from "./layouts/AppLayout.jsx";

import { LoginPage } from "./pages/auth/LoginPage.jsx";
import { RegisterPage } from "./pages/auth/RegisterPage.jsx";
import { UnauthorizedPage } from "./pages/auth/UnauthorizedPage.jsx";
import { NotFoundPage } from "./pages/auth/NotFoundPage.jsx";
import { DashboardPage } from "./pages/dashboard/DashboardPage.jsx";
import { EmployeesPage } from "./pages/employees/EmployeesPage.jsx";
import { EmployeeDetailPage } from "./pages/employees/EmployeeDetailPage.jsx";
import { DepartmentsPage } from "./pages/departments/DepartmentsPage.jsx";
import { AttendancePage } from "./pages/attendance/AttendancePage.jsx";
import { LeavesPage } from "./pages/leaves/LeavesPage.jsx";
import { PayrollPage } from "./pages/payroll/PayrollPage.jsx";
import { ReportsPage } from "./pages/reports/ReportsPage.jsx";
import { NotificationsPage } from "./pages/notifications/NotificationsPage.jsx";
import { SettingsPage } from "./pages/settings/SettingsPage.jsx";

export default function App() {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="ns-ambient-bg flex min-h-screen flex-col items-center justify-center gap-3 text-slate-300">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-violet-600 font-display text-sm font-bold text-white shadow-[0_8px_24px_rgba(59,130,246,0.35)]">
          NH
        </div>
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-white/15 border-t-blue-400" />
      </div>
    );
  }

  return (
    <Routes>
      {/* Public Auth Routes */}
      <Route
        path="/login"
        element={isAuthenticated ? <Navigate to="/" replace /> : <LoginPage />}
      />
      <Route
        path="/register"
        element={isAuthenticated ? <Navigate to="/" replace /> : <RegisterPage />}
      />
      <Route path="/unauthorized" element={<UnauthorizedPage />} />

      {/* Protected Workspace Routes */}
      <Route
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/" element={<DashboardPage />} />

        <Route
          path="/employees"
          element={
            <ProtectedRoute allowedRoles={["admin", "manager"]}>
              <EmployeesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/employees/:id"
          element={
            <ProtectedRoute allowedRoles={["admin", "manager", "employee"]}>
              <EmployeeDetailPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/departments"
          element={
            <ProtectedRoute allowedRoles={["admin", "manager"]}>
              <DepartmentsPage />
            </ProtectedRoute>
          }
        />
        <Route path="/attendance" element={<AttendancePage />} />
        <Route path="/leaves" element={<LeavesPage />} />
        <Route path="/payroll" element={<PayrollPage />} />
        <Route
          path="/reports"
          element={
            <ProtectedRoute allowedRoles={["admin", "manager"]}>
              <ReportsPage />
            </ProtectedRoute>
          }
        />
        <Route path="/notifications" element={<NotificationsPage />} />
        <Route path="/settings" element={<SettingsPage />} />
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
