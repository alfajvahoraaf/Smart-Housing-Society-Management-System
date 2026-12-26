import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { UserPlus, Shield, ArrowLeft, Building2 } from "lucide-react";
import { checkInVisitor, getFlats } from "../../services/api";
import { Spinner } from "../../components/UI";
import { useToast } from "../../hooks/useToast";
import ToastContainer from "../../components/ToastContainer";
import MainLayout from "../../layouts/MainLayout";

export default function VisitorCheckIn() {
  const navigate = useNavigate();
  const { toasts, addToast, removeToast } = useToast();
  const [flats, setFlats] = useState([]);
  const [loadingFlats, setLoadingFlats] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    name: "",
    mobile: "",
    purpose: "Delivery",
    flat_id: "",
    vehicle_number: "",
    notes: ""
  });

  useEffect(() => {
    getFlats({ limit: 100 })
      .then((res) => {
        setFlats(res.data.data.flats || []);
      })
      .catch(() => addToast("Failed to load flat directory.", "error"))
      .finally(() => setLoadingFlats(false));
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.name || !form.mobile || !form.flat_id) {
      addToast("Visitor name, mobile, and destination flat are required.", "error");
      return;
    }
    setSubmitting(true);
    try {
      await checkInVisitor(form);
      addToast("Visitor checked in! Resident has been notified.", "success");
      setTimeout(() => navigate("/security/dashboard"), 1200);
    } catch (err) {
      addToast(err.response?.data?.message || "Check-in failed.", "error");
      setSubmitting(false);
    }
  }

  return (
    <MainLayout pageTitle="Visitor Gate Check-in">
      <ToastContainer toasts={toasts} removeToast={removeToast} />

      <div className="max-w-2xl mx-auto">
        <button
          className="btn btn-secondary btn-sm mb-4 flex items-center gap-1"
          onClick={() => navigate(-1)}
        >
          <ArrowLeft size={16} /> Back
        </button>

        <div className="card p-6">
          <div className="flex items-center gap-3 mb-6 pb-3 border-b">
            <div className="p-3 bg-primary/10 rounded-lg text-primary">
              <UserPlus size={24} />
            </div>
            <div>
              <h1 className="text-xl font-bold">New Visitor Entry Pass</h1>
              <p className="text-xs text-muted">
                Record gate entry. The respective flat resident will receive an instant notification.
              </p>
            </div>
          </div>

          {loadingFlats ? (
            <Spinner />
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="form-group">
                <label className="form-label">Visitor Full Name *</label>
                <input
                  type="text"
                  className="form-control"
                  required
                  placeholder="e.g. Suresh Patil"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>

              <div className="grid grid-2 gap-4">
                <div className="form-group">
                  <label className="form-label">Mobile Number *</label>
                  <input
                    type="tel"
                    className="form-control"
                    required
                    placeholder="10-digit mobile number"
                    value={form.mobile}
                    onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Visiting Flat *</label>
                  <select
                    className="form-control"
                    required
                    value={form.flat_id}
                    onChange={(e) => setForm({ ...form, flat_id: e.target.value })}
                  >
                    <option value="">-- Select Destination Flat --</option>
                    {flats.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.building_name} - Wing {f.wing} - Flat {f.flat_number} {f.resident_name ? `(${f.resident_name})` : ""}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-2 gap-4">
                <div className="form-group">
                  <label className="form-label">Purpose of Visit *</label>
                  <select
                    className="form-control"
                    value={form.purpose}
                    onChange={(e) => setForm({ ...form, purpose: e.target.value })}
                  >
                    <option value="Delivery">Delivery (Amazon, Swiggy, Zomato, etc.)</option>
                    <option value="Guest">Guest / Friend / Relative</option>
                    <option value="Cab">Cab / Taxi (Ola, Uber)</option>
                    <option value="Maintenance">Maintenance Worker / Technician</option>
                    <option value="Housekeeping">Maid / Housekeeping</option>
                    <option value="Official">Official / Courier</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Vehicle Number (If any)</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. MH 43 AB 1234"
                    value={form.vehicle_number}
                    onChange={(e) => setForm({ ...form, vehicle_number: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Guard Gate Notes</label>
                <textarea
                  className="form-control"
                  rows={2}
                  placeholder="Optional security notes or parcel tracking info..."
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                />
              </div>

              <div className="flex gap-3 pt-3">
                <button
                  type="button"
                  className="btn btn-secondary flex-1"
                  onClick={() => navigate("/security/dashboard")}
                  disabled={submitting}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary flex-1"
                  disabled={submitting}
                >
                  <Shield size={16} />
                  <span>{submitting ? "Checking in..." : "Approve & Check In"}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </MainLayout>
  );
}
