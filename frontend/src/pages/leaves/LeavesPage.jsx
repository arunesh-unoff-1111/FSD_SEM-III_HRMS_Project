import React, { useCallback, useEffect, useState } from "react";
import { CalendarDays, Plus, Check, X } from "lucide-react";
import { useAuth } from "../../context/AuthContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { leaveService } from "../../services/hrmsService.js";
import { calculateLeaveDays, formatDate, getErrorMessage } from "../../utils/formatters.js";
import {
  EmptyState,
  ErrorNotice,
  GlassPanel,
  Modal,
  PageHeader,
  StatCard,
  StatusLabel,
  TableSkeleton
} from "../../components/UIPrimitives.jsx";

export const LeavesPage = () => {
  const { user } = useAuth();
  const toast = useToast();
  const isApprover = user?.role === "admin" || user?.role === "manager";

  const [leaves, setLeaves] = useState([]);
  const [balance, setBalance] = useState({ casual: 0, sick: 0, earned: 0 });
  const [hasProfile, setHasProfile] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const [applyOpen, setApplyOpen] = useState(false);
  const [form, setForm] = useState({ leaveType: "casual", startDate: "", endDate: "", reason: "" });
  const [submitting, setSubmitting] = useState(false);

  const [reviewTarget, setReviewTarget] = useState(null);
  const [reviewAction, setReviewAction] = useState("approved");
  const [remarks, setRemarks] = useState("");
  const [reviewing, setReviewing] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [balRes, listRes] = await Promise.all([
        leaveService.getBalance(),
        leaveService.getAll({ status: statusFilter || undefined })
      ]);
      setBalance(balRes.data.leaveBalance || { casual: 0, sick: 0, earned: 0 });
      setHasProfile(balRes.data.hasEmployeeProfile);
      setLeaves(listRes.data.leaves || []);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const previewDays = calculateLeaveDays(form.startDate, form.endDate);

  const handleApply = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await leaveService.apply(form);
      toast.success("Leave application submitted.");
      setApplyOpen(false);
      setForm({ leaveType: "casual", startDate: "", endDate: "", reason: "" });
      loadData();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const openReview = (leave, action) => {
    setReviewTarget(leave);
    setReviewAction(action);
    setRemarks("");
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!reviewTarget) return;
    setReviewing(true);
    try {
      await leaveService.updateStatus(reviewTarget._id, {
        status: reviewAction,
        reviewRemarks: remarks
      });
      toast.success(`Leave request ${reviewAction}.`);
      setReviewTarget(null);
      loadData();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setReviewing(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Leave Management"
        subtitle="Track leave balances, submit requests, and manage approvals."
        actions={
          hasProfile && (
            <button type="button" onClick={() => setApplyOpen(true)} className="ns-btn-primary">
              <Plus className="h-4 w-4" />
              <span>Apply for Leave</span>
            </button>
          )
        }
      />

      {hasProfile && (
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard label="Casual Leave Balance" value={balance.casual} subtext="Days remaining" icon={CalendarDays} accent="blue" />
          <StatCard label="Sick Leave Balance" value={balance.sick} subtext="Days remaining" icon={CalendarDays} accent="teal" />
          <StatCard label="Earned Leave Balance" value={balance.earned} subtext="Days remaining" icon={CalendarDays} accent="violet" />
        </div>
      )}

      {/* Segmented Status Filter */}
      <GlassPanel className="flex flex-wrap items-center justify-between gap-3 p-3.5">
        <div className="flex items-center gap-1 rounded-xl border border-white/[0.08] bg-[#0a1229]/80 p-1">
          {[
            { value: "", label: "All" },
            { value: "pending", label: "Pending" },
            { value: "approved", label: "Approved" },
            { value: "rejected", label: "Rejected" }
          ].map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => setStatusFilter(item.value)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-all whitespace-nowrap ${
                statusFilter === item.value
                  ? "bg-gradient-to-r from-blue-500 to-indigo-500 text-white shadow-sm"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
        <span className="px-2 text-xs text-slate-400 tabular-nums">
          {leaves.length} request{leaves.length === 1 ? "" : "s"}
        </span>
      </GlassPanel>

      {error && <ErrorNotice message={error} onRetry={loadData} />}

      {loading ? (
        <TableSkeleton rows={5} columns={6} />
      ) : leaves.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title="No leave applications"
          description="Submitted leave requests and approval history will appear here."
          actionLabel={hasProfile ? "Apply for Leave" : undefined}
          onAction={() => setApplyOpen(true)}
        />
      ) : (
        <GlassPanel className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="ns-table-head">
                <tr>
                  {isApprover && <th className="px-5 py-3.5">Employee</th>}
                  <th className="px-5 py-3.5">Type</th>
                  <th className="px-5 py-3.5">Dates</th>
                  <th className="px-5 py-3.5 text-right">Days</th>
                  <th className="px-5 py-3.5">Reason</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Action / Remarks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {leaves.map((leave) => {
                  const isOwn = leave.employee?.user?._id === user._id || leave.employee?.user === user._id;
                  const canDecide = isApprover && leave.status === "pending" && !(user.role === "manager" && isOwn);
                  return (
                    <tr key={leave._id} className="ns-table-row">
                      {isApprover && (
                        <td className="px-5 py-3.5">
                          <p className="font-medium text-white">{leave.employee?.user?.name || "Employee"}</p>
                          <p className="text-xs text-slate-400">
                            {leave.employee?.employeeId} · {leave.employee?.department?.name || "Unassigned"}
                          </p>
                        </td>
                      )}
                      <td className="px-5 py-3.5 capitalize text-slate-200">{leave.leaveType}</td>
                      <td className="px-5 py-3.5 text-xs text-slate-300 tabular-nums whitespace-nowrap">
                        {formatDate(leave.startDate)} – {formatDate(leave.endDate)}
                      </td>
                      <td className="px-5 py-3.5 text-right font-mono text-xs text-white tabular-nums">
                        {leave.totalDays}
                      </td>
                      <td className="max-w-xs px-5 py-3.5 text-xs text-slate-300">
                        <p className="line-clamp-2">{leave.reason}</p>
                      </td>
                      <td className="px-5 py-3.5"><StatusLabel status={leave.status} /></td>
                      <td className="px-5 py-3.5 text-right">
                        {canDecide ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openReview(leave, "approved")}
                              className="inline-flex items-center gap-1 rounded-lg border border-emerald-400/25 bg-emerald-500/20 px-2.5 py-1 text-xs font-medium text-emerald-200 transition-colors hover:bg-emerald-500/30"
                            >
                              <Check className="h-3.5 w-3.5" /> Approve
                            </button>
                            <button
                              type="button"
                              onClick={() => openReview(leave, "rejected")}
                              className="inline-flex items-center gap-1 rounded-lg border border-rose-400/25 bg-rose-500/15 px-2.5 py-1 text-xs font-medium text-rose-200 transition-colors hover:bg-rose-500/25"
                            >
                              <X className="h-3.5 w-3.5" /> Reject
                            </button>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">
                            {leave.reviewRemarks || (leave.reviewedBy ? `Reviewed by ${leave.reviewedBy.name}` : "—")}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </GlassPanel>
      )}

      {/* Apply Leave Modal */}
      <Modal
        open={applyOpen}
        onClose={() => setApplyOpen(false)}
        title="Apply for Leave"
        subtitle="Overlapping dates and requests exceeding your balance are blocked automatically."
      >
        <form onSubmit={handleApply} className="space-y-4">
          <div>
            <label className="ns-label">Leave Type *</label>
            <select
              value={form.leaveType}
              onChange={(e) => setForm({ ...form, leaveType: e.target.value })}
              className="ns-select w-full"
            >
              <option value="casual">Casual Leave ({balance.casual} left)</option>
              <option value="sick">Sick Leave ({balance.sick} left)</option>
              <option value="earned">Earned Leave ({balance.earned} left)</option>
            </select>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="ns-label">Start Date *</label>
              <input
                type="date"
                required
                value={form.startDate}
                onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                className="ns-input"
              />
            </div>
            <div>
              <label className="ns-label">End Date *</label>
              <input
                type="date"
                required
                min={form.startDate || undefined}
                value={form.endDate}
                onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                className="ns-input"
              />
            </div>
          </div>
          {previewDays > 0 && (
            <p className="text-xs text-teal-300 tabular-nums">
              Duration: <strong>{previewDays} day{previewDays === 1 ? "" : "s"}</strong>
            </p>
          )}
          <div>
            <label className="ns-label">Reason *</label>
            <textarea
              rows={3}
              required
              value={form.reason}
              onChange={(e) => setForm({ ...form, reason: e.target.value })}
              placeholder="Briefly describe the reason for leave..."
              className="ns-input"
            />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setApplyOpen(false)} className="ns-btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="ns-btn-primary">
              {submitting ? "Submitting..." : "Submit Request"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Review Modal */}
      <Modal
        open={Boolean(reviewTarget)}
        onClose={() => setReviewTarget(null)}
        title={reviewAction === "approved" ? "Approve Leave Request" : "Reject Leave Request"}
        subtitle={
          reviewTarget
            ? `${reviewTarget.employee?.user?.name} · ${reviewTarget.leaveType} (${reviewTarget.totalDays} day(s))`
            : ""
        }
      >
        <form onSubmit={handleReviewSubmit} className="space-y-4">
          <div>
            <label className="ns-label">Remarks (optional)</label>
            <textarea
              rows={3}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Add approval or rejection notes..."
              className="ns-input"
            />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setReviewTarget(null)} className="ns-btn-secondary">
              Cancel
            </button>
            <button
              type="submit"
              disabled={reviewing}
              className={`rounded-xl px-4 py-2.5 text-sm font-semibold text-white transition-colors disabled:opacity-60 ${
                reviewAction === "approved"
                  ? "bg-emerald-600 hover:bg-emerald-500"
                  : "bg-rose-600 hover:bg-rose-500"
              }`}
            >
              {reviewing
                ? "Saving..."
                : reviewAction === "approved"
                  ? "Confirm Approval"
                  : "Confirm Rejection"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
