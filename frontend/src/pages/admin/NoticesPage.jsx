import { useState, useEffect, useCallback } from "react";
import { Plus, Bell, Search, Trash2, Eye, Calendar, AlertTriangle } from "lucide-react";
import { getNotices, createNotice, deleteNotice } from "../../services/api";
import { Spinner, EmptyState, Pagination, Modal, ConfirmModal, Badge } from "../../components/UI";
import { useToast } from "../../hooks/useToast";
import ToastContainer from "../../components/ToastContainer";
import MainLayout from "../../layouts/MainLayout";
import { formatDate } from "../../utils/helpers";

export default function NoticesPage() {
  const { toasts, addToast, removeToast } = useToast();
  const [notices, setNotices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);

  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedNotice, setSelectedNotice] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [saving, setSaving] = useState(false);

  const initialForm = {
    title: "",
    content: "",
    priority: "normal",
    publish_date: new Date().toISOString().split("T")[0],
    expiry_date: ""
  };
  const [form, setForm] = useState(initialForm);

  const fetchNotices = useCallback(() => {
    setLoading(true);
    getNotices({ page, limit: 12 })
      .then((res) => {
        setNotices(res.data.data.notices || []);
        setTotal(res.data.data.total || 0);
        setPages(res.data.data.pages || 1);
      })
      .catch(() => addToast("Failed to load notices.", "error"))
      .finally(() => setLoading(false));
  }, [page]);

  useEffect(() => {
    fetchNotices();
  }, [fetchNotices]);

  async function handleCreate(e) {
    e.preventDefault();
    if (!form.title || !form.content) {
      addToast("Title and content are required.", "error");
      return;
    }
    setSaving(true);
    try {
      await createNotice(form);
      addToast("Notice published successfully!", "success");
      setShowAddModal(false);
      setForm(initialForm);
      fetchNotices();
    } catch (err) {
      addToast(err.response?.data?.message || "Failed to publish notice.", "error");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await deleteNotice(deleteTarget.id);
      addToast("Notice removed successfully.", "success");
      setDeleteTarget(null);
      fetchNotices();
    } catch (err) {
      addToast(err.response?.data?.message || "Failed to delete notice.", "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <MainLayout pageTitle="Society Notices & Circulars">
      <ToastContainer toasts={toasts} removeToast={removeToast} />

      <div className="page-header flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold">Notice Board</h1>
          <p className="text-muted">Publish official society notices, general announcements, and meeting circulars</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowAddModal(true)}>
          <Plus size={18} />
          <span>Publish Notice</span>
        </button>
      </div>

      {loading ? (
        <Spinner />
      ) : notices.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="No notices published"
          message="Keep residents informed by creating your first society notice."
          action={
            <button className="btn btn-primary" onClick={() => setShowAddModal(true)}>
              <Plus size={18} /> Publish Notice
            </button>
          }
        />
      ) : (
        <div className="grid grid-2 gap-4">
          {notices.map((n) => (
            <div
              key={n.id}
              className={`card p-5 flex flex-col justify-between border-l-4 ${
                n.priority === "urgent"
                  ? "border-l-red-500"
                  : n.priority === "high"
                  ? "border-l-orange-500"
                  : "border-l-primary"
              }`}
            >
              <div>
                <div className="flex justify-between items-start mb-2">
                  <div className="flex items-center gap-2">
                    <Badge status={n.priority} />
                    <span className="text-xs text-muted">
                      Published {formatDate(n.publish_date)}
                    </span>
                  </div>
                  <button
                    className="btn-icon text-danger"
                    title="Delete Notice"
                    onClick={() => setDeleteTarget(n)}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>

                <h3 className="text-lg font-bold mb-2">{n.title}</h3>
                <p className="text-sm text-secondary line-clamp-3 mb-4 whitespace-pre-wrap">
                  {n.content}
                </p>
              </div>

              <div className="flex justify-between items-center pt-3 border-t text-xs text-muted">
                <span>By: {n.created_by_name || "Admin"}</span>
                <button
                  className="btn btn-sm btn-secondary flex items-center gap-1"
                  onClick={() => setSelectedNotice(n)}
                >
                  <Eye size={14} /> Read Full Notice
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {pages > 1 && (
        <div className="mt-6">
          <Pagination
            page={page}
            pages={pages}
            total={total}
            limit={12}
            onPage={(p) => setPage(p)}
          />
        </div>
      )}

      {/* View Notice Modal */}
      <Modal
        isOpen={Boolean(selectedNotice)}
        onClose={() => setSelectedNotice(null)}
        title="Notice Announcement"
        footer={
          <button className="btn btn-secondary" onClick={() => setSelectedNotice(null)}>
            Close
          </button>
        }
      >
        {selectedNotice && (
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Badge status={selectedNotice.priority} />
              <span className="text-xs text-muted">
                Published on {formatDate(selectedNotice.publish_date)}
              </span>
            </div>

            <h2 className="text-xl font-bold">{selectedNotice.title}</h2>

            <div className="p-4 bg-muted/20 rounded border text-sm leading-relaxed whitespace-pre-wrap">
              {selectedNotice.content}
            </div>

            <div className="flex justify-between text-xs text-muted pt-2 border-t">
              <span>Author: {selectedNotice.created_by_name || "Admin"}</span>
              {selectedNotice.expiry_date && (
                <span>Valid until: {formatDate(selectedNotice.expiry_date)}</span>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Add Notice Modal */}
      <Modal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        title="Publish New Notice"
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setShowAddModal(false)} disabled={saving}>
              Cancel
            </button>
            <button className="btn btn-primary" onClick={handleCreate} disabled={saving}>
              {saving ? "Publishing..." : "Publish Notice"}
            </button>
          </>
        }
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="form-group">
            <label className="form-label">Notice Title *</label>
            <input
              type="text"
              className="form-control"
              required
              placeholder="e.g. Annual General Body Meeting (AGM) Announcement"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </div>

          <div className="grid grid-2 gap-3">
            <div className="form-group">
              <label className="form-label">Priority Level *</label>
              <select
                className="form-control"
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value })}
              >
                <option value="low">Low</option>
                <option value="normal">Normal</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Publish Date *</label>
              <input
                type="date"
                className="form-control"
                required
                value={form.publish_date}
                onChange={(e) => setForm({ ...form, publish_date: e.target.value })}
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Expiry Date (Optional)</label>
            <input
              type="date"
              className="form-control"
              value={form.expiry_date}
              onChange={(e) => setForm({ ...form, expiry_date: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Notice Body / Content *</label>
            <textarea
              className="form-control"
              rows={6}
              required
              placeholder="Type the full notice announcement details here..."
              value={form.content}
              onChange={(e) => setForm({ ...form, content: e.target.value })}
            />
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Notice"
        message={`Are you sure you want to delete notice "${deleteTarget?.title}"?`}
        confirmLabel="Delete"
        danger={true}
        loading={saving}
      />
    </MainLayout>
  );
}
