import { useEffect, useRef, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import {
  LayoutDashboard, Users, Building2, CreditCard, AlertCircle,
  Bell, FileText, Calendar, UserCheck, BarChart3, Settings,
  LogOut, Menu, X, ChevronDown, CheckCheck, Shield, Home,
  Car, Building, Wallet, CalendarCheck, Vote, Layers
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { getNotifications, markNotificationsRead } from "../services/api";
import { formatDateTime } from "../utils/helpers";

const adminNav = [
  { label: "Dashboard", icon: LayoutDashboard, to: "/admin/dashboard" },
  { section: "Management" },
  { label: "Residents", icon: Users, to: "/admin/residents" },
  { label: "Flats & Buildings", icon: Building2, to: "/admin/flats" },
  { label: "Staff", icon: UserCheck, to: "/admin/staff" },
  { section: "Finance" },
  { label: "Maintenance Bills", icon: CreditCard, to: "/admin/maintenance" },
  { label: "Payments", icon: CreditCard, to: "/admin/payments" },
  { label: "Expenses & Ledger", icon: Wallet, to: "/admin/expenses" },
  { section: "Society" },
  { label: "Complaints", icon: AlertCircle, to: "/admin/complaints" },
  { label: "Notices", icon: FileText, to: "/admin/notices" },
  { label: "Events", icon: Calendar, to: "/admin/events" },
  { label: "Visitors", icon: Car, to: "/admin/visitors" },
  { label: "Amenities", icon: CalendarCheck, to: "/admin/amenities" },
  { label: "Polls & Voting", icon: Vote, to: "/admin/polls" },
  { label: "Community Hub", icon: Layers, to: "/admin/community" },
  { section: "System" },
  { label: "Reports", icon: BarChart3, to: "/admin/reports" },
  { label: "Settings", icon: Settings, to: "/admin/settings" },
];

const residentNav = [
  { label: "Dashboard", icon: LayoutDashboard, to: "/resident/dashboard" },
  { label: "My Profile", icon: Users, to: "/resident/profile" },
  { label: "My Bills", icon: CreditCard, to: "/resident/bills" },
  { label: "My Complaints", icon: AlertCircle, to: "/resident/complaints" },
  { label: "Notices", icon: FileText, to: "/resident/notices" },
  { label: "Events", icon: Calendar, to: "/resident/events" },
  { label: "Visitors", icon: Car, to: "/resident/visitors" },
  { label: "Amenities", icon: CalendarCheck, to: "/resident/amenities" },
  { label: "Polls & Voting", icon: Vote, to: "/resident/polls" },
  { label: "Community Hub", icon: Layers, to: "/resident/community" },
];

const securityNav = [
  { label: "Dashboard", icon: LayoutDashboard, to: "/security/dashboard" },
  { label: "Visitor Check-in", icon: Shield, to: "/security/checkin" },
  { label: "Visitor History", icon: Car, to: "/security/visitors" },
  { label: "Flats Directory", icon: Home, to: "/security/flats" },
  { label: "Gate Hub", icon: Layers, to: "/security/community" },
];

function NavItems({ items, collapsed }) {
  return (
    <>
      {items.map((item, i) => {
        if (item.section)
          return (
            <div key={i} className="nav-section-label">
              {item.section}
            </div>
          );
        const Icon = item.icon;
        return (
          <NavLink
            key={i}
            to={item.to}
            className={({ isActive }) => `nav-item${isActive ? " active" : ""}`}
            title={collapsed ? item.label : undefined}
          >
            <Icon />
            <span>{item.label}</span>
          </NavLink>
        );
      })}
    </>
  );
}

export default function MainLayout({ children, pageTitle }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [showNotifs, setShowNotifs] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unread, setUnread] = useState(0);
  const notifRef = useRef(null);
  const menuRef = useRef(null);

  const navItems =
    user?.role === "admin" ? adminNav :
    user?.role === "resident" ? residentNav : securityNav;

  useEffect(() => {
    fetchNotifs();
    const interval = setInterval(fetchNotifs, 60000);
    return () => clearInterval(interval);
  }, []);

  async function fetchNotifs() {
    try {
      const res = await getNotifications({ limit: 10 });
      setNotifications(res.data.data.notifications || []);
      setUnread(res.data.data.unread || 0);
    } catch {}
  }

  async function handleMarkRead() {
    await markNotificationsRead().catch(() => {});
    setUnread(0);
    setNotifications((n) => n.map((x) => ({ ...x, is_read: 1 })));
  }

  useEffect(() => {
    function handle(e) {
      if (notifRef.current && !notifRef.current.contains(e.target)) setShowNotifs(false);
      if (menuRef.current && !menuRef.current.contains(e.target)) setShowMenu(false);
    }
    document.addEventListener("mousedown", handle);
    return () => document.removeEventListener("mousedown", handle);
  }, []);

  async function handleLogout() {
    await logout();
    navigate("/login");
  }

  const initials = user?.name?.split(" ").map((w) => w[0]).join("").toUpperCase().slice(0, 2) || "U";

  return (
    <div className="app-layout">
      {/* Mobile Overlay */}
      {mobileOpen && (
        <div
          style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 199 }}
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`sidebar ${collapsed ? "collapsed" : ""} ${mobileOpen ? "mobile-open" : ""}`}>
        <div className="sidebar-logo">
          <div className="logo-icon">🏢</div>
          <div className="logo-text">
            <h1>Sunrise Heights</h1>
            <p>Society Management</p>
          </div>
        </div>
        <nav className="sidebar-nav">
          <NavItems items={navItems} collapsed={collapsed} />
        </nav>
        <div className="sidebar-footer">
          <button
            className="nav-item"
            style={{ width: "100%", justifyContent: collapsed ? "center" : "flex-start" }}
            onClick={handleLogout}
            title={collapsed ? "Logout" : undefined}
          >
            <LogOut size={18} />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Area */}
      <div className="main-area">
        {/* Topbar */}
        <header className="topbar">
          <div className="topbar-left">
            <button
              className="btn-icon"
              onClick={() => { setCollapsed((c) => !c); setMobileOpen((m) => !m); }}
              title="Toggle sidebar"
            >
              <Menu size={20} />
            </button>
            <span className="topbar-title">{pageTitle || "Dashboard"}</span>
          </div>
          <div className="topbar-right">
            {/* Notifications */}
            <div className="dropdown" ref={notifRef}>
              <button className="btn-icon" onClick={() => { setShowNotifs((v) => !v); setShowMenu(false); }}>
                <Bell size={20} />
                {unread > 0 && <span className="notif-badge">{unread > 9 ? "9+" : unread}</span>}
              </button>
              {showNotifs && (
                <div className="notif-panel">
                  <div className="notif-panel-header">
                    <h4>Notifications {unread > 0 && `(${unread} unread)`}</h4>
                    {unread > 0 && (
                      <button
                        className="btn btn-sm btn-outline"
                        onClick={handleMarkRead}
                        style={{ fontSize: 11, padding: "3px 8px" }}
                      >
                        <CheckCheck size={12} /> Mark all read
                      </button>
                    )}
                  </div>
                  <div className="notif-list">
                    {notifications.length === 0 ? (
                      <div className="empty-state" style={{ padding: 30 }}>
                        <p>No notifications</p>
                      </div>
                    ) : (
                      notifications.map((n) => (
                        <div key={n.id} className={`notif-item ${!n.is_read ? "unread" : ""}`}>
                          <div className="notif-title">{n.title}</div>
                          <div className="notif-message">{n.message.slice(0, 100)}{n.message.length > 100 ? "…" : ""}</div>
                          <div className="notif-time">{formatDateTime(n.created_at)}</div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Profile */}
            <div className="dropdown" ref={menuRef}>
              <button className="avatar-btn" onClick={() => { setShowMenu((v) => !v); setShowNotifs(false); }}>
                <div className="avatar">{initials}</div>
                <div className="avatar-info">
                  <div className="name">{user?.name}</div>
                  <div className="role">{user?.role}</div>
                </div>
                <ChevronDown size={14} style={{ color: "var(--text-muted)" }} />
              </button>
              {showMenu && (
                <div className="dropdown-menu">
                  <div style={{ padding: "10px 16px 8px" }}>
                    <div style={{ fontWeight: 700, fontSize: 13 }}>{user?.name}</div>
                    <div style={{ fontSize: 11, color: "var(--text-secondary)" }}>{user?.email}</div>
                  </div>
                  <div className="dropdown-divider" />
                  <button className="dropdown-item danger" onClick={handleLogout}>
                    <LogOut size={15} /> Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="page-content">{children}</main>
      </div>
    </div>
  );
}
