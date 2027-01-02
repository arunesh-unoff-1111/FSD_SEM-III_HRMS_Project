import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Clock,
  LogIn,
  LogOut,
  Plus,
  Download,
  LayoutGrid,
  List,
  ArrowUpDown
} from "lucide-react";
import { useAuth } from "../../context/AuthContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { attendanceService, employeeService } from "../../services/hrmsService.js";
import { exportToCSV, formatDate, formatTime, getErrorMessage, MONTH_NAMES } from "../../utils/formatters.js";
import {
  EmptyState,
  ErrorNotice,
  GlassPanel,
  Modal,
  PageHeader,
  SectionTitle,
  StatusLabel,
  TableSkeleton
} from "../../components/UIPrimitives.jsx";

export const AttendancePage = () => {
  const { user } = useAuth();
  const toast = useToast();
  const isAdmin = user?.role === "admin";
  const isManagerOrAdmin = isAdmin || user?.role === "manager";

  const now = new Date();
  const [tab, setTab] = useState(isManagerOrAdmin ? "team" : "my");
  const [viewMode, setViewMode] = useState("grid");
  const [sortDesc, setSortDesc] = useState(true);

  const [todayRecord, setTodayRecord] = useState(null);
  const [hasProfile, setHasProfile] = useState(true);
  const [records, setRecords] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [clockBusy, setClockBusy] = useState(false);

  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [statusFilter, setStatusFilter] = useState("");

  const [markOpen, setMarkOpen] = useState(false);
  const [markForm, setMarkForm] = useState({
    employee: "",
    date: now.toISOString().slice(0, 10),
    status: "present",
    workingHours: "8",
    notes: ""
  });
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [todayRes, listRes] = await Promise.all([
        attendanceService.getToday(),
        tab === "my"
          ? attendanceService.getMy({ month, year })
          : attendanceService.getAll({ month, year, status: statusFilter || undefined })
      ]);
      setTodayRecord(todayRes.data.attendance);
      setHasProfile(todayRes.data.hasEmployeeProfile);
      setRecords(listRes.data.attendance || []);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [tab, month, year, statusFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (isAdmin) {
      employeeService.getAll({ limit: 100 }).then(({ data }) => setEmployees(data.employees || [])).catch(() => {});
    }
  }, [isAdmin]);

  const sortedRecords = useMemo(() => {
    const copy = [...records];
    copy.sort((a, b) => {
      const da = String(a.date || "");
      const db = String(b.date || "");
      return sortDesc ? db.localeCompare(da) : da.localeCompare(db);
    });
    return copy;
  }, [records, sortDesc]);

  const handleClock = async (direction) => {
    setClockBusy(true);
    try {
      const res =
        direction === "in"
          ? await attendanceService.checkIn()
          : await attendanceService.checkOut();
      toast.success(res.data.message);
      loadData();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setClockBusy(false);
    }
  };

  const handleMarkSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await attendanceService.mark(markForm);
      toast.success("Attendance record saved.");
      setMarkOpen(false);
      loadData();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleExport = () => {
    exportToCSV(
      `attendance-${year}-${String(month).padStart(2, "0")}.csv`,
      ["Date", "Employee", "ID", "Check In", "Check Out", "Hours", "Status"],
      sortedRecords.map((r) => [
        r.date,
        r.employee?.user?.name || user.name,
        r.employee?.employeeId || "",
        formatTime(r.checkIn),
        formatTime(r.checkOut),
        r.workingHours || 0,
        r.status
      ])
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Attendance"
        subtitle="Track daily check-ins, working hours, late arrivals, and monthly logs."
        actions={
          <>
            {sortedRecords.length > 0 && (
              <button type="button" onClick={handleExport} className="ns-btn-teal">
                <Download className="h-4 w-4" />
                <span>Export CSV</span>
              </button>
            )}
            {isAdmin && (
              <button type="button" onClick={() => setMarkOpen(true)} className="ns-btn-primary">
                <Plus className="h-4 w-4" />
                <span>Mark Attendance</span>
              </button>
            )}
          </>
        }
      />

      {/* Self-Service Clock Widget */}
      {hasProfile && (
        <GlassPanel className="flex flex-wrap items-center justify-between gap-5 p-5 sm:p-6">
          <div>
            <p className="text-xs font-medium text-teal-300">Today · {formatDate(now)}</p>
            <div className="mt-2 flex flex-wrap items-center gap-5 text-sm text-slate-300 tabular-nums">
              <span>
                Check In:{" "}
                <strong className="font-mono text-white">{formatTime(todayRecord?.checkIn)}</strong>
              </span>
              <span>
                Check Out:{" "}
                <strong className="font-mono text-white">{formatTime(todayRecord?.checkOut)}</strong>
              </span>
              {todayRecord?.workingHours > 0 && (
                <span>
                  Hours:{" "}
                  <strong className="font-mono text-white">
                    {Number(todayRecord.workingHours).toFixed(2)}h
                  </strong>
                </span>
              )}
              {todayRecord && <StatusLabel status={todayRecord.status} />}
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            {!todayRecord ? (
              <button
                type="button"
                disabled={clockBusy}
                onClick={() => handleClock("in")}
                className="ns-btn-teal"
              >
                <LogIn className="h-4 w-4" />
                <span>{clockBusy ? "Checking in..." : "Check In"}</span>
              </button>
            ) : !todayRecord.checkOut ? (
              <button
                type="button"
                disabled={clockBusy}
                onClick={() => handleClock("out")}
                className="ns-btn-primary"
              >
                <LogOut className="h-4 w-4" />
                <span>{clockBusy ? "Checking out..." : "Check Out"}</span>
              </button>
            ) : (
              <StatusLabel status="present" customLabel="Shift completed" />
            )}
          </div>
        </GlassPanel>
      )}

      {/* Attendance History Panel (Reference Image 2 cards + table toggle) */}
      <GlassPanel className="p-5 sm:p-6">
        <SectionTitle
          title="Attendance History"
          subtitle={`${MONTH_NAMES[month - 1]} ${year} · ${sortedRecords.length} record${sortedRecords.length === 1 ? "" : "s"}`}
          actions={
            <div className="flex flex-wrap items-center gap-2.5">
              {/* View Toggle */}
              <div className="flex items-center gap-1 rounded-xl border border-white/[0.08] bg-[#0a1229]/80 p-1">
                <button
                  type="button"
                  onClick={() => setViewMode("grid")}
                  className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${
                    viewMode === "grid"
                      ? "bg-gradient-to-r from-blue-500 to-indigo-500 text-white"
                      : "text-slate-400 hover:text-white"
                  }`}
                  aria-label="Card view"
                  title="Card view"
                >
                  <LayoutGrid className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("table")}
                  className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${
                    viewMode === "table"
                      ? "bg-gradient-to-r from-blue-500 to-indigo-500 text-white"
                      : "text-slate-400 hover:text-white"
                  }`}
                  aria-label="Table view"
                  title="Table view"
                >
                  <List className="h-4 w-4" />
                </button>
              </div>
              <button
                type="button"
                onClick={() => setSortDesc((v) => !v)}
                className="ns-btn-secondary px-3 py-2 text-xs"
              >
                <ArrowUpDown className="h-3.5 w-3.5" />
                <span>{sortDesc ? "Newest" : "Oldest"}</span>
              </button>
            </div>
          }
        />

        {/* Toolbar */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.07] pb-4">
          {isManagerOrAdmin ? (
            <div className="flex items-center gap-1 rounded-xl border border-white/[0.08] bg-[#0a1229]/80 p-1">
              <button
                type="button"
                onClick={() => setTab("team")}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-all whitespace-nowrap ${
                  tab === "team"
                    ? "bg-gradient-to-r from-blue-500 to-indigo-500 text-white shadow-sm"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                {isAdmin ? "All Attendance" : "Team Attendance"}
              </button>
              <button
                type="button"
                onClick={() => setTab("my")}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-all whitespace-nowrap ${
                  tab === "my"
                    ? "bg-gradient-to-r from-blue-500 to-indigo-500 text-white shadow-sm"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                My Attendance
              </button>
            </div>
          ) : (
            <span className="text-sm font-medium text-slate-300">Personal Attendance Log</span>
          )}

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={month}
              onChange={(e) => setMonth(Number(e.target.value))}
              className="ns-select py-1.5 text-xs"
            >
              {MONTH_NAMES.map((m, idx) => (
                <option key={m} value={idx + 1}>{m}</option>
              ))}
            </select>
            <input
              type="number"
              min="2000"
              max="2100"
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
              className="ns-input w-24 py-1.5 font-mono text-xs"
            />
            {tab === "team" && (
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="ns-select py-1.5 text-xs"
              >
                <option value="">All Statuses</option>
                <option value="present">Present</option>
                <option value="late">Late</option>
                <option value="half-day">Half Day</option>
                <option value="absent">Absent</option>
                <option value="on-leave">On Leave</option>
              </select>
            )}
          </div>
        </div>

        <div className="mt-5">
          {error && <div className="mb-4"><ErrorNotice message={error} onRetry={loadData} /></div>}

          {loading ? (
            <TableSkeleton rows={5} columns={6} />
          ) : sortedRecords.length === 0 ? (
            <EmptyState
              icon={Clock}
              title="No attendance records found"
              description="Check in to start logging daily attendance for this period."
            />
          ) : viewMode === "grid" ? (
            <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-3">
              {sortedRecords.map((rec) => (
                <div key={rec._id} className="ns-glass-subcard p-4 hover:border-white/[0.15]">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-sm font-semibold text-white">
                        <Clock className="h-4 w-4 shrink-0 text-slate-400" />
                        <span className="truncate tabular-nums">{formatDate(rec.date)}</span>
                      </div>
                      {tab === "team" && (
                        <p className="mt-1 truncate text-xs text-slate-400">
                          {rec.employee?.user?.name || "Unknown"} · {rec.employee?.employeeId || "—"}
                        </p>
                      )}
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

                  {(rec.workingHours > 0 || rec.notes) && (
                    <div className="mt-3 flex items-center justify-between gap-2 border-t border-white/[0.06] pt-2.5 text-[11px] text-slate-400">
                      <span className="truncate">{rec.notes || "Logged shift"}</span>
                      {rec.workingHours > 0 && (
                        <span className="shrink-0 font-mono text-teal-300 tabular-nums">
                          {Number(rec.workingHours).toFixed(2)}h
                        </span>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-white/[0.06]">
              <table className="w-full text-left text-sm">
                <thead className="ns-table-head">
                  <tr>
                    <th className="px-5 py-3">Date</th>
                    {tab === "team" && <th className="px-5 py-3">Employee</th>}
                    <th className="px-5 py-3">Check In</th>
                    <th className="px-5 py-3">Check Out</th>
                    <th className="px-5 py-3 text-right">Hours</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3">Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {sortedRecords.map((rec) => (
                    <tr key={rec._id} className="ns-table-row">
                      <td className="px-5 py-3 font-mono text-xs text-slate-200 tabular-nums">{rec.date}</td>
                      {tab === "team" && (
                        <td className="px-5 py-3">
                          <p className="font-medium text-white">{rec.employee?.user?.name || "Unknown"}</p>
                          <p className="text-xs text-slate-400">
                            {rec.employee?.employeeId} · {rec.employee?.department?.name || "Unassigned"}
                          </p>
                        </td>
                      )}
                      <td className="px-5 py-3 font-mono text-xs text-slate-300 tabular-nums">{formatTime(rec.checkIn)}</td>
                      <td className="px-5 py-3 font-mono text-xs text-slate-300 tabular-nums">{formatTime(rec.checkOut)}</td>
                      <td className="px-5 py-3 text-right font-mono text-xs text-teal-300 tabular-nums">
                        {rec.workingHours ? `${Number(rec.workingHours).toFixed(2)}h` : "—"}
                      </td>
                      <td className="px-5 py-3"><StatusLabel status={rec.status} /></td>
                      <td className="px-5 py-3 text-xs text-slate-400">{rec.notes || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </GlassPanel>

      {/* Admin Mark Attendance Modal */}
      <Modal
        open={markOpen}
        onClose={() => setMarkOpen(false)}
        title="Mark or Update Attendance"
        subtitle="Record or adjust an employee's attendance entry for any date."
      >
        <form onSubmit={handleMarkSubmit} className="space-y-4">
          <div>
            <label className="ns-label">Employee *</label>
            <select
              required
              value={markForm.employee}
              onChange={(e) => setMarkForm({ ...markForm, employee: e.target.value })}
              className="ns-select w-full"
            >
              <option value="">Select employee</option>
              {employees.map((e) => (
                <option key={e._id} value={e._id}>
                  {e.user?.name} ({e.employeeId})
                </option>
              ))}
            </select>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="ns-label">Date *</label>
              <input
                type="date"
                required
                value={markForm.date}
                onChange={(e) => setMarkForm({ ...markForm, date: e.target.value })}
                className="ns-input"
              />
            </div>
            <div>
              <label className="ns-label">Status *</label>
              <select
                value={markForm.status}
                onChange={(e) => setMarkForm({ ...markForm, status: e.target.value })}
                className="ns-select w-full"
              >
                <option value="present">Present</option>
                <option value="late">Late</option>
                <option value="half-day">Half Day</option>
                <option value="absent">Absent</option>
                <option value="on-leave">On Leave</option>
              </select>
            </div>
          </div>
          <div>
            <label className="ns-label">Working Hours</label>
            <input
              type="number"
              step="0.5"
              min="0"
              max="24"
              value={markForm.workingHours}
              onChange={(e) => setMarkForm({ ...markForm, workingHours: e.target.value })}
              className="ns-input font-mono"
            />
          </div>
          <div>
            <label className="ns-label">Notes</label>
            <textarea
              rows={2}
              value={markForm.notes}
              onChange={(e) => setMarkForm({ ...markForm, notes: e.target.value })}
              className="ns-input"
            />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setMarkOpen(false)} className="ns-btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="ns-btn-primary">
              {saving ? "Saving..." : "Save Record"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
