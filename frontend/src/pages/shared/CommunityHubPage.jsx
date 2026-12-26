import { useState, useEffect, useCallback } from "react";
import { Package, Users, Car, FileText, Wrench, ShoppingBag, Plus, Trash2, CheckCircle, Download } from "lucide-react";
import {
  getParcels, logParcel, collectParcel,
  getDomesticHelp, createDomesticHelp, toggleDomesticHelp, deleteDomesticHelp,
  getVehicles, createVehicle, deleteVehicle,
  getDocuments, uploadDocument, deleteDocument,
  getVendors, createVendor, deleteVendor,
  getClassifieds, createClassified, closeClassified, deleteClassified,
  getFlats
} from "../../services/api";
import { Spinner, EmptyState, Modal, Badge } from "../../components/UI";
import { useToast } from "../../hooks/useToast";
import ToastContainer from "../../components/ToastContainer";
import MainLayout from "../../layouts/MainLayout";
import { useAuth } from "../../context/AuthContext";
import { formatCurrency, formatDate, formatDateTime } from "../../utils/helpers";

export default function CommunityHubPage() {
  const { user } = useAuth();
  const { toasts, addToast, removeToast } = useToast();
  const isAdmin = user?.role === "admin";
  const isSecurity = user?.role === "security";
  const isResident = user?.role === "resident";

  const availableTabs = isSecurity
    ? [
        { id: "parcels", label: "Parcels", icon: Package },
        { id: "domestic", label: "Domestic Help", icon: Users },
        { id: "vehicles", label: "Vehicles Lookup", icon: Car },
        { id: "vendors", label: "Service Directory", icon: Wrench },
      ]
    : [
        { id: "parcels", label: "Parcels", icon: Package },
        { id: "domestic", label: "Domestic Help", icon: Users },
        { id: "vehicles", label: "Vehicles", icon: Car },
        { id: "documents", label: "Documents", icon: FileText },
        { id: "vendors", label: "Service Directory", icon: Wrench },
        { id: "classifieds", label: "Classifieds", icon: ShoppingBag },
      ];

  const [tab, setTab] = useState("parcels");
  const [loading, setLoading] = useState(true);
  const [flats, setFlats] = useState([]);
  const [parcels, setParcels] = useState([]);
  const [helpList, setHelpList] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [classifieds, setClassifieds] = useState([]);
  const [vehicleSearch, setVehicleSearch] = useState("");

  const [modalType, setModalType] = useState(null);
  const [saving, setSaving] = useState(false);

  const [parcelForm, setParcelForm] = useState({ flat_id: "", courier_name: "", tracking_number: "", description: "" });
  const [helpForm, setHelpForm] = useState({ name: "", phone: "", category: "maid", flat_id: "" });
  const [vehForm, setVehForm] = useState({ flat_id: "", vehicle_number: "", vehicle_type: "four_wheeler", model: "", color: "", sticker_number: "" });
  const [docForm, setDocForm] = useState({ title: "", category: "circular", flat_id: "", expiry_date: "", file: null });
  const [vendorForm, setVendorForm] = useState({ name: "", category: "Plumber", phone: "", description: "" });
  const [clsForm, setClsForm] = useState({ type: "sell", title: "", description: "", price: "", contact_phone: "" });

  const loadTabData = useCallback(() => {
    setLoading(true);
    const reqs = [];
    if (tab === "parcels") reqs.push(getParcels().then((r) => setParcels(r.data.data.parcels || [])));
    if (tab === "domestic") reqs.push(getDomesticHelp().then((r) => setHelpList(r.data.data.staff || [])));
    if (tab === "vehicles") reqs.push(getVehicles({ search: vehicleSearch }).then((r) => setVehicles(r.data.data.vehicles || [])));
    if (tab === "documents") reqs.push(getDocuments().then((r) => setDocuments(r.data.data.documents || [])));
    if (tab === "vendors") reqs.push(getVendors().then((r) => setVendors(r.data.data.vendors || [])));
    if (tab === "classifieds") reqs.push(getClassifieds().then((r) => setClassifieds(r.data.data.classifieds || [])));

    Promise.all(reqs)
      .catch(() => addToast("Failed to load data.", "error"))
      .finally(() => setLoading(false));
  }, [tab, vehicleSearch]);

  useEffect(() => { loadTabData(); }, [loadTabData]);

  useEffect(() => {
    if (isAdmin || isSecurity) {
      getFlats({ limit: 100 }).then((r) => setFlats(r.data.data.flats || [])).catch(() => {});
    }
  }, [isAdmin, isSecurity]);

  async function submitForm(e) {
    e.preventDefault();
    setSaving(true);
    try {
      if (modalType === "parcel") {
        await logParcel(parcelForm);
        addToast("Parcel logged at gate!", "success");
      } else if (modalType === "domestic") {
        await createDomesticHelp(helpForm);
        addToast("Domestic help registered!", "success");
      } else if (modalType === "vehicle") {
        await createVehicle(vehForm);
        addToast("Vehicle registered!", "success");
      } else if (modalType === "document") {
        const fd = new FormData();
        fd.append("title", docForm.title);
        fd.append("category", docForm.category);
        if (docForm.flat_id) fd.append("flat_id", docForm.flat_id);
        if (docForm.expiry_date) fd.append("expiry_date", docForm.expiry_date);
        if (docForm.file) fd.append("file", docForm.file);
        await uploadDocument(fd);
        addToast("Document uploaded!", "success");
      } else if (modalType === "vendor") {
        await createVendor(vendorForm);
        addToast("Service vendor added!", "success");
      } else if (modalType === "classified") {
        await createClassified(clsForm);
        addToast("Listing posted!", "success");
      }
      setModalType(null);
      loadTabData();
    } catch (err) {
      addToast(err.response?.data?.message || "Operation failed.", "error");
    } finally {
      setSaving(false);
    }
  }

  const backendRoot = (import.meta.env.VITE_API_URL || "http://localhost:8000/api").replace(/\/api\/?$/, "");

  return (
    <MainLayout pageTitle="Community & Gate Hub">
      <ToastContainer toasts={toasts} removeToast={removeToast} />

      <div className="page-header flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold">Community & Gate Operations</h1>
          <p className="text-muted">Parcels, domestic help, vehicles, documents, local directory, and classifieds</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 mb-6">
        {availableTabs.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              className={`btn btn-sm ${tab === t.id ? "btn-primary" : "btn-secondary"}`}
              onClick={() => setTab(t.id)}
            >
              <Icon size={15} /> {t.label}
            </button>
          );
        })}
      </div>

      {loading ? <Spinner /> : (
        <div className="card p-5">
          {/* PARCELS */}
          {tab === "parcels" && (
            <>
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-bold text-lg">Gate Parcel Tracking</h3>
                {(isAdmin || isSecurity) && (
                  <button className="btn btn-sm btn-primary" onClick={() => setModalType("parcel")}>
                    <Plus size={14} /> Log Parcel
                  </button>
                )}
              </div>
              {parcels.length === 0 ? <EmptyState icon={Package} title="No parcels" message="No parcel deliveries logged." /> : (
                <div className="table-responsive">
                  <table className="table">
                    <thead><tr><th>Flat</th><th>Courier</th><th>Tracking #</th><th>Description</th><th>Status</th><th>Logged</th><th>Action</th></tr></thead>
                    <tbody>
                      {parcels.map((p) => (
                        <tr key={p.id}>
                          <td className="font-semibold">{p.building_name} {p.wing}-{p.flat_number}</td>
                          <td>{p.courier_name}</td>
                          <td className="text-xs">{p.tracking_number || "—"}</td>
                          <td className="text-xs">{p.description || "—"}</td>
                          <td><Badge status={p.status} /></td>
                          <td className="text-xs">{formatDateTime(p.created_at)}</td>
                          <td>
                            {p.status === "at_gate" && (
                              <button className="btn btn-sm btn-success" onClick={() => collectParcel(p.id).then(() => { addToast("Marked collected", "success"); loadTabData(); })}>
                                <CheckCircle size={13} /> Mark Collected
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}

          {/* DOMESTIC HELP */}
          {tab === "domestic" && (
            <>
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-bold text-lg">Domestic Help & Daily Staff</h3>
                {(isAdmin || isResident) && (
                  <button className="btn btn-sm btn-primary" onClick={() => setModalType("domestic")}>
                    <Plus size={14} /> Register Helper
                  </button>
                )}
              </div>
              {helpList.length === 0 ? <EmptyState icon={Users} title="No domestic help" message="Register maids, cooks, or drivers." /> : (
                <div className="table-responsive">
                  <table className="table">
                    <thead><tr><th>Name</th><th>Category</th><th>Pass Code</th><th>Flat</th><th>Status</th><th>Last Entry</th><th>Actions</th></tr></thead>
                    <tbody>
                      {helpList.map((d) => (
                        <tr key={d.id}>
                          <td><div className="font-semibold">{d.name}</div><div className="text-xs text-muted">{d.phone}</div></td>
                          <td className="uppercase text-xs">{d.category}</td>
                          <td><code className="text-xs font-bold">{d.pass_code}</code></td>
                          <td>{d.flat_number ? `${d.wing}-${d.flat_number}` : "Society-Wide"}</td>
                          <td><span className={`badge ${d.is_inside ? "status-inprogress" : "status-paid"}`}>{d.is_inside ? "Inside" : "Outside"}</span></td>
                          <td className="text-xs">{formatDateTime(d.last_entry_at)}</td>
                          <td className="flex gap-2">
                            {(isAdmin || isSecurity) && (
                              <button className="btn btn-sm btn-secondary" onClick={() => toggleDomesticHelp(d.id).then((r) => { addToast(r.data.message, "success"); loadTabData(); })}>
                                {d.is_inside ? "Mark Exit" : "Mark Entry"}
                              </button>
                            )}
                            {(isAdmin || isResident) && (
                              <button className="btn-icon text-danger" onClick={() => deleteDomesticHelp(d.id).then(() => { addToast("Removed", "success"); loadTabData(); })}><Trash2 size={14} /></button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}

          {/* VEHICLES */}
          {tab === "vehicles" && (
            <>
              <div className="flex justify-between items-center mb-4 gap-3">
                <h3 className="font-bold text-lg">Vehicles & Parking Pass</h3>
                <div className="flex gap-2">
                  <input className="form-control" style={{ width: 220 }} placeholder="Search plate / sticker / flat..." value={vehicleSearch} onChange={(e) => setVehicleSearch(e.target.value)} />
                  {(isAdmin || isResident) && (
                    <button className="btn btn-sm btn-primary" onClick={() => setModalType("vehicle")}>
                      <Plus size={14} /> Add Vehicle
                    </button>
                  )}
                </div>
              </div>
              {vehicles.length === 0 ? <EmptyState icon={Car} title="No vehicles" message="No registered vehicles match your query." /> : (
                <div className="table-responsive">
                  <table className="table">
                    <thead><tr><th>Vehicle #</th><th>Type</th><th>Model / Color</th><th>Sticker #</th><th>Flat / Parking</th><th>Action</th></tr></thead>
                    <tbody>
                      {vehicles.map((v) => (
                        <tr key={v.id}>
                          <td className="font-bold">{v.vehicle_number}</td>
                          <td className="text-xs uppercase">{v.vehicle_type.replace("_", " ")}</td>
                          <td className="text-xs">{v.model || "—"} {v.color ? `(${v.color})` : ""}</td>
                          <td><code>{v.sticker_number || "—"}</code></td>
                          <td className="text-xs">{v.wing}-{v.flat_number} {v.parking_number ? `(${v.parking_number})` : ""}</td>
                          <td>
                            {(isAdmin || isResident) && (
                              <button className="btn-icon text-danger" onClick={() => deleteVehicle(v.id).then(() => { addToast("Vehicle removed", "success"); loadTabData(); })}><Trash2 size={14} /></button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}

          {/* DOCUMENTS */}
          {tab === "documents" && (
            <>
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-bold text-lg">Document Vault</h3>
                <button className="btn btn-sm btn-primary" onClick={() => setModalType("document")}>
                  <Plus size={14} /> Upload Document
                </button>
              </div>
              {documents.length === 0 ? <EmptyState icon={FileText} title="No documents" message="Upload society bylaws, AGM minutes, or rent agreements." /> : (
                <div className="table-responsive">
                  <table className="table">
                    <thead><tr><th>Title</th><th>Category</th><th>Scope</th><th>Expiry</th><th>Uploaded</th><th>Actions</th></tr></thead>
                    <tbody>
                      {documents.map((d) => (
                        <tr key={d.id}>
                          <td className="font-semibold">{d.title}</td>
                          <td className="text-xs uppercase">{d.category.replace("_", " ")}</td>
                          <td className="text-xs">{d.flat_number ? `${d.wing}-${d.flat_number}` : "Society-Wide"}</td>
                          <td className="text-xs">{formatDate(d.expiry_date)}</td>
                          <td className="text-xs">{formatDate(d.created_at)}</td>
                          <td className="flex gap-2">
                            <a className="btn btn-sm btn-secondary" href={`${backendRoot}/${d.file_path}`} target="_blank" rel="noreferrer">
                              <Download size={13} /> View
                            </a>
                            {(isAdmin || d.flat_id) && (
                              <button className="btn-icon text-danger" onClick={() => deleteDocument(d.id).then(() => { addToast("Deleted", "success"); loadTabData(); })}><Trash2 size={14} /></button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}

          {/* VENDORS */}
          {tab === "vendors" && (
            <>
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-bold text-lg">Verified Service Directory</h3>
                {isAdmin && (
                  <button className="btn btn-sm btn-primary" onClick={() => setModalType("vendor")}>
                    <Plus size={14} /> Add Vendor
                  </button>
                )}
              </div>
              {vendors.length === 0 ? <EmptyState icon={Wrench} title="No vendors" message="Add trusted plumbers, electricians, and daily services." /> : (
                <div className="grid grid-3 gap-4">
                  {vendors.map((v) => (
                    <div key={v.id} className="p-4 rounded border flex flex-col justify-between">
                      <div>
                        <div className="flex justify-between items-start mb-1">
                          <h4 className="font-bold">{v.name}</h4>
                          <span className="badge status-paid">{v.category}</span>
                        </div>
                        <p className="text-xs text-muted mb-2">{v.description || "Society verified service"}</p>
                        <div className="text-sm font-semibold text-primary">{v.phone}</div>
                      </div>
                      {isAdmin && (
                        <button className="btn btn-sm btn-secondary mt-3" onClick={() => deleteVendor(v.id).then(() => { addToast("Removed", "success"); loadTabData(); })}>Remove</button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {/* CLASSIFIEDS */}
          {tab === "classifieds" && (
            <>
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-bold text-lg">Society Buy / Sell / Rent Board</h3>
                {isResident && (
                  <button className="btn btn-sm btn-primary" onClick={() => setModalType("classified")}>
                    <Plus size={14} /> Post Listing
                  </button>
                )}
              </div>
              {classifieds.length === 0 ? <EmptyState icon={ShoppingBag} title="No listings" message="Post items for sale, flat rentals, or lost & found." /> : (
                <div className="grid grid-2 gap-4">
                  {classifieds.map((c) => (
                    <div key={c.id} className="p-4 rounded border space-y-2">
                      <div className="flex justify-between items-start">
                        <div className="flex gap-2">
                          <Badge status={c.type} />
                          <Badge status={c.status} />
                        </div>
                        {c.price && <strong className="text-primary">{formatCurrency(c.price)}</strong>}
                      </div>
                      <h4 className="font-bold">{c.title}</h4>
                      <p className="text-xs text-muted">{c.description}</p>
                      <div className="text-xs text-secondary flex justify-between items-center pt-2 border-t">
                        <span>{c.resident_name} ({c.wing}-{c.flat_number}) • {c.contact_phone}</span>
                        <div className="flex gap-2">
                          {c.status === "active" && (
                            <button className="btn btn-sm btn-secondary" onClick={() => closeClassified(c.id).then(() => { addToast("Marked closed", "success"); loadTabData(); })}>Close</button>
                          )}
                          <button className="btn-icon text-danger" onClick={() => deleteClassified(c.id).then(() => { addToast("Deleted", "success"); loadTabData(); })}><Trash2 size={14} /></button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* Shared Create Modal */}
      <Modal
        isOpen={Boolean(modalType)}
        onClose={() => setModalType(null)}
        title={
          modalType === "parcel" ? "Log Parcel at Gate" :
          modalType === "domestic" ? "Register Domestic Help" :
          modalType === "vehicle" ? "Register Vehicle" :
          modalType === "document" ? "Upload Document" :
          modalType === "vendor" ? "Add Service Vendor" : "Post Classified Listing"
        }
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setModalType(null)} disabled={saving}>Cancel</button>
            <button className="btn btn-primary" onClick={submitForm} disabled={saving}>{saving ? "Saving..." : "Submit"}</button>
          </>
        }
      >
        <form onSubmit={submitForm} className="space-y-4">
          {modalType === "parcel" && (
            <>
              <div className="form-group">
                <label className="form-label">Destination Flat *</label>
                <select className="form-control" required value={parcelForm.flat_id} onChange={(e) => setParcelForm({ ...parcelForm, flat_id: e.target.value })}>
                  <option value="">Select Flat</option>
                  {flats.map((f) => <option key={f.id} value={f.id}>{f.building_name} {f.wing}-{f.flat_number}</option>)}
                </select>
              </div>
              <div className="form-group"><label className="form-label">Courier Name *</label><input className="form-control" required value={parcelForm.courier_name} onChange={(e) => setParcelForm({ ...parcelForm, courier_name: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Tracking Number</label><input className="form-control" value={parcelForm.tracking_number} onChange={(e) => setParcelForm({ ...parcelForm, tracking_number: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Description</label><input className="form-control" value={parcelForm.description} onChange={(e) => setParcelForm({ ...parcelForm, description: e.target.value })} /></div>
            </>
          )}

          {modalType === "domestic" && (
            <>
              {isAdmin && (
                <div className="form-group">
                  <label className="form-label">Flat (optional = Society-wide)</label>
                  <select className="form-control" value={helpForm.flat_id} onChange={(e) => setHelpForm({ ...helpForm, flat_id: e.target.value })}>
                    <option value="">Society-Wide</option>
                    {flats.map((f) => <option key={f.id} value={f.id}>{f.building_name} {f.wing}-{f.flat_number}</option>)}
                  </select>
                </div>
              )}
              <div className="form-group"><label className="form-label">Full Name *</label><input className="form-control" required value={helpForm.name} onChange={(e) => setHelpForm({ ...helpForm, name: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Phone *</label><input className="form-control" required value={helpForm.phone} onChange={(e) => setHelpForm({ ...helpForm, phone: e.target.value })} /></div>
              <div className="form-group">
                <label className="form-label">Category</label>
                <select className="form-control" value={helpForm.category} onChange={(e) => setHelpForm({ ...helpForm, category: e.target.value })}>
                  {["maid", "cook", "driver", "nanny", "milkman", "gardener", "other"].map((c) => <option key={c} value={c}>{c.toUpperCase()}</option>)}
                </select>
              </div>
            </>
          )}

          {modalType === "vehicle" && (
            <>
              {isAdmin && (
                <div className="form-group">
                  <label className="form-label">Flat *</label>
                  <select className="form-control" required value={vehForm.flat_id} onChange={(e) => setVehForm({ ...vehForm, flat_id: e.target.value })}>
                    <option value="">Select Flat</option>
                    {flats.map((f) => <option key={f.id} value={f.id}>{f.building_name} {f.wing}-{f.flat_number}</option>)}
                  </select>
                </div>
              )}
              <div className="form-group"><label className="form-label">Vehicle Number *</label><input className="form-control" required placeholder="MH-43-AB-1234" value={vehForm.vehicle_number} onChange={(e) => setVehForm({ ...vehForm, vehicle_number: e.target.value })} /></div>
              <div className="form-group">
                <label className="form-label">Type</label>
                <select className="form-control" value={vehForm.vehicle_type} onChange={(e) => setVehForm({ ...vehForm, vehicle_type: e.target.value })}>
                  <option value="four_wheeler">Four Wheeler</option>
                  <option value="two_wheeler">Two Wheeler</option>
                  <option value="ev">Electric Vehicle</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div className="grid grid-2 gap-3">
                <div className="form-group"><label className="form-label">Model</label><input className="form-control" value={vehForm.model} onChange={(e) => setVehForm({ ...vehForm, model: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Sticker #</label><input className="form-control" value={vehForm.sticker_number} onChange={(e) => setVehForm({ ...vehForm, sticker_number: e.target.value })} /></div>
              </div>
            </>
          )}

          {modalType === "document" && (
            <>
              <div className="form-group"><label className="form-label">Title *</label><input className="form-control" required value={docForm.title} onChange={(e) => setDocForm({ ...docForm, title: e.target.value })} /></div>
              <div className="form-group">
                <label className="form-label">Category</label>
                <select className="form-control" value={docForm.category} onChange={(e) => setDocForm({ ...docForm, category: e.target.value })}>
                  {["bylaws", "agm_minutes", "noc", "rent_agreement", "circular", "other"].map((c) => <option key={c} value={c}>{c.replace("_", " ").toUpperCase()}</option>)}
                </select>
              </div>
              <div className="form-group"><label className="form-label">Expiry Date (optional)</label><input type="date" className="form-control" value={docForm.expiry_date} onChange={(e) => setDocForm({ ...docForm, expiry_date: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">File (PDF / Image, max 5MB) *</label><input type="file" className="form-control" required accept=".pdf,image/*" onChange={(e) => setDocForm({ ...docForm, file: e.target.files?.[0] || null })} /></div>
            </>
          )}

          {modalType === "vendor" && (
            <>
              <div className="form-group"><label className="form-label">Vendor Name *</label><input className="form-control" required value={vendorForm.name} onChange={(e) => setVendorForm({ ...vendorForm, name: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Category *</label><input className="form-control" required value={vendorForm.category} onChange={(e) => setVendorForm({ ...vendorForm, category: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Phone *</label><input className="form-control" required value={vendorForm.phone} onChange={(e) => setVendorForm({ ...vendorForm, phone: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Description</label><input className="form-control" value={vendorForm.description} onChange={(e) => setVendorForm({ ...vendorForm, description: e.target.value })} /></div>
            </>
          )}

          {modalType === "classified" && (
            <>
              <div className="form-group">
                <label className="form-label">Type</label>
                <select className="form-control" value={clsForm.type} onChange={(e) => setClsForm({ ...clsForm, type: e.target.value })}>
                  <option value="sell">For Sale</option>
                  <option value="rent">For Rent</option>
                  <option value="wanted">Wanted</option>
                  <option value="lost_found">Lost & Found</option>
                </select>
              </div>
              <div className="form-group"><label className="form-label">Title *</label><input className="form-control" required value={clsForm.title} onChange={(e) => setClsForm({ ...clsForm, title: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-control" rows={2} value={clsForm.description} onChange={(e) => setClsForm({ ...clsForm, description: e.target.value })} /></div>
              <div className="grid grid-2 gap-3">
                <div className="form-group"><label className="form-label">Price (₹, optional)</label><input type="number" className="form-control" value={clsForm.price} onChange={(e) => setClsForm({ ...clsForm, price: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Contact Phone</label><input className="form-control" value={clsForm.contact_phone} onChange={(e) => setClsForm({ ...clsForm, contact_phone: e.target.value })} /></div>
              </div>
            </>
          )}
        </form>
      </Modal>
    </MainLayout>
  );
}
