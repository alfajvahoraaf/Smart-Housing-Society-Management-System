import { useState, useEffect, useCallback } from "react";
import { Plus, Vote, Lock, Unlock } from "lucide-react";
import { getPolls, createPoll, togglePoll } from "../../services/api";
import { Spinner, EmptyState, Modal, Badge } from "../../components/UI";
import { useToast } from "../../hooks/useToast";
import ToastContainer from "../../components/ToastContainer";
import MainLayout from "../../layouts/MainLayout";
import { formatDate } from "../../utils/helpers";

export default function PollsPage() {
  const { toasts, addToast, removeToast } = useToast();
  const [polls, setPolls] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ title: "", description: "", expires_at: "", optionsText: "Yes, Approve\nNo, Reject" });

  const fetchPolls = useCallback(() => {
    setLoading(true);
    getPolls()
      .then((res) => setPolls(res.data.data.polls || []))
      .catch(() => addToast("Failed to load polls.", "error"))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { fetchPolls(); }, [fetchPolls]);

  async function handleCreate(e) {
    e.preventDefault();
    const options = form.optionsText.split("\n").map((s) => s.trim()).filter(Boolean);
    if (options.length < 2) {
      addToast("Provide at least 2 options (one per line).", "error");
      return;
    }
    setSaving(true);
    try {
      await createPoll({ title: form.title, description: form.description, expires_at: form.expires_at, options });
      addToast("Poll created and residents notified!", "success");
      setShowAdd(false);
      setForm({ title: "", description: "", expires_at: "", optionsText: "Yes, Approve\nNo, Reject" });
      fetchPolls();
    } catch (err) {
      addToast(err.response?.data?.message || "Failed to create poll.", "error");
    } finally {
      setSaving(false);
    }
  }

  async function handleToggle(id) {
    try {
      await togglePoll(id);
      addToast("Poll status updated.", "success");
      fetchPolls();
    } catch {
      addToast("Failed to update poll.", "error");
    }
  }

  return (
    <MainLayout pageTitle="Society Polls & Voting">
      <ToastContainer toasts={toasts} removeToast={removeToast} />

      <div className="page-header flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold">Polls & AGM Voting</h1>
          <p className="text-muted">Create society-wide polls with 1-vote-per-flat enforcement</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowAdd(true)}>
          <Plus size={16} /> Create Poll
        </button>
      </div>

      {loading ? <Spinner /> : polls.length === 0 ? (
        <EmptyState icon={Vote} title="No polls created" message="Launch a poll to gather resident votes on society decisions." />
      ) : (
        <div className="grid grid-2 gap-4">
          {polls.map((p) => (
            <div key={p.id} className="card p-5 space-y-3">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="font-bold text-lg">{p.title}</h3>
                  <p className="text-xs text-muted">{p.description}</p>
                </div>
                <Badge status={p.is_active ? "paid" : "closed"} />
              </div>

              <div className="space-y-2">
                {p.options.map((o) => {
                  const pct = p.total_votes > 0 ? Math.round((o.votes / p.total_votes) * 100) : 0;
                  return (
                    <div key={o.id} className="p-2 rounded border text-xs">
                      <div className="flex justify-between mb-1">
                        <span className="font-medium">{o.option_text}</span>
                        <span>{o.votes} votes ({pct}%)</span>
                      </div>
                      <div style={{ height: 6, background: "var(--border-color)", borderRadius: 4, overflow: "hidden" }}>
                        <div style={{ width: `${pct}%`, height: "100%", background: "var(--primary)" }} />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex justify-between items-center pt-2 border-t text-xs text-muted">
                <span>Total Votes: <strong>{p.total_votes}</strong> {p.expires_at ? `• Closes ${formatDate(p.expires_at)}` : ""}</span>
                <button className="btn btn-sm btn-secondary" onClick={() => handleToggle(p.id)}>
                  {p.is_active ? <><Lock size={13} /> Close</> : <><Unlock size={13} /> Reopen</>}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        isOpen={showAdd}
        onClose={() => setShowAdd(false)}
        title="Create Society Poll"
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setShowAdd(false)} disabled={saving}>Cancel</button>
            <button className="btn btn-primary" onClick={handleCreate} disabled={saving}>{saving ? "Creating..." : "Launch Poll"}</button>
          </>
        }
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="form-group">
            <label className="form-label">Question / Title *</label>
            <input type="text" className="form-control" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea className="form-control" rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="form-label">Options (one per line) *</label>
            <textarea className="form-control" rows={4} required value={form.optionsText} onChange={(e) => setForm({ ...form, optionsText: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="form-label">Closing Date (optional)</label>
            <input type="date" className="form-control" value={form.expires_at} onChange={(e) => setForm({ ...form, expires_at: e.target.value })} />
          </div>
        </form>
      </Modal>
    </MainLayout>
  );
}
