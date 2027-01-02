import React from "react";
import { X, ChevronLeft, ChevronRight } from "lucide-react";
import { getInitials, getSafeImageUrl } from "../utils/formatters.js";

// Reusable dark glass panel matching the main application aesthetic
export const GlassPanel = ({ children, className = "" }) => (
  <div className={`ns-glass-panel ${className}`}>{children}</div>
);

// Section title with subtle teal vertical indicator bar
export const SectionTitle = ({ title, subtitle, actions, className = "" }) => (
  <div className={`flex flex-wrap items-center justify-between gap-4 ${className}`}>
    <div className="flex items-start gap-3">
      <span
        aria-hidden="true"
        className="mt-0.5 h-6 w-1 shrink-0 rounded-full bg-gradient-to-b from-teal-300 to-teal-500"
      />
      <div>
        <h2 className="font-display text-lg font-semibold tracking-tight text-white">
          {title}
        </h2>
        {subtitle && <p className="mt-0.5 text-xs text-slate-400">{subtitle}</p>}
      </div>
    </div>
    {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
  </div>
);

// Reusable avatar with safe URL check and polished dark gradient initials fallback
export const UserAvatar = ({ src, name = "", size = "md", className = "" }) => {
  const safeSrc = getSafeImageUrl(src);
  const sizeClass = {
    xs: "h-7 w-7 text-[10px]",
    sm: "h-9 w-9 text-xs",
    md: "h-10 w-10 text-xs",
    lg: "h-14 w-14 text-base",
    xl: "h-20 w-20 text-xl"
  }[size] || "h-10 w-10 text-xs";

  if (safeSrc) {
    return (
      <img
        src={safeSrc}
        alt={name || "User avatar"}
        referrerPolicy="no-referrer"
        className={`${sizeClass} shrink-0 rounded-full border border-white/15 object-cover shadow-md ${className}`}
      />
    );
  }

  return (
    <div
      className={`${sizeClass} flex shrink-0 items-center justify-center rounded-full border border-blue-400/25 bg-gradient-to-br from-blue-600/80 via-indigo-600/80 to-violet-600/80 font-display font-bold text-white shadow-inner ${className}`}
    >
      {getInitials(name)}
    </div>
  );
};

// Reusable accessible modal dialog with keyboard Escape close support
export const Modal = ({ open, onClose, title, subtitle, maxWidth = "max-w-lg", children }) => {
  React.useEffect(() => {
    if (!open) return;
    const handleKey = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm no-print"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
    >
      <div
        className={`w-full ${maxWidth} max-h-[90vh] overflow-y-auto rounded-2xl border border-white/[0.11] bg-[#0e1836]/95 text-slate-100 shadow-[0_24px_80px_rgba(0,0,0,0.65)] backdrop-blur-2xl`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-white/[0.08] px-6 py-4">
          <div className="flex items-start gap-3">
            <span
              aria-hidden="true"
              className="mt-1 h-5 w-1 shrink-0 rounded-full bg-gradient-to-b from-teal-300 to-teal-500"
            />
            <div>
              <h2 className="font-display text-lg font-semibold text-white">{title}</h2>
              {subtitle && <p className="mt-0.5 text-xs text-slate-400">{subtitle}</p>}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.04] text-slate-400 transition-colors hover:bg-white/[0.1] hover:text-white"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
};

// Reusable confirmation modal before destructive actions
export const ConfirmDialog = ({
  open,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = "Delete",
  loading = false
}) => {
  return (
    <Modal open={open} onClose={onClose} title={title} maxWidth="max-w-md">
      <p className="text-sm leading-relaxed text-slate-300">{message}</p>
      <div className="mt-6 flex items-center justify-end gap-3">
        <button
          type="button"
          onClick={onClose}
          disabled={loading}
          className="ns-btn-secondary"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={loading}
          className="rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-rose-500 disabled:opacity-60 whitespace-nowrap shrink-0"
        >
          {loading ? "Processing..." : confirmLabel}
        </button>
      </div>
    </Modal>
  );
};

// Dark glass semantic status label with explicit text
const STATUS_STYLES = {
  active: "border-emerald-400/25 bg-emerald-500/15 text-emerald-300",
  present: "border-teal-400/25 bg-teal-500/15 text-teal-300",
  approved: "border-emerald-400/25 bg-emerald-500/15 text-emerald-300",
  paid: "border-emerald-400/25 bg-emerald-500/15 text-emerald-300",
  pending: "border-amber-400/25 bg-amber-500/15 text-amber-300",
  late: "border-amber-400/25 bg-amber-500/15 text-amber-300",
  "half-day": "border-amber-400/25 bg-amber-500/15 text-amber-300",
  "on-leave": "border-sky-400/25 bg-sky-500/15 text-sky-300",
  processed: "border-blue-400/25 bg-blue-500/15 text-blue-300",
  draft: "border-slate-400/25 bg-slate-500/15 text-slate-300",
  inactive: "border-slate-400/25 bg-slate-500/15 text-slate-300",
  absent: "border-rose-400/25 bg-rose-500/15 text-rose-300",
  rejected: "border-rose-400/25 bg-rose-500/15 text-rose-300"
};

export const StatusLabel = ({ status, customLabel }) => {
  const normalized = String(status || "").toLowerCase();
  const labelMap = {
    "on-leave": "On Leave",
    "half-day": "Half Day"
  };
  const label =
    customLabel ||
    labelMap[normalized] ||
    (normalized ? normalized.charAt(0).toUpperCase() + normalized.slice(1) : "Unknown");
  const cls = STATUS_STYLES[normalized] || "border-slate-400/25 bg-slate-500/15 text-slate-300";

  return (
    <span
      className={`inline-flex items-center rounded-lg border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${cls}`}
    >
      {label}
    </span>
  );
};

// Modern dark glass KPI stat card
export const StatCard = ({ label, value, subtext, icon: Icon, accent = "blue" }) => {
  const iconTone =
    {
      navy: "border-slate-400/20 bg-slate-500/15 text-slate-200",
      slate: "border-slate-400/20 bg-slate-500/15 text-slate-200",
      blue: "border-blue-400/25 bg-blue-500/15 text-blue-300",
      violet: "border-violet-400/25 bg-violet-500/15 text-violet-300",
      teal: "border-teal-400/25 bg-teal-500/15 text-teal-300",
      amber: "border-amber-400/25 bg-amber-500/15 text-amber-300",
      red: "border-rose-400/25 bg-rose-500/15 text-rose-300",
      emerald: "border-emerald-400/25 bg-emerald-500/15 text-emerald-300"
    }[accent] || "border-blue-400/25 bg-blue-500/15 text-blue-300";

  return (
    <div className="ns-glass-panel flex flex-col justify-between p-5 transition-colors duration-200 hover:border-white/[0.14]">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-slate-400">{label}</p>
          <p className="mt-2 font-display text-2xl font-bold tracking-tight text-white tabular-nums">
            {value}
          </p>
        </div>
        {Icon && (
          <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${iconTone}`}>
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
      {subtext && <p className="mt-3 text-xs text-slate-400">{subtext}</p>}
    </div>
  );
};

// Compact metric tile used inside glass hero panels (matching Reference Image 2)
export const MetricTile = ({ icon: Icon, value, label, accent = "blue" }) => {
  const iconTone =
    {
      blue: "bg-blue-500/15 text-blue-300 border-blue-400/20",
      teal: "bg-teal-500/15 text-teal-300 border-teal-400/20",
      violet: "bg-violet-500/15 text-violet-300 border-violet-400/20",
      amber: "bg-amber-500/15 text-amber-300 border-amber-400/20",
      emerald: "bg-emerald-500/15 text-emerald-300 border-emerald-400/20"
    }[accent] || "bg-white/[0.06] text-slate-200 border-white/[0.1]";

  return (
    <div className="ns-glass-subcard flex items-center gap-3.5 px-4 py-3.5">
      {Icon && (
        <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${iconTone}`}>
          <Icon className="h-4.5 w-4.5" />
        </div>
      )}
      <div className="min-w-0">
        <p className="truncate font-display text-base font-bold text-white tabular-nums">{value}</p>
        <p className="truncate text-xs text-slate-400">{label}</p>
      </div>
    </div>
  );
};

export const EmptyState = ({ icon: Icon, title, description, actionLabel, onAction }) => (
  <div className="ns-glass-panel flex flex-col items-center justify-center border-dashed border-white/[0.14] px-6 py-14 text-center">
    {Icon && (
      <div className="mb-3.5 flex h-12 w-12 items-center justify-center rounded-2xl border border-blue-400/20 bg-blue-500/10 text-blue-300">
        <Icon className="h-5 w-5" />
      </div>
    )}
    <h3 className="font-display text-base font-semibold text-white">{title}</h3>
    <p className="mt-1 max-w-sm text-sm text-slate-400">{description}</p>
    {actionLabel && onAction && (
      <button type="button" onClick={onAction} className="ns-btn-primary mt-5">
        {actionLabel}
      </button>
    )}
  </div>
);

export const TableSkeleton = ({ rows = 5, columns = 5 }) => (
  <div className="ns-glass-panel overflow-hidden">
    <div className="divide-y divide-white/[0.06]">
      {Array.from({ length: rows }).map((_, rIdx) => (
        <div
          key={rIdx}
          className="grid gap-4 px-5 py-4"
          style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
        >
          {Array.from({ length: columns }).map((__, cIdx) => (
            <div key={cIdx} className="h-4 animate-pulse rounded-md bg-white/[0.07]" />
          ))}
        </div>
      ))}
    </div>
  </div>
);

export const ErrorNotice = ({ message, onRetry }) => (
  <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-400/25 bg-rose-500/10 px-4 py-3.5 text-sm text-rose-200 backdrop-blur-md">
    <span>{message}</span>
    {onRetry && (
      <button
        type="button"
        onClick={onRetry}
        className="rounded-lg border border-rose-400/30 bg-rose-500/15 px-3 py-1.5 text-xs font-medium text-rose-100 transition-colors hover:bg-rose-500/25 whitespace-nowrap shrink-0"
      >
        Retry
      </button>
    )}
  </div>
);

export const PageHeader = ({ title, subtitle, actions }) => (
  <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
    <div className="min-w-0">
      <h1 className="font-display text-2xl font-bold tracking-tight text-white [text-wrap:balance]">
        {title}
      </h1>
      {subtitle && <p className="mt-1 text-sm text-slate-400">{subtitle}</p>}
    </div>
    {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
  </div>
);

// Reusable pagination bar matching Reference Image 2's sleek numbered buttons
export const PaginationBar = ({ page, totalPages, total, onPageChange }) => {
  if (!totalPages || totalPages <= 1) return null;

  const pages = [];
  for (let i = 1; i <= totalPages; i += 1) {
    if (i === 1 || i === totalPages || (i >= page - 1 && i <= page + 1)) {
      pages.push(i);
    } else if (pages[pages.length - 1] !== "...") {
      pages.push("...");
    }
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.07] px-5 py-3.5 text-xs text-slate-400">
      <span className="tabular-nums">
        Page {page} of {totalPages}
        {typeof total === "number" ? ` · ${total} total` : ""}
      </span>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.1] bg-white/[0.04] text-slate-300 transition-colors hover:bg-white/[0.1] hover:text-white disabled:opacity-35"
          aria-label="Previous page"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
        </button>
        {pages.map((p, idx) =>
          p === "..." ? (
            <span key={`ellipsis-${idx}`} className="px-1.5 text-slate-500">
              ...
            </span>
          ) : (
            <button
              key={p}
              type="button"
              onClick={() => onPageChange(p)}
              className={`flex h-8 min-w-8 items-center justify-center rounded-lg border px-2 font-mono text-xs font-medium tabular-nums transition-all ${
                p === page
                  ? "border-blue-400/50 bg-gradient-to-r from-blue-500 to-indigo-500 text-white shadow-[0_4px_12px_rgba(59,130,246,0.35)]"
                  : "border-white/[0.08] bg-white/[0.03] text-slate-300 hover:bg-white/[0.09] hover:text-white"
              }`}
            >
              {p}
            </button>
          )
        )}
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.1] bg-white/[0.04] text-slate-300 transition-colors hover:bg-white/[0.1] hover:text-white disabled:opacity-35"
          aria-label="Next page"
        >
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
};

// Reusable Recharts dark tooltip style object
export const DARK_TOOLTIP_STYLE = {
  contentStyle: {
    backgroundColor: "#0e1733",
    border: "1px solid rgba(255,255,255,0.12)",
    borderRadius: "12px",
    boxShadow: "0 16px 36px rgba(2,6,23,0.6)",
    color: "#f8fafc",
    fontSize: "12px"
  },
  labelStyle: {
    color: "#cbd5e1",
    fontWeight: 600,
    marginBottom: "4px"
  },
  itemStyle: {
    color: "#f1f5f9"
  }
};
