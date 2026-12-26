import { useState, useEffect, useCallback } from "react";
import { Vote, CheckCircle } from "lucide-react";
import { getPolls, votePoll } from "../../services/api";
import { Spinner, EmptyState, Badge } from "../../components/UI";
import { useToast } from "../../hooks/useToast";
import ToastContainer from "../../components/ToastContainer";
import MainLayout from "../../layouts/MainLayout";
import { formatDate } from "../../utils/helpers";

export default function ResidentPolls() {
  const { toasts, addToast, removeToast } = useToast();
  const [polls, setPolls] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchPolls = useCallback(() => {
    setLoading(true);
    getPolls()
      .then((res) => setPolls(res.data.data.polls || []))
      .catch(() => addToast("Failed to load polls.", "error"))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { fetchPolls(); }, [fetchPolls]);

  async function handleVote(pollId, optionId) {
    try {
      await votePoll(pollId, optionId);
      addToast("Your flat's vote has been recorded!", "success");
      fetchPolls();
    } catch (err) {
      addToast(err.response?.data?.message || "Failed to vote.", "error");
    }
  }

  return (
    <MainLayout pageTitle="Society Polls">
      <ToastContainer toasts={toasts} removeToast={removeToast} />

      <div className="page-header mb-6">
        <h1 className="text-2xl font-bold">Society Polls & Voting</h1>
        <p className="text-muted">Vote on community proposals (1 vote per flat)</p>
      </div>

      {loading ? <Spinner /> : polls.length === 0 ? (
        <EmptyState icon={Vote} title="No active polls" message="There are no society polls available right now." />
      ) : (
        <div className="grid grid-2 gap-4">
          {polls.map((p) => {
            const hasVoted = Boolean(p.voted_option_id);
            return (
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
                    const isMine = Number(p.voted_option_id) === Number(o.id);
                    return (
                      <div key={o.id} className="p-3 rounded border">
                        <div className="flex justify-between items-center mb-1 text-sm">
                          <span className="font-medium flex items-center gap-1">
                            {isMine && <CheckCircle size={14} className="text-success" />}
                            {o.option_text}
                          </span>
                          {hasVoted || !p.is_active ? (
                            <span className="text-xs text-muted">{o.votes} ({pct}%)</span>
                          ) : (
                            <button className="btn btn-sm btn-primary" onClick={() => handleVote(p.id, o.id)}>Vote</button>
                          )}
                        </div>
                        {(hasVoted || !p.is_active) && (
                          <div style={{ height: 6, background: "var(--border-color)", borderRadius: 4, overflow: "hidden" }}>
                            <div style={{ width: `${pct}%`, height: "100%", background: isMine ? "var(--success)" : "var(--primary)" }} />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="text-xs text-muted pt-2 border-t">
                  Total Votes: <strong>{p.total_votes}</strong> {p.expires_at ? `• Closes ${formatDate(p.expires_at)}` : ""}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </MainLayout>
  );
}
