import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  CreditCard, AlertCircle, Bell, Calendar, Car, ArrowRight, ShieldCheck, CheckCircle, Siren
} from "lucide-react";
import { getDashboardStats, getNotices, getEvents, getBills, triggerSos } from "../../services/api";
import { Spinner, Badge, Modal } from "../../components/UI";
import { useToast } from "../../hooks/useToast";
import ToastContainer from "../../components/ToastContainer";
import MainLayout from "../../layouts/MainLayout";
import { formatCurrency, formatDate } from "../../utils/helpers";
import { useAuth } from "../../context/AuthContext";

export default function ResidentDashboard() {
  const { user } = useAuth();
  const { toasts, addToast, removeToast } = useToast();
  const [stats, setStats] = useState(null);
  const [notices, setNotices] = useState([]);
  const [events, setEvents] = useState([]);
  const [unpaidBills, setUnpaidBills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showSos, setShowSos] = useState(false);
  const [sosForm, setSosForm] = useState({ alert_type: "security", message: "Emergency assistance needed at my flat!" });
  const [sendingSos, setSendingSos] = useState(false);

  async function handleSos(e) {
    e.preventDefault();
    setSendingSos(true);
    try {
      await triggerSos(sosForm);
      addToast("SOS emergency alert sent to Security & Admin!", "success");
      setShowSos(false);
    } catch (err) {
      addToast(err.response?.data?.message || "Failed to send SOS alert.", "error");
    } finally {
      setSendingSos(false);
    }
  }

  useEffect(() => {
    Promise.all([
      getDashboardStats(),
      getNotices({ limit: 4 }),
      getEvents({ upcoming: 1 }),
      getBills({ status: "unpaid", limit: 3 })
    ])
      .then(([sRes, nRes, eRes, bRes]) => {
        setStats(sRes.data.data);
        setNotices(nRes.data.data.notices || []);
        setEvents(eRes.data.data.events || []);
        setUnpaidBills(bRes.data.data.bills || []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <MainLayout pageTitle="Resident Portal">
      <ToastContainer toasts={toasts} removeToast={removeToast} />
      <div className="page-header flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold">Welcome back, {user?.name || "Resident"}!</h1>
          <p className="text-muted">Stay updated with society notices, billing, and community events</p>
        </div>
        <button className="btn btn-danger" onClick={() => setShowSos(true)}>
          <Siren size={18} /> Emergency SOS
        </button>
      </div>

      {loading ? (
        <Spinner />
      ) : (
        <div className="space-y-6">
          {/* Quick Metrics */}
          <div className="grid grid-3 gap-4">
            <div className="stat-card">
              <div className="stat-card-header">
                <span className="stat-card-title">Maintenance Dues</span>
                <CreditCard
                  size={20}
                  className={stats?.outstanding_amount > 0 ? "text-danger" : "text-success"}
                />
              </div>
              <div
                className={`stat-card-value ${
                  stats?.outstanding_amount > 0 ? "text-danger" : "text-success"
                }`}
              >
                {formatCurrency(stats?.outstanding_amount || 0)}
              </div>
              <div className="mt-2">
                <Link
                  to="/resident/bills"
                  className="text-xs text-primary font-semibold flex items-center gap-1 hover:underline"
                >
                  View Bill Statements <ArrowRight size={12} />
                </Link>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-card-header">
                <span className="stat-card-title">My Complaints</span>
                <AlertCircle size={20} className="text-warning" />
              </div>
              <div className="stat-card-value">{stats?.open_complaints || 0}</div>
              <span className="stat-card-sub text-muted">
                {stats?.my_complaints || 0} Total Requests Filed
              </span>
              <div className="mt-2">
                <Link
                  to="/resident/complaints"
                  className="text-xs text-primary font-semibold flex items-center gap-1 hover:underline"
                >
                  File or Track Complaint <ArrowRight size={12} />
                </Link>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-card-header">
                <span className="stat-card-title">Security & Gate</span>
                <ShieldCheck size={20} className="text-info" />
              </div>
              <div className="stat-card-value">Pre-approve</div>
              <span className="stat-card-sub text-muted">Expected guests & delivery entry</span>
              <div className="mt-2">
                <Link
                  to="/resident/visitors"
                  className="text-xs text-primary font-semibold flex items-center gap-1 hover:underline"
                >
                  Manage Visitors <ArrowRight size={12} />
                </Link>
              </div>
            </div>
          </div>

          {/* Unpaid Bills Alert if any */}
          {unpaidBills.length > 0 && (
            <div className="card p-4 border-l-4 border-l-amber-500 bg-amber-50/10 flex justify-between items-center">
              <div>
                <h4 className="font-bold text-sm text-warning">Pending Maintenance Invoices</h4>
                <p className="text-xs text-muted">
                  You have {unpaidBills.length} unpaid bill(s). Please clear your balance before the due date.
                </p>
              </div>
              <Link to="/resident/bills" className="btn btn-sm btn-primary">
                Pay Now
              </Link>
            </div>
          )}

          {/* Notices & Events Grid */}
          <div className="grid grid-2 gap-6">
            {/* Recent Notices */}
            <div className="card p-5">
              <div className="flex justify-between items-center mb-4 pb-2 border-b">
                <div className="flex items-center gap-2">
                  <Bell size={18} className="text-primary" />
                  <h3 className="font-bold text-lg">Society Notices</h3>
                </div>
                <Link to="/resident/notices" className="text-xs text-primary font-semibold">
                  View All
                </Link>
              </div>

              {notices.length === 0 ? (
                <p className="text-xs text-muted py-4 text-center">No active notices.</p>
              ) : (
                <div className="space-y-3">
                  {notices.map((n) => (
                    <div key={n.id} className="p-3 rounded border bg-card/60">
                      <div className="flex justify-between items-start mb-1">
                        <h4 className="font-semibold text-sm">{n.title}</h4>
                        <Badge status={n.priority} />
                      </div>
                      <p className="text-xs text-secondary line-clamp-2 mb-2">{n.content}</p>
                      <span className="text-[11px] text-muted">{formatDate(n.publish_date)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Upcoming Events */}
            <div className="card p-5">
              <div className="flex justify-between items-center mb-4 pb-2 border-b">
                <div className="flex items-center gap-2">
                  <Calendar size={18} className="text-primary" />
                  <h3 className="font-bold text-lg">Upcoming Events</h3>
                </div>
                <Link to="/resident/events" className="text-xs text-primary font-semibold">
                  View All
                </Link>
              </div>

              {events.length === 0 ? (
                <p className="text-xs text-muted py-4 text-center">No upcoming events scheduled.</p>
              ) : (
                <div className="space-y-3">
                  {events.slice(0, 3).map((ev) => (
                    <div key={ev.id} className="p-3 rounded border bg-card/60 flex items-start gap-3">
                      <div className="bg-primary/10 text-primary p-2 rounded text-center min-w-[50px]">
                        <span className="block text-xs font-bold uppercase">
                          {new Date(ev.event_date).toLocaleString("default", { month: "short" })}
                        </span>
                        <span className="block text-lg font-bold">
                          {new Date(ev.event_date).getDate()}
                        </span>
                      </div>
                      <div className="flex-1">
                        <h4 className="font-semibold text-sm">{ev.title}</h4>
                        <p className="text-xs text-muted">
                          {ev.event_time ? ev.event_time.slice(0, 5) : "All Day"} • {ev.location || "Clubhouse"}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <Modal
        isOpen={showSos}
        onClose={() => setShowSos(false)}
        title="Trigger Emergency SOS Alert"
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setShowSos(false)} disabled={sendingSos}>Cancel</button>
            <button className="btn btn-danger" onClick={handleSos} disabled={sendingSos}>
              {sendingSos ? "Sending Alert..." : "Send SOS Now"}
            </button>
          </>
        }
      >
        <form onSubmit={handleSos} className="space-y-4">
          <div className="form-group">
            <label className="form-label">Emergency Type</label>
            <select className="form-control" value={sosForm.alert_type} onChange={(e) => setSosForm({ ...sosForm, alert_type: e.target.value })}>
              <option value="security">Security Threat</option>
              <option value="medical">Medical Emergency</option>
              <option value="fire">Fire / Gas Leak</option>
              <option value="lift">Stuck in Lift</option>
              <option value="other">Other</option>
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Details</label>
            <textarea className="form-control" rows={3} value={sosForm.message} onChange={(e) => setSosForm({ ...sosForm, message: e.target.value })} />
          </div>
        </form>
      </Modal>
    </MainLayout>
  );
}
