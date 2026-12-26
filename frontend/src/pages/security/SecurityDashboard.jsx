import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import { Shield, UserPlus, LogOut, Car, Users, Clock, Phone, Home, CheckCircle, Siren } from "lucide-react";
import { getDashboardStats, getVisitors, checkOutVisitor, checkInExpectedVisitor, getSosAlerts, updateSosStatus } from "../../services/api";
import { Spinner, EmptyState, Badge } from "../../components/UI";
import { useToast } from "../../hooks/useToast";
import ToastContainer from "../../components/ToastContainer";
import MainLayout from "../../layouts/MainLayout";
import { formatDateTime } from "../../utils/helpers";

export default function SecurityDashboard() {
  const { toasts, addToast, removeToast } = useToast();
  const [stats, setStats] = useState(null);
  const [insideVisitors, setInsideVisitors] = useState([]);
  const [expectedVisitors, setExpectedVisitors] = useState([]);
  const [sosAlerts, setSosAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [checkingOutId, setCheckingOutId] = useState(null);

  const fetchData = useCallback(() => {
    setLoading(true);
    Promise.all([
      getDashboardStats(),
      getVisitors({ inside: 1, limit: 10 }),
      getVisitors({ limit: 20 }),
      getSosAlerts()
    ])
      .then(([sRes, vRes, allRes, sosRes]) => {
        setStats(sRes.data.data);
        setInsideVisitors(vRes.data.data.visitors || []);
        setExpectedVisitors((allRes.data.data.visitors || []).filter((v) => !v.check_in_time));
        setSosAlerts((sosRes.data.data.alerts || []).filter((a) => a.status !== "resolved"));
      })
      .catch(() => addToast("Failed to load security status.", "error"))
      .finally(() => setLoading(false));
  }, []);

  async function handleExpectedCheckIn(visitorId) {
    try {
      await checkInExpectedVisitor({ visitor_id: visitorId });
      addToast("Pre-approved visitor checked in!", "success");
      fetchData();
    } catch (err) {
      addToast(err.response?.data?.message || "Check-in failed.", "error");
    }
  }

  async function handleSosUpdate(id, status) {
    try {
      await updateSosStatus(id, status);
      addToast(`SOS alert marked as ${status}.`, "success");
      fetchData();
    } catch (err) {
      addToast(err.response?.data?.message || "Failed to update SOS.", "error");
    }
  }

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 30000);
    return () => clearInterval(interval);
  }, [fetchData]);

  async function handleCheckOut(logId) {
    setCheckingOutId(logId);
    try {
      await checkOutVisitor({ log_id: logId });
      addToast("Visitor checked out successfully.", "success");
      fetchData();
    } catch (err) {
      addToast(err.response?.data?.message || "Check-out failed.", "error");
    } finally {
      setCheckingOutId(null);
    }
  }

  return (
    <MainLayout pageTitle="Security Gate Control">
      <ToastContainer toasts={toasts} removeToast={removeToast} />

      <div className="page-header flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold">Main Gate Security Console</h1>
          <p className="text-muted">Real-time gate monitoring, visitor entry logging, and checkout management</p>
        </div>
        <Link to="/security/checkin" className="btn btn-primary">
          <UserPlus size={18} />
          <span>New Visitor Check-in</span>
        </Link>
      </div>

      {loading ? (
        <Spinner />
      ) : (
        <div className="space-y-6">
          {/* Gate Stat Cards */}
          <div className="grid grid-3 gap-4">
            <div className="stat-card">
              <div className="stat-card-header">
                <span className="stat-card-title">Currently Inside</span>
                <Car size={20} className="text-warning" />
              </div>
              <div className="stat-card-value text-warning">
                {stats?.visitors_inside || insideVisitors.length}
              </div>
              <span className="stat-card-sub text-muted">Visitors currently on premises</span>
            </div>

            <div className="stat-card">
              <div className="stat-card-header">
                <span className="stat-card-title">Entries Today</span>
                <Clock size={20} className="text-primary" />
              </div>
              <div className="stat-card-value text-primary">{stats?.visitors_today || 0}</div>
              <span className="stat-card-sub text-muted">Total check-ins today</span>
            </div>

            <div className="stat-card">
              <div className="stat-card-header">
                <span className="stat-card-title">Society Flats</span>
                <Home size={20} className="text-info" />
              </div>
              <div className="stat-card-value text-info">{stats?.total_flats || 0}</div>
              <div className="mt-2">
                <Link
                  to="/security/flats"
                  className="text-xs text-primary font-semibold hover:underline"
                >
                  View Resident Directory →
                </Link>
              </div>
            </div>
          </div>

          {/* Active SOS Alerts */}
          {sosAlerts.length > 0 && (
            <div className="card p-4 border-l-4 border-l-red-500">
              <div className="flex items-center gap-2 mb-3 text-danger font-bold">
                <Siren size={20} /> Active SOS Emergency Alerts ({sosAlerts.length})
              </div>
              <div className="space-y-2">
                {sosAlerts.map((a) => (
                  <div key={a.id} className="flex justify-between items-center p-3 rounded border">
                    <div>
                      <strong className="text-danger">{a.alert_type.toUpperCase()}</strong> — {a.building_name} {a.wing}-{a.flat_number} ({a.resident_name || "Resident"} • {a.resident_phone || "—"})
                      <div className="text-xs text-muted">{a.message}</div>
                    </div>
                    <div className="flex gap-2">
                      {a.status === "active" && (
                        <button className="btn btn-sm btn-secondary" onClick={() => handleSosUpdate(a.id, "acknowledged")}>Acknowledge</button>
                      )}
                      <button className="btn btn-sm btn-success" onClick={() => handleSosUpdate(a.id, "resolved")}>Resolve</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Pre-Approved Expected Visitors (1-Click Check-In) */}
          {expectedVisitors.length > 0 && (
            <div className="card p-5">
              <div className="flex justify-between items-center mb-4 pb-2 border-b">
                <h3 className="font-bold text-lg">Pre-Approved Expected Visitors</h3>
                <span className="badge status-pending">{expectedVisitors.length} Expected</span>
              </div>
              <div className="table-responsive">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Visitor</th>
                      <th>Flat</th>
                      <th>Purpose</th>
                      <th>Expected Arrival</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {expectedVisitors.map((v) => (
                      <tr key={v.visitor_id || v.id}>
                        <td>
                          <div className="font-semibold">{v.name}</div>
                          <div className="text-xs text-muted">{v.mobile}</div>
                        </td>
                        <td>{v.building_name} {v.wing}-{v.flat_number}</td>
                        <td>{v.purpose}</td>
                        <td className="text-xs">{formatDateTime(v.expected_arrival)}</td>
                        <td>
                          <button className="btn btn-sm btn-success flex items-center gap-1" onClick={() => handleExpectedCheckIn(v.visitor_id || v.id)}>
                            <CheckCircle size={14} /> 1-Click Check In
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Currently Inside List */}
          <div className="card p-5">
            <div className="flex justify-between items-center mb-4 pb-2 border-b">
              <div className="flex items-center gap-2">
                <Shield size={20} className="text-primary" />
                <h3 className="font-bold text-lg">Active Visitors (Inside Society)</h3>
              </div>
              <span className="badge status-inprogress">
                {insideVisitors.length} Active Now
              </span>
            </div>

            {insideVisitors.length === 0 ? (
              <EmptyState
                icon={Car}
                title="No visitors inside"
                message="All visitors have checked out. No active guests currently on campus."
                action={
                  <Link to="/security/checkin" className="btn btn-primary">
                    <UserPlus size={18} /> Check In Visitor
                  </Link>
                }
              />
            ) : (
              <div className="table-responsive">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Visitor Name</th>
                      <th>Destination Flat</th>
                      <th>Purpose</th>
                      <th>Vehicle #</th>
                      <th>Entry Time</th>
                      <th>Guard on Duty</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {insideVisitors.map((v) => (
                      <tr key={v.id}>
                        <td>
                          <div className="font-semibold">{v.name}</div>
                          <div className="text-xs text-muted flex items-center gap-1">
                            <Phone size={11} /> {v.mobile}
                          </div>
                        </td>
                        <td>
                          <span className="font-semibold text-primary">
                            {v.building_name} {v.wing}-{v.flat_number}
                          </span>
                        </td>
                        <td>{v.purpose}</td>
                        <td>{v.vehicle_number || <span className="text-muted">—</span>}</td>
                        <td className="text-xs">{formatDateTime(v.check_in_time)}</td>
                        <td className="text-xs text-muted">{v.guard_name || "Self"}</td>
                        <td>
                          <button
                            className="btn btn-sm btn-danger flex items-center gap-1"
                            onClick={() => handleCheckOut(v.id)}
                            disabled={checkingOutId === v.id}
                          >
                            <LogOut size={14} />
                            {checkingOutId === v.id ? "Checking out..." : "Check Out"}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </MainLayout>
  );
}
