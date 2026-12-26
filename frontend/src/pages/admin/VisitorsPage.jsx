import { useState, useEffect, useCallback } from "react";
import { Search, Shield, LogOut, Calendar, Car, Phone, User, Clock, CheckCircle } from "lucide-react";
import { getVisitors, checkOutVisitor } from "../../services/api";
import { Spinner, EmptyState, Pagination, Badge } from "../../components/UI";
import { useToast } from "../../hooks/useToast";
import ToastContainer from "../../components/ToastContainer";
import MainLayout from "../../layouts/MainLayout";
import { formatDateTime } from "../../utils/helpers";

export default function VisitorsPage() {
  const { toasts, addToast, removeToast } = useToast();
  const [visitors, setVisitors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [insideOnly, setInsideOnly] = useState(false);
  const [dateFilter, setDateFilter] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [processingId, setProcessingId] = useState(null);

  const fetchVisitors = useCallback(() => {
    setLoading(true);
    getVisitors({
      search,
      inside: insideOnly ? 1 : 0,
      date: dateFilter,
      page,
      limit: 15
    })
      .then((res) => {
        setVisitors(res.data.data.visitors || []);
        setTotal(res.data.data.total || 0);
        setPages(res.data.data.pages || 1);
      })
      .catch(() => addToast("Failed to load visitor logs.", "error"))
      .finally(() => setLoading(false));
  }, [search, insideOnly, dateFilter, page]);

  useEffect(() => {
    fetchVisitors();
  }, [fetchVisitors]);

  async function handleCheckOut(logId) {
    setProcessingId(logId);
    try {
      await checkOutVisitor({ log_id: logId });
      addToast("Visitor checked out successfully.", "success");
      fetchVisitors();
    } catch (err) {
      addToast(err.response?.data?.message || "Failed to check out visitor.", "error");
    } finally {
      setProcessingId(null);
    }
  }

  return (
    <MainLayout pageTitle="Society Visitor Logs">
      <ToastContainer toasts={toasts} removeToast={removeToast} />

      <div className="page-header flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold">Gate & Visitor Logs</h1>
          <p className="text-muted">Monitor all guest entries, delivery personnel, and vehicle movements</p>
        </div>
      </div>

      <div className="filter-bar mb-6">
        <div className="search-box">
          <Search size={18} />
          <input
            type="text"
            placeholder="Search visitor name or mobile..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>

        <input
          type="date"
          className="form-control"
          style={{ width: "auto" }}
          value={dateFilter}
          onChange={(e) => {
            setDateFilter(e.target.value);
            setPage(1);
          }}
        />

        <label className="flex items-center gap-2 cursor-pointer text-sm font-medium">
          <input
            type="checkbox"
            checked={insideOnly}
            onChange={(e) => {
              setInsideOnly(e.target.checked);
              setPage(1);
            }}
          />
          Currently Inside Campus
        </label>
      </div>

      {loading ? (
        <Spinner />
      ) : visitors.length === 0 ? (
        <EmptyState
          icon={Car}
          title="No visitors recorded"
          message="No visitor log records found matching your current filter criteria."
        />
      ) : (
        <div className="card">
          <div className="table-responsive">
            <table className="table">
              <thead>
                <tr>
                  <th>Visitor</th>
                  <th>Destination Flat</th>
                  <th>Purpose</th>
                  <th>Vehicle</th>
                  <th>Check In</th>
                  <th>Check Out</th>
                  <th>Status</th>
                  <th>Guard</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {visitors.map((v) => {
                  const isExpected = !v.check_in_time;
                  const isInside = Boolean(v.check_in_time && !v.check_out_time);
                  return (
                    <tr key={`${v.visitor_id || v.id}-${v.log_id || "exp"}`}>
                      <td>
                        <div className="font-semibold">{v.name}</div>
                        <div className="text-xs text-muted flex items-center gap-1">
                          <Phone size={12} /> {v.mobile}
                        </div>
                      </td>
                      <td>
                        {v.building_name ? (
                          <span className="font-medium">
                            {v.building_name} {v.wing}-{v.flat_number}
                          </span>
                        ) : (
                          <span className="text-muted">General Campus</span>
                        )}
                      </td>
                      <td>{v.purpose}</td>
                      <td>{v.vehicle_number || <span className="text-muted">—</span>}</td>
                      <td className="text-xs">
                        {v.check_in_time
                          ? formatDateTime(v.check_in_time)
                          : v.expected_arrival
                          ? `Expected: ${formatDateTime(v.expected_arrival)}`
                          : "—"}
                      </td>
                      <td className="text-xs">
                        {isExpected ? (
                          <span className="text-muted">Not arrived yet</span>
                        ) : v.check_out_time ? (
                          formatDateTime(v.check_out_time)
                        ) : (
                          <span className="badge status-inprogress">Still Inside</span>
                        )}
                      </td>
                      <td>
                        <span
                          className={`badge ${
                            isExpected ? "status-pending" : isInside ? "status-inprogress" : "status-paid"
                          }`}
                        >
                          {isExpected ? "Pre-Approved" : isInside ? "Inside" : "Departed"}
                        </span>
                      </td>
                      <td className="text-xs text-muted">{v.guard_name || "Security Gate"}</td>
                      <td>
                        {isInside && (
                          <button
                            className="btn btn-sm btn-secondary flex items-center gap-1"
                            onClick={() => handleCheckOut(v.log_id ?? v.id)}
                            disabled={processingId === (v.log_id ?? v.id)}
                          >
                            <LogOut size={14} />
                            {processingId === (v.log_id ?? v.id) ? "Checking out..." : "Check Out"}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="p-4 border-t">
            <Pagination
              page={page}
              pages={pages}
              total={total}
              limit={15}
              onPage={(p) => setPage(p)}
            />
          </div>
        </div>
      )}
    </MainLayout>
  );
}
