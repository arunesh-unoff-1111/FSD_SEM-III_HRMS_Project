import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Mail, Phone, MapPin, Calendar, Building2 } from "lucide-react";
import { employeeService } from "../../services/hrmsService.js";
import {
  formatCurrency,
  formatDate,
  formatTime,
  getErrorMessage,
  getInitials,
  getRoleLabel,
  getSafeImageUrl
} from "../../utils/formatters.js";
import { ErrorNotice, StatusLabel, TableSkeleton } from "../../components/UIPrimitives.jsx";

export const EmployeeDetailPage = () => {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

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

  if (loading) return <TableSkeleton rows={6} columns={3} />;
  if (error) return <ErrorNotice message={error} />;
  if (!data?.employee) return null;

  const { employee, recentAttendance, recentLeaves } = data;
  const avatarUrl = getSafeImageUrl(employee.profileImage);

  return (
    <div className="space-y-6">
      <Link
        to="/employees"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Back to Employees</span>
      </Link>

      {/* Profile Header Card */}
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={employee.user?.name || "Employee"}
                referrerPolicy="no-referrer"
                className="h-16 w-16 rounded-full object-cover"
              />
            ) : (
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-slate-900 font-display text-xl font-bold text-white">
                {getInitials(employee.user?.name)}
              </div>
            )}
            <div>
              <h1 className="font-display text-2xl font-bold text-slate-900">
                {employee.user?.name}
              </h1>
              <p className="text-sm text-slate-500">
                {employee.designation} · {employee.employeeId} · {getRoleLabel(employee.user?.role)}
              </p>
            </div>
          </div>
          <StatusLabel status={employee.employmentStatus} />
        </div>

        <div className="mt-6 grid gap-4 border-t border-slate-100 pt-5 sm:grid-cols-2 lg:grid-cols-3">
          <div className="flex items-center gap-2.5 text-sm text-slate-600">
            <Mail className="h-4 w-4 text-slate-400" />
            <span>{employee.user?.email}</span>
          </div>
          <div className="flex items-center gap-2.5 text-sm text-slate-600">
            <Phone className="h-4 w-4 text-slate-400" />
            <span className="tabular-nums">{employee.phone}</span>
          </div>
          <div className="flex items-center gap-2.5 text-sm text-slate-600">
            <Building2 className="h-4 w-4 text-slate-400" />
            <span>{employee.department?.name || "Unassigned"}</span>
          </div>
          <div className="flex items-center gap-2.5 text-sm text-slate-600">
            <Calendar className="h-4 w-4 text-slate-400" />
            <span>Joined {formatDate(employee.dateOfJoining)}</span>
          </div>
          <div className="flex items-center gap-2.5 text-sm text-slate-600">
            <MapPin className="h-4 w-4 text-slate-400" />
            <span>{employee.address || "No address provided"}</span>
          </div>
          <div className="text-sm text-slate-600 tabular-nums">
            Base salary: <span className="font-mono font-medium text-slate-900">{formatCurrency(employee.baseSalary)}</span>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-6 border-t border-slate-100 pt-4 text-sm text-slate-600 tabular-nums">
          <span>Casual Leave Balance: <strong className="text-slate-900">{employee.leaveBalance?.casual ?? 0}</strong></span>
          <span>Sick Leave Balance: <strong className="text-slate-900">{employee.leaveBalance?.sick ?? 0}</strong></span>
          <span>Earned Leave Balance: <strong className="text-slate-900">{employee.leaveBalance?.earned ?? 0}</strong></span>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Recent Attendance */}
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="border-b border-slate-100 px-5 py-4">
            <h2 className="font-display text-base font-semibold text-slate-900">
              Recent Attendance
            </h2>
          </div>
          {recentAttendance.length === 0 ? (
            <p className="px-5 py-8 text-center text-sm text-slate-500">No attendance records yet.</p>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 text-xs text-slate-500">
                <tr>
                  <th className="px-5 py-2.5">Date</th>
                  <th className="px-5 py-2.5">In</th>
                  <th className="px-5 py-2.5">Out</th>
                  <th className="px-5 py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentAttendance.map((rec) => (
                  <tr key={rec._id}>
                    <td className="px-5 py-2.5 font-mono text-xs">{rec.date}</td>
                    <td className="px-5 py-2.5 text-xs tabular-nums">{formatTime(rec.checkIn)}</td>
                    <td className="px-5 py-2.5 text-xs tabular-nums">{formatTime(rec.checkOut)}</td>
                    <td className="px-5 py-2.5"><StatusLabel status={rec.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Recent Leaves */}
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="border-b border-slate-100 px-5 py-4">
            <h2 className="font-display text-base font-semibold text-slate-900">
              Recent Leave Requests
            </h2>
          </div>
          {recentLeaves.length === 0 ? (
            <p className="px-5 py-8 text-center text-sm text-slate-500">No leave requests yet.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentLeaves.map((leave) => (
                <div key={leave._id} className="flex items-center justify-between gap-3 px-5 py-3">
                  <div>
                    <p className="text-sm font-medium capitalize text-slate-900">{leave.leaveType} Leave</p>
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
    </div>
  );
};
