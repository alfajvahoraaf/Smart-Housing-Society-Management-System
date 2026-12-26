import { useState } from "react";
import { Modal } from "./UI";
import { recordPayment } from "../services/api";
import { formatCurrency, MONTHS } from "../utils/helpers";

export default function RecordPaymentModal({ bill, onClose, onSuccess, onError }) {
  const due = bill ? bill.total_amount - bill.paid_amount : 0;
  const [amount, setAmount] = useState(due > 0 ? due.toString() : "");
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().split("T")[0]);
  const [reference, setReference] = useState("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    const amtNum = parseFloat(amount);
    if (!amtNum || amtNum <= 0) {
      if (onError) onError("Please enter a valid positive payment amount.");
      return;
    }
    setLoading(true);
    try {
      await recordPayment({
        bill_id: bill.id,
        amount: amtNum,
        payment_method: paymentMethod,
        payment_date: paymentDate,
        transaction_reference: reference,
        notes: notes
      });
      if (onSuccess) onSuccess();
    } catch (err) {
      if (onError) onError(err.response?.data?.message || "Failed to record payment.");
    } finally {
      setLoading(false);
    }
  }

  if (!bill) return null;

  return (
    <Modal
      isOpen={true}
      onClose={onClose}
      title="Record Maintenance Payment"
      footer={
        <>
          <button className="btn btn-secondary" onClick={onClose} disabled={loading}>
            Cancel
          </button>
          <button className="btn btn-primary" onClick={handleSubmit} disabled={loading}>
            {loading ? "Recording..." : `Confirm Payment of ${formatCurrency(amount)}`}
          </button>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="p-3 bg-muted/20 rounded border text-sm">
          <div className="flex justify-between">
            <span className="text-muted">Flat:</span>
            <strong>{bill.flat_number} ({bill.building_name})</strong>
          </div>
          <div className="flex justify-between">
            <span className="text-muted">Period:</span>
            <strong>{MONTHS[bill.bill_month - 1]} {bill.bill_year}</strong>
          </div>
          <div className="flex justify-between">
            <span className="text-muted">Total Due:</span>
            <strong className="text-danger">{formatCurrency(due)}</strong>
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Payment Amount (₹) *</label>
          <input
            type="number"
            step="any"
            className="form-control"
            required
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
        </div>

        <div className="grid grid-2 gap-3">
          <div className="form-group">
            <label className="form-label">Payment Method *</label>
            <select
              className="form-control"
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
            >
              <option value="cash">Cash</option>
              <option value="upi">UPI / QR Code</option>
              <option value="bank_transfer">Bank Transfer / NEFT</option>
              <option value="cheque">Cheque</option>
              <option value="other">Other</option>
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Payment Date *</label>
            <input
              type="date"
              className="form-control"
              required
              value={paymentDate}
              onChange={(e) => setPaymentDate(e.target.value)}
            />
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Transaction / Cheque / UTR Reference</label>
          <input
            type="text"
            className="form-control"
            placeholder="e.g. UTR12345678 or Cheque #00045"
            value={reference}
            onChange={(e) => setReference(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label className="form-label">Notes</label>
          <input
            type="text"
            className="form-control"
            placeholder="Optional comment"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>
      </form>
    </Modal>
  );
}
