import { useState, useEffect, useCallback } from "react";
import { Plus, CreditCard, Search, FileText, Download, AlertTriangle } from "lucide-react";
import { getBills, generateBills, getBill, applyPenalties } from "../../services/api";
import { formatCurrency, formatDate, MONTHS, CURRENT_MONTH, CURRENT_YEAR, exportToCsv } from "../../utils/helpers";
import { Spinner, EmptyState, Modal, Badge, Pagination } from "../../components/UI";
import { useToast } from "../../hooks/useToast";
import ToastContainer from "../../components/ToastContainer";
import MainLayout from "../../layouts/MainLayout";
import RecordPaymentModal from "../../components/RecordPaymentModal";

export default function MaintenancePage() {
  const { toasts, addToast, removeToast } = useToast();
  const [bills, setBills] = useState([]);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("");
  const [monthFilter, setMonthFilter] = useState(CURRENT_MONTH);
  const [yearFilter, setYearFilter] = useState(CURRENT_YEAR);
  const [showGenerate, setShowGenerate] = useState(false);
  const [showPayment, setShowPayment] = useState(false);
  const [selectedBill, setSelectedBill] = useState(null);
  const [showDetails, setShowDetails] = useState(false);
  const [billDetails, setBillDetails] = useState(null);
  const [generating, setGenerating] = useState(false);
  const [applyingPenalties, setApplyingPenalties] = useState(false);
  const [genForm, setGenForm] = useState({
    month: CURRENT_MONTH, year: CURRENT_YEAR, base_amount: 3500,
    penalty_amount: 0, due_date: `${CURRENT_YEAR}-${String(CURRENT_MONTH).padStart(2,"0")}-15`,
    billing_mode: "uniform", rate_per_sqft: 3.5,
  });

  const fetchBills = useCallback(() => {
    setLoading(true);
    getBills({ page, limit: 15, status: statusFilter, month: monthFilter, year: yearFilter })
      .then((res) => { setBills(res.data.data.bills || []); setTotal(res.data.data.total || 0); setPages(res.data.data.pages || 1); })
      .catch(() => addToast("Failed to load bills.", "error"))
      .finally(() => setLoading(false));
  }, [page, statusFilter, monthFilter, yearFilter]);

  useEffect(() => { fetchBills(); }, [fetchBills]);

  async function handleGenerate() {
    setGenerating(true);
    try {
      const res = await generateBills(genForm);
      addToast(`Bills generated: ${res.data.data.created} new, ${res.data.data.skipped} skipped.`, "success");
      setShowGenerate(false);
      fetchBills();
    } catch (err) { addToast(err.response?.data?.message || "Failed to generate bills.", "error"); }
    finally { setGenerating(false); }
  }

  async function openDetails(bill) {
    setShowDetails(true);
    const res = await getBill(bill.id);
    setBillDetails(res.data.data);
  }

  async function handleApplyPenalties() {
    setApplyingPenalties(true);
    try {
      const res = await applyPenalties();
      addToast(res.data.message || "Overdue penalties processed.", "success");
      fetchBills();
    } catch (err) {
      addToast(err.response?.data?.message || "Failed to apply penalties.", "error");
    } finally {
      setApplyingPenalties(false);
    }
  }

  function handleExportCsv() {
    exportToCsv(`maintenance_bills_${yearFilter || "all"}.csv`, bills, [
      { label: "Flat", value: (b) => `${b.wing}-${b.flat_number}` },
      { label: "Building", key: "building_name" },
      { label: "Resident", key: "resident_name" },
      { label: "Period", value: (b) => `${MONTHS[b.bill_month - 1]} ${b.bill_year}` },
      { label: "Base Amount", key: "base_amount" },
      { label: "Penalty", key: "penalty_amount" },
      { label: "Total", key: "total_amount" },
      { label: "Paid", key: "paid_amount" },
      { label: "Due Date", key: "due_date" },
      { label: "Status", key: "status" },
    ]);
  }

  const YEARS = [CURRENT_YEAR, CURRENT_YEAR - 1, CURRENT_YEAR - 2];

  return (
    <MainLayout pageTitle="Maintenance Bills">
      <ToastContainer toasts={toasts} removeToast={removeToast} />
      <div className="page-header">
        <div className="page-header-left">
          <h2>Maintenance Bills</h2>
          <p>Track and manage monthly maintenance billing</p>
        </div>
        <div className="flex gap-2">
          <button className="btn btn-secondary" onClick={handleExportCsv} disabled={!bills.length}>
            <Download size={16} /> Export CSV
          </button>
          <button className="btn btn-secondary" onClick={handleApplyPenalties} disabled={applyingPenalties}>
            <AlertTriangle size={16} /> {applyingPenalties ? "Checking..." : "Apply Late Penalties"}
          </button>
          <button className="btn btn-primary" onClick={() => setShowGenerate(true)}>
            <Plus size={16} /> Generate Bills
          </button>
        </div>
      </div>

      <div className="filter-bar">
        <select className="filter-select" value={monthFilter} onChange={(e) => { setMonthFilter(e.target.value); setPage(1); }}>
          <option value="">All Months</option>
          {MONTHS.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
        </select>
        <select className="filter-select" value={yearFilter} onChange={(e) => { setYearFilter(e.target.value); setPage(1); }}>
          <option value="">All Years</option>
          {YEARS.map((y) => <option key={y} value={y}>{y}</option>)}
        </select>
        <select className="filter-select" value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}>
          <option value="">All Status</option>
          <option value="unpaid">Unpaid</option>
          <option value="partial">Partial</option>
          <option value="paid">Paid</option>
          <option value="overdue">Overdue</option>
        </select>
      </div>

      <div className="table-wrapper">
        {loading ? <Spinner /> : bills.length === 0 ? (
          <EmptyState icon={CreditCard} title="No bills found" message="Generate monthly bills for occupied flats." />
        ) : (
          <table>
            <thead>
              <tr>
                <th>Flat</th>
                <th>Resident</th>
                <th>Month/Year</th>
                <th>Total</th>
                <th>Paid</th>
                <th>Balance</th>
                <th>Due Date</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {bills.map((b) => (
                <tr key={b.id}>
                  <td>
                    <div style={{ fontWeight: 600 }}>{b.flat_number}</div>
                    <div style={{ fontSize: 11, color: "var(--text-secondary)" }}>{b.building_name}</div>
                  </td>
                  <td>{b.resident_name || "—"}</td>
                  <td>{MONTHS[b.bill_month - 1]} {b.bill_year}</td>
                  <td style={{ fontWeight: 600 }}>{formatCurrency(b.total_amount)}</td>
                  <td style={{ color: "var(--success)" }}>{formatCurrency(b.paid_amount)}</td>
                  <td style={{ color: b.total_amount - b.paid_amount > 0 ? "var(--danger)" : "var(--success)", fontWeight: 600 }}>
                    {formatCurrency(b.total_amount - b.paid_amount)}
                  </td>
                  <td>{formatDate(b.due_date)}</td>
                  <td><Badge status={b.status} /></td>
                  <td>
                    <div className="table-actions">
                      <button className="btn-icon" title="View Details" onClick={() => openDetails(b)}><FileText size={15} /></button>
                      {b.status !== "paid" && b.status !== "waived" && (
                        <button className="btn btn-sm btn-success" onClick={() => { setSelectedBill(b); setShowPayment(true); }}>
                          Record Payment
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <Pagination page={page} pages={pages} total={total} limit={15} onPage={setPage} />
      </div>

      {/* Generate Bills Modal */}
      <Modal isOpen={showGenerate} onClose={() => setShowGenerate(false)} title="Generate Maintenance Bills"
        footer={<>
          <button className="btn btn-secondary" onClick={() => setShowGenerate(false)}>Cancel</button>
          <button className="btn btn-primary" onClick={handleGenerate} disabled={generating}>
            {generating ? "Generating…" : "Generate Bills"}
          </button>
        </>}>
        <p style={{ color: "var(--text-secondary)", marginBottom: 16, fontSize: 13 }}>
          This will create maintenance bills for all currently occupied flats for the selected month.
        </p>
        <div className="form-row">
          <div className="form-group">
            <label>Month *</label>
            <select value={genForm.month} onChange={(e) => setGenForm({ ...genForm, month: e.target.value })}>
              {MONTHS.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label>Year *</label>
            <select value={genForm.year} onChange={(e) => setGenForm({ ...genForm, year: e.target.value })}>
              {YEARS.map((y) => <option key={y} value={y}>{y}</option>)}
            </select>
          </div>
        </div>
        <div className="form-group">
          <label>Billing Calculation Mode</label>
          <select value={genForm.billing_mode} onChange={(e) => setGenForm({ ...genForm, billing_mode: e.target.value })}>
            <option value="uniform">Uniform Base Amount (All Flats)</option>
            <option value="by_type">By Flat Type (1BHK 0.75x, 2BHK 1x, 3BHK 1.35x, 4BHK 1.7x)</option>
            <option value="by_area">By Area (Sq. Ft. × Rate)</option>
          </select>
        </div>
        <div className="form-row">
          {genForm.billing_mode === "by_area" ? (
            <div className="form-group">
              <label>Rate per Sq. Ft. (₹) *</label>
              <input type="number" step="0.1" value={genForm.rate_per_sqft} onChange={(e) => setGenForm({ ...genForm, rate_per_sqft: e.target.value })} />
            </div>
          ) : (
            <div className="form-group">
              <label>Base Amount (₹) *</label>
              <input type="number" value={genForm.base_amount} onChange={(e) => setGenForm({ ...genForm, base_amount: e.target.value })} />
            </div>
          )}
          <div className="form-group">
            <label>Penalty Amount (₹)</label>
            <input type="number" value={genForm.penalty_amount} onChange={(e) => setGenForm({ ...genForm, penalty_amount: e.target.value })} />
          </div>
        </div>
        <div className="form-group">
          <label>Due Date *</label>
          <input type="date" value={genForm.due_date} onChange={(e) => setGenForm({ ...genForm, due_date: e.target.value })} />
        </div>
      </Modal>

      {/* Bill Details Modal */}
      <Modal isOpen={showDetails} onClose={() => { setShowDetails(false); setBillDetails(null); }} title="Bill Details" size="lg">
        {!billDetails ? <Spinner /> : (
          <>
            <div className="detail-grid" style={{ marginBottom: 20 }}>
              {[
                ["Flat", `${billDetails.flat_number} (${billDetails.building_name})`],
                ["Resident", billDetails.resident_name || "—"],
                ["Month", `${MONTHS[billDetails.bill_month - 1]} ${billDetails.bill_year}`],
                ["Status", <Badge key="s" status={billDetails.status} />],
                ["Base Amount", formatCurrency(billDetails.base_amount)],
                ["Penalty", formatCurrency(billDetails.penalty_amount)],
                ["Total Amount", formatCurrency(billDetails.total_amount)],
                ["Paid Amount", formatCurrency(billDetails.paid_amount)],
                ["Balance", formatCurrency(billDetails.total_amount - billDetails.paid_amount)],
                ["Due Date", formatDate(billDetails.due_date)],
              ].map(([l, v]) => <div key={l} className="detail-field"><label>{l}</label><div style={{ marginTop: 2 }}>{v}</div></div>)}
            </div>
            {billDetails.payments?.length > 0 && (
              <>
                <h4 style={{ marginBottom: 12 }}>Payment History</h4>
                <table>
                  <thead><tr><th>Receipt</th><th>Amount</th><th>Method</th><th>Date</th><th>Recorded By</th></tr></thead>
                  <tbody>
                    {billDetails.payments.map((p) => (
                      <tr key={p.id}>
                        <td style={{ fontFamily: "monospace", fontWeight: 600 }}>{p.receipt_number}</td>
                        <td style={{ color: "var(--success)", fontWeight: 600 }}>{formatCurrency(p.amount)}</td>
                        <td>{p.payment_method.replace(/_/g, " ")}</td>
                        <td>{formatDate(p.payment_date)}</td>
                        <td>{p.recorded_by_name || "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </>
            )}
          </>
        )}
      </Modal>

      {/* Record Payment */}
      {showPayment && selectedBill && (
        <RecordPaymentModal
          bill={selectedBill}
          onClose={() => setShowPayment(false)}
          onSuccess={() => { setShowPayment(false); fetchBills(); addToast("Payment recorded!", "success"); }}
          onError={(msg) => addToast(msg, "error")}
        />
      )}
    </MainLayout>
  );
}
