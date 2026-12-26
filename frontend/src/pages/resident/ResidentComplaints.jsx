import { useState, useEffect, useCallback } from "react";
import { AlertCircle, Plus, Search, Eye, Clock } from "lucide-react";
import { getComplaints, createComplaint, getComplaint } from "../../services/api";
import { Spinner, EmptyState, Modal, Badge, Pagination } from "../../components/UI";
import { useToast } from "../../hooks/useToast";
import ToastContainer from "../../components/ToastContainer";
import MainLayout from "../../layouts/MainLayout";
import { formatDate, formatDateTime } from "../../utils/helpers";

const CATEGORIES = [
  "plumbing", "electrical", "cleaning", "lift", "security",
  "internet", "gas", "parking", "other"
];

export default function ResidentComplaints() {
  const { toasts, addToast, removeToast } = useToast();
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);

  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [saving, setSaving] = useState(false);

  const initialForm = {
    category: "plumbing",
    subject: "",
    description: "",
    location: "",
    priority: "medium"
  };
  const [form, setForm] = useState(initialForm);

  const fetchComplaints = useCallback(() => {
    setLoading(true);
    getComplaints({ status: statusFilter, page, limit: 10 })
      .then((res) => {
        setComplaints(res.data.data.complaints || []);
        setTotal(res.data.data.total || 0);
        setPages(res.data.data.pages || 1);
      })
      .catch(() => addToast("Failed to load complaints.", "error"))
      .finally(() => setLoading(false));
  }, [statusFilter, page]);

  useEffect(() => {
    fetchComplaints();
  }, [fetchComplaints]);

  async function handleCreate(e) {
    e.preventDefault();
    if (!form.subject || !form.description) {
      addToast("Subject and description are required.", "error");
      return;
    }
    setSaving(true);
    try {
      await createComplaint(form);
      addToast("Complaint filed successfully!", "success");
      setShowAddModal(false);
      setForm(initialForm);
      fetchComplaints();
    } catch (err) {
      addToast(err.response?.data?.message || "Failed to submit complaint.", "error");
    } finally {
      setSaving(false);
    }
  }

  async function openDetails(c) {
    try {
      const res = await getComplaint(c.id);
      setSelectedComplaint(res.data.data || c);
    } catch {
      setSelectedComplaint(c);
    }
  }

  return (
    <MainLayout pageTitle="My Service Requests & Complaints">
      <ToastContainer toasts={toasts} removeToast={removeToast} />

      <div className="page-header flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold">Complaints & Requests</h1>
          <p className="text-muted">Register maintenance issues, track repairs, and view staff updates</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowAddModal(true)}>
          <Plus size={18} />
          <span>File New Complaint</span>
        </button>
      </div>

      <div className="filter-bar mb-6">
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All Tickets</option>
          <option value="pending">Pending</option>
          <option value="in_progress">In Progress</option>
          <option value="resolved">Resolved</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>

      {loading ? (
        <Spinner />
      ) : complaints.length === 0 ? (
        <EmptyState
          icon={AlertCircle}
          title="No complaints filed"
          message="Need assistance or maintenance repair? File your first request."
          action={
            <button className="btn btn-primary" onClick={() => setShowAddModal(true)}>
              <Plus size={18} /> File New Complaint
            </button>
          }
        />
      ) : (
        <div className="card">
          <div className="table-responsive">
            <table className="table">
              <thead>
                <tr>
                  <th>Ticket</th>
                  <th>Category</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th>Assigned To</th>
                  <th>Filed On</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {complaints.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <div>
                        <span className="font-semibold">{c.subject}</span>
                        <div className="text-xs text-muted">#{c.id}</div>
                      </div>
                    </td>
                    <td>
                      <span className="badge status-inprogress uppercase">{c.category}</span>
                    </td>
                    <td>
                      <Badge status={c.priority} />
                    </td>
                    <td>
                      <Badge status={c.status} />
                    </td>
                    <td className="text-sm">
                      {c.assigned_staff_name || <span className="text-muted">Pending Assignment</span>}
                    </td>
                    <td className="text-xs text-muted">{formatDate(c.created_at)}</td>
                    <td>
                      <button
                        className="btn btn-sm btn-secondary flex items-center gap-1"
                        onClick={() => openDetails(c)}
                      >
                        <Eye size={14} /> View Status
                      </button>
                    </td>
                  </tr>
                ))}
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

      {/* Details Modal */}
      <Modal
        isOpen={Boolean(selectedComplaint)}
        onClose={() => setSelectedComplaint(null)}
        title={`Complaint Details - #${selectedComplaint?.id}`}
        footer={
          <button className="btn btn-secondary" onClick={() => setSelectedComplaint(null)}>
            Close
          </button>
        }
      >
        {selectedComplaint && (
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Badge status={selectedComplaint.priority} />
              <Badge status={selectedComplaint.status} />
              <span className="badge status-inprogress uppercase">
                {selectedComplaint.category}
              </span>
            </div>

            <h2 className="text-xl font-bold">{selectedComplaint.subject}</h2>

            <div className="p-3 bg-muted/20 rounded border">
              <h4 className="text-xs font-semibold uppercase text-muted mb-1">Description</h4>
              <p className="text-sm whitespace-pre-wrap">{selectedComplaint.description}</p>
            </div>

            <div className="grid grid-2 gap-3 text-sm">
              <div>
                <span className="text-muted">Assigned Staff:</span>{" "}
                <strong>{selectedComplaint.assigned_staff_name || "Pending Assignment"}</strong>
              </div>
              <div>
                <span className="text-muted">Location / Room:</span>{" "}
                <strong>{selectedComplaint.location || "Inside Flat"}</strong>
              </div>
            </div>

            {selectedComplaint.updates && selectedComplaint.updates.length > 0 && (
              <div className="mt-4 border-t pt-3">
                <h4 className="font-semibold text-sm mb-2">Staff Updates & History</h4>
                <div className="space-y-2">
                  {selectedComplaint.updates.map((u, i) => (
                    <div key={i} className="text-xs p-2 rounded bg-card border">
                      <div className="flex justify-between items-center mb-1">
                        <span className="font-semibold">{u.updated_by_name || "Society Office"}</span>
                        <span className="text-muted">{formatDateTime(u.created_at)}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span>Status:</span>
                        <Badge status={u.status} />
                      </div>
                      {u.note && <div className="text-secondary italic mt-1">"{u.note}"</div>}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* File Complaint Modal */}
      <Modal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        title="File Maintenance Complaint"
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setShowAddModal(false)} disabled={saving}>
              Cancel
            </button>
            <button className="btn btn-primary" onClick={handleCreate} disabled={saving}>
              {saving ? "Submitting..." : "Submit Complaint"}
            </button>
          </>
        }
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-2 gap-3">
            <div className="form-group">
              <label className="form-label">Category *</label>
              <select
                className="form-control"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat.charAt(0).toUpperCase() + cat.slice(1)}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Priority *</label>
              <select
                className="form-control"
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value })}
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Complaint Subject *</label>
            <input
              type="text"
              className="form-control"
              required
              placeholder="e.g. Bathroom pipe leak / Balcony switch sparked"
              value={form.subject}
              onChange={(e) => setForm({ ...form, subject: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Specific Location (e.g. Master Bedroom, Kitchen)</label>
            <input
              type="text"
              className="form-control"
              placeholder="Inside Flat / Balcony / Hall"
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Detailed Description *</label>
            <textarea
              className="form-control"
              rows={4}
              required
              placeholder="Describe the issue and preferred inspection time..."
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>
        </form>
      </Modal>
    </MainLayout>
  );
}
