import { useState, useEffect, useCallback } from "react";
import { CalendarCheck, Plus } from "lucide-react";
import { getAmenities, bookAmenity, updateBookingStatus } from "../../services/api";
import { Spinner, EmptyState, Modal, Badge } from "../../components/UI";
import { useToast } from "../../hooks/useToast";
import ToastContainer from "../../components/ToastContainer";
import MainLayout from "../../layouts/MainLayout";
import { formatCurrency, formatDate } from "../../utils/helpers";

export default function ResidentAmenities() {
  const { toasts, addToast, removeToast } = useToast();
  const [amenities, setAmenities] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [bookModal, setBookModal] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    booking_date: new Date().toISOString().split("T")[0],
    start_time: "18:00",
    end_time: "20:00",
    purpose: ""
  });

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

  async function handleBook(e) {
    e.preventDefault();
    if (!bookModal) return;
    setSaving(true);
    try {
      await bookAmenity({ amenity_id: bookModal.id, ...form });
      addToast("Booking request submitted!", "success");
      setBookModal(null);
      fetchAll();
    } catch (err) {
      addToast(err.response?.data?.message || "Booking failed.", "error");
    } finally {
      setSaving(false);
    }
  }

  async function handleCancel(id) {
    try {
      await updateBookingStatus(id, "cancelled");
      addToast("Booking cancelled.", "success");
      fetchAll();
    } catch (err) {
      addToast(err.response?.data?.message || "Failed to cancel.", "error");
    }
  }

  return (
    <MainLayout pageTitle="Amenity Booking">
      <ToastContainer toasts={toasts} removeToast={removeToast} />

      <div className="page-header mb-6">
        <h1 className="text-2xl font-bold">Society Amenities & Clubhouse</h1>
        <p className="text-muted">Book shared facilities and track your reservation status</p>
      </div>

      {loading ? <Spinner /> : (
        <div className="space-y-6">
          <div className="grid grid-3 gap-4">
            {amenities.map((a) => (
              <div key={a.id} className="card p-5 flex flex-col justify-between">
                <div>
                  <div className="flex justify-between items-start mb-2">
                    <h3 className="font-bold text-lg">{a.name}</h3>
                    <span className="badge status-paid">{a.booking_fee > 0 ? formatCurrency(a.booking_fee) : "Free"}</span>
                  </div>
                  <p className="text-xs text-muted mb-3">{a.description}</p>
                  <div className="text-xs text-secondary mb-4">
                    Capacity: <strong>{a.capacity}</strong> • Hours: {a.open_time.slice(0, 5)}–{a.close_time.slice(0, 5)}
                  </div>
                </div>
                <button className="btn btn-primary w-full" onClick={() => setBookModal(a)}>
                  <Plus size={15} /> Book Slot
                </button>
              </div>
            ))}
          </div>

          <div className="card">
            <div className="card-header p-4 border-b">
              <h3 className="font-bold text-lg">My Bookings</h3>
            </div>
            {bookings.length === 0 ? (
              <EmptyState icon={CalendarCheck} title="No bookings yet" message="Select an amenity above to reserve a slot." />
            ) : (
              <div className="table-responsive">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Amenity</th>
                      <th>Date & Time</th>
                      <th>Purpose</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {bookings.map((b) => (
                      <tr key={b.id}>
                        <td className="font-semibold">{b.amenity_name}</td>
                        <td className="text-xs">{formatDate(b.booking_date)} • {b.start_time.slice(0, 5)}–{b.end_time.slice(0, 5)}</td>
                        <td>{b.purpose || "—"}</td>
                        <td><Badge status={b.status} /></td>
                        <td>
                          {(b.status === "pending" || b.status === "approved") && (
                            <button className="btn btn-sm btn-secondary" onClick={() => handleCancel(b.id)}>Cancel</button>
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
        isOpen={Boolean(bookModal)}
        onClose={() => setBookModal(null)}
        title={`Book ${bookModal?.name || ""}`}
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setBookModal(null)} disabled={saving}>Cancel</button>
            <button className="btn btn-primary" onClick={handleBook} disabled={saving}>{saving ? "Submitting..." : "Confirm Booking"}</button>
          </>
        }
      >
        <form onSubmit={handleBook} className="space-y-4">
          <div className="form-group">
            <label className="form-label">Booking Date *</label>
            <input type="date" className="form-control" required value={form.booking_date} onChange={(e) => setForm({ ...form, booking_date: e.target.value })} />
          </div>
          <div className="grid grid-2 gap-3">
            <div className="form-group">
              <label className="form-label">Start Time *</label>
              <input type="time" className="form-control" required value={form.start_time} onChange={(e) => setForm({ ...form, start_time: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">End Time *</label>
              <input type="time" className="form-control" required value={form.end_time} onChange={(e) => setForm({ ...form, end_time: e.target.value })} />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Purpose / Event</label>
            <input type="text" className="form-control" placeholder="e.g. Family Birthday Party" value={form.purpose} onChange={(e) => setForm({ ...form, purpose: e.target.value })} />
          </div>
        </form>
      </Modal>
    </MainLayout>
  );
}
