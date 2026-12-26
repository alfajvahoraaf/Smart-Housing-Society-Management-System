export function Spinner() {
  return (
    <div className="loading">
      <div className="spinner" />
    </div>
  );
}

export function EmptyState({ icon: Icon, title, message, action }) {
  return (
    <div className="empty-state">
      {Icon && <Icon />}
      <h3>{title}</h3>
      {message && <p>{message}</p>}
      {action && <div style={{ marginTop: 16 }}>{action}</div>}
    </div>
  );
}

export function Modal({ isOpen, onClose, title, children, footer, size = "" }) {
  if (!isOpen) return null;
  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`modal ${size ? `modal-${size}` : ""}`}>
        <div className="modal-header">
          <h3>{title}</h3>
          <button className="btn-icon" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-footer">{footer}</div>}
      </div>
    </div>
  );
}

export function ConfirmModal({ isOpen, onClose, onConfirm, title, message, confirmLabel = "Confirm", danger = false, loading = false }) {
  if (!isOpen) return null;
  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal modal-sm">
        <div className="modal-header"><h3>{title}</h3></div>
        <div className="modal-body"><p style={{ color: "var(--text-secondary)", lineHeight: 1.6 }}>{message}</p></div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose} disabled={loading}>Cancel</button>
          <button className={`btn ${danger ? "btn-danger" : "btn-primary"}`} onClick={onConfirm} disabled={loading}>
            {loading ? "Please wait…" : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export function Pagination({ page, pages, total, limit, onPage }) {
  if (pages <= 1) return null;
  return (
    <div className="pagination">
      <span className="pagination-info">
        Showing {(page - 1) * limit + 1}–{Math.min(page * limit, total)} of {total}
      </span>
      <div className="pagination-btns">
        <button className="page-btn" disabled={page <= 1} onClick={() => onPage(page - 1)}>‹</button>
        {Array.from({ length: Math.min(5, pages) }, (_, i) => {
          let p = i + 1;
          if (pages > 5 && page > 3) p = page - 2 + i;
          if (p > pages) return null;
          return (
            <button key={p} className={`page-btn ${p === page ? "active" : ""}`} onClick={() => onPage(p)}>
              {p}
            </button>
          );
        })}
        <button className="page-btn" disabled={page >= pages} onClick={() => onPage(page + 1)}>›</button>
      </div>
    </div>
  );
}

export function Badge({ status }) {
  const map = {
    paid: "status-paid", unpaid: "status-unpaid", partial: "status-partial",
    overdue: "status-overdue", waived: "status-waived",
    pending: "status-pending", in_progress: "status-inprogress",
    resolved: "status-resolved", rejected: "status-rejected",
    occupied: "status-paid", vacant: "status-unpaid", under_maintenance: "status-overdue",
    low: "priority-low", medium: "priority-medium", high: "priority-high", urgent: "priority-urgent",
    normal: "priority-low", owner: "status-resolved", tenant: "status-inprogress",
    admin: "status-paid", resident: "status-inprogress", security: "status-partial",
    at_gate: "status-pending", collected: "status-paid",
    active: "status-overdue", acknowledged: "status-inprogress",
    approved: "status-paid", cancelled: "status-waived", closed: "status-waived",
    sell: "status-paid", rent: "status-inprogress", wanted: "status-pending", lost_found: "status-overdue",
  };
  const cls = map[status] || "status-default";
  const label = status?.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
  return <span className={`badge ${cls}`}>{label}</span>;
}
