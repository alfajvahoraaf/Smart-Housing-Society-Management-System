import { useState, useEffect, useCallback } from "react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
  PieChart, Pie, Cell, LineChart, Line
} from "recharts";
import { BarChart3, Download, Calendar, TrendingUp, AlertCircle, Building2, Users } from "lucide-react";
import { getReport } from "../../services/api";
import { Spinner } from "../../components/UI";
import { useToast } from "../../hooks/useToast";
import ToastContainer from "../../components/ToastContainer";
import MainLayout from "../../layouts/MainLayout";
import { formatCurrency, exportToCsv } from "../../utils/helpers";

const COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899", "#06b6d4"];

export default function ReportsPage() {
  const { toasts, addToast, removeToast } = useToast();
  const currentYear = new Date().getFullYear();
  const [year, setYear] = useState(currentYear);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchReport = useCallback(() => {
    setLoading(true);
    getReport(year)
      .then((res) => {
        setData(res.data.data);
      })
      .catch(() => addToast("Failed to load report data.", "error"))
      .finally(() => setLoading(false));
  }, [year]);

  useEffect(() => {
    fetchReport();
  }, [fetchReport]);

  const totalBilled = data?.monthly?.reduce((acc, m) => acc + m.billed, 0) || 0;
  const totalCollected = data?.monthly?.reduce((acc, m) => acc + m.collected, 0) || 0;
  const totalPending = totalBilled - totalCollected;
  const collectionRate = totalBilled > 0 ? Math.round((totalCollected / totalBilled) * 100) : 0;

  function handlePrint() {
    window.print();
  }

  function handleExportCsv() {
    if (!data?.monthly) return;
    exportToCsv(`society_financial_report_${year}.csv`, data.monthly, [
      { label: "Month", key: "month" },
      { label: "Billed", key: "billed" },
      { label: "Collected", key: "collected" },
      { label: "Pending", key: "pending" },
      { label: "Expenses", key: "expenses" },
      { label: "Net Cashflow", key: "net" },
    ]);
  }

  return (
    <MainLayout pageTitle="Financial & Society Analytics">
      <ToastContainer toasts={toasts} removeToast={removeToast} />

      <div className="page-header flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold">Society Reports & Analytics</h1>
          <p className="text-muted">Annual maintenance revenue, complaint trends, and demographic reports</p>
        </div>

        <div className="flex gap-3 items-center">
          <select
            className="form-control"
            style={{ width: "auto" }}
            value={year}
            onChange={(e) => setYear(parseInt(e.target.value))}
          >
            {[currentYear - 2, currentYear - 1, currentYear, currentYear + 1].map((y) => (
              <option key={y} value={y}>
                Year {y}
              </option>
            ))}
          </select>

          <button className="btn btn-secondary flex items-center gap-1" onClick={handleExportCsv} disabled={!data}>
            <Download size={16} /> Export CSV
          </button>
          <button className="btn btn-secondary flex items-center gap-1" onClick={handlePrint}>
            <Download size={16} /> Print
          </button>
        </div>
      </div>

      {loading ? (
        <Spinner />
      ) : !data ? (
        <div className="card p-6 text-center text-muted">Unable to load report metrics.</div>
      ) : (
        <div className="space-y-6">
          {/* Top High-level Metric Cards */}
          <div className="grid grid-4 gap-4">
            <div className="stat-card">
              <div className="stat-card-header">
                <span className="stat-card-title">Total Billed ({year})</span>
                <TrendingUp size={20} className="text-primary" />
              </div>
              <div className="stat-card-value text-primary">{formatCurrency(totalBilled)}</div>
              <span className="stat-card-sub text-muted">Total maintenance charges</span>
            </div>

            <div className="stat-card">
              <div className="stat-card-header">
                <span className="stat-card-title">Total Collected</span>
                <TrendingUp size={20} className="text-success" />
              </div>
              <div className="stat-card-value text-success">{formatCurrency(totalCollected)}</div>
              <span className="stat-card-sub text-muted">Collection Rate: {collectionRate}%</span>
            </div>

            <div className="stat-card">
              <div className="stat-card-header">
                <span className="stat-card-title">Outstanding Dues</span>
                <TrendingUp size={20} className="text-danger" />
              </div>
              <div className="stat-card-value text-danger">{formatCurrency(totalPending)}</div>
              <span className="stat-card-sub text-muted">Uncollected dues</span>
            </div>

            <div className="stat-card">
              <div className="stat-card-header">
                <span className="stat-card-title">Occupancy Rate</span>
                <Building2 size={20} className="text-info" />
              </div>
              <div className="stat-card-value">
                {data.total_flats > 0
                  ? Math.round((data.occupied_flats / data.total_flats) * 100)
                  : 0}
                %
              </div>
              <span className="stat-card-sub text-muted">
                {data.occupied_flats} / {data.total_flats} Flats Occupied
              </span>
            </div>
          </div>

          {/* Monthly Billed vs Collected Bar Chart */}
          <div className="card p-5">
            <h3 className="font-bold text-lg mb-4">Monthly Maintenance: Billed vs. Collected ({year})</h3>
            <div style={{ width: "100%", height: 320 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.monthly}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip
                    formatter={(val) => formatCurrency(val)}
                    contentStyle={{ background: "var(--bg-surface)", border: "1px solid var(--border-color)", borderRadius: 8 }}
                  />
                  <Legend />
                  <Bar dataKey="billed" name="Amount Billed" fill="#6366f1" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="collected" name="Amount Collected" fill="#10b981" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="expenses" name="Expenses" fill="#ef4444" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Complaints Breakdown */}
          <div className="grid grid-2 gap-4">
            <div className="card p-5">
              <h3 className="font-bold text-lg mb-4">Complaints by Category</h3>
              {data.complaints_by_category && data.complaints_by_category.length > 0 ? (
                <div style={{ width: "100%", height: 260 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={data.complaints_by_category}
                        dataKey="count"
                        nameKey="category"
                        cx="50%"
                        cy="50%"
                        outerRadius={90}
                        label={({ category, percent }) => `${category} (${(percent * 100).toFixed(0)}%)`}
                      >
                        {data.complaints_by_category.map((_, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <p className="text-muted text-center py-10">No complaint records found.</p>
              )}
            </div>

            <div className="card p-5">
              <h3 className="font-bold text-lg mb-4">Complaints by Status</h3>
              {data.complaints && data.complaints.length > 0 ? (
                <div style={{ width: "100%", height: 260 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={data.complaints}
                        dataKey="count"
                        nameKey="status"
                        cx="50%"
                        cy="50%"
                        outerRadius={90}
                        label={({ status, count }) => `${status}: ${count}`}
                      >
                        {data.complaints.map((_, index) => (
                          <Cell key={`cell-status-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <p className="text-muted text-center py-10">No complaints registered.</p>
              )}
            </div>
          </div>

          {/* Monthly Data Table for Auditing */}
          <div className="card">
            <div className="card-header p-4 border-b">
              <h3 className="font-bold text-lg">Detailed Monthly Revenue Audit ({year})</h3>
            </div>
            <div className="table-responsive">
              <table className="table">
                <thead>
                  <tr>
                    <th>Month</th>
                    <th>Total Billed</th>
                    <th>Total Collected</th>
                    <th>Outstanding Balance</th>
                    <th>Collection Efficiency</th>
                  </tr>
                </thead>
                <tbody>
                  {data.monthly.map((m) => {
                    const eff = m.billed > 0 ? Math.round((m.collected / m.billed) * 100) : 0;
                    return (
                      <tr key={m.month_num}>
                        <td className="font-semibold">{m.month}</td>
                        <td>{formatCurrency(m.billed)}</td>
                        <td className="text-success font-medium">{formatCurrency(m.collected)}</td>
                        <td className={m.pending > 0 ? "text-danger font-medium" : "text-muted"}>
                          {formatCurrency(m.pending)}
                        </td>
                        <td>
                          <span
                            className={`badge ${
                              eff >= 90
                                ? "status-paid"
                                : eff >= 50
                                ? "status-inprogress"
                                : "status-overdue"
                            }`}
                          >
                            {eff}%
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </MainLayout>
  );
}
