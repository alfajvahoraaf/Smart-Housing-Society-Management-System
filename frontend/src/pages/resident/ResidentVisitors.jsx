import { useState, useEffect, useCallback } from "react";
import { Car, Plus, Search, Phone, Calendar, Clock, CheckCircle } from "lucide-react";
import { getVisitors, registerExpectedVisitor } from "../../services/api";
import { Spinner, EmptyState, Modal, Pagination, Badge } from "../../components/UI";
import { useToast } from "../../hooks/useToast";
import ToastContainer from "../../components/ToastContainer";
import MainLayout from "../../layouts/MainLayout";
import { formatDateTime } from "../../utils/helpers";

export default function ResidentVisitors() {
  const { toasts, addToast, removeToast } = useToast();
  const [visitors, setVisitors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);

  const [showAddModal, setShowAddModal] = useState(false);
  const [saving, setSaving] = useState(false);

  const initialForm = {
    name: "",
    mobile: "",
    purpose: "Guest",
    expected_arrival: new Date(Date.now() + 3600000).toISOString().slice(0, 16)
  };
  const [form, setForm] = useState(initialForm);

  const fetchVisitors = useCallback(() => {
    setLoading(true);
    getVisitors({ page, limit: 10 })
      .then((res) => {
        setVisitors(res.data.data.visitors || []);
        setTotal(res.data.data.total || 0);
        setPages(res.data.data.pages || 1);
      })
      .catch(() => addToast("Failed to load visitor logs.", "error"))
      .finally(() => setLoading(false));
  }, [page]);

  useEffect(() => {
    fetchVisitors();
  }, [fetchVisitors]);

  async function handleRegister(e) {
    e.preventDefault();
    if (!form.name || !form.mobile || !form.purpose) {
      addToast("Name, mobile, and purpose are required.", "error");
      return;
    }
    setSaving(true);
    try {
      await registerExpectedVisitor(form);
      addToast("Expected visitor registered! Guard has been pre-notified.", "success");
      setShowAddModal(false);
      setForm(initialForm);
      fetchVisitors();
    } catch (err) {
      addToast(err.response?.data?.message || "Failed to pre-register visitor.", "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <MainLayout pageTitle="My Visitors & Guests">
      <ToastContainer toasts={toasts} removeToast={removeToast} />

      <div className="page-header flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold">My Visitor Entries</h1>
          <p className="text-muted">Pre-approve guests and review past entry logs for your flat</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowAddModal(true)}>
          <Plus size={18} />
          <span>Pre-Approve Guest</span>
        </button>
      </div>

      {loading ? (
        <Spinner />
      ) : visitors.length === 0 ? (
        <EmptyState
          icon={Car}
          title="No visitors recorded"
          message="No guests or delivery visits recorded for your flat yet."
          action={
            <button className="btn btn-primary" onClick={() => setShowAddModal(true)}>
              <Plus size={18} /> Pre-Approve Visitor
            </button>
          }
        />
      ) : (
        <div className="card">
          <div className="table-responsive">
            <table className="table">
              <thead>
                <tr>
                  <th>Visitor Name</th>
                  <th>Phone Number</th>
                  <th>Purpose</th>
                  <th>Vehicle Number</th>
                  <th>Check In</th>
                  <th>Check Out</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {visitors.map((v) => {
                  const isExpected = !v.check_in_time;
                  const isInside = Boolean(v.check_in_time && !v.check_out_time);
                  return (
                    <tr key={`${v.visitor_id || v.id}-${v.log_id || "exp"}`}>
                      <td className="font-semibold">{v.name}</td>
                      <td>
                        <div className="text-xs flex items-center gap-1 text-muted">
                          <Phone size={12} /> {v.mobile}
                        </div>
                      </td>
                      <td>{v.purpose}</td>
                      <td>{v.vehicle_number || <span className="text-muted">—</span>}</td>
                      <td className="text-xs">
                        {v.check_in_time
                          ? formatDateTime(v.check_in_time)
                          : v.expected_arrival
                          ? `Expected: ${formatDateTime(v.expected_arrival)}`
                          : "—"}
                      </td>
                      <td className="text-xs">
                        {isExpected ? (
                          <span className="text-muted">Not arrived yet</span>
                        ) : v.check_out_time ? (
                          formatDateTime(v.check_out_time)
                        ) : (
                          <span className="badge status-inprogress">Currently Inside</span>
                        )}
                      </td>
                      <td>
                        <span
                          className={`badge ${
                            isExpected ? "status-pending" : isInside ? "status-inprogress" : "status-paid"
                          }`}
                        >
                          {isExpected ? "Pre-Approved" : isInside ? "Inside Flat" : "Departed"}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="p-4 border-t">
            <Pagination
              page={page}
              pages={pages}
              total={total}
              limit={10}
              onPage={(p) => setPage(p)}
            />
          </div>
        </div>
      )}

      {/* Pre-Approve Guest Modal */}
      <Modal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        title="Pre-Approve Visitor Entry"
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setShowAddModal(false)} disabled={saving}>
              Cancel
            </button>
            <button className="btn btn-primary" onClick={handleRegister} disabled={saving}>
              {saving ? "Registering..." : "Authorize Entry"}
            </button>
          </>
        }
      >
        <form onSubmit={handleRegister} className="space-y-4">
          <div className="form-group">
            <label className="form-label">Visitor / Guest Name *</label>
            <input
              type="text"
              className="form-control"
              required
              placeholder="e.g. Anand Varma"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>

          <div className="grid grid-2 gap-3">
            <div className="form-group">
              <label className="form-label">Visitor Mobile *</label>
              <input
                type="text"
                className="form-control"
                required
                placeholder="10-digit mobile number"
                value={form.mobile}
                onChange={(e) => setForm({ ...form, mobile: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Purpose of Visit *</label>
              <select
                className="form-control"
                value={form.purpose}
                onChange={(e) => setForm({ ...form, purpose: e.target.value })}
              >
                <option value="Guest">Guest / Friend / Family</option>
                <option value="Delivery">Package Delivery (Amazon, Flipkart, etc.)</option>
                <option value="Cab">Cab / Taxi (Uber / Ola)</option>
                <option value="Repair">Maintenance / Service Technician</option>
                <option value="Other">Other</option>
              </select>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Expected Arrival Time</label>
            <input
              type="datetime-local"
              className="form-control"
              value={form.expected_arrival}
              onChange={(e) => setForm({ ...form, expected_arrival: e.target.value })}
            />
          </div>
        </form>
      </Modal>
    </MainLayout>
  );
}
