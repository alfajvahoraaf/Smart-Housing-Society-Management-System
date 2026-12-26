import { useState, useEffect } from "react";
import { Settings, Save, Shield, Building, Lock } from "lucide-react";
import { getSettings, updateSettings, changePassword } from "../../services/api";
import { Spinner } from "../../components/UI";
import { useToast } from "../../hooks/useToast";
import ToastContainer from "../../components/ToastContainer";
import MainLayout from "../../layouts/MainLayout";

export default function SettingsPage() {
  const { toasts, addToast, removeToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [savingSettings, setSavingSettings] = useState(false);
  const [savingPass, setSavingPass] = useState(false);

  const [settings, setSettings] = useState({
    society_name: "",
    society_address: "",
    society_phone: "",
    society_email: "",
    maintenance_amount: "3500",
    penalty_amount: "200",
    penalty_after_days: "15",
    society_registration_number: ""
  });

  const [passForm, setPassForm] = useState({
    current_password: "",
    new_password: "",
    confirm_password: ""
  });

  useEffect(() => {
    getSettings()
      .then((res) => {
        setSettings((prev) => ({ ...prev, ...(res.data.data || {}) }));
      })
      .catch(() => addToast("Failed to load settings.", "error"))
      .finally(() => setLoading(false));
  }, []);

  async function handleSaveSettings(e) {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await updateSettings(settings);
      addToast("Society settings updated successfully!", "success");
    } catch (err) {
      addToast(err.response?.data?.message || "Failed to update settings.", "error");
    } finally {
      setSavingSettings(false);
    }
  }

  async function handleChangePassword(e) {
    e.preventDefault();
    if (passForm.new_password !== passForm.confirm_password) {
      addToast("New passwords do not match.", "error");
      return;
    }
    if (passForm.new_password.length < 8) {
      addToast("Password must be at least 8 characters long.", "error");
      return;
    }
    setSavingPass(true);
    try {
      await changePassword({
        current_password: passForm.current_password,
        new_password: passForm.new_password,
        confirm_password: passForm.confirm_password
      });
      addToast("Password changed successfully!", "success");
      setPassForm({ current_password: "", new_password: "", confirm_password: "" });
    } catch (err) {
      addToast(err.response?.data?.message || "Failed to update password.", "error");
    } finally {
      setSavingPass(false);
    }
  }

  return (
    <MainLayout pageTitle="Society & System Settings">
      <ToastContainer toasts={toasts} removeToast={removeToast} />

      <div className="page-header mb-6">
        <h1 className="text-2xl font-bold">System Settings</h1>
        <p className="text-muted">Configure society details, billing rules, and security preferences</p>
      </div>

      {loading ? (
        <Spinner />
      ) : (
        <div className="grid grid-2 gap-6">
          {/* General & Society Settings */}
          <div className="card p-6">
            <div className="flex items-center gap-2 mb-4 pb-3 border-b">
              <Building className="text-primary" size={20} />
              <h2 className="text-lg font-bold">Society Profile & Maintenance</h2>
            </div>

            <form onSubmit={handleSaveSettings} className="space-y-4">
              <div className="form-group">
                <label className="form-label">Society Name *</label>
                <input
                  type="text"
                  className="form-control"
                  required
                  value={settings.society_name}
                  onChange={(e) => setSettings({ ...settings, society_name: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Registration Number</label>
                <input
                  type="text"
                  className="form-control"
                  value={settings.society_registration_number}
                  onChange={(e) =>
                    setSettings({ ...settings, society_registration_number: e.target.value })
                  }
                />
              </div>

              <div className="form-group">
                <label className="form-label">Address</label>
                <textarea
                  className="form-control"
                  rows={2}
                  value={settings.society_address}
                  onChange={(e) => setSettings({ ...settings, society_address: e.target.value })}
                />
              </div>

              <div className="grid grid-2 gap-3">
                <div className="form-group">
                  <label className="form-label">Contact Phone</label>
                  <input
                    type="text"
                    className="form-control"
                    value={settings.society_phone}
                    onChange={(e) => setSettings({ ...settings, society_phone: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Contact Email</label>
                  <input
                    type="email"
                    className="form-control"
                    value={settings.society_email}
                    onChange={(e) => setSettings({ ...settings, society_email: e.target.value })}
                  />
                </div>
              </div>

              <h3 className="font-semibold text-sm pt-2 text-primary border-t">
                Maintenance Billing Defaults
              </h3>

              <div className="grid grid-3 gap-3">
                <div className="form-group">
                  <label className="form-label">Default Fee (₹)</label>
                  <input
                    type="number"
                    className="form-control"
                    value={settings.maintenance_amount}
                    onChange={(e) =>
                      setSettings({ ...settings, maintenance_amount: e.target.value })
                    }
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Late Penalty (₹)</label>
                  <input
                    type="number"
                    className="form-control"
                    value={settings.penalty_amount}
                    onChange={(e) => setSettings({ ...settings, penalty_amount: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Due Days (Grace)</label>
                  <input
                    type="number"
                    className="form-control"
                    value={settings.penalty_after_days}
                    onChange={(e) =>
                      setSettings({ ...settings, penalty_after_days: e.target.value })
                    }
                  />
                </div>
              </div>

              <button type="submit" className="btn btn-primary w-full mt-4" disabled={savingSettings}>
                <Save size={16} />
                <span>{savingSettings ? "Saving Settings..." : "Save Society Settings"}</span>
              </button>
            </form>
          </div>

          {/* Change Password Card */}
          <div className="card p-6 h-fit">
            <div className="flex items-center gap-2 mb-4 pb-3 border-b">
              <Lock className="text-primary" size={20} />
              <h2 className="text-lg font-bold">Security & Password</h2>
            </div>

            <form onSubmit={handleChangePassword} className="space-y-4">
              <div className="form-group">
                <label className="form-label">Current Password *</label>
                <input
                  type="password"
                  className="form-control"
                  required
                  value={passForm.current_password}
                  onChange={(e) =>
                    setPassForm({ ...passForm, current_password: e.target.value })
                  }
                />
              </div>

              <div className="form-group">
                <label className="form-label">New Password *</label>
                <input
                  type="password"
                  className="form-control"
                  required
                  placeholder="Minimum 8 characters"
                  value={passForm.new_password}
                  onChange={(e) =>
                    setPassForm({ ...passForm, new_password: e.target.value })
                  }
                />
              </div>

              <div className="form-group">
                <label className="form-label">Confirm New Password *</label>
                <input
                  type="password"
                  className="form-control"
                  required
                  value={passForm.confirm_password}
                  onChange={(e) =>
                    setPassForm({ ...passForm, confirm_password: e.target.value })
                  }
                />
              </div>

              <button type="submit" className="btn btn-secondary w-full mt-4" disabled={savingPass}>
                <Shield size={16} />
                <span>{savingPass ? "Updating Password..." : "Update Password"}</span>
              </button>
            </form>
          </div>
        </div>
      )}
    </MainLayout>
  );
}
