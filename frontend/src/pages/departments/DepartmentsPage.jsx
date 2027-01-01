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
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 whitespace-nowrap shrink-0"
            >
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
            <div key={dept._id} className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-800">
                    <Building2 className="h-5 w-5" />
                  </div>
                  {isAdmin && (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEdit(dept)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-blue-700"
                        title="Edit department"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(dept)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-700"
                        title="Delete department"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </div>

                <h2 className="mt-4 font-display text-lg font-semibold text-slate-900">
                  {dept.name}
                </h2>
                <p className="mt-1 line-clamp-2 text-sm text-slate-500">
                  {dept.description || "No description provided."}
                </p>
              </div>

              <div className="mt-5 space-y-2 border-t border-slate-100 pt-4 text-xs text-slate-600">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Department Head</span>
                  <span className="font-medium text-slate-800">{dept.head?.name || "Unassigned"}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Created</span>
                  <span className="tabular-nums">{formatDate(dept.createdAt)}</span>
                </div>
                <div className="flex items-center justify-between pt-2">
                  <span className="inline-flex items-center gap-1.5 font-medium text-slate-900 tabular-nums">
                    <Users className="h-3.5 w-3.5 text-slate-400" />
                    {dept.employeeCount} employee{dept.employeeCount === 1 ? "" : "s"}
                  </span>
                  <button
                    type="button"
                    onClick={() => openRoster(dept)}
                    className="font-medium text-blue-700 hover:underline"
                  >
                    View team
                  </button>
                </div>
              </div>
            </div>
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
            <label className="mb-1 block text-xs font-medium text-slate-700">Department Name *</label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Engineering"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Description</label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Responsibilities and scope of this department..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Department Head</label>
            <select
              value={form.head}
              onChange={(e) => setForm({ ...form, head: e.target.value })}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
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
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-60"
            >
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
          <p className="py-6 text-center text-sm text-slate-500">
            No employees are currently assigned to this department.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 text-xs text-slate-500">
                <tr>
                  <th className="py-2 pr-4">ID</th>
                  <th className="py-2 pr-4">Name</th>
                  <th className="py-2 pr-4">Designation</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rosterData.employees.map((emp) => (
                  <tr key={emp._id}>
                    <td className="py-2.5 pr-4 font-mono text-xs">{emp.employeeId}</td>
                    <td className="py-2.5 pr-4 font-medium text-slate-900">{emp.user?.name}</td>
                    <td className="py-2.5 pr-4 text-slate-600">{emp.designation}</td>
                    <td className="py-2.5"><StatusLabel status={emp.employmentStatus} /></td>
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
