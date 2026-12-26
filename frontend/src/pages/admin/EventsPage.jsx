import { useState, useEffect, useCallback } from "react";
import { Plus, Calendar, Clock, MapPin, Trash2, Tag, Users } from "lucide-react";
import { getEvents, createEvent, deleteEvent } from "../../services/api";
import { Spinner, EmptyState, Modal, ConfirmModal } from "../../components/UI";
import { useToast } from "../../hooks/useToast";
import ToastContainer from "../../components/ToastContainer";
import MainLayout from "../../layouts/MainLayout";
import { formatDate } from "../../utils/helpers";

const EVENT_TYPES = [
  "meeting", "festival", "maintenance", "sports", "cultural", "other"
];

export default function EventsPage() {
  const { toasts, addToast, removeToast } = useToast();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterUpcoming, setFilterUpcoming] = useState(false);
  const [typeFilter, setTypeFilter] = useState("");

  const [showAddModal, setShowAddModal] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [saving, setSaving] = useState(false);

  const initialForm = {
    title: "",
    description: "",
    event_date: new Date().toISOString().split("T")[0],
    event_time: "10:00",
    location: "Society Clubhouse",
    event_type: "meeting"
  };
  const [form, setForm] = useState(initialForm);

  const fetchEvents = useCallback(() => {
    setLoading(true);
    getEvents({ upcoming: filterUpcoming ? 1 : 0 })
      .then((res) => {
        setEvents(res.data.data.events || []);
      })
      .catch(() => addToast("Failed to load events.", "error"))
      .finally(() => setLoading(false));
  }, [filterUpcoming]);

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  const filteredEvents = events.filter((e) => {
    return !typeFilter || e.event_type === typeFilter;
  });

  async function handleCreate(e) {
    e.preventDefault();
    if (!form.title || !form.event_date) {
      addToast("Title and event date are required.", "error");
      return;
    }
    setSaving(true);
    try {
      await createEvent(form);
      addToast("Event created successfully!", "success");
      setShowAddModal(false);
      setForm(initialForm);
      fetchEvents();
    } catch (err) {
      addToast(err.response?.data?.message || "Failed to create event.", "error");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await deleteEvent(deleteTarget.id);
      addToast("Event removed successfully.", "success");
      setDeleteTarget(null);
      fetchEvents();
    } catch (err) {
      addToast(err.response?.data?.message || "Failed to delete event.", "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <MainLayout pageTitle="Society Events & Meetings">
      <ToastContainer toasts={toasts} removeToast={removeToast} />

      <div className="page-header flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold">Society Events</h1>
          <p className="text-muted">Schedule community festivals, committee meetings, and society gatherings</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowAddModal(true)}>
          <Plus size={18} />
          <span>Schedule Event</span>
        </button>
      </div>

      <div className="filter-bar mb-6">
        <div className="flex gap-2">
          <button
            className={`btn btn-sm ${!filterUpcoming ? "btn-primary" : "btn-secondary"}`}
            onClick={() => setFilterUpcoming(false)}
          >
            All Events
          </button>
          <button
            className={`btn btn-sm ${filterUpcoming ? "btn-primary" : "btn-secondary"}`}
            onClick={() => setFilterUpcoming(true)}
          >
            Upcoming Only
          </button>
        </div>

        <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
          <option value="">All Event Categories</option>
          {EVENT_TYPES.map((t) => (
            <option key={t} value={t}>
              {t.charAt(0).toUpperCase() + t.slice(1)}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <Spinner />
      ) : filteredEvents.length === 0 ? (
        <EmptyState
          icon={Calendar}
          title="No events found"
          message="No society events scheduled for this view."
          action={
            <button className="btn btn-primary" onClick={() => setShowAddModal(true)}>
              <Plus size={18} /> Schedule First Event
            </button>
          }
        />
      ) : (
        <div className="grid grid-3 gap-4">
          {filteredEvents.map((ev) => (
            <div key={ev.id} className="card p-5 flex flex-col justify-between">
              <div>
                <div className="flex justify-between items-start mb-2">
                  <span className="badge status-inprogress uppercase">{ev.event_type}</span>
                  <button
                    className="btn-icon text-danger"
                    title="Delete Event"
                    onClick={() => setDeleteTarget(ev)}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>

                <h3 className="text-lg font-bold mb-2">{ev.title}</h3>
                <p className="text-sm text-secondary line-clamp-3 mb-4">{ev.description || "No description provided."}</p>
              </div>

              <div className="space-y-2 pt-3 border-t text-xs text-muted">
                <div className="flex items-center gap-2">
                  <Calendar size={14} className="text-primary" />
                  <strong className="text-default">{formatDate(ev.event_date)}</strong>
                  {ev.event_time && <span>at {ev.event_time.slice(0, 5)}</span>}
                </div>
                {ev.location && (
                  <div className="flex items-center gap-2">
                    <MapPin size={14} className="text-primary" />
                    <span>{ev.location}</span>
                  </div>
                )}
                <div className="flex items-center gap-2">
                  <Users size={14} />
                  <span>Organized by: {ev.created_by_name || "Admin"}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Schedule Event Modal */}
      <Modal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        title="Schedule Society Event"
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setShowAddModal(false)} disabled={saving}>
              Cancel
            </button>
            <button className="btn btn-primary" onClick={handleCreate} disabled={saving}>
              {saving ? "Scheduling..." : "Save Event"}
            </button>
          </>
        }
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="form-group">
            <label className="form-label">Event Title *</label>
            <input
              type="text"
              className="form-control"
              required
              placeholder="e.g. Diwali Celebrations or Annual General Meeting"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </div>

          <div className="grid grid-2 gap-3">
            <div className="form-group">
              <label className="form-label">Event Category *</label>
              <select
                className="form-control"
                value={form.event_type}
                onChange={(e) => setForm({ ...form, event_type: e.target.value })}
              >
                {EVENT_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t.charAt(0).toUpperCase() + t.slice(1)}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Event Date *</label>
              <input
                type="date"
                className="form-control"
                required
                value={form.event_date}
                onChange={(e) => setForm({ ...form, event_date: e.target.value })}
              />
            </div>
          </div>

          <div className="grid grid-2 gap-3">
            <div className="form-group">
              <label className="form-label">Time</label>
              <input
                type="time"
                className="form-control"
                value={form.event_time}
                onChange={(e) => setForm({ ...form, event_time: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Venue / Location</label>
              <input
                type="text"
                className="form-control"
                placeholder="Clubhouse, Society Garden, etc."
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Description & Details</label>
            <textarea
              className="form-control"
              rows={4}
              placeholder="Outline event agenda, timing, dress code, or participation instructions..."
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Cancel Event"
        message={`Are you sure you want to cancel and remove "${deleteTarget?.title}"?`}
        confirmLabel="Remove Event"
        danger={true}
        loading={saving}
      />
    </MainLayout>
  );
}
