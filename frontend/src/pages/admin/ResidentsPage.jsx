import { useState, useEffect, useCallback } from "react";
import { UserPlus, Search, Edit2, Trash2, Eye, Users, Download } from "lucide-react";
import { getResidents, createResident, updateResident, deleteResident, getFlats, getBuildings } from "../../services/api";
import { formatDate } from "../../utils/helpers";
import { Spinner, EmptyState, Modal, ConfirmModal, Pagination, Badge } from "../../components/UI";
import { useToast } from "../../hooks/useToast";
import ToastContainer from "../../components/ToastContainer";
import MainLayout from "../../layouts/MainLayout";

const INIT_FORM = {
  flat_id: "", name: "", email: "", phone: "", alternate_phone: "",
  date_of_birth: "", gender: "", resident_type: "owner",
  occupation: "", aadhaar_number: "", move_in_date: "",
  emergency_contact_name: "", emergency_contact_phone: "", notes: "",
};

function ResidentField({ label, name, type = "text", required, options, form, setForm, formErrors }) {
  return (
    <div className="form-group">
      <label htmlFor={`res-${name}`}>{label}{required && " *"}</label>
      {options ? (
        <select id={`res-${name}`} value={form[name] ?? ""} onChange={(e) => setForm((prev) => ({ ...prev, [name]: e.target.value }))}>
          <option value="">Select {label}</option>
          {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      ) : (
        <input id={`res-${name}`} type={type} value={form[name] ?? ""} onChange={(e) => setForm((prev) => ({ ...prev, [name]: e.target.value }))} />
      )}
      {formErrors[name] && <div className="form-error">{formErrors[name]}</div>}
    </div>
  );
}

function ResidentFormFields({ form, setForm, formErrors, flats }) {
  const fieldProps = { form, setForm, formErrors };
  return (
    <>
      <ResidentField label="Flat" name="flat_id" required options={flats.map((f) => ({ value: f.id, label: `${f.building_name} - ${f.wing} - ${f.flat_number}` }))} {...fieldProps} />
      <div className="form-row">
        <ResidentField label="Full Name" name="name" required {...fieldProps} />
        <ResidentField label="Phone" name="phone" required {...fieldProps} />
      </div>
      <div className="form-row">
        <ResidentField label="Email" name="email" type="email" {...fieldProps} />
        <ResidentField label="Alternate Phone" name="alternate_phone" {...fieldProps} />
      </div>
      <div className="form-row">
        <ResidentField label="Resident Type" name="resident_type" options={[{ value: "owner", label: "Owner" }, { value: "tenant", label: "Tenant" }]} {...fieldProps} />
        <ResidentField label="Gender" name="gender" options={[{ value: "male", label: "Male" }, { value: "female", label: "Female" }, { value: "other", label: "Other" }]} {...fieldProps} />
      </div>
      <div className="form-row">
        <ResidentField label="Date of Birth" name="date_of_birth" type="date" {...fieldProps} />
        <ResidentField label="Move-in Date" name="move_in_date" type="date" {...fieldProps} />
      </div>
      <div className="form-row">
        <ResidentField label="Occupation" name="occupation" {...fieldProps} />
        <ResidentField label="Aadhaar Number" name="aadhaar_number" {...fieldProps} />
      </div>
      <div className="form-row">
        <ResidentField label="Emergency Contact Name" name="emergency_contact_name" {...fieldProps} />
        <ResidentField label="Emergency Contact Phone" name="emergency_contact_phone" {...fieldProps} />
      </div>
      <div className="form-group">
        <label htmlFor="res-notes">Notes</label>
        <textarea id="res-notes" rows={2} value={form.notes ?? ""} onChange={(e) => setForm((prev) => ({ ...prev, notes: e.target.value }))} />
      </div>
    </>
  );
}

export default function ResidentsPage() {
  const { toasts, addToast, removeToast } = useToast();
  const [residents, setResidents] = useState([]);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [showView, setShowView] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [showDelete, setShowDelete] = useState(false);
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState(INIT_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [flats, setFlats] = useState([]);

  const fetchResidents = useCallback(() => {
    setLoading(true);
    getResidents({ page, limit: 15, search, type: typeFilter })
      .then((res) => {
        setResidents(res.data.data.residents || []);
        setTotal(res.data.data.total || 0);
        setPages(res.data.data.pages || 1);
      })
      .catch(() => addToast("Failed to load residents.", "error"))
      .finally(() => setLoading(false));
  }, [page, search, typeFilter]);

  useEffect(() => { fetchResidents(); }, [fetchResidents]);

  useEffect(() => {
    getFlats({ status: "occupied" }).catch(() => {});
    getFlats().then((res) => setFlats(res.data.data.flats || [])).catch(() => {});
  }, []);

  function validateForm(f) {
    const e = {};
    if (!f.flat_id) e.flat_id = "Flat is required";
    if (!f.name.trim()) e.name = "Name is required";
    if (!f.phone.trim()) e.phone = "Phone is required";
    if (f.email && !/\S+@\S+\.\S+/.test(f.email)) e.email = "Invalid email";
    return e;
  }

  async function handleCreate() {
    const e = validateForm(form);
    if (Object.keys(e).length) { setFormErrors(e); return; }
    setSaving(true);
    try {
      await createResident(form);
      addToast("Resident created successfully!", "success");
      setShowAdd(false); setForm(INIT_FORM); setFormErrors({});
      fetchResidents();
    } catch (err) {
      addToast(err.response?.data?.message || "Failed to create resident.", "error");
    } finally { setSaving(false); }
  }

  async function handleUpdate() {
    const e = validateForm(form);
    if (Object.keys(e).length) { setFormErrors(e); return; }
    setSaving(true);
    try {
      await updateResident({ ...form, id: selected.id });
      addToast("Resident updated!", "success");
      setShowEdit(false); setFormErrors({});
      fetchResidents();
    } catch (err) {
      addToast(err.response?.data?.message || "Failed to update.", "error");
    } finally { setSaving(false); }
  }

  async function handleDelete() {
    setDeleting(true);
    try {
      await deleteResident(selected.id);
      addToast("Resident removed.", "success");
      setShowDelete(false);
      fetchResidents();
    } catch (err) {
      addToast(err.response?.data?.message || "Failed to delete.", "error");
    } finally { setDeleting(false); }
  }

  function openEdit(r) {
    setSelected(r);
    const normalized = { ...INIT_FORM };
    for (const k of Object.keys(INIT_FORM)) {
      normalized[k] = r[k] ?? INIT_FORM[k];
    }
    setForm(normalized);
    setFormErrors({});
    setShowEdit(true);
  }

  return (
    <MainLayout pageTitle="Residents">
      <ToastContainer toasts={toasts} removeToast={removeToast} />
      <div className="page-header">
        <div className="page-header-left">
          <h2>Residents</h2>
          <p>Manage society residents and their flat assignments</p>
        </div>
        <button className="btn btn-primary" onClick={() => { setForm(INIT_FORM); setFormErrors({}); setShowAdd(true); }}>
          <UserPlus size={16} /> Add Resident
        </button>
      </div>

      <div className="table-wrapper">
        <div className="table-header">
          <div className="table-header-actions">
            <div className="search-input">
              <Search size={16} />
              <input
                placeholder="Search residents…"
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              />
            </div>
            <select className="filter-select" value={typeFilter} onChange={(e) => { setTypeFilter(e.target.value); setPage(1); }}>
              <option value="">All Types</option>
              <option value="owner">Owners</option>
              <option value="tenant">Tenants</option>
            </select>
          </div>
          <span className="text-muted text-sm">{total} residents</span>
        </div>

        {loading ? <Spinner /> : residents.length === 0 ? (
          <EmptyState icon={Users} title="No residents found" message="Add your first resident to get started." />
        ) : (
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Name</th>
                <th>Flat</th>
                <th>Phone</th>
                <th>Type</th>
                <th>Move-in</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {residents.map((r, i) => (
                <tr key={r.id}>
                  <td style={{ color: "var(--text-muted)" }}>{(page - 1) * 15 + i + 1}</td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{r.name}</div>
                    <div style={{ fontSize: 11, color: "var(--text-secondary)" }}>{r.email || "—"}</div>
                  </td>
                  <td>
                    <span style={{ fontWeight: 600 }}>{r.flat_number}</span>
                    <span style={{ fontSize: 11, color: "var(--text-secondary)", marginLeft: 4 }}>({r.building_name})</span>
                  </td>
                  <td>{r.phone}</td>
                  <td><Badge status={r.resident_type} /></td>
                  <td>{formatDate(r.move_in_date)}</td>
                  <td>
                    <div className="table-actions">
                      <button className="btn-icon" title="View" onClick={() => { setSelected(r); setShowView(true); }}><Eye size={15} /></button>
                      <button className="btn-icon" title="Edit" onClick={() => openEdit(r)}><Edit2 size={15} /></button>
                      <button className="btn-icon" title="Remove" onClick={() => { setSelected(r); setShowDelete(true); }} style={{ color: "var(--danger)" }}><Trash2 size={15} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <Pagination page={page} pages={pages} total={total} limit={15} onPage={setPage} />
      </div>

      {/* Add Modal */}
      <Modal isOpen={showAdd} onClose={() => setShowAdd(false)} title="Add New Resident" size="lg"
        footer={<>
          <button className="btn btn-secondary" onClick={() => setShowAdd(false)}>Cancel</button>
          <button className="btn btn-primary" onClick={handleCreate} disabled={saving}>{saving ? "Saving…" : "Create Resident"}</button>
        </>}>
        <ResidentFormFields form={form} setForm={setForm} formErrors={formErrors} flats={flats} />
      </Modal>

      {/* Edit Modal */}
      <Modal isOpen={showEdit} onClose={() => setShowEdit(false)} title="Edit Resident" size="lg"
        footer={<>
          <button className="btn btn-secondary" onClick={() => setShowEdit(false)}>Cancel</button>
          <button className="btn btn-primary" onClick={handleUpdate} disabled={saving}>{saving ? "Saving…" : "Update Resident"}</button>
        </>}>
        <ResidentFormFields form={form} setForm={setForm} formErrors={formErrors} flats={flats} />
      </Modal>

      {/* View Modal */}
      <Modal isOpen={showView} onClose={() => setShowView(false)} title="Resident Details" size="lg">
        {selected && (
          <div className="detail-grid">
            {[
              ["Name", selected.name], ["Phone", selected.phone], ["Email", selected.email || "—"],
              ["Flat", `${selected.flat_number} (${selected.building_name})`],
              ["Type", selected.resident_type], ["Gender", selected.gender || "—"],
              ["Occupation", selected.occupation || "—"], ["Move-in Date", formatDate(selected.move_in_date)],
              ["Emergency Contact", selected.emergency_contact_name || "—"],
              ["Emergency Phone", selected.emergency_contact_phone || "—"],
            ].map(([l, v]) => (
              <div key={l} className="detail-field"><label>{l}</label><p>{v}</p></div>
            ))}
          </div>
        )}
      </Modal>

      {/* Delete Confirm */}
      <ConfirmModal
        isOpen={showDelete} onClose={() => setShowDelete(false)} onConfirm={handleDelete}
        title="Remove Resident" message={`Are you sure you want to remove ${selected?.name}? This action will mark them as inactive.`}
        confirmLabel="Remove" danger loading={deleting}
      />
    </MainLayout>
  );
}
