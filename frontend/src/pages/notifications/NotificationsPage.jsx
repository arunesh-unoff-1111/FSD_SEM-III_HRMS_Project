import React, { useCallback, useEffect, useState } from "react";
import { Bell, CheckCheck, Trash2, Check } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useToast } from "../../context/ToastContext.jsx";
import { notificationService } from "../../services/hrmsService.js";
import { formatRelativeTime, getErrorMessage } from "../../utils/formatters.js";
import {
  EmptyState,
  ErrorNotice,
  GlassPanel,
  PageHeader,
  TableSkeleton
} from "../../components/UIPrimitives.jsx";

export const NotificationsPage = () => {
  const toast = useToast();
  const navigate = useNavigate();

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await notificationService.getAll({ unreadOnly: unreadOnly ? "true" : undefined });
      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [unreadOnly]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const handleMarkRead = async (id) => {
    try {
      await notificationService.markRead(id);
      setNotifications((prev) => prev.map((n) => (n._id === id ? { ...n, isRead: true } : n)));
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleMarkAll = async () => {
    try {
      await notificationService.markAllRead();
      toast.success("All notifications marked as read.");
      loadNotifications();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleDelete = async (id) => {
    try {
      await notificationService.remove(id);
      setNotifications((prev) => prev.filter((n) => n._id !== id));
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notifications"
        subtitle={`${unreadCount} unread notification${unreadCount === 1 ? "" : "s"}`}
        actions={
          <>
            <div className="flex items-center gap-1 rounded-xl border border-white/[0.08] bg-[#0a1229]/80 p-1">
              <button
                type="button"
                onClick={() => setUnreadOnly(false)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
                  !unreadOnly
                    ? "bg-gradient-to-r from-blue-500 to-indigo-500 text-white shadow-sm"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                All
              </button>
              <button
                type="button"
                onClick={() => setUnreadOnly(true)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
                  unreadOnly
                    ? "bg-gradient-to-r from-blue-500 to-indigo-500 text-white shadow-sm"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                Unread
              </button>
            </div>
            {unreadCount > 0 && (
              <button type="button" onClick={handleMarkAll} className="ns-btn-secondary py-2 text-xs">
                <CheckCheck className="h-4 w-4 text-teal-300" />
                <span>Mark all read</span>
              </button>
            )}
          </>
        }
      />

      {error && <ErrorNotice message={error} onRetry={loadNotifications} />}

      {loading ? (
        <TableSkeleton rows={4} columns={3} />
      ) : notifications.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="You're all caught up"
          description={
            unreadOnly
              ? "No unread notifications right now."
              : "Leave updates, attendance alerts, and payroll notices will appear here."
          }
        />
      ) : (
        <GlassPanel className="divide-y divide-white/[0.06] overflow-hidden">
          {notifications.map((n) => (
            <div
              key={n._id}
              className={`flex flex-wrap items-start justify-between gap-4 px-5 py-4 transition-colors sm:px-6 ${
                n.isRead ? "bg-transparent hover:bg-white/[0.03]" : "bg-blue-500/[0.09] hover:bg-blue-500/[0.13]"
              }`}
            >
              <button
                type="button"
                onClick={() => {
                  if (!n.isRead) handleMarkRead(n._id);
                  if (n.link) navigate(n.link);
                }}
                className="min-w-0 flex-1 text-left"
              >
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                  <span className="font-medium capitalize text-slate-200">{n.type}</span>
                  <span aria-hidden="true">·</span>
                  <span>{formatRelativeTime(n.createdAt)}</span>
                  {!n.isRead && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-semibold text-teal-300">Unread</span>
                    </>
                  )}
                </div>
                <p className="mt-1 font-medium text-white">{n.title}</p>
                <p className="mt-0.5 text-sm text-slate-300">{n.message}</p>
              </button>
              <div className="flex shrink-0 items-center gap-1">
                {!n.isRead && (
                  <button
                    type="button"
                    onClick={() => handleMarkRead(n._id)}
                    className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-white/[0.1] hover:text-teal-300"
                    title="Mark as read"
                  >
                    <Check className="h-4 w-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleDelete(n._id)}
                  className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-rose-500/15 hover:text-rose-300"
                  title="Delete notification"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </GlassPanel>
      )}
    </div>
  );
};
