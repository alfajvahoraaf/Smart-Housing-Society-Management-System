import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Mail, Lock, Eye, EyeOff, LogIn } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { login } from "../../services/api";

const DEMO_ACCOUNTS = [
  { label: "Admin", email: "admin@sunriseheights.in", role: "Full access" },
  { label: "Resident", email: "rajesh.kumar@email.com", role: "Resident view" },
  { label: "Security", email: "ravi.guard@sunriseheights.in", role: "Guard access" },
];

export default function LoginPage() {
  const navigate = useNavigate();
  const { user, setUser } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (user) {
      const role = user.role;
      navigate(
        role === "admin" ? "/admin/dashboard" : role === "resident" ? "/resident/dashboard" : "/security/dashboard",
        { replace: true }
      );
    }
  }, [user, navigate]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    if (!email || !password) { setError("Please enter email and password."); return; }
    setLoading(true);
    try {
      const res = await login(email, password);
      setUser(res.data.data);
      const role = res.data.data.role;
      navigate(role === "admin" ? "/admin/dashboard" : role === "resident" ? "/resident/dashboard" : "/security/dashboard", { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || "Login failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function fillDemo(acc) {
    setEmail(acc.email);
    setPassword("Admin@123");
    setError("");
  }

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-logo">
          <div className="logo-circle">🏢</div>
          <h1>Sunrise Heights</h1>
          <p>Society Management System</p>
        </div>

        <p className="login-title">Welcome back</p>
        <p className="login-subtitle">Sign in to your account to continue</p>

        {error && (
          <div style={{ background: "#fee2e2", border: "1px solid #fecaca", borderRadius: 8, padding: "10px 14px", marginBottom: 16, fontSize: 13, color: "#991b1b" }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="login-email">Email Address</label>
            <div className="input-group">
              <Mail className="input-icon" size={16} />
              <input
                id="login-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="your@email.com"
                autoComplete="email"
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="login-password">Password</label>
            <div className="input-group" style={{ position: "relative" }}>
              <Lock className="input-icon" size={16} />
              <input
                id="login-password"
                type={showPass ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                autoComplete="current-password"
                style={{ paddingRight: 40 }}
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", color: "var(--text-muted)" }}
              >
                {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <button type="submit" className="btn btn-primary btn-lg" style={{ width: "100%", marginTop: 8 }} disabled={loading}>
            {loading ? (
              <>
                <div className="spinner" style={{ width: 16, height: 16, borderWidth: 2 }} /> Signing in…
              </>
            ) : (
              <><LogIn size={18} /> Sign In</>
            )}
          </button>
        </form>

        {/* Demo Accounts */}
        <div style={{ marginTop: 28, paddingTop: 20, borderTop: "1px solid var(--border)" }}>
          <p style={{ fontSize: 12, color: "var(--text-muted)", textAlign: "center", marginBottom: 12, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.05em" }}>
            Demo Accounts (password: password)
          </p>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.label}
                onClick={() => fillDemo(acc)}
                style={{
                  padding: "10px 8px", borderRadius: 8, border: "1.5px solid var(--border)",
                  background: "var(--bg)", cursor: "pointer", textAlign: "center",
                  transition: "all 0.2s", fontSize: 12,
                }}
                onMouseOver={(e) => { e.currentTarget.style.borderColor = "var(--primary)"; e.currentTarget.style.background = "var(--primary-light)"; }}
                onMouseOut={(e) => { e.currentTarget.style.borderColor = "var(--border)"; e.currentTarget.style.background = "var(--bg)"; }}
              >
                <div style={{ fontWeight: 700, color: "var(--text-primary)" }}>{acc.label}</div>
                <div style={{ color: "var(--text-secondary)", fontSize: 10, marginTop: 2 }}>{acc.role}</div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
