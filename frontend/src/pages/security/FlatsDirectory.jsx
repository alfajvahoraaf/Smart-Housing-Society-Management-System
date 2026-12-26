import { useState, useEffect, useCallback } from "react";
import { Search, Home, Phone, User, Building } from "lucide-react";
import { getFlats } from "../../services/api";
import { Spinner, EmptyState, Pagination, Badge } from "../../components/UI";
import { useToast } from "../../hooks/useToast";
import ToastContainer from "../../components/ToastContainer";
import MainLayout from "../../layouts/MainLayout";

export default function FlatsDirectory() {
  const { toasts, addToast, removeToast } = useToast();
  const [flats, setFlats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);

  const fetchFlats = useCallback(() => {
    setLoading(true);
    getFlats({ search, page, limit: 16 })
      .then((res) => {
        setFlats(res.data.data.flats || []);
        setTotal(res.data.data.total || 0);
        setPages(res.data.data.pages || 1);
      })
      .catch(() => addToast("Failed to load directory.", "error"))
      .finally(() => setLoading(false));
  }, [search, page]);

  useEffect(() => {
    fetchFlats();
  }, [fetchFlats]);

  return (
    <MainLayout pageTitle="Flats & Residents Directory">
      <ToastContainer toasts={toasts} removeToast={removeToast} />

      <div className="page-header mb-6">
        <h1 className="text-2xl font-bold">Flats & Residents Directory</h1>
        <p className="text-muted">Security directory to verify flat residents and check parking allocations</p>
      </div>

      <div className="filter-bar mb-6">
        <div className="search-box">
          <Search size={18} />
          <input
            type="text"
            placeholder="Search flat number, wing, or resident name..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>
      </div>

      {loading ? (
        <Spinner />
      ) : flats.length === 0 ? (
        <EmptyState
          icon={Home}
          title="No flats found"
          message="No records match your directory search."
        />
      ) : (
        <div className="grid grid-4 gap-4">
          {flats.map((f) => (
            <div key={f.id} className="card p-4 flex flex-col justify-between">
              <div>
                <div className="flex justify-between items-start mb-2">
                  <span className="font-bold text-lg text-primary">
                    {f.wing}-{f.flat_number}
                  </span>
                  <Badge status={f.status} />
                </div>

                <div className="text-xs text-muted mb-3">
                  {f.building_name} • Floor {f.floor} • {f.flat_type}
                </div>

                {f.resident_name ? (
                  <div className="space-y-1 text-sm bg-muted/20 p-2 rounded">
                    <div className="font-semibold flex items-center gap-1">
                      <User size={13} /> {f.resident_name}
                    </div>
                    {f.resident_phone && (
                      <div className="text-xs text-secondary flex items-center gap-1">
                        <Phone size={12} />
                        <a href={`tel:${f.resident_phone}`} className="hover:underline">
                          {f.resident_phone}
                        </a>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-xs text-muted italic bg-muted/10 p-2 rounded">
                    Flat currently vacant
                  </div>
                )}
              </div>

              {f.has_parking === 1 && f.parking_number && (
                <div className="text-[11px] text-muted pt-2 mt-2 border-t flex justify-between">
                  <span>Parking Slot:</span>
                  <strong className="text-default">{f.parking_number}</strong>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {pages > 1 && (
        <div className="mt-6">
          <Pagination
            page={page}
            pages={pages}
            total={total}
            limit={16}
            onPage={(p) => setPage(p)}
          />
        </div>
      )}
    </MainLayout>
  );
}
