import { useState, useEffect, useCallback } from "react";
import { UserCheck, Plus, Search, Trash2, Phone, Mail, Briefcase, Calendar } from "lucide-react";
import { getStaff, createStaff, deleteStaff } from "../../services/api";
import { Spinner, EmptyState, Modal, ConfirmModal } from "../../components/UI";
import { useToast } from "../../hooks/useToast";
import ToastContainer from "../../components/ToastContainer";
import MainLayout from "../../layouts/MainLayout";
import { formatDate, formatCurrency } from "../../utils/helpers";

export default function StaffPage() {
  const { toasts, addToast, removeToast } = useToast();
  const [staffList, setStaffList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState("");
  const [showAddModal, setShowAddModal] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [saving, setSaving] = useState(false);

  const initialForm = {
    name: "",
    phone: "",
    email: "",
    role: "Security Guard",
    department: "Security",
    salary: "",
    join_date: new Date().toISOString().split("T")[0]
  };
  const [form, setForm] = useState(initialForm);

  const fetchStaff = useCallback(() => {
    setLoading(true);
    getStaff()
      .then((res) => {
        setStaffList(res.data.data.staff || []);
      })
      .catch(() => addToast("Failed to load staff list.", "error"))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    fetchStaff();
  }, [fetchStaff]);

  const departments = [...new Set(staffList.map((s) => s.department).filter(Boolean))];

  const filteredStaff = staffList.filter((s) => {
    const matchSearch =
      s.name?.toLowerCase().includes(search.toLowerCase()) ||
      s.phone?.includes(search) ||
      s.role?.toLowerCase().includes(search.toLowerCase());
    const matchDept = !deptFilter || s.department === deptFilter;
    return matchSearch && matchDept;
  });

  async function handleCreate(e) {
    e.preventDefault();
    if (!form.name || !form.phone || !form.role) {
      addToast("Name, phone, and role are required.", "error");
      return;
    }
    setSaving(true);
    try {
      await createStaff(form);
      addToast("Staff member added successfully!", "success");
      setShowAddModal(false);
      setForm(initialForm);
      fetchStaff();
    } catch (err) {
      addToast(err.response?.data?.message || "Failed to add staff.", "error");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await deleteStaff(deleteTarget.id);
      addToast("Staff member removed successfully.", "success");
      setDeleteTarget(null);
      fetchStaff();
    } catch (err) {
      addToast(err.response?.data?.message || "Failed to remove staff.", "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <MainLayout pageTitle="Society Staff Management">
      <ToastContainer toasts={toasts} removeToast={removeToast} />

      <div className="page-header flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold">Staff Directory</h1>
          <p className="text-muted">Manage maintenance staff, security personnel, and facility managers</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowAddModal(true)}>
          <Plus size={18} />
          <span>Add Staff Member</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="filter-bar mb-6">
        <div className="search-box">
          <Search size={18} />
          <input
            type="text"
            placeholder="Search by name, phone, or role..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)}>
          <option value="">All Departments</option>
          {departments.map((d) => (
            <option key={d} value={d}>{d}</option>
          ))}
        </select>
      </div>

      {loading ? (
        <Spinner />
      ) : filteredStaff.length === 0 ? (
        <EmptyState
          icon={UserCheck}
          title="No staff found"
          message="No active staff members match your query."
          action={
            <button className="btn btn-primary" onClick={() => setShowAddModal(true)}>
              <Plus size={18} /> Add First Staff Member
            </button>
          }
        />
      ) : (
        <div className="grid grid-3 gap-4">
          {filteredStaff.map((staff) => (
            <div key={staff.id} className="card p-5 staff-card flex flex-col justify-between">
              <div>
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <h3 className="font-semibold text-lg">{staff.name}</h3>
                    <span className="badge status-inprogress mt-1">{staff.role}</span>
                  </div>
                  <button
                    className="btn-icon text-danger"
                    title="Remove Staff"
                    onClick={() => setDeleteTarget(staff)}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>

                <div className="space-y-2 mt-4 text-sm text-secondary">
                  <div className="flex items-center gap-2">
                    <Briefcase size={15} />
                    <span>Dept: <strong>{staff.department || "General"}</strong></span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Phone size={15} />
                    <span>{staff.phone}</span>
                  </div>
                  {staff.email && (
                    <div className="flex items-center gap-2">
                      <Mail size={15} />
                      <span>{staff.email}</span>
                    </div>
                  )}
                  {staff.salary > 0 && (
                    <div className="flex items-center gap-2">
                      <span>Salary: <strong>{formatCurrency(staff.salary)}/mo</strong></span>
                    </div>
                  )}
                  <div className="flex items-center gap-2 text-xs text-muted">
                    <Calendar size={13} />
                    <span>Joined: {formatDate(staff.join_date)}</span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add Staff Modal */}
      <Modal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        title="Add Staff Member"
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setShowAddModal(false)} disabled={saving}>
              Cancel
            </button>
            <button className="btn btn-primary" onClick={handleCreate} disabled={saving}>
              {saving ? "Saving..." : "Add Member"}
            </button>
          </>
        }
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="form-group">
            <label className="form-label">Full Name *</label>
            <input
              type="text"
              className="form-control"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. Ramesh Kumar"
            />
          </div>

          <div className="grid grid-2 gap-3">
            <div className="form-group">
              <label className="form-label">Phone Number *</label>
              <input
                type="text"
                className="form-control"
                required
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="10-digit mobile number"
              />
            </div>
            <div className="form-group">
              <label className="form-label">Email</label>
              <input
                type="email"
                className="form-control"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="Optional email"
              />
            </div>
          </div>

          <div className="grid grid-2 gap-3">
            <div className="form-group">
              <label className="form-label">Role/Designation *</label>
              <input
                type="text"
                className="form-control"
                required
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
                placeholder="e.g. Plumber, Electrician, Security Guard"
              />
            </div>
            <div className="form-group">
              <label className="form-label">Department</label>
              <select
                className="form-control"
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
              >
                <option value="Security">Security</option>
                <option value="Maintenance">Maintenance</option>
                <option value="Housekeeping">Housekeeping</option>
                <option value="Management">Management</option>
                <option value="Gardening">Gardening</option>
                <option value="Other">Other</option>
              </select>
            </div>
          </div>

          <div className="grid grid-2 gap-3">
            <div className="form-group">
              <label className="form-label">Monthly Salary (₹)</label>
              <input
                type="number"
                className="form-control"
                value={form.salary}
                onChange={(e) => setForm({ ...form, salary: e.target.value })}
                placeholder="e.g. 15000"
              />
            </div>
            <div className="form-group">
              <label className="form-label">Join Date</label>
              <input
                type="date"
                className="form-control"
                value={form.join_date}
                onChange={(e) => setForm({ ...form, join_date: e.target.value })}
              />
            </div>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Remove Staff Member"
        message={`Are you sure you want to remove ${deleteTarget?.name} (${deleteTarget?.role}) from active staff?`}
        confirmLabel="Remove"
        danger={true}
        loading={saving}
      />
    </MainLayout>
  );
}
