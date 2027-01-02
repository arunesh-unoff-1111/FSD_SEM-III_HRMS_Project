import React, { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Clock,
  LogIn,
  LogOut,
  Award,
  Download,
  LayoutGrid,
  List,
  Building2,
  Calendar,
  MapPin,
  Wallet
} from "lucide-react";
import { employeeService } from "../../services/hrmsService.js";
import {
  exportToCSV,
  formatCurrency,
  formatDate,
  formatTime,
  getErrorMessage,
  getRoleLabel
} from "../../utils/formatters.js";
import {
  ErrorNotice,
  GlassPanel,
  MetricTile,
  SectionTitle,
  StatusLabel,
  TableSkeleton,
  UserAvatar
} from "../../components/UIPrimitives.jsx";

const computeAverageTime = (dates) => {
  const valid = dates
    .filter(Boolean)
    .map((val) => new Date(val))
    .filter((d) => !Number.isNaN(d.getTime()));
  if (valid.length === 0) return "—";
  const avgMins =
    valid.reduce((sum, d) => sum + d.getHours() * 60 + d.getMinutes(), 0) / valid.length;
  const hrs = Math.floor(avgMins / 60);
  const mins = Math.round(avgMins % 60);
  return `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}`;
};

export const EmployeeDetailPage = () => {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [viewMode, setViewMode] = useState("grid");

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError("");
      try {
        const res = await employeeService.getById(id);
        setData(res.data);
      } catch (err) {
        setError(getErrorMessage(err));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  const metrics = useMemo(() => {
    const list = data?.recentAttendance || [];
    return {
      total: list.length,
      avgIn: computeAverageTime(list.map((r) => r.checkIn)),
      avgOut: computeAverageTime(list.map((r) => r.checkOut))
    };
  }, [data]);

  const handleDownloadInfo = () => {
    if (!data?.employee) return;
    const emp = data.employee;
    exportToCSV(
      `${emp.employeeId}-profile.csv`,
      ["Employee ID", "Name", "Email", "Phone", "Department", "Designation", "Role", "Joined", "Status", "Base Salary"],
      [
        [
          emp.employeeId,
          emp.user?.name || "",
          emp.user?.email || "",
          emp.phone || "",
          emp.department?.name || "Unassigned",
          emp.designation || "",
          getRoleLabel(emp.user?.role),
          formatDate(emp.dateOfJoining),
          emp.employmentStatus,
          emp.baseSalary ?? 0
        ]
      ]
    );
  };

  if (loading) return <TableSkeleton rows={6} columns={3} />;
  if (error) return <ErrorNotice message={error} />;
  if (!data?.employee) return null;

  const { employee, recentAttendance, recentLeaves } = data;

  return (
    <div className="space-y-6">
      <Link
        to="/employees"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-400 transition-colors hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Back to Employees</span>
      </Link>

      {/* Signature Reference Image 2 "Detail Employee" Glass Hero Panel */}
      <GlassPanel className="p-5 sm:p-7">
        <SectionTitle
          title="Detail Employee"
          actions={
            <div className="flex flex-wrap items-center gap-2.5">
              <StatusLabel status={employee.employmentStatus} />
              <button
                type="button"
                onClick={handleDownloadInfo}
                className="ns-btn-teal px-3.5 py-2 text-xs"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Download Info</span>
              </button>
            </div>
          }
        />

        <div className="mt-6 flex flex-col gap-6 sm:flex-row sm:items-center">
          <UserAvatar src={employee.profileImage} name={employee.user?.name} size="xl" />
          <div className="min-w-0 flex-1">
            <h1 className="font-display text-2xl font-bold tracking-tight text-white">
              {employee.user?.name}
            </h1>
            <div className="mt-3.5 grid gap-4 sm:grid-cols-3 sm:divide-x sm:divide-white/[0.08]">
              <div className="min-w-0">
                <p className="text-xs text-slate-400">Role</p>
                <p className="mt-1 truncate text-sm font-semibold text-white">
                  {employee.designation}
                </p>
              </div>
              <div className="min-w-0 sm:pl-4">
                <p className="text-xs text-slate-400">Phone Number</p>
                <p className="mt-1 truncate text-sm font-semibold text-white tabular-nums">
                  {employee.phone || "—"}
                </p>
              </div>
              <div className="min-w-0 sm:pl-4">
                <p className="text-xs text-slate-400">Email Address</p>
                <p className="mt-1 truncate text-sm font-semibold text-white">
                  {employee.user?.email || "—"}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* 4 Summary Metric Tiles */}
        <div className="mt-6 grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
          <MetricTile
            icon={LogIn}
            value={metrics.total}
            label="Recent Attendance Logs"
            accent="blue"
          />
          <MetricTile
            icon={Clock}
            value={metrics.avgIn}
            label="Avg Check In Time"
            accent="teal"
          />
          <MetricTile
            icon={LogOut}
            value={metrics.avgOut}
            label="Avg Check Out Time"
            accent="violet"
          />
          <MetricTile
            icon={Award}
            value={employee.employeeId}
            label={getRoleLabel(employee.user?.role)}
            accent="emerald"
          />
        </div>

        {/* Secondary Employee Metadata Strip */}
        <div className="mt-5 grid gap-3 border-t border-white/[0.07] pt-5 text-xs text-slate-300 sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex items-center gap-2">
            <Building2 className="h-3.5 w-3.5 text-slate-500" />
            <span className="text-slate-400">Department:</span>
            <span className="font-medium text-white">{employee.department?.name || "Unassigned"}</span>
          </div>
          <div className="flex items-center gap-2">
            <Calendar className="h-3.5 w-3.5 text-slate-500" />
            <span className="text-slate-400">Joined:</span>
            <span className="font-medium text-white tabular-nums">{formatDate(employee.dateOfJoining)}</span>
          </div>
          <div className="flex items-center gap-2">
            <Wallet className="h-3.5 w-3.5 text-slate-500" />
            <span className="text-slate-400">Base Salary:</span>
            <span className="font-mono font-medium text-white tabular-nums">{formatCurrency(employee.baseSalary)}</span>
          </div>
          <div className="flex items-center gap-2 min-w-0">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-500" />
            <span className="truncate font-medium text-white">{employee.address || "No address provided"}</span>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-6 border-t border-white/[0.07] pt-4 text-xs text-slate-400 tabular-nums">
          <span>
            Casual Leave Balance: <strong className="text-white">{employee.leaveBalance?.casual ?? 0}</strong>
          </span>
          <span>
            Sick Leave Balance: <strong className="text-white">{employee.leaveBalance?.sick ?? 0}</strong>
          </span>
          <span>
            Earned Leave Balance: <strong className="text-white">{employee.leaveBalance?.earned ?? 0}</strong>
          </span>
        </div>
      </GlassPanel>

      {/* Attendance History Section (Reference Image 2 cards/table toggle) */}
      <GlassPanel className="p-5 sm:p-6">
        <SectionTitle
          title="Attendance History"
          subtitle="Recent attendance entries recorded for this employee"
          actions={
            <div className="flex items-center gap-1 rounded-xl border border-white/[0.08] bg-[#0a1229]/80 p-1">
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${
                  viewMode === "grid"
                    ? "bg-gradient-to-r from-blue-500 to-indigo-500 text-white"
                    : "text-slate-400 hover:text-white"
                }`}
                aria-label="Card grid view"
              >
                <LayoutGrid className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode("list")}
                className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${
                  viewMode === "list"
                    ? "bg-gradient-to-r from-blue-500 to-indigo-500 text-white"
                    : "text-slate-400 hover:text-white"
                }`}
                aria-label="Table list view"
              >
                <List className="h-4 w-4" />
              </button>
            </div>
          }
        />

        {recentAttendance.length === 0 ? (
          <p className="py-10 text-center text-sm text-slate-400">No attendance records yet.</p>
        ) : viewMode === "grid" ? (
          <div className="mt-5 grid gap-3.5 sm:grid-cols-2 xl:grid-cols-3">
            {recentAttendance.map((rec) => (
              <div key={rec._id} className="ns-glass-subcard p-4 hover:border-white/[0.14]">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-sm font-semibold text-white">
                    <Clock className="h-4 w-4 text-slate-400" />
                    <span className="tabular-nums">{formatDate(rec.date)}</span>
                  </div>
                  <StatusLabel status={rec.status} />
                </div>
                <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <p className="text-slate-400">Check In Time</p>
                    <p className="mt-1 font-mono text-sm font-semibold text-white tabular-nums">
                      {formatTime(rec.checkIn)}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-400">Check Out Time</p>
                    <p className="mt-1 font-mono text-sm font-semibold text-white tabular-nums">
                      {formatTime(rec.checkOut)}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-5 overflow-x-auto rounded-xl border border-white/[0.06]">
            <table className="w-full text-left text-sm">
              <thead className="ns-table-head">
                <tr>
                  <th className="px-5 py-3">Date</th>
                  <th className="px-5 py-3">Check In</th>
                  <th className="px-5 py-3">Check Out</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {recentAttendance.map((rec) => (
                  <tr key={rec._id} className="ns-table-row">
                    <td className="px-5 py-3 font-mono text-xs text-slate-200 tabular-nums">{rec.date}</td>
                    <td className="px-5 py-3 font-mono text-xs text-slate-300 tabular-nums">{formatTime(rec.checkIn)}</td>
                    <td className="px-5 py-3 font-mono text-xs text-slate-300 tabular-nums">{formatTime(rec.checkOut)}</td>
                    <td className="px-5 py-3"><StatusLabel status={rec.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </GlassPanel>

      {/* Recent Leaves */}
      <GlassPanel className="overflow-hidden">
        <div className="border-b border-white/[0.07] px-5 py-4 sm:px-6">
          <SectionTitle title="Recent Leave Requests" />
        </div>
        {recentLeaves.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-slate-400">No leave requests yet.</p>
        ) : (
          <div className="divide-y divide-white/[0.06]">
            {recentLeaves.map((leave) => (
              <div
                key={leave._id}
                className="flex items-center justify-between gap-3 px-5 py-3.5 hover:bg-white/[0.03] sm:px-6"
              >
                <div>
                  <p className="text-sm font-medium capitalize text-white">{leave.leaveType} Leave</p>
                  <p className="text-xs text-slate-400 tabular-nums">
                    {formatDate(leave.startDate)} – {formatDate(leave.endDate)} · {leave.totalDays} day(s)
                  </p>
                </div>
                <StatusLabel status={leave.status} />
              </div>
            ))}
          </div>
        )}
      </GlassPanel>
    </div>
  );
};
