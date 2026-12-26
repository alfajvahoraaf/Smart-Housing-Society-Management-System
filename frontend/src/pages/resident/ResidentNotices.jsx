import { useState, useEffect, useCallback } from "react";
import { Bell, Search, Eye, Calendar } from "lucide-react";
import { getNotices } from "../../services/api";
import { Spinner, EmptyState, Pagination, Modal, Badge } from "../../components/UI";
import { useToast } from "../../hooks/useToast";
import ToastContainer from "../../components/ToastContainer";
import MainLayout from "../../layouts/MainLayout";
import { formatDate } from "../../utils/helpers";

export default function ResidentNotices() {
  const { toasts, addToast, removeToast } = useToast();
  const [notices, setNotices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [selectedNotice, setSelectedNotice] = useState(null);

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

  return (
    <MainLayout pageTitle="Society Notices & Circulars">
      <ToastContainer toasts={toasts} removeToast={removeToast} />

      <div className="page-header mb-6">
        <h1 className="text-2xl font-bold">Society Notice Board</h1>
        <p className="text-muted">Official circulars, AGM announcements, and building maintenance notices</p>
      </div>

      {loading ? (
        <Spinner />
      ) : notices.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="No notices available"
          message="There are currently no active circulars or announcements."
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
                <div className="flex justify-between items-center mb-2">
                  <Badge status={n.priority} />
                  <span className="text-xs text-muted">
                    Published {formatDate(n.publish_date)}
                  </span>
                </div>

                <h3 className="text-lg font-bold mb-2">{n.title}</h3>
                <p className="text-sm text-secondary line-clamp-3 mb-4 whitespace-pre-wrap">
                  {n.content}
                </p>
              </div>

              <div className="flex justify-between items-center pt-3 border-t text-xs text-muted">
                <span>By: {n.created_by_name || "Society Committee"}</span>
                <button
                  className="btn btn-sm btn-secondary flex items-center gap-1"
                  onClick={() => setSelectedNotice(n)}
                >
                  <Eye size={14} /> Read More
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
              <span>Author: {selectedNotice.created_by_name || "Society Office"}</span>
              {selectedNotice.expiry_date && (
                <span>Valid until: {formatDate(selectedNotice.expiry_date)}</span>
              )}
            </div>
          </div>
        )}
      </Modal>
    </MainLayout>
  );
}
