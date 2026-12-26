import { useState, useEffect } from "react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
  PieChart, Pie, Cell, LineChart, Line,
} from "recharts";
import {
  Building2, Users, CreditCard, AlertCircle, Car, TrendingUp, Wallet,
  CheckCircle, Clock, Home,
} from "lucide-react";
import { getDashboardStats, getNotices, getEvents } from "../../services/api";
import { formatCurrency, formatDate } from "../../utils/helpers";
import { Spinner, Badge } from "../../components/UI";
import MainLayout from "../../layouts/MainLayout";

const COLORS = ["#2563eb", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#06b6d4"];

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [notices, setNotices] = useState([]);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([getDashboardStats(), getNotices({ limit: 4 }), getEvents({ upcoming: 1 })])
      .then(([s, n, e]) => {
        setStats(s.data.data);
        setNotices(n.data.data.notices || []);
        setEvents(e.data.data.events || []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <MainLayout pageTitle="Dashboard"><Spinner /></MainLayout>;

  const complaintPieData = (stats?.complaint_status || []).map((c) => ({
    name: c.status.replace(/_/g, " ").replace(/\b\w/g, (x) => x.toUpperCase()),
    value: parseInt(c.count),
  }));

  const flatPieData = [
    { name: "Occupied", value: stats?.occupied_flats || 0 },
    { name: "Vacant", value: stats?.vacant_flats || 0 },
  ];

  return (
    <MainLayout pageTitle="Dashboard">
      {/* Stat Cards */}
      <div className="stats-grid">
        <StatCard icon={Home} color="blue" label="Total Flats" value={stats?.total_flats || 0} />
        <StatCard icon={CheckCircle} color="green" label="Occupied Flats" value={stats?.occupied_flats || 0} />
        <StatCard icon={Building2} color="cyan" label="Vacant Flats" value={stats?.vacant_flats || 0} />
        <StatCard icon={Users} color="purple" label="Total Residents" value={stats?.total_residents || 0} />
        <StatCard icon={CreditCard} color="green" label="Collected (Month)" value={formatCurrency(stats?.maintenance_collected)} />
        <StatCard icon={Wallet} color="orange" label="Pending (Month)" value={formatCurrency(stats?.maintenance_pending)} />
        <StatCard icon={AlertCircle} color="red" label="Open Complaints" value={stats?.open_complaints || 0} />
        <StatCard icon={Car} color="cyan" label="Visitors Inside" value={stats?.visitors_inside || 0} />
      </div>

      {/* Charts */}
      <div className="charts-grid">
        {/* Monthly Collection Trend */}
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Monthly Maintenance Collection</div>
              <div className="card-subtitle">Last 6 months</div>
            </div>
            <TrendingUp size={20} color="var(--primary)" />
          </div>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={stats?.monthly_trend || []} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="month" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `₹${(v/1000).toFixed(0)}k`} />
              <Tooltip formatter={(v) => formatCurrency(v)} />
              <Legend />
              <Bar dataKey="collected" name="Collected" fill="#2563eb" radius={[4,4,0,0]} />
              <Bar dataKey="pending" name="Pending" fill="#f59e0b" radius={[4,4,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Flat Status Pie */}
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Flat Occupancy</div>
              <div className="card-subtitle">Current status</div>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie data={flatPieData} cx="50%" cy="50%" innerRadius={55} outerRadius={80} paddingAngle={4} dataKey="value" label={({ name, value }) => `${name}: ${value}`} labelLine={false}>
                {flatPieData.map((_, i) => <Cell key={i} fill={COLORS[i]} />)}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
          <div style={{ display: "flex", justifyContent: "center", gap: 20, marginTop: 8 }}>
            {flatPieData.map((d, i) => (
              <div key={i} style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12 }}>
                <span style={{ width: 10, height: 10, borderRadius: "50%", background: COLORS[i], flexShrink: 0, display: "inline-block" }} />
                {d.name}: <strong>{d.value}</strong>
              </div>
            ))}
          </div>

          {/* Complaint Pie */}
          <div style={{ marginTop: 20, paddingTop: 16, borderTop: "1px solid var(--border)" }}>
            <div className="card-title" style={{ marginBottom: 8 }}>Complaints by Status</div>
            <ResponsiveContainer width="100%" height={160}>
              <PieChart>
                <Pie data={complaintPieData} cx="50%" cy="50%" outerRadius={60} dataKey="value" label={({ name, value }) => `${name}: ${value}`} labelLine={false}>
                  {complaintPieData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent Notices & Events */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
        <div className="card">
          <div className="card-header">
            <div className="card-title">Recent Notices</div>
            <a href="/admin/notices" className="btn btn-sm btn-outline" style={{ textDecoration: "none" }}>View all</a>
          </div>
          {notices.length === 0 ? (
            <p style={{ color: "var(--text-muted)", textAlign: "center", padding: 20 }}>No notices</p>
          ) : (
            notices.map((n) => (
              <div key={n.id} style={{ padding: "12px 0", borderBottom: "1px solid var(--border)", display: "flex", gap: 12, alignItems: "flex-start" }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 2 }}>{n.title}</div>
                  <div style={{ fontSize: 11, color: "var(--text-muted)" }}>{formatDate(n.publish_date)}</div>
                </div>
                <Badge status={n.priority} />
              </div>
            ))
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <div className="card-title">Upcoming Events</div>
            <a href="/admin/events" className="btn btn-sm btn-outline" style={{ textDecoration: "none" }}>View all</a>
          </div>
          {events.length === 0 ? (
            <p style={{ color: "var(--text-muted)", textAlign: "center", padding: 20 }}>No upcoming events</p>
          ) : (
            events.slice(0, 4).map((ev) => (
              <div key={ev.id} style={{ padding: "12px 0", borderBottom: "1px solid var(--border)", display: "flex", gap: 12, alignItems: "flex-start" }}>
                <div style={{ width: 44, height: 44, borderRadius: 8, background: "var(--primary-light)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                  <span style={{ fontSize: 16, fontWeight: 800, lineHeight: 1, color: "var(--primary)" }}>
                    {new Date(ev.event_date).getDate()}
                  </span>
                  <span style={{ fontSize: 9, color: "var(--primary)", textTransform: "uppercase", fontWeight: 600 }}>
                    {new Date(ev.event_date).toLocaleString("en-IN", { month: "short" })}
                  </span>
                </div>
                <div>
                  <div style={{ fontWeight: 600, fontSize: 13 }}>{ev.title}</div>
                  <div style={{ fontSize: 11, color: "var(--text-muted)" }}>{ev.location || "—"}</div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </MainLayout>
  );
}

function StatCard({ icon: Icon, color, label, value }) {
  return (
    <div className="stat-card">
      <div className={`stat-icon ${color}`}><Icon size={22} /></div>
      <div className="stat-info">
        <div className="stat-value">{value}</div>
        <div className="stat-label">{label}</div>
      </div>
    </div>
  );
}
