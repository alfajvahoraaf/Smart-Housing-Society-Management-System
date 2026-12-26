import { useState, useEffect, useCallback } from "react";
import { Calendar, Clock, MapPin, Users, Tag } from "lucide-react";
import { getEvents } from "../../services/api";
import { Spinner, EmptyState } from "../../components/UI";
import { useToast } from "../../hooks/useToast";
import ToastContainer from "../../components/ToastContainer";
import MainLayout from "../../layouts/MainLayout";
import { formatDate } from "../../utils/helpers";

export default function ResidentEvents() {
  const { toasts, addToast, removeToast } = useToast();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterUpcoming, setFilterUpcoming] = useState(true);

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

  return (
    <MainLayout pageTitle="Society Events & Celebrations">
      <ToastContainer toasts={toasts} removeToast={removeToast} />

      <div className="page-header flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold">Community Events</h1>
          <p className="text-muted">Festivals, cultural programs, sports days, and general body meetings</p>
        </div>

        <div className="flex gap-2">
          <button
            className={`btn btn-sm ${filterUpcoming ? "btn-primary" : "btn-secondary"}`}
            onClick={() => setFilterUpcoming(true)}
          >
            Upcoming Events
          </button>
          <button
            className={`btn btn-sm ${!filterUpcoming ? "btn-primary" : "btn-secondary"}`}
            onClick={() => setFilterUpcoming(false)}
          >
            All Past & Future
          </button>
        </div>
      </div>

      {loading ? (
        <Spinner />
      ) : events.length === 0 ? (
        <EmptyState
          icon={Calendar}
          title="No events scheduled"
          message="No community events or meetings are planned right now."
        />
      ) : (
        <div className="grid grid-3 gap-4">
          {events.map((ev) => (
            <div key={ev.id} className="card p-5 flex flex-col justify-between">
              <div>
                <span className="badge status-inprogress uppercase mb-2 inline-block">
                  {ev.event_type}
                </span>

                <h3 className="text-lg font-bold mb-2">{ev.title}</h3>
                <p className="text-sm text-secondary line-clamp-3 mb-4">
                  {ev.description || "No specific details provided."}
                </p>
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
                  <span>Organized by: {ev.created_by_name || "Society Office"}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </MainLayout>
  );
}
