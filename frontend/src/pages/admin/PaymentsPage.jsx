import { useState, useEffect, useCallback } from "react";
import { Search, CreditCard, Download, Receipt, Calendar, Building, User } from "lucide-react";
import { getPayments } from "../../services/api";
import { Spinner, EmptyState, Pagination, Modal, Badge } from "../../components/UI";
import { useToast } from "../../hooks/useToast";
import ToastContainer from "../../components/ToastContainer";
import MainLayout from "../../layouts/MainLayout";
import { formatCurrency, formatDate, MONTHS } from "../../utils/helpers";

export default function PaymentsPage() {
  const { toasts, addToast, removeToast } = useToast();
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [selectedReceipt, setSelectedReceipt] = useState(null);

  const fetchPayments = useCallback(() => {
    setLoading(true);
    getPayments({ search, page, limit: 15 })
      .then((res) => {
        setPayments(res.data.data.payments || []);
        setTotal(res.data.data.total || 0);
        setPages(res.data.data.pages || 1);
      })
      .catch(() => addToast("Failed to load payments history.", "error"))
      .finally(() => setLoading(false));
  }, [search, page]);

  useEffect(() => {
    fetchPayments();
  }, [fetchPayments]);

  function handlePrintReceipt() {
    window.print();
  }

  return (
    <MainLayout pageTitle="Payment Receipts & History">
      <ToastContainer toasts={toasts} removeToast={removeToast} />

      <div className="page-header flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold">Payments & Receipts</h1>
          <p className="text-muted">View all recorded maintenance fee payments and generate receipts</p>
        </div>
      </div>

      <div className="filter-bar mb-6">
        <div className="search-box">
          <Search size={18} />
          <input
            type="text"
            placeholder="Search by receipt number or resident name..."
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
      ) : payments.length === 0 ? (
        <EmptyState
          icon={Receipt}
          title="No payments recorded"
          message="No payment transactions match the filter criteria."
        />
      ) : (
        <div className="card">
          <div className="table-responsive">
            <table className="table">
              <thead>
                <tr>
                  <th>Receipt #</th>
                  <th>Flat</th>
                  <th>Resident</th>
                  <th>Bill For</th>
                  <th>Amount</th>
                  <th>Method</th>
                  <th>Date</th>
                  <th>Recorded By</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <span className="font-semibold text-primary">{p.receipt_number}</span>
                    </td>
                    <td>
                      {p.building_name} - {p.wing}-{p.flat_number}
                    </td>
                    <td>{p.resident_name || "—"}</td>
                    <td>
                      {MONTHS[p.bill_month - 1]} {p.bill_year}
                    </td>
                    <td>
                      <span className="font-bold text-success">{formatCurrency(p.amount)}</span>
                    </td>
                    <td>
                      <span className="badge status-paid uppercase">{p.payment_method}</span>
                    </td>
                    <td>{formatDate(p.payment_date)}</td>
                    <td className="text-muted text-sm">{p.recorded_by_name || "System"}</td>
                    <td>
                      <button
                        className="btn btn-sm btn-secondary flex items-center gap-1"
                        onClick={() => setSelectedReceipt(p)}
                      >
                        <Receipt size={14} /> View Receipt
                      </button>
                    </td>
                  </tr>
                ))}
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

      {/* Printable Receipt Modal */}
      <Modal
        isOpen={Boolean(selectedReceipt)}
        onClose={() => setSelectedReceipt(null)}
        title="Payment Receipt"
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setSelectedReceipt(null)}>
              Close
            </button>
            <button className="btn btn-primary" onClick={handlePrintReceipt}>
              <Download size={16} /> Print / Save PDF
            </button>
          </>
        }
      >
        {selectedReceipt && (
          <div className="p-4 border rounded-lg bg-card space-y-4 printable-receipt">
            <div className="text-center border-b pb-4">
              <h2 className="text-xl font-bold">SMART HOUSING SOCIETY</h2>
              <p className="text-xs text-muted">Official Payment Receipt</p>
              <div className="mt-2 text-sm font-semibold">
                Receipt No: <span className="text-primary">{selectedReceipt.receipt_number}</span>
              </div>
            </div>

            <div className="grid grid-2 gap-4 text-sm">
              <div>
                <p className="text-muted">Flat Details:</p>
                <p className="font-semibold">
                  {selectedReceipt.building_name}, Flat {selectedReceipt.wing}-{selectedReceipt.flat_number}
                </p>
              </div>
              <div>
                <p className="text-muted">Resident Name:</p>
                <p className="font-semibold">{selectedReceipt.resident_name || "Flat Resident"}</p>
              </div>
              <div>
                <p className="text-muted">Bill Period:</p>
                <p className="font-semibold">
                  {MONTHS[selectedReceipt.bill_month - 1]} {selectedReceipt.bill_year}
                </p>
              </div>
              <div>
                <p className="text-muted">Payment Date:</p>
                <p className="font-semibold">{formatDate(selectedReceipt.payment_date)}</p>
              </div>
              <div>
                <p className="text-muted">Payment Method:</p>
                <p className="font-semibold uppercase">{selectedReceipt.payment_method}</p>
              </div>
              <div>
                <p className="text-muted">Transaction Ref:</p>
                <p className="font-semibold">{selectedReceipt.transaction_reference || "N/A"}</p>
              </div>
            </div>

            <div className="p-4 bg-muted/20 rounded border flex justify-between items-center">
              <span className="font-semibold">Amount Paid:</span>
              <span className="text-2xl font-bold text-success">
                {formatCurrency(selectedReceipt.amount)}
              </span>
            </div>

            {selectedReceipt.notes && (
              <p className="text-xs text-muted italic">Note: {selectedReceipt.notes}</p>
            )}

            <div className="text-center pt-4 text-xs text-muted border-t">
              Thank you for your prompt maintenance payment.
            </div>
          </div>
        )}
      </Modal>
    </MainLayout>
  );
}
