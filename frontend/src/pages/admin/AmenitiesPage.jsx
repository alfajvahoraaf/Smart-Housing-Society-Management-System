import { useState, useEffect, useCallback } from "react";
import { Plus, CalendarCheck, Check, X } from "lucide-react";
import { getAmenities, createAmenity, updateBookingStatus } from "../../services/api";
import { Spinner, EmptyState, Modal, Badge } from "../../components/UI";
import { useToast } from "../../hooks/useToast";
import ToastContainer from "../../components/ToastContainer";
import MainLayout from "../../layouts/MainLayout";
import { formatCurrency, formatDate } from "../../utils/helpers";

export default function AmenitiesPage() {
  const { toasts, addToast, removeToast } = useToast();
  const [amenities, setAmenities] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ name: "", description: "", capacity: 30, booking_fee: 0, open_time: "06:00", close_time: "22:00" });

  const fetchAll = useCallback(() => {
    setLoading(true);
    getAmenities()
      .then((res) => {
        setAmenities(res.data.data.amenities || []);
        setBookings(res.data.data.bookings || []);
      })
      .catch(() => addToast("Failed to load amenities.", "error"))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  async function handleCreateAmenity(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await createAmenity(form);
      addToast("Amenity added.", "success");
      setShowAdd(false);
      setForm({ name: "", description: "", capacity: 30, booking_fee: 0, open_time: "06:00", close_time: "22:00" });
      fetchAll();
    } catch (err) {
      addToast(err.response?.data?.message || "Failed to add amenity.", "error");
    } finally {
      setSaving(false);
    }
  }

  async function handleStatus(id, status) {
    try {
      await updateBookingStatus(id, status);
      addToast(`Booking ${status}.`, "success");
      fetchAll();
    } catch (err) {
      addToast(err.response?.data?.message || "Action failed.", "error");
    }
  }

  return (
    <MainLayout pageTitle="Amenities & Bookings">
      <ToastContainer toasts={toasts} removeToast={removeToast} />

      <div className="page-header flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold">Amenities & Clubhouse Bookings</h1>
          <p className="text-muted">Manage shared facilities and approve resident booking requests</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowAdd(true)}>
          <Plus size={16} /> Add Amenity
        </button>
      </div>

      {loading ? <Spinner /> : (
        <div className="space-y-6">
          <div className="grid grid-3 gap-4">
            {amenities.map((a) => (
              <div key={a.id} className="card p-5">
                <div className="flex justify-between items-start mb-2">
                  <h3 className="font-bold text-lg">{a.name}</h3>
                  <span className="badge status-paid">{a.booking_fee > 0 ? formatCurrency(a.booking_fee) : "Free"}</span>
                </div>
                <p className="text-xs text-muted mb-3">{a.description || "Shared society facility"}</p>
                <div className="text-xs text-secondary">
                  Capacity: <strong>{a.capacity}</strong> • Hours: <strong>{a.open_time.slice(0, 5)} – {a.close_time.slice(0, 5)}</strong>
                </div>
              </div>
            ))}
          </div>

          <div className="card">
            <div className="card-header p-4 border-b">
              <h3 className="font-bold text-lg">Booking Requests</h3>
            </div>
            {bookings.length === 0 ? (
              <EmptyState icon={CalendarCheck} title="No booking requests" message="Resident amenity bookings will appear here." />
            ) : (
              <div className="table-responsive">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Amenity</th>
                      <th>Resident / Flat</th>
                      <th>Date & Time</th>
                      <th>Purpose</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {bookings.map((b) => (
                      <tr key={b.id}>
                        <td className="font-semibold">{b.amenity_name}</td>
                        <td>{b.resident_name} ({b.wing}-{b.flat_number})</td>
                        <td className="text-xs">{formatDate(b.booking_date)} • {b.start_time.slice(0, 5)}–{b.end_time.slice(0, 5)}</td>
                        <td>{b.purpose || "—"}</td>
                        <td><Badge status={b.status} /></td>
                        <td>
                          {b.status === "pending" && (
                            <div className="flex gap-2">
                              <button className="btn btn-sm btn-success" onClick={() => handleStatus(b.id, "approved")}><Check size={14} /> Approve</button>
                              <button className="btn btn-sm btn-danger" onClick={() => handleStatus(b.id, "rejected")}><X size={14} /> Reject</button>
                            </div>
                          )}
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

      <Modal
        isOpen={showAdd}
        onClose={() => setShowAdd(false)}
        title="Add Society Amenity"
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setShowAdd(false)} disabled={saving}>Cancel</button>
            <button className="btn btn-primary" onClick={handleCreateAmenity} disabled={saving}>{saving ? "Saving..." : "Add Amenity"}</button>
          </>
        }
      >
        <form onSubmit={handleCreateAmenity} className="space-y-4">
          <div className="form-group">
            <label className="form-label">Amenity Name *</label>
            <input type="text" className="form-control" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea className="form-control" rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
          <div className="grid grid-2 gap-3">
            <div className="form-group">
              <label className="form-label">Capacity</label>
              <input type="number" className="form-control" value={form.capacity} onChange={(e) => setForm({ ...form, capacity: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Booking Fee (₹)</label>
              <input type="number" className="form-control" value={form.booking_fee} onChange={(e) => setForm({ ...form, booking_fee: e.target.value })} />
            </div>
          </div>
          <div className="grid grid-2 gap-3">
            <div className="form-group">
              <label className="form-label">Open Time</label>
              <input type="time" className="form-control" value={form.open_time} onChange={(e) => setForm({ ...form, open_time: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Close Time</label>
              <input type="time" className="form-control" value={form.close_time} onChange={(e) => setForm({ ...form, close_time: e.target.value })} />
            </div>
          </div>
        </form>
      </Modal>
    </MainLayout>
  );
}
