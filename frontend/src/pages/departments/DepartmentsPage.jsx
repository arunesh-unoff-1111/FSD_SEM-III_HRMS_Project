import React, { useCallback, useEffect, useState } from "react";
import { Building2, Plus, Pencil, Trash2, Users } from "lucide-react";
import { useAuth } from "../../context/AuthContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { authService, departmentService } from "../../services/hrmsService.js";
import { formatDate, getErrorMessage } from "../../utils/formatters.js";
import {
  ConfirmDialog,
  EmptyState,
  ErrorNotice,
  GlassPanel,
  Modal,
  PageHeader,
  StatusLabel,
  TableSkeleton
} from "../../components/UIPrimitives.jsx";

export const DepartmentsPage = () => {
  const { user } = useAuth();
  const toast = useToast();
  const isAdmin = user?.role === "admin";

  const [departments, setDepartments] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: "", description: "", head: "" });
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [rosterOpen, setRosterOpen] = useState(false);
  const [rosterData, setRosterData] = useState(null);
  const [rosterLoading, setRosterLoading] = useState(false);

  const loadDepartments = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await departmentService.getAll();
      setDepartments(data.departments || []);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDepartments();
    if (isAdmin) {
      authService.listUsers().then(({ data }) => setUsers(data.users || [])).catch(() => {});
    }
  }, [loadDepartments, isAdmin]);

  const openCreate = () => {
    setEditing(null);
    setForm({ name: "", description: "", head: "" });
    setModalOpen(true);
  };

  const openEdit = (dept) => {
    setEditing(dept);
    setForm({
      name: dept.name || "",
      description: dept.description || "",
      head: dept.head?._id || ""
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { name: form.name, description: form.description, head: form.head || null };
      if (editing) {
        await departmentService.update(editing._id, payload);
        toast.success("Department updated.");
      } else {
        await departmentService.create(payload);
        toast.success("Department created.");
      }
      setModalOpen(false);
      loadDepartments();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await departmentService.remove(deleteTarget._id);
      toast.success("Department deleted.");
      setDeleteTarget(null);
      loadDepartments();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  const openRoster = async (dept) => {
    setRosterOpen(true);
    setRosterLoading(true);
    setRosterData(null);
    try {
      const { data } = await departmentService.getById(dept._id);
      setRosterData(data);
    } catch (err) {
      toast.error(getErrorMessage(err));
      setRosterOpen(false);
    } finally {
      setRosterLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Departments"
        subtitle="Organize teams, assign department heads, and monitor headcount."
        actions={
          isAdmin && (
            <button type="button" onClick={openCreate} className="ns-btn-primary">
              <Plus className="h-4 w-4" />
              <span>Create Department</span>
            </button>
          )
        }
      />

      {error && <ErrorNotice message={error} onRetry={loadDepartments} />}

      {loading ? (
        <TableSkeleton rows={4} columns={4} />
      ) : departments.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="No departments yet"
          description="Create departments such as Engineering, HR, Finance, and Operations to organize your employees."
          actionLabel={isAdmin ? "Create Department" : undefined}
          onAction={openCreate}
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {departments.map((dept) => (
            <GlassPanel
              key={dept._id}
              className="flex flex-col justify-between p-5 transition-colors hover:border-white/[0.16]"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-blue-400/25 bg-blue-500/15 text-blue-300">
                    <Building2 className="h-5 w-5" />
                  </div>
                  {isAdmin && (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEdit(dept)}
                        className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-white/[0.08] hover:text-blue-300"
                        title="Edit department"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(dept)}
                        className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-rose-500/15 hover:text-rose-300"
                        title="Delete department"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </div>

                <h2 className="mt-4 font-display text-lg font-semibold text-white">
                  {dept.name}
                </h2>
                <p className="mt-1 line-clamp-2 text-sm text-slate-400">
                  {dept.description || "No description provided."}
                </p>
              </div>

              <div className="mt-5 space-y-2 border-t border-white/[0.07] pt-4 text-xs text-slate-400">
                <div className="flex items-center justify-between">
                  <span>Department Head</span>
                  <span className="font-medium text-slate-100">{dept.head?.name || "Unassigned"}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Created</span>
                  <span className="tabular-nums text-slate-300">{formatDate(dept.createdAt)}</span>
                </div>
                <div className="flex items-center justify-between pt-2">
                  <span className="inline-flex items-center gap-1.5 font-medium text-white tabular-nums">
                    <Users className="h-3.5 w-3.5 text-teal-300" />
                    {dept.employeeCount} employee{dept.employeeCount === 1 ? "" : "s"}
                  </span>
                  <button
                    type="button"
                    onClick={() => openRoster(dept)}
                    className="font-medium text-sky-400 hover:text-sky-300 hover:underline"
                  >
                    View team
                  </button>
                </div>
              </div>
            </GlassPanel>
          ))}
        </div>
      )}

      {/* Create / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit Department" : "Create Department"}
        subtitle="Assigning an employee as head automatically grants Manager role."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="ns-label">Department Name *</label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Engineering"
              className="ns-input"
            />
          </div>
          <div>
            <label className="ns-label">Description</label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Responsibilities and scope of this department..."
              className="ns-input"
            />
          </div>
          <div>
            <label className="ns-label">Department Head</label>
            <select
              value={form.head}
              onChange={(e) => setForm({ ...form, head: e.target.value })}
              className="ns-select w-full"
            >
              <option value="">Unassigned</option>
              {users.map((u) => (
                <option key={u._id} value={u._id}>
                  {u.name} ({u.role})
                </option>
              ))}
            </select>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="ns-btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="ns-btn-primary">
              {saving ? "Saving..." : editing ? "Save Changes" : "Create"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Roster Modal */}
      <Modal
        open={rosterOpen}
        onClose={() => setRosterOpen(false)}
        title={rosterData?.department?.name ? `${rosterData.department.name} Team` : "Department Roster"}
        maxWidth="max-w-2xl"
      >
        {rosterLoading ? (
          <TableSkeleton rows={3} columns={3} />
        ) : !rosterData?.employees?.length ? (
          <p className="py-6 text-center text-sm text-slate-400">
            No employees are currently assigned to this department.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="ns-table-head">
                <tr>
                  <th className="py-2.5 pr-4">ID</th>
                  <th className="py-2.5 pr-4">Name</th>
                  <th className="py-2.5 pr-4">Designation</th>
                  <th className="py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {rosterData.employees.map((emp) => (
                  <tr key={emp._id} className="ns-table-row">
                    <td className="py-3 pr-4 font-mono text-xs text-teal-300 tabular-nums">{emp.employeeId}</td>
                    <td className="py-3 pr-4 font-medium text-white">{emp.user?.name}</td>
                    <td className="py-3 pr-4 text-slate-300">{emp.designation}</td>
                    <td className="py-3"><StatusLabel status={emp.employmentStatus} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete department?"
        message={`Delete "${deleteTarget?.name}"? Departments with assigned employees cannot be deleted until those employees are reassigned.`}
        confirmLabel="Delete Department"
        loading={deleting}
      />
    </div>
  );
};
