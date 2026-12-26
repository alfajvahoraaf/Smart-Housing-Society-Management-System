export const formatCurrency = (amount) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: 0 }).format(amount || 0);

export const formatDate = (date) => {
  if (!date) return "-";
  return new Date(date).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
};

export const formatDateTime = (dt) => {
  if (!dt) return "-";
  return new Date(dt).toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
};

export const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];
export const CURRENT_MONTH = new Date().getMonth() + 1;
export const CURRENT_YEAR = new Date().getFullYear();

export const getStatusColor = (status) => {
  const map = {
    paid: "status-paid", unpaid: "status-unpaid", partial: "status-partial",
    overdue: "status-overdue", waived: "status-waived",
    pending: "status-pending", in_progress: "status-inprogress",
    resolved: "status-resolved", rejected: "status-rejected",
    occupied: "status-paid", vacant: "status-unpaid",
    under_maintenance: "status-overdue",
    low: "priority-low", medium: "priority-medium", high: "priority-high", urgent: "priority-urgent",
    normal: "priority-low",
  };
  return map[status] || "status-default";
};

export const getStatusLabel = (status) =>
  status ? status.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()) : "-";

export const exportToCsv = (filename, rows, columns) => {
  if (!rows || !rows.length) return;
  const header = columns.map((c) => `"${c.label}"`).join(",");
  const body = rows.map((row) =>
    columns
      .map((c) => {
        const val = typeof c.value === "function" ? c.value(row) : row[c.key];
        const str = val === null || val === undefined ? "" : String(val).replace(/"/g, '""');
        return `"${str}"`;
      })
      .join(",")
  );
  const blob = new Blob([[header, ...body].join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};
