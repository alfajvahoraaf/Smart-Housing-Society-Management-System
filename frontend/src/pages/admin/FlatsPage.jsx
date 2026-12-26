import { useState, useEffect, useCallback } from "react";
import { Plus, Search, Building2 } from "lucide-react";
import { getFlats, createFlat, getBuildings, createBuilding } from "../../services/api";
import { Spinner, EmptyState, Modal, Badge, Pagination } from "../../components/UI";
import { useToast } from "../../hooks/useToast";
import ToastContainer from "../../components/ToastContainer";
import MainLayout from "../../layouts/MainLayout";

export default function FlatsPage() {
  const { toasts, addToast, removeToast } = useToast();
  const [flats, setFlats] = useState([]);
  const [buildings, setBuildings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [buildingFilter, setBuildingFilter] = useState("");
  const [showAddFlat, setShowAddFlat] = useState(false);
  const [showAddBuilding, setShowAddBuilding] = useState(false);
  const [saving, setSaving] = useState(false);
  const [flatForm, setFlatForm] = useState({ building_id: "", wing: "", flat_number: "", floor: 0, flat_type: "2BHK", area_sqft: "", has_parking: 0, parking_number: "" });
  const [buildingForm, setBuildingForm] = useState({ name: "", total_floors: 10, description: "" });

  const fetchData = useCallback(() => {
    setLoading(true);
    Promise.all([getFlats({ search, status: statusFilter, building_id: buildingFilter }), getBuildings()])
      .then(([f, b]) => { setFlats(f.data.data.flats || []); setBuildings(b.data.data.buildings || []); })
      .catch(() => addToast("Failed to load data.", "error"))
      .finally(() => setLoading(false));
  }, [search, statusFilter, buildingFilter]);

  useEffect(() => { fetchData(); }, [fetchData]);

  async function handleCreateFlat() {
    if (!flatForm.building_id || !flatForm.wing || !flatForm.flat_number) { addToast("Building, wing, and flat number required.", "error"); return; }
    setSaving(true);
    try {
      await createFlat(flatForm);
      addToast("Flat created!", "success");
      setShowAddFlat(false);
      fetchData();
    } catch (err) { addToast(err.response?.data?.message || "Error creating flat.", "error"); }
    finally { setSaving(false); }
  }

  async function handleCreateBuilding() {
    if (!buildingForm.name) { addToast("Building name required.", "error"); return; }
    setSaving(true);
    try {
      await createBuilding(buildingForm);
      addToast("Building created!", "success");
      setShowAddBuilding(false);
      fetchData();
    } catch (err) { addToast(err.response?.data?.message || "Error creating building.", "error"); }
    finally { setSaving(false); }
  }

  return (
    <MainLayout pageTitle="Flats & Buildings">
      <ToastContainer toasts={toasts} removeToast={removeToast} />

      {/* Building Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 16, marginBottom: 24 }}>
        {buildings.map((b) => (
          <div key={b.id} className="stat-card">
            <div className="stat-icon blue"><Building2 size={22} /></div>
            <div className="stat-info">
              <div className="stat-value">{b.total_flats || 0}</div>
              <div className="stat-label">{b.name}</div>
              <div className="stat-change">{b.occupied_flats || 0} occupied</div>
            </div>
          </div>
        ))}
        <button className="stat-card" style={{ border: "2px dashed var(--border)", background: "transparent", cursor: "pointer", justifyContent: "center" }}
          onClick={() => setShowAddBuilding(true)}>
          <div style={{ textAlign: "center", color: "var(--text-muted)" }}>
            <Plus size={28} style={{ margin: "0 auto 6px" }} />
            <div style={{ fontSize: 13, fontWeight: 600 }}>Add Building</div>
          </div>
        </button>
      </div>

      <div className="page-header">
        <div className="page-header-left">
          <h2>All Flats</h2>
          <p>{flats.length} total flats</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowAddFlat(true)}><Plus size={16} /> Add Flat</button>
      </div>

      {/* Filters */}
      <div className="filter-bar">
        <div className="search-input">
          <Search size={16} />
          <input placeholder="Search flats…" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <select className="filter-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">All Status</option>
          <option value="occupied">Occupied</option>
          <option value="vacant">Vacant</option>
          <option value="under_maintenance">Under Maintenance</option>
        </select>
        <select className="filter-select" value={buildingFilter} onChange={(e) => setBuildingFilter(e.target.value)}>
          <option value="">All Buildings</option>
          {buildings.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
        </select>
      </div>

      <div className="table-wrapper">
        {loading ? <Spinner /> : flats.length === 0 ? (
          <EmptyState icon={Building2} title="No flats found" message="Add flats to get started." />
        ) : (
          <table>
            <thead>
              <tr>
                <th>Flat No.</th>
                <th>Building</th>
                <th>Wing</th>
                <th>Floor</th>
                <th>Type</th>
                <th>Area (sqft)</th>
                <th>Status</th>
                <th>Resident</th>
                <th>Parking</th>
              </tr>
            </thead>
            <tbody>
              {flats.map((f) => (
                <tr key={f.id}>
                  <td style={{ fontWeight: 700 }}>{f.flat_number}</td>
                  <td>{f.building_name}</td>
                  <td>{f.wing}</td>
                  <td>{f.floor}</td>
                  <td><Badge status={f.flat_type} /></td>
                  <td>{f.area_sqft || "—"}</td>
                  <td><Badge status={f.status} /></td>
                  <td>{f.resident_name || <span style={{ color: "var(--text-muted)" }}>Vacant</span>}</td>
                  <td>{f.has_parking ? (f.parking_number || "Yes") : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Add Flat Modal */}
      <Modal isOpen={showAddFlat} onClose={() => setShowAddFlat(false)} title="Add New Flat"
        footer={<>
          <button className="btn btn-secondary" onClick={() => setShowAddFlat(false)}>Cancel</button>
          <button className="btn btn-primary" onClick={handleCreateFlat} disabled={saving}>{saving ? "Saving…" : "Create Flat"}</button>
        </>}>
        <div className="form-row">
          <div className="form-group">
            <label>Building *</label>
            <select value={flatForm.building_id} onChange={(e) => setFlatForm({ ...flatForm, building_id: e.target.value })}>
              <option value="">Select Building</option>
              {buildings.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label>Wing *</label>
            <input value={flatForm.wing} onChange={(e) => setFlatForm({ ...flatForm, wing: e.target.value.toUpperCase() })} placeholder="A" maxLength={5} />
          </div>
        </div>
        <div className="form-row">
          <div className="form-group">
            <label>Flat Number *</label>
            <input value={flatForm.flat_number} onChange={(e) => setFlatForm({ ...flatForm, flat_number: e.target.value })} placeholder="A-101" />
          </div>
          <div className="form-group">
            <label>Floor</label>
            <input type="number" value={flatForm.floor} onChange={(e) => setFlatForm({ ...flatForm, floor: e.target.value })} />
          </div>
        </div>
        <div className="form-row">
          <div className="form-group">
            <label>Flat Type</label>
            <select value={flatForm.flat_type} onChange={(e) => setFlatForm({ ...flatForm, flat_type: e.target.value })}>
              {["1BHK","2BHK","3BHK","4BHK","Studio","Penthouse","Other"].map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label>Area (sqft)</label>
            <input type="number" value={flatForm.area_sqft} onChange={(e) => setFlatForm({ ...flatForm, area_sqft: e.target.value })} />
          </div>
        </div>
        <div className="form-row">
          <div className="form-group">
            <label>Has Parking</label>
            <select value={flatForm.has_parking} onChange={(e) => setFlatForm({ ...flatForm, has_parking: e.target.value })}>
              <option value={0}>No</option>
              <option value={1}>Yes</option>
            </select>
          </div>
          <div className="form-group">
            <label>Parking Number</label>
            <input value={flatForm.parking_number} onChange={(e) => setFlatForm({ ...flatForm, parking_number: e.target.value })} placeholder="P-A101" />
          </div>
        </div>
      </Modal>

      {/* Add Building Modal */}
      <Modal isOpen={showAddBuilding} onClose={() => setShowAddBuilding(false)} title="Add New Building" size="sm"
        footer={<>
          <button className="btn btn-secondary" onClick={() => setShowAddBuilding(false)}>Cancel</button>
          <button className="btn btn-primary" onClick={handleCreateBuilding} disabled={saving}>{saving ? "Saving…" : "Create"}</button>
        </>}>
        <div className="form-group">
          <label>Building Name *</label>
          <input value={buildingForm.name} onChange={(e) => setBuildingForm({ ...buildingForm, name: e.target.value })} placeholder="A Wing" />
        </div>
        <div className="form-group">
          <label>Total Floors</label>
          <input type="number" value={buildingForm.total_floors} onChange={(e) => setBuildingForm({ ...buildingForm, total_floors: e.target.value })} />
        </div>
        <div className="form-group">
          <label>Description</label>
          <textarea rows={2} value={buildingForm.description} onChange={(e) => setBuildingForm({ ...buildingForm, description: e.target.value })} />
        </div>
      </Modal>
    </MainLayout>
  );
}
