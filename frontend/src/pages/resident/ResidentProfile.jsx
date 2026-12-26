import { useState, useEffect } from "react";
import { User, Home, Phone, Mail, Shield, Users, Lock, Key, Plus, Trash2 } from "lucide-react";
import { getResident, changePassword, addFamilyMember, deleteFamilyMember } from "../../services/api";
import { Spinner, Badge } from "../../components/UI";
import { useToast } from "../../hooks/useToast";
import ToastContainer from "../../components/ToastContainer";
import MainLayout from "../../layouts/MainLayout";
import { formatDate } from "../../utils/helpers";
import { useAuth } from "../../context/AuthContext";

export default function ResidentProfile() {
  const { user } = useAuth();
  const { toasts, addToast, removeToast } = useToast();
  const [resident, setResident] = useState(null);
  const [loading, setLoading] = useState(true);
  const [savingPass, setSavingPass] = useState(false);

  const [passForm, setPassForm] = useState({
    current_password: "",
    new_password: "",
    confirm_password: ""
  });
  const [famForm, setFamForm] = useState({ name: "", relation: "Spouse", gender: "female", phone: "" });
  const [addingFam, setAddingFam] = useState(false);

  const loadProfile = () => {
    if (user?.resident_id) {
      getResident(user.resident_id)
        .then((res) => setResident(res.data.data))
        .catch(() => addToast("Failed to load resident profile.", "error"))
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProfile();
  }, [user]);

  async function handleAddFamily(e) {
    e.preventDefault();
    if (!famForm.name || !famForm.relation) return;
    setAddingFam(true);
    try {
      await addFamilyMember(famForm);
      addToast("Family member added.", "success");
      setFamForm({ name: "", relation: "Spouse", gender: "female", phone: "" });
      loadProfile();
    } catch (err) {
      addToast(err.response?.data?.message || "Failed to add family member.", "error");
    } finally {
      setAddingFam(false);
    }
  }

  async function handleDeleteFamily(id) {
    try {
      await deleteFamilyMember(id);
      addToast("Family member removed.", "success");
      loadProfile();
    } catch (err) {
      addToast(err.response?.data?.message || "Failed to remove family member.", "error");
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
    <MainLayout pageTitle="My Resident Profile">
      <ToastContainer toasts={toasts} removeToast={removeToast} />

      <div className="page-header mb-6">
        <h1 className="text-2xl font-bold">My Resident Profile</h1>
        <p className="text-muted">View flat allocation, family members, and account credentials</p>
      </div>

      {loading ? (
        <Spinner />
      ) : (
        <div className="grid grid-2 gap-6">
          {/* Flat & Personal Info */}
          <div className="space-y-6">
            <div className="card p-6">
              <div className="flex items-center gap-3 mb-4 pb-3 border-b">
                <div className="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center font-bold text-primary text-xl">
                  {user?.name?.charAt(0) || "R"}
                </div>
                <div>
                  <h2 className="text-xl font-bold">{resident?.name || user?.name}</h2>
                  <div className="flex items-center gap-2 mt-1">
                    <Badge status={resident?.resident_type || "owner"} />
                    <span className="text-xs text-muted">
                      Member since {formatDate(resident?.move_in_date || resident?.created_at)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="grid grid-2 gap-4 text-sm">
                <div>
                  <span className="text-muted block text-xs">Email</span>
                  <strong>{resident?.email || user?.email}</strong>
                </div>
                <div>
                  <span className="text-muted block text-xs">Phone</span>
                  <strong>{resident?.phone || user?.phone || "—"}</strong>
                </div>
                <div>
                  <span className="text-muted block text-xs">Occupation</span>
                  <strong>{resident?.occupation || "—"}</strong>
                </div>
                <div>
                  <span className="text-muted block text-xs">Gender / DOB</span>
                  <strong>
                    {resident?.gender || "—"} / {formatDate(resident?.date_of_birth)}
                  </strong>
                </div>
              </div>
            </div>

            {/* Flat Details */}
            <div className="card p-6">
              <div className="flex items-center gap-2 mb-4 pb-3 border-b">
                <Home className="text-primary" size={20} />
                <h3 className="font-bold text-lg">Flat Allocation</h3>
              </div>

              <div className="grid grid-2 gap-4 text-sm">
                <div>
                  <span className="text-muted block text-xs">Building</span>
                  <strong>{resident?.building_name || "Main Tower"}</strong>
                </div>
                <div>
                  <span className="text-muted block text-xs">Wing & Flat</span>
                  <strong>
                    Wing {resident?.wing}, Flat #{resident?.flat_number}
                  </strong>
                </div>
                <div>
                  <span className="text-muted block text-xs">Floor</span>
                  <strong>Floor {resident?.floor}</strong>
                </div>
                <div>
                  <span className="text-muted block text-xs">Configuration</span>
                  <strong>{resident?.flat_type || "2BHK"}</strong>
                </div>
              </div>

              {resident?.emergency_contact_name && (
                <div className="mt-4 pt-3 border-t text-sm">
                  <span className="text-xs font-semibold text-muted block mb-1">
                    Emergency Contact
                  </span>
                  <div>
                    {resident.emergency_contact_name} ({resident.emergency_contact_phone})
                  </div>
                </div>
              )}
            </div>

            {/* Family Members */}
            <div className="card p-6">
              <div className="flex items-center gap-2 mb-4 pb-3 border-b">
                <Users className="text-primary" size={20} />
                <h3 className="font-bold text-lg">Family Members</h3>
              </div>

              {resident?.family_members && resident.family_members.length > 0 ? (
                <div className="space-y-3 mb-4">
                  {resident.family_members.map((fm) => (
                    <div
                      key={fm.id}
                      className="flex justify-between items-center p-3 rounded border bg-card/50 text-sm"
                    >
                      <div>
                        <strong>{fm.name}</strong>
                        <div className="text-xs text-muted">
                          {fm.relation} • {fm.gender || "—"} {fm.phone ? `• ${fm.phone}` : ""}
                        </div>
                      </div>
                      <button
                        type="button"
                        className="btn-icon text-danger"
                        title="Remove family member"
                        onClick={() => handleDeleteFamily(fm.id)}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-muted mb-4">No family members registered yet.</p>
              )}

              <form onSubmit={handleAddFamily} className="grid grid-2 gap-2 pt-3 border-t">
                <input
                  type="text"
                  className="form-control"
                  placeholder="Member Name *"
                  required
                  value={famForm.name}
                  onChange={(e) => setFamForm({ ...famForm, name: e.target.value })}
                />
                <input
                  type="text"
                  className="form-control"
                  placeholder="Relation (e.g. Spouse, Son) *"
                  required
                  value={famForm.relation}
                  onChange={(e) => setFamForm({ ...famForm, relation: e.target.value })}
                />
                <select
                  className="form-control"
                  value={famForm.gender}
                  onChange={(e) => setFamForm({ ...famForm, gender: e.target.value })}
                >
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                </select>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Phone (optional)"
                  value={famForm.phone}
                  onChange={(e) => setFamForm({ ...famForm, phone: e.target.value })}
                />
                <button type="submit" className="btn btn-sm btn-primary col-span-2" disabled={addingFam}>
                  <Plus size={14} /> {addingFam ? "Adding..." : "Add Family Member"}
                </button>
              </form>
            </div>
          </div>

          {/* Change Password Card */}
          <div className="card p-6 h-fit">
            <div className="flex items-center gap-2 mb-4 pb-3 border-b">
              <Lock className="text-primary" size={20} />
              <h2 className="text-lg font-bold">Update Login Password</h2>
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
                  placeholder="At least 8 characters"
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

              <button type="submit" className="btn btn-primary w-full mt-4" disabled={savingPass}>
                <Key size={16} />
                <span>{savingPass ? "Updating Password..." : "Change Password"}</span>
              </button>
            </form>
          </div>
        </div>
      )}
    </MainLayout>
  );
}
