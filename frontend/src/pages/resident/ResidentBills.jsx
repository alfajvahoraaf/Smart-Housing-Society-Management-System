import { useState, useEffect, useCallback } from "react";
import { CreditCard, Download, Receipt, AlertCircle, CheckCircle, Clock } from "lucide-react";
import { getBills, getBill, createPaymentOrder, verifyPaymentOrder } from "../../services/api";
import { Spinner, EmptyState, Modal, Badge, Pagination } from "../../components/UI";
import { useToast } from "../../hooks/useToast";
import ToastContainer from "../../components/ToastContainer";
import MainLayout from "../../layouts/MainLayout";
import { formatCurrency, formatDate, MONTHS } from "../../utils/helpers";

export default function ResidentBills() {
  const { toasts, addToast, removeToast } = useToast();
  const [bills, setBills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);

  const [payModalBill, setPayModalBill] = useState(null);
  const [payAmount, setPayAmount] = useState("");
  const [payMethod, setPayMethod] = useState("upi");
  const [payTxn, setPayTxn] = useState("");
  const [paying, setPaying] = useState(false);

  const [receiptBill, setReceiptBill] = useState(null);

  const fetchBills = useCallback(() => {
    setLoading(true);
    getBills({ status: statusFilter, page, limit: 10 })
      .then((res) => {
        setBills(res.data.data.bills || []);
        setTotal(res.data.data.total || 0);
        setPages(res.data.data.pages || 1);
      })
      .catch(() => addToast("Failed to load bills.", "error"))
      .finally(() => setLoading(false));
  }, [statusFilter, page]);

  useEffect(() => {
    fetchBills();
  }, [fetchBills]);

  function openPayModal(bill) {
    const due = bill.total_amount - bill.paid_amount;
    setPayModalBill(bill);
    setPayAmount(due.toString());
    setPayMethod("upi");
    setPayTxn(`TXN-${Date.now().toString().slice(-6)}`);
  }

  async function handlePaymentSubmit(e) {
    e.preventDefault();
    if (!payModalBill) return;
    const amountNum = parseFloat(payAmount);
    if (!amountNum || amountNum <= 0) {
      addToast("Enter a valid payment amount.", "error");
      return;
    }
    setPaying(true);
    try {
      const ordRes = await createPaymentOrder({
        bill_id: payModalBill.id,
        amount: amountNum
      });
      const ord = ordRes.data.data;

      if (ord.mode === "razorpay" && window.Razorpay) {
        const rzp = new window.Razorpay({
          key: ord.key_id,
          amount: Math.round(ord.amount * 100),
          currency: ord.currency,
          name: "Sunrise Heights Society",
          description: `Maintenance Bill #${payModalBill.id}`,
          order_id: ord.order_id,
          handler: async (response) => {
            try {
              const ver = await verifyPaymentOrder({
                order_id: response.razorpay_order_id,
                payment_id: response.razorpay_payment_id,
                signature: response.razorpay_signature,
                payment_method: payMethod
              });
              addToast(`Payment verified! Receipt: ${ver.data.data.receipt_number}`, "success");
              setPayModalBill(null);
              fetchBills();
            } catch (err) {
              addToast(err.response?.data?.message || "Payment verification failed.", "error");
            } finally {
              setPaying(false);
            }
          },
          modal: { ondismiss: () => setPaying(false) }
        });
        rzp.open();
        return;
      }

      // Signed Sandbox Gateway Verification
      const ver = await verifyPaymentOrder({
        order_id: ord.order_id,
        payment_id: ord.sandbox.payment_id,
        signature: ord.sandbox.signature,
        payment_method: payMethod
      });
      addToast(`Payment verified! Receipt: ${ver.data.data.receipt_number}`, "success");
      setPayModalBill(null);
      fetchBills();
    } catch (err) {
      addToast(err.response?.data?.message || "Payment gateway checkout failed.", "error");
    } finally {
      setPaying(false);
    }
  }

  async function viewReceipt(bill) {
    try {
      const res = await getBill(bill.id);
      setReceiptBill(res.data.data || bill);
    } catch {
      setReceiptBill(bill);
    }
  }

  return (
    <MainLayout pageTitle="My Maintenance Bills">
      <ToastContainer toasts={toasts} removeToast={removeToast} />

      <div className="page-header flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold">My Maintenance Bills</h1>
          <p className="text-muted">Track monthly maintenance invoices, download receipts, and pay online</p>
        </div>
      </div>

      <div className="filter-bar mb-6">
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All Invoices</option>
          <option value="unpaid">Unpaid</option>
          <option value="paid">Paid</option>
          <option value="partial">Partial</option>
          <option value="overdue">Overdue</option>
        </select>
      </div>

      {loading ? (
        <Spinner />
      ) : bills.length === 0 ? (
        <EmptyState
          icon={CreditCard}
          title="No bills found"
          message="No maintenance bills match your selected filter."
        />
      ) : (
        <div className="card">
          <div className="table-responsive">
            <table className="table">
              <thead>
                <tr>
                  <th>Period</th>
                  <th>Flat</th>
                  <th>Base Amount</th>
                  <th>Penalty</th>
                  <th>Total Billed</th>
                  <th>Paid Amount</th>
                  <th>Due Date</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {bills.map((b) => {
                  const due = b.total_amount - b.paid_amount;
                  return (
                    <tr key={b.id}>
                      <td className="font-semibold">
                        {MONTHS[b.bill_month - 1]} {b.bill_year}
                      </td>
                      <td>
                        {b.wing}-{b.flat_number}
                      </td>
                      <td>{formatCurrency(b.base_amount)}</td>
                      <td>{b.penalty_amount > 0 ? formatCurrency(b.penalty_amount) : "₹0"}</td>
                      <td className="font-bold">{formatCurrency(b.total_amount)}</td>
                      <td className="text-success">{formatCurrency(b.paid_amount)}</td>
                      <td>{formatDate(b.due_date)}</td>
                      <td>
                        <Badge status={b.status} />
                      </td>
                      <td>
                        <div className="flex gap-2">
                          {due > 0 && (
                            <button
                              className="btn btn-sm btn-primary"
                              onClick={() => openPayModal(b)}
                            >
                              Pay {formatCurrency(due)}
                            </button>
                          )}
                          {b.paid_amount > 0 && (
                            <button
                              className="btn btn-sm btn-secondary flex items-center gap-1"
                              onClick={() => viewReceipt(b)}
                            >
                              <Receipt size={14} /> Receipt
                            </button>
                          )}
                        </div>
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
              limit={10}
              onPage={(p) => setPage(p)}
            />
          </div>
        </div>
      )}

      {/* Pay Online Modal */}
      <Modal
        isOpen={Boolean(payModalBill)}
        onClose={() => setPayModalBill(null)}
        title="Pay Maintenance Bill"
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setPayModalBill(null)} disabled={paying}>
              Cancel
            </button>
            <button className="btn btn-primary" onClick={handlePaymentSubmit} disabled={paying}>
              {paying ? "Processing Payment..." : `Confirm Pay ${formatCurrency(payAmount)}`}
            </button>
          </>
        }
      >
        {payModalBill && (
          <form onSubmit={handlePaymentSubmit} className="space-y-4">
            <div className="p-3 bg-primary/10 rounded border text-sm">
              <div className="font-semibold text-primary">
                Bill Period: {MONTHS[payModalBill.bill_month - 1]} {payModalBill.bill_year}
              </div>
              <div>Flat: {payModalBill.wing}-{payModalBill.flat_number}</div>
              <div>Total Invoice: {formatCurrency(payModalBill.total_amount)}</div>
              <div>Already Paid: {formatCurrency(payModalBill.paid_amount)}</div>
            </div>

            <div className="form-group">
              <label className="form-label">Payment Amount (₹) *</label>
              <input
                type="number"
                className="form-control"
                required
                value={payAmount}
                onChange={(e) => setPayAmount(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Select Payment Method *</label>
              <select
                className="form-control"
                value={payMethod}
                onChange={(e) => setPayMethod(e.target.value)}
              >
                <option value="upi">UPI (GPay / PhonePe / Paytm)</option>
                <option value="bank_transfer">Net Banking / NEFT / IMPS</option>
                <option value="cash">Cash to Office</option>
                <option value="cheque">Cheque</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Transaction Reference / UTR</label>
              <input
                type="text"
                className="form-control"
                value={payTxn}
                onChange={(e) => setPayTxn(e.target.value)}
              />
            </div>
          </form>
        )}
      </Modal>

      {/* Receipt Modal */}
      <Modal
        isOpen={Boolean(receiptBill)}
        onClose={() => setReceiptBill(null)}
        title="Payment Receipt"
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setReceiptBill(null)}>
              Close
            </button>
            <button className="btn btn-primary" onClick={() => window.print()}>
              <Download size={16} /> Print Receipt
            </button>
          </>
        }
      >
        {receiptBill && (
          <div className="p-4 border rounded bg-card space-y-4 printable-receipt">
            <div className="text-center border-b pb-4">
              <h2 className="text-xl font-bold">SMART HOUSING SOCIETY</h2>
              <p className="text-xs text-muted">Maintenance Receipt</p>
            </div>

            <div className="grid grid-2 gap-3 text-sm">
              <div>
                <span className="text-muted block text-xs">Period</span>
                <strong>
                  {MONTHS[receiptBill.bill_month - 1]} {receiptBill.bill_year}
                </strong>
              </div>
              <div>
                <span className="text-muted block text-xs">Flat</span>
                <strong>
                  {receiptBill.wing}-{receiptBill.flat_number}
                </strong>
              </div>
              <div>
                <span className="text-muted block text-xs">Total Bill</span>
                <strong>{formatCurrency(receiptBill.total_amount)}</strong>
              </div>
              <div>
                <span className="text-muted block text-xs">Total Paid</span>
                <strong className="text-success">{formatCurrency(receiptBill.paid_amount)}</strong>
              </div>
            </div>

            {receiptBill.payments && receiptBill.payments.length > 0 && (
              <div className="border-t pt-3">
                <h4 className="text-xs font-semibold uppercase text-muted mb-2">
                  Transaction History
                </h4>
                <div className="space-y-2">
                  {receiptBill.payments.map((p) => (
                    <div
                      key={p.id}
                      className="flex justify-between items-center text-xs p-2 bg-muted/20 rounded"
                    >
                      <div>
                        <strong>{p.receipt_number}</strong> ({p.payment_method})
                        <div className="text-muted">{formatDate(p.payment_date)}</div>
                      </div>
                      <span className="font-bold text-success">{formatCurrency(p.amount)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </MainLayout>
  );
}
