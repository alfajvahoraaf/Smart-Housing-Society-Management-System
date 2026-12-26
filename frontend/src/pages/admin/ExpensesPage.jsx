import { useState, useEffect, useCallback } from "react";
import { Plus, Trash2, Wallet, TrendingDown, TrendingUp } from "lucide-react";
import { getExpenses, createExpense, deleteExpense } from "../../services/api";
import { Spinner, EmptyState, Modal, ConfirmModal } from "../../components/UI";
import { useToast } from "../../hooks/useToast";
import ToastContainer from "../../components/ToastContainer";
import MainLayout from "../../layouts/MainLayout";
import { formatCurrency, formatDate } from "../../utils/helpers";

const CATEGORIES = ["electricity", "water", "maintenance", "security", "salary", "lift_amc", "other"];

export default function ExpensesPage() {
  const { toasts, addToast, removeToast } = useToast();
  const [expenses, setExpenses] = useState([]);
  const [summary, setSummary] = useState({ total_expense: 0, total_income: 0, net_balance: 0 });
  const [category, setCategory] = useState("");
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleteId, setDeleteId] = useState(null);
  const [form, setForm] = useState({
    title: "",
    category: "maintenance",
    vendor_name: "",
    amount: "",
    expense_date: new Date().toISOString().split("T")[0],
    payment_method: "bank_transfer",
    reference_number: "",
    notes: ""
  });

  const fetchExpenses = useCallback(() => {
    setLoading(true);
    getExpenses({ category })
      .then((res) => {
        const d = res.data.data;
        setExpenses(d.expenses || []);
        setSummary({
          total_expense: d.total_expense || 0,
          total_income: d.total_income || 0,
          net_balance: d.net_balance || 0
        });
      })
      .catch(() => addToast("Failed to load expenses.", "error"))
      .finally(() => setLoading(false));
  }, [category]);

  useEffect(() => { fetchExpenses(); }, [fetchExpenses]);

  async function handleCreate(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await createExpense(form);
      addToast("Expense recorded.", "success");
      setShowAdd(false);
      setForm({
        title: "", category: "maintenance", vendor_name: "", amount: "",
        expense_date: new Date().toISOString().split("T")[0],
        payment_method: "bank_transfer", reference_number: "", notes: ""
      });
      fetchExpenses();
    } catch (err) {
      addToast(err.response?.data?.message || "Failed to record expense.", "error");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    try {
      await deleteExpense(deleteId);
      addToast("Expense deleted.", "success");
      setDeleteId(null);
      fetchExpenses();
    } catch {
      addToast("Failed to delete expense.", "error");
    }
  }

  return (
    <MainLayout pageTitle="Society Expenses & Ledger">
      <ToastContainer toasts={toasts} removeToast={removeToast} />

      <div className="page-header flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold">Society Expenses & Vendor Ledger</h1>
          <p className="text-muted">Track society spending, vendor bills, and net cashflow</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowAdd(true)}>
          <Plus size={16} /> Record Expense
        </button>
      </div>

      <div className="grid grid-3 gap-4 mb-6">
        <div className="stat-card">
          <div className="stat-card-header">
            <span className="stat-card-title">Total Income (Maintenance)</span>
            <TrendingUp size={18} className="text-success" />
          </div>
          <div className="stat-card-value text-success">{formatCurrency(summary.total_income)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-header">
            <span className="stat-card-title">Total Expenses</span>
            <TrendingDown size={18} className="text-danger" />
          </div>
          <div className="stat-card-value text-danger">{formatCurrency(summary.total_expense)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-header">
            <span className="stat-card-title">Net Balance</span>
            <Wallet size={18} className="text-primary" />
          </div>
          <div className={`stat-card-value ${summary.net_balance >= 0 ? "text-primary" : "text-danger"}`}>
            {formatCurrency(summary.net_balance)}
          </div>
        </div>
      </div>

      <div className="filter-bar mb-4">
        <select className="filter-select" value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="">All Categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>{c.replace("_", " ").toUpperCase()}</option>
          ))}
        </select>
      </div>

      <div className="table-wrapper">
        {loading ? <Spinner /> : expenses.length === 0 ? (
          <EmptyState icon={Wallet} title="No expenses recorded" message="Record your first society expense or vendor payment." />
        ) : (
          <table>
            <thead>
              <tr>
                <th>Title</th>
                <th>Category</th>
                <th>Vendor</th>
                <th>Date</th>
                <th>Method / Ref</th>
                <th>Amount</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {expenses.map((ex) => (
                <tr key={ex.id}>
                  <td className="font-semibold">{ex.title}</td>
                  <td><span className="badge status-inprogress">{ex.category.replace("_", " ")}</span></td>
                  <td>{ex.vendor_name || "—"}</td>
                  <td>{formatDate(ex.expense_date)}</td>
                  <td className="text-xs text-muted">{ex.payment_method} {ex.reference_number ? `(${ex.reference_number})` : ""}</td>
                  <td className="font-bold text-danger">{formatCurrency(ex.amount)}</td>
                  <td>
                    <button className="btn-icon text-danger" onClick={() => setDeleteId(ex.id)} title="Delete">
                      <Trash2 size={15} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <Modal
        isOpen={showAdd}
        onClose={() => setShowAdd(false)}
        title="Record Society Expense"
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setShowAdd(false)} disabled={saving}>Cancel</button>
            <button className="btn btn-primary" onClick={handleCreate} disabled={saving}>{saving ? "Saving..." : "Save Expense"}</button>
          </>
        }
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="form-group">
            <label className="form-label">Expense Title *</label>
            <input type="text" className="form-control" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </div>
          <div className="grid grid-2 gap-3">
            <div className="form-group">
              <label className="form-label">Category *</label>
              <select className="form-control" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                {CATEGORIES.map((c) => <option key={c} value={c}>{c.replace("_", " ").toUpperCase()}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Vendor Name</label>
              <input type="text" className="form-control" value={form.vendor_name} onChange={(e) => setForm({ ...form, vendor_name: e.target.value })} />
            </div>
          </div>
          <div className="grid grid-2 gap-3">
            <div className="form-group">
              <label className="form-label">Amount (₹) *</label>
              <input type="number" step="0.01" className="form-control" required value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Expense Date *</label>
              <input type="date" className="form-control" required value={form.expense_date} onChange={(e) => setForm({ ...form, expense_date: e.target.value })} />
            </div>
          </div>
          <div className="grid grid-2 gap-3">
            <div className="form-group">
              <label className="form-label">Payment Method</label>
              <select className="form-control" value={form.payment_method} onChange={(e) => setForm({ ...form, payment_method: e.target.value })}>
                <option value="bank_transfer">Bank Transfer</option>
                <option value="upi">UPI</option>
                <option value="cheque">Cheque</option>
                <option value="cash">Cash</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Reference #</label>
              <input type="text" className="form-control" value={form.reference_number} onChange={(e) => setForm({ ...form, reference_number: e.target.value })} />
            </div>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        isOpen={Boolean(deleteId)}
        onClose={() => setDeleteId(null)}
        onConfirm={handleDelete}
        title="Delete Expense"
        message="Are you sure you want to delete this expense record?"
        confirmLabel="Delete"
        danger
      />
    </MainLayout>
  );
}
