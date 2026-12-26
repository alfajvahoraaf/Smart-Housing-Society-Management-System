import { useState, useEffect, useCallback } from "react";
import { Search, AlertCircle, CheckCircle, Clock, XCircle, User, Filter, Eye, Edit3 } from "lucide-react";
import { getComplaints, updateComplaintStatus, getStaff, getComplaint } from "../../services/api";
import { Spinner, EmptyState, Pagination, Modal, Badge } from "../../components/UI";
import { useToast } from "../../hooks/useToast";
import ToastContainer from "../../components/ToastContainer";
import MainLayout from "../../layouts/MainLayout";
import { formatDate, formatDateTime } from "../../utils/helpers";

const CATEGORIES = [
  "plumbing", "electrical", "cleaning", "lift", "security",
  "internet", "gas", "parking", "other"
];

export default function ComplaintsPage() {
  const { toasts, addToast, removeToast } = useToast();
  const [complaints, setComplaints] = useState([]);
  const [staffList, setStaffList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [catFilter, setCatFilter] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);

  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [updateModalData, setUpdateModalData] = useState(null);
  const [updateStatus, setUpdateStatus] = useState("in_progress");
  const [assignedTo, setAssignedTo] = useState("");
  const [updateNote, setUpdateNote] = useState("");
  const [saving, setSaving] = useState(false);

  const fetchComplaints = useCallback(() => {
    setLoading(true);
    getComplaints({ search, status: statusFilter, category: catFilter, page, limit: 12 })
      .then((res) => {
        setComplaints(res.data.data.complaints || []);
        setTotal(res.data.data.total || 0);
        setPages(res.data.data.pages || 1);
      })
      .catch(() => addToast("Failed to load complaints.", "error"))
      .finally(() => setLoading(false));
  }, [search, statusFilter, catFilter, page]);

  useEffect(() => {
    fetchComplaints();
    getStaff()
      .then((res) => setStaffList(res.data.data.staff || []))
      .catch(() => {});
  }, [fetchComplaints]);

  async function openDetails(complaint) {
    try {
      const res = await getComplaint(complaint.id);
      setSelectedComplaint(res.data.data || complaint);
    } catch {
      setSelectedComplaint(complaint);
    }
  }

  function openUpdateModal(complaint) {
    setUpdateModalData(complaint);
    setUpdateStatus(complaint.status);
    setAssignedTo(complaint.assigned_to || "");
    setUpdateNote("");
  }

  async function handleUpdateSubmit(e) {
    e.preventDefault();
    if (!updateModalData) return;
    setSaving(true);
    try {
      await updateComplaintStatus({
        id: updateModalData.id,
        status: updateStatus,
        assigned_to: assignedTo ? parseInt(assignedTo) : 0,
        note: updateNote
      });
      addToast("Complaint updated successfully!", "success");
      setUpdateModalData(null);
      fetchComplaints();
      if (selectedComplaint && selectedComplaint.id === updateModalData.id) {
        openDetails(updateModalData);
      }
    } catch (err) {
      addToast(err.response?.data?.message || "Failed to update complaint.", "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <MainLayout pageTitle="Complaints & Helpdesk">
      <ToastContainer toasts={toasts} removeToast={removeToast} />

      <div className="page-header flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold">Complaints & Requests</h1>
          <p className="text-muted">Review, assign, and resolve resident complaints and service tickets</p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="filter-bar mb-6">
        <div className="search-box">
          <Search size={18} />
          <input
            type="text"
            placeholder="Search by subject or resident..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="in_progress">In Progress</option>
          <option value="resolved">Resolved</option>
          <option value="rejected">Rejected</option>
        </select>
        <select
          value={catFilter}
          onChange={(e) => {
            setCatFilter(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All Categories</option>
          {CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat.charAt(0).toUpperCase() + cat.slice(1)}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <Spinner />
      ) : complaints.length === 0 ? (
        <EmptyState
          icon={AlertCircle}
          title="No complaints found"
          message="No complaints match your current filters."
        />
      ) : (
        <div className="card">
          <div className="table-responsive">
            <table className="table">
              <thead>
                <tr>
                  <th>Ticket</th>
                  <th>Category</th>
                  <th>Flat & Resident</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th>Assigned Staff</th>
                  <th>Created</th>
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
                      <div className="font-medium">
                        {c.building_name} {c.wing}-{c.flat_number}
                      </div>
                      <div className="text-xs text-muted">{c.resident_name}</div>
                    </td>
                    <td>
                      <Badge status={c.priority} />
                    </td>
                    <td>
                      <Badge status={c.status} />
                    </td>
                    <td>{c.assigned_staff_name || <span className="text-muted">Unassigned</span>}</td>
                    <td className="text-xs text-muted">{formatDate(c.created_at)}</td>
                    <td>
                      <div className="flex gap-2">
                        <button
                          className="btn-icon"
                          title="View Details"
                          onClick={() => openDetails(c)}
                        >
                          <Eye size={16} />
                        </button>
                        <button
                          className="btn btn-sm btn-secondary flex items-center gap-1"
                          onClick={() => openUpdateModal(c)}
                        >
                          <Edit3 size={14} /> Update
                        </button>
                      </div>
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
              limit={12}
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
          <>
            <button className="btn btn-secondary" onClick={() => setSelectedComplaint(null)}>
              Close
            </button>
            <button
              className="btn btn-primary"
              onClick={() => {
                const target = selectedComplaint;
                setSelectedComplaint(null);
                openUpdateModal(target);
              }}
            >
              Update Status
            </button>
          </>
        }
      >
        {selectedComplaint && (
          <div className="space-y-4">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Badge status={selectedComplaint.priority} />
                <Badge status={selectedComplaint.status} />
                <span className="badge status-inprogress uppercase">{selectedComplaint.category}</span>
              </div>
              <h2 className="text-xl font-bold">{selectedComplaint.subject}</h2>
              <p className="text-xs text-muted">
                Submitted on {formatDateTime(selectedComplaint.created_at)}
              </p>
            </div>

            <div className="p-3 bg-muted/20 rounded border">
              <h4 className="text-xs font-semibold uppercase text-muted mb-1">Description</h4>
              <p className="text-sm whitespace-pre-wrap">{selectedComplaint.description}</p>
            </div>

            <div className="grid grid-2 gap-3 text-sm">
              <div>
                <span className="text-muted">Resident:</span>{" "}
                <strong>{selectedComplaint.resident_name}</strong>
              </div>
              <div>
                <span className="text-muted">Flat:</span>{" "}
                <strong>
                  {selectedComplaint.building_name} {selectedComplaint.wing}-{selectedComplaint.flat_number}
                </strong>
              </div>
              <div>
                <span className="text-muted">Assigned Staff:</span>{" "}
                <strong>{selectedComplaint.assigned_staff_name || "Unassigned"}</strong>
              </div>
              <div>
                <span className="text-muted">Resolved At:</span>{" "}
                <strong>{formatDateTime(selectedComplaint.resolved_at)}</strong>
              </div>
            </div>

            {/* Updates History */}
            {selectedComplaint.updates && selectedComplaint.updates.length > 0 && (
              <div className="mt-4 border-t pt-3">
                <h4 className="font-semibold text-sm mb-2">Activity Timeline</h4>
                <div className="space-y-2">
                  {selectedComplaint.updates.map((u, i) => (
                    <div key={i} className="text-xs p-2 rounded bg-card border flex flex-col gap-1">
                      <div className="flex justify-between items-center">
                        <span className="font-semibold">{u.updated_by_name || "Staff"}</span>
                        <span className="text-muted">{formatDateTime(u.created_at)}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span>Changed status to:</span>
                        <Badge status={u.status} />
                      </div>
                      {u.note && <div className="text-secondary italic">"{u.note}"</div>}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Update Status Modal */}
      <Modal
        isOpen={Boolean(updateModalData)}
        onClose={() => setUpdateModalData(null)}
        title="Update Complaint Status"
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setUpdateModalData(null)} disabled={saving}>
              Cancel
            </button>
            <button className="btn btn-primary" onClick={handleUpdateSubmit} disabled={saving}>
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </>
        }
      >
        {updateModalData && (
          <form onSubmit={handleUpdateSubmit} className="space-y-4">
            <div className="form-group">
              <label className="form-label">Subject</label>
              <input
                type="text"
                className="form-control"
                disabled
                value={updateModalData.subject}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Update Status *</label>
              <select
                className="form-control"
                value={updateStatus}
                onChange={(e) => setUpdateStatus(e.target.value)}
              >
                <option value="pending">Pending</option>
                <option value="in_progress">In Progress</option>
                <option value="resolved">Resolved</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Assign To Staff</label>
              <select
                className="form-control"
                value={assignedTo}
                onChange={(e) => setAssignedTo(e.target.value)}
              >
                <option value="">-- Leave Unassigned / Keep Current --</option>
                {staffList.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.role} - {s.department})
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Resolution / Progress Note</label>
              <textarea
                className="form-control"
                rows={3}
                placeholder="Add notes for the resident regarding the status or action taken..."
                value={updateNote}
                onChange={(e) => setUpdateNote(e.target.value)}
              />
            </div>
          </form>
        )}
      </Modal>
    </MainLayout>
  );
}
