import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Users,
  Building2,
  UserCheck,
  CalendarClock,
  Wallet,
  Clock,
  ArrowRight,
  LogIn,
  LogOut
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell
} from "recharts";
import { useAuth } from "../../context/AuthContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { attendanceService, dashboardService } from "../../services/hrmsService.js";
import {
  formatCurrency,
  formatDate,
  formatTime,
  getErrorMessage
} from "../../utils/formatters.js";
import {
  EmptyState,
  ErrorNotice,
  PageHeader,
  StatCard,
  StatusLabel,
  TableSkeleton
} from "../../components/UIPrimitives.jsx";

const LEAVE_COLORS = {
  approved: "#16a34a",
  pending: "#d97706",
  rejected: "#dc2626"
};

export const DashboardPage = () => {
  const { user } = useAuth();
  const toast = useToast();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [clockBusy, setClockBusy] = useState(false);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res =
        user.role === "admin"
          ? await dashboardService.getAdmin()
          : user.role === "manager"
            ? await dashboardService.getManager()
            : await dashboardService.getEmployee();
      setData(res.data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [user.role]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleClockAction = async (action) => {
    setClockBusy(true);
    try {
      const res =
        action === "in"
          ? await attendanceService.checkIn()
          : await attendanceService.checkOut();
      toast.success(res.data.message);
      loadDashboard();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setClockBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-56 animate-pulse rounded bg-slate-200" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-xl border border-slate-200 bg-white" />
          ))}
        </div>
        <TableSkeleton rows={5} columns={4} />
      </div>
    );
  }

  if (error) {
    return (
      <div>
        <PageHeader title="Dashboard" subtitle={`Welcome, ${user.name}`} />
        <ErrorNotice message={error} onRetry={loadDashboard} />
      </div>
    );
  }

  // ADMIN DASHBOARD
  if (user.role === "admin" && data) {
    const { stats, charts, recentLeaves } = data;
    return (
      <div className="space-y-6">
        <PageHeader
          title={`Welcome back, ${user.name}`}
          subtitle="Live organization overview across workforce, attendance, leave requests, and payroll."
          actions={
            <Link
              to="/employees"
              className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-800 whitespace-nowrap shrink-0"
            >
              <span>Manage Employees</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          }
        />

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Total Employees"
            value={stats.totalEmployees}
            subtext={`${stats.activeEmployees} active · ${stats.inactiveEmployees} inactive`}
            icon={Users}
            accent="navy"
          />
          <StatCard
            label="Departments"
            value={stats.totalDepartments}
            subtext={`${stats.onLeaveEmployees} employees on leave`}
            icon={Building2}
            accent="blue"
          />
          <StatCard
            label="Present Today"
            value={stats.todayPresent}
            subtext={`${stats.todayAbsent} not yet checked in · ${stats.todaySummary.late} late`}
            icon={UserCheck}
            accent="teal"
          />
          <StatCard
            label="Pending Leaves"
            value={stats.pendingLeaves}
            subtext={`Monthly payroll: ${formatCurrency(stats.monthlyPayroll.totalNet)}`}
            icon={CalendarClock}
            accent="amber"
          />
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          {/* 7-Day Attendance Trend */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-2">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900">
                  Attendance Trend
                </h2>
                <p className="text-xs text-slate-500">Last 7 calendar days</p>
              </div>
              <Link to="/attendance" className="text-xs font-medium text-blue-700 hover:underline">
                View log
              </Link>
            </div>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={charts.attendanceTrend}>
                  <defs>
                    <linearGradient id="presentGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0d9488" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="#0d9488" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="date" tick={{ fontSize: 12, fill: "#64748b" }} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "#64748b" }} axisLine={false} tickLine={false} />
                  <Tooltip />
                  <Area type="monotone" dataKey="present" name="Present" stroke="#0d9488" strokeWidth={2} fill="url(#presentGrad)" />
                  <Area type="monotone" dataKey="late" name="Late" stroke="#d97706" strokeWidth={2} fill="none" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Leave Status Pie */}
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="font-display text-base font-semibold text-slate-900">Leave Breakdown</h2>
            <p className="text-xs text-slate-500">All requests by status</p>
            {charts.leaveStats.length === 0 ? (
              <div className="flex h-64 items-center justify-center text-sm text-slate-400">
                No leave requests recorded yet.
              </div>
            ) : (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={charts.leaveStats}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={52}
                      outerRadius={82}
                      paddingAngle={3}
                    >
                      {charts.leaveStats.map((entry) => (
                        <Cell key={entry.name} fill={LEAVE_COLORS[entry.name] || "#64748b"} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
                <div className="-mt-6 flex flex-wrap justify-center gap-4 text-xs text-slate-600">
                  {charts.leaveStats.map((entry) => (
                    <span key={entry.name} className="capitalize tabular-nums">
                      {entry.name}: {entry.value}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Department Distribution */}
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900">
                  Headcount by Department
                </h2>
                <p className="text-xs text-slate-500">Live assigned employees</p>
              </div>
              <Link to="/departments" className="text-xs font-medium text-blue-700 hover:underline">
                Departments
              </Link>
            </div>
            {charts.departmentDistribution.length === 0 ? (
              <div className="flex h-56 items-center justify-center text-sm text-slate-400">
                Add departments and employees to see distribution.
              </div>
            ) : (
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={charts.departmentDistribution}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 12, fill: "#64748b" }} axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "#64748b" }} axisLine={false} tickLine={false} />
                    <Tooltip />
                    <Bar dataKey="count" name="Employees" fill="#1d4ed8" radius={[6, 6, 0, 0]} maxBarSize={44} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* Recent Leave Requests */}
          <div className="rounded-xl border border-slate-200 bg-white">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <h2 className="font-display text-base font-semibold text-slate-900">
                Recent Leave Requests
              </h2>
              <Link to="/leaves" className="text-xs font-medium text-blue-700 hover:underline">
                Review all
              </Link>
            </div>
            {recentLeaves.length === 0 ? (
              <p className="px-5 py-10 text-center text-sm text-slate-500">
                No recent leave applications.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {recentLeaves.map((leave) => (
                  <div key={leave._id} className="flex items-center justify-between gap-3 px-5 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-900">
                        {leave.employee?.user?.name || "Employee"}
                      </p>
                      <p className="text-xs text-slate-500 capitalize">
                        {leave.leaveType} · {leave.totalDays} day(s) · {formatDate(leave.startDate)}
                      </p>
                    </div>
                    <StatusLabel status={leave.status} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // MANAGER DASHBOARD
  if (user.role === "manager" && data) {
    const { stats, charts, recentLeaves, departments, team } = data;
    return (
      <div className="space-y-6">
        <PageHeader
          title={`Manager Dashboard`}
          subtitle={
            departments.length > 0
              ? `Managing: ${departments.map((d) => d.name).join(", ")}`
              : "No department assigned yet. Contact HR to assign your team."
          }
          actions={
            <Link
              to="/leaves"
              className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 whitespace-nowrap shrink-0"
            >
              Review Leave Requests
            </Link>
          }
        />

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Team Size" value={stats.teamSize} icon={Users} accent="navy" />
          <StatCard label="Present Today" value={stats.todayPresent} icon={UserCheck} accent="teal" />
          <StatCard label="Not Checked In" value={stats.todayAbsent} icon={Clock} accent="slate" />
          <StatCard label="Pending Leaves" value={stats.pendingLeaves} icon={CalendarClock} accent="amber" />
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="mb-4 font-display text-base font-semibold text-slate-900">
              Team Attendance (7 Days)
            </h2>
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.attendanceTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="date" tick={{ fontSize: 12, fill: "#64748b" }} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "#64748b" }} axisLine={false} tickLine={false} />
                  <Tooltip />
                  <Bar dataKey="present" name="Present" fill="#0d9488" radius={[5, 5, 0, 0]} />
                  <Bar dataKey="late" name="Late" fill="#d97706" radius={[5, 5, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <h2 className="font-display text-base font-semibold text-slate-900">
                Recent Team Leaves
              </h2>
              <Link to="/leaves" className="text-xs font-medium text-blue-700 hover:underline">
                View all
              </Link>
            </div>
            {recentLeaves.length === 0 ? (
              <p className="px-5 py-10 text-center text-sm text-slate-500">
                No leave requests in your department.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {recentLeaves.map((leave) => (
                  <div key={leave._id} className="flex items-center justify-between gap-3 px-5 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-900">
                        {leave.employee?.user?.name || "Team Member"}
                      </p>
                      <p className="text-xs text-slate-500 capitalize">
                        {leave.leaveType} · {leave.totalDays} day(s) · {formatDate(leave.startDate)}
                      </p>
                    </div>
                    <StatusLabel status={leave.status} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {team.length > 0 && (
          <div className="rounded-xl border border-slate-200 bg-white">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <h2 className="font-display text-base font-semibold text-slate-900">Team Members</h2>
              <Link to="/employees" className="text-xs font-medium text-blue-700 hover:underline">
                Directory
              </Link>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-100 text-xs font-medium text-slate-500">
                  <tr>
                    <th className="px-5 py-3">ID</th>
                    <th className="px-5 py-3">Name</th>
                    <th className="px-5 py-3">Designation</th>
                    <th className="px-5 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {team.map((emp) => (
                    <tr key={emp._id} className="hover:bg-slate-50">
                      <td className="px-5 py-3 font-mono text-xs text-slate-600">{emp.employeeId}</td>
                      <td className="px-5 py-3 font-medium text-slate-900">{emp.user?.name}</td>
                      <td className="px-5 py-3 text-slate-600">{emp.designation}</td>
                      <td className="px-5 py-3"><StatusLabel status={emp.employmentStatus} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    );
  }

  // EMPLOYEE DASHBOARD
  return (
    <div className="space-y-6">
      <PageHeader
        title={`Hello, ${user.name}`}
        subtitle={
          data?.employee
            ? `${data.employee.designation} · ${data.employee.department?.name || "Unassigned"} · ${data.employee.employeeId}`
            : "Your account is active. HR has not yet linked an employee profile."
        }
      />

      {!data?.hasEmployeeProfile ? (
        <EmptyState
          icon={Users}
          title="Employee profile pending setup"
          description="Your login is active, but HR needs to link your employee ID, department, and leave balances before you can mark attendance or apply for leave."
        />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label="Casual Leave Left"
              value={data.leaveBalance.casual}
              subtext="Days available"
              icon={CalendarClock}
              accent="blue"
            />
            <StatCard
              label="Sick Leave Left"
              value={data.leaveBalance.sick}
              subtext="Days available"
              icon={CalendarClock}
              accent="teal"
            />
            <StatCard
              label="Earned Leave Left"
              value={data.leaveBalance.earned}
              subtext="Days available"
              icon={CalendarClock}
              accent="navy"
            />
            <StatCard
              label="Latest Net Pay"
              value={data.latestPayroll ? formatCurrency(data.latestPayroll.netSalary) : "—"}
              subtext={
                data.latestPayroll
                  ? `Month ${data.latestPayroll.month}/${data.latestPayroll.year} · ${data.latestPayroll.status}`
                  : "No salary slip yet"
              }
              icon={Wallet}
              accent="emerald"
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            {/* Today's Check-in Card */}
            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="font-display text-base font-semibold text-slate-900">
                    Today's Attendance
                  </h2>
                  <p className="mt-0.5 text-sm text-slate-500">{formatDate(new Date())}</p>
                </div>
                {data.todayAttendance && <StatusLabel status={data.todayAttendance.status} />}
              </div>

              <div className="mt-5 grid grid-cols-2 gap-4 border-y border-slate-100 py-4">
                <div>
                  <p className="text-xs text-slate-500">Check In</p>
                  <p className="mt-1 font-mono text-lg font-semibold text-slate-900 tabular-nums">
                    {data.todayAttendance ? formatTime(data.todayAttendance.checkIn) : "—"}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Check Out</p>
                  <p className="mt-1 font-mono text-lg font-semibold text-slate-900 tabular-nums">
                    {data.todayAttendance?.checkOut ? formatTime(data.todayAttendance.checkOut) : "—"}
                  </p>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-3">
                {!data.todayAttendance ? (
                  <button
                    type="button"
                    disabled={clockBusy}
                    onClick={() => handleClockAction("in")}
                    className="inline-flex items-center gap-2 rounded-lg bg-teal-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-teal-700 disabled:opacity-60"
                  >
                    <LogIn className="h-4 w-4" />
                    <span>{clockBusy ? "Checking in..." : "Check In"}</span>
                  </button>
                ) : !data.todayAttendance.checkOut ? (
                  <button
                    type="button"
                    disabled={clockBusy}
                    onClick={() => handleClockAction("out")}
                    className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-800 disabled:opacity-60"
                  >
                    <LogOut className="h-4 w-4" />
                    <span>{clockBusy ? "Checking out..." : "Check Out"}</span>
                  </button>
                ) : (
                  <p className="text-sm text-slate-600 tabular-nums">
                    Shift completed · {Number(data.todayAttendance.workingHours || 0).toFixed(2)} hours logged
                  </p>
                )}
                <Link to="/attendance" className="text-sm font-medium text-blue-700 hover:underline">
                  View history
                </Link>
              </div>
            </div>

            {/* Recent Leave Requests */}
            <div className="rounded-xl border border-slate-200 bg-white">
              <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                <h2 className="font-display text-base font-semibold text-slate-900">
                  Recent Leave Applications
                </h2>
                <Link to="/leaves" className="text-xs font-medium text-blue-700 hover:underline">
                  Apply / View
                </Link>
              </div>
              {data.recentLeaves.length === 0 ? (
                <p className="px-5 py-10 text-center text-sm text-slate-500">
                  You have not submitted any leave requests yet.
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {data.recentLeaves.map((leave) => (
                    <div key={leave._id} className="flex items-center justify-between gap-3 px-5 py-3">
                      <div>
                        <p className="text-sm font-medium capitalize text-slate-900">
                          {leave.leaveType} Leave
                        </p>
                        <p className="text-xs text-slate-500">
                          {formatDate(leave.startDate)} – {formatDate(leave.endDate)} · {leave.totalDays} day(s)
                        </p>
                      </div>
                      <StatusLabel status={leave.status} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
};
