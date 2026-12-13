import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  Banknote,
  CheckCircle2,
  CreditCard,
  Eye,
  RefreshCw,
  RotateCcw,
  Search,
  X,
} from "lucide-react";
import { extractApiErrorMessage } from "../../services/apiClient";
import { formatPaiseToInr } from "../../services/bookingService";
import { getAdminPayments, initiatePaymentRefund } from "../../services/paymentService";

const STATUS_BADGE = {
  captured: { bg: "#dcfce7", color: "#166534", label: "Paid / Captured" },
  pending_collection: { bg: "#fef9c3", color: "#854d0e", label: "Pending Collection" },
  created: { bg: "#f4f4f5", color: "#3f3f46", label: "Order Created" },
  attempted: { bg: "#fef3c7", color: "#92400e", label: "Attempted" },
  failed: { bg: "#fee2e2", color: "#991b1b", label: "Failed" },
  refund_pending: { bg: "#e0e7ff", color: "#3730a3", label: "Refund Pending" },
  refunded: { bg: "#f3e8ff", color: "#6b21a8", label: "Refunded" },
};

export default function PaymentsManager() {
  const [payments, setPayments] = useState([]);
  const [summary, setSummary] = useState({});
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("all");
  const [methodFilter, setMethodFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [feedback, setFeedback] = useState({ type: "", text: "" });
  const [selectedPayment, setSelectedPayment] = useState(null);
  const [refundTarget, setRefundTarget] = useState(null);
  const [refundAmountInr, setRefundAmountInr] = useState("");
  const [refundReason, setRefundReason] = useState("");
  const [busy, setBusy] = useState(false);

  const loadPayments = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getAdminPayments({
        status: statusFilter,
        paymentMethod: methodFilter,
        search: search.trim() || undefined,
      });
      setPayments(res.payments || []);
      setSummary(res.summary || {});
    } catch (error) {
      setFeedback({
        type: "error",
        text: extractApiErrorMessage(error, "Unable to load payment transactions."),
      });
    } finally {
      setLoading(false);
    }
  }, [statusFilter, methodFilter, search]);

  useEffect(() => {
    let active = true;
    getAdminPayments({
      status: statusFilter,
      paymentMethod: methodFilter,
      search: search.trim() || undefined,
    })
      .then((res) => {
        if (!active) return;
        setPayments(res.payments || []);
        setSummary(res.summary || {});
      })
      .catch((error) => {
        if (!active) return;
        setFeedback({
          type: "error",
          text: extractApiErrorMessage(error, "Unable to load payment transactions."),
        });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [statusFilter, methodFilter, search]);

  const openRefundModal = (payment) => {
    const refundablePaise = (payment.amountPaise || 0) - (payment.refund?.amountPaise || 0);
    setRefundTarget(payment);
    setRefundAmountInr(String((refundablePaise / 100).toFixed(2)));
    setRefundReason("");
    setFeedback({ type: "", text: "" });
  };

  const handleRefundSubmit = async (e) => {
    e.preventDefault();
    if (!refundTarget) return;
    const amountPaise = Math.round(Number(refundAmountInr) * 100);
    if (!Number.isInteger(amountPaise) || amountPaise <= 0) {
      setFeedback({ type: "error", text: "Enter a valid positive refund amount." });
      return;
    }
    setBusy(true);
    try {
      await initiatePaymentRefund(refundTarget._id, {
        amountPaise,
        reason: refundReason.trim() || "Admin initiated refund",
      });
      setFeedback({ type: "success", text: "Refund initiated successfully." });
      setRefundTarget(null);
      await loadPayments();
    } catch (error) {
      setFeedback({
        type: "error",
        text: extractApiErrorMessage(error, "Unable to initiate refund."),
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="adash-section">
      <div className="adash-section-head">
        <div>
          <h1>Payments & Refunds</h1>
          <p>Monitor Razorpay transactions, Cash on Delivery (COD) collections, and issue refunds.</p>
        </div>
        <button type="button" className="adash-btn-secondary" onClick={loadPayments} disabled={loading}>
          <RefreshCw size={15} />
          <span>Refresh</span>
        </button>
      </div>

      <div className="adash-stats-grid" style={{ marginBottom: 20 }}>
        <div className="adash-stat-card">
          <span>Total Collected Revenue</span>
          <strong>{formatPaiseToInr(summary.totalCollectedRevenuePaise || 0)}</strong>
        </div>
        <div className="adash-stat-card">
          <span>Online (Razorpay)</span>
          <strong>{formatPaiseToInr(summary.razorpayCollectedPaise || 0)}</strong>
        </div>
        <div className="adash-stat-card">
          <span>COD Collected</span>
          <strong>{formatPaiseToInr(summary.codCollectedPaise || 0)}</strong>
        </div>
        <div className="adash-stat-card">
          <span>Pending COD</span>
          <strong>{formatPaiseToInr(summary.pendingCodPaise || 0)}</strong>
        </div>
        <div className="adash-stat-card">
          <span>Total Refunded</span>
          <strong>{formatPaiseToInr(summary.totalRefundedPaise || 0)}</strong>
        </div>
        <div className="adash-stat-card">
          <span>Successful Transactions</span>
          <strong>{summary.successfulTransactionsCount || 0}</strong>
        </div>
      </div>

      {feedback.text && (
        <div
          className={`auth-banner ${feedback.type === "error" ? "auth-banner-error" : "auth-banner-success"}`}
          role="status"
          style={{ marginBottom: 16 }}
        >
          {feedback.type === "error" ? <AlertCircle size={16} /> : <CheckCircle2 size={16} />}
          <span>{feedback.text}</span>
        </div>
      )}

      <div className="adash-toolbar" style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 16 }}>
        <div className="adash-search-box" style={{ flex: "1 1 240px", display: "flex", alignItems: "center", gap: 8 }}>
          <Search size={15} />
          <input
            type="text"
            placeholder="Search by booking ID, Razorpay ID, or customer..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ width: "100%", border: "none", outline: "none", background: "transparent" }}
          />
        </div>

        <select value={methodFilter} onChange={(e) => setMethodFilter(e.target.value)} className="adash-select">
          <option value="all">All Methods</option>
          <option value="razorpay">Razorpay</option>
          <option value="cod">Cash on Delivery (COD)</option>
        </select>

        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="adash-select">
          <option value="all">All Statuses</option>
          <option value="captured">Successful / Paid</option>
          <option value="pending_collection">Pending COD</option>
          <option value="created">Order Created</option>
          <option value="failed">Failed</option>
          <option value="refunded">Refunded</option>
        </select>
      </div>

      {loading ? (
        <div className="adash-empty">Loading payment transactions...</div>
      ) : payments.length === 0 ? (
        <div className="adash-empty">No payment transactions match the selected filters.</div>
      ) : (
        <div className="adash-table-wrap">
          <table className="adash-table">
            <thead>
              <tr>
                <th>Transaction ID</th>
                <th>Booking</th>
                <th>Customer</th>
                <th>Provider</th>
                <th>Method</th>
                <th>Amount</th>
                <th>Status</th>
                <th>Date</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {payments.map((p) => {
                const badge = STATUS_BADGE[p.status] || { bg: "#f4f4f5", color: "#3f3f46", label: p.status };
                const isRazorpayRefundable =
                  p.paymentMethod !== "cod" && p.status === "captured" && Boolean(p.razorpayPaymentId);
                return (
                  <tr key={p._id}>
                    <td style={{ fontFamily: "monospace", fontSize: 12 }}>
                      {p.razorpayPaymentId || p.razorpayOrderId || p._id.slice(-8).toUpperCase()}
                    </td>
                    <td>{p.booking?.bookingCode || "—"}</td>
                    <td>
                      <div>{p.customer?.fullName || "—"}</div>
                      <div style={{ fontSize: 11.5, color: "#71717a" }}>{p.customer?.email || ""}</div>
                    </td>
                    <td>{p.provider?.businessName || "—"}</td>
                    <td>
                      <span style={{ display: "inline-flex", alignItems: "center", gap: 4, fontWeight: 600 }}>
                        {p.paymentMethod === "cod" ? <Banknote size={14} /> : <CreditCard size={14} />}
                        {p.paymentMethod === "cod" ? "COD" : "Razorpay"}
                      </span>
                    </td>
                    <td>
                      <strong>{formatPaiseToInr(p.amountPaise)}</strong>
                    </td>
                    <td>
                      <span
                        style={{
                          background: badge.bg,
                          color: badge.color,
                          padding: "3px 8px",
                          borderRadius: 999,
                          fontSize: 12,
                          fontWeight: 700,
                        }}
                      >
                        {badge.label}
                      </span>
                    </td>
                    <td style={{ fontSize: 12.5 }}>
                      {p.createdAt ? new Date(p.createdAt).toLocaleDateString("en-IN") : "—"}
                    </td>
                    <td>
                      <div style={{ display: "flex", gap: 6 }}>
                        <button
                          type="button"
                          className="adash-btn-secondary"
                          onClick={() => setSelectedPayment(p)}
                          title="View Details"
                        >
                          <Eye size={14} />
                        </button>
                        {isRazorpayRefundable && (
                          <button
                            type="button"
                            className="adash-btn-danger"
                            onClick={() => openRefundModal(p)}
                            title="Issue Razorpay Refund"
                          >
                            <RotateCcw size={14} />
                            <span>Refund</span>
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
      )}

      {selectedPayment && (
        <div className="adash-modal-backdrop" role="dialog" aria-modal="true">
          <div className="adash-modal" style={{ maxWidth: 520 }}>
            <div className="adash-modal-head">
              <h2>Transaction Details</h2>
              <button type="button" className="adash-btn-secondary" onClick={() => setSelectedPayment(null)}>
                <X size={16} />
              </button>
            </div>
            <div className="adash-modal-body" style={{ display: "grid", gap: 8, fontSize: 13.5 }}>
              <div><strong>Booking Code:</strong> {selectedPayment.booking?.bookingCode || "—"}</div>
              <div><strong>Customer:</strong> {selectedPayment.customer?.fullName} ({selectedPayment.customer?.email})</div>
              <div><strong>Provider:</strong> {selectedPayment.provider?.businessName || "—"}</div>
              <div><strong>Method:</strong> {selectedPayment.paymentMethod === "cod" ? "Cash on Delivery (COD)" : "Razorpay"}</div>
              <div><strong>Amount:</strong> {formatPaiseToInr(selectedPayment.amountPaise)}</div>
              <div><strong>Status:</strong> {selectedPayment.status}</div>
              {selectedPayment.razorpayOrderId && (
                <div><strong>Razorpay Order ID:</strong> {selectedPayment.razorpayOrderId}</div>
              )}
              {selectedPayment.razorpayPaymentId && (
                <div><strong>Razorpay Payment ID:</strong> {selectedPayment.razorpayPaymentId}</div>
              )}
              {selectedPayment.paymentMethod === "cod" && selectedPayment.codCollection?.collectedAt && (
                <div>
                  <strong>Cash Collected At:</strong>{" "}
                  {new Date(selectedPayment.codCollection.collectedAt).toLocaleString("en-IN")}
                </div>
              )}
              {selectedPayment.refund?.razorpayRefundId && (
                <div>
                  <strong>Refund:</strong> {formatPaiseToInr(selectedPayment.refund.amountPaise)} (
                  {selectedPayment.refund.razorpayRefundId} • {selectedPayment.refund.status})
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {refundTarget && (
        <div className="adash-modal-backdrop" role="dialog" aria-modal="true">
          <div className="adash-modal" style={{ maxWidth: 440 }}>
            <div className="adash-modal-head">
              <h2>Issue Razorpay Refund</h2>
              <button type="button" className="adash-btn-secondary" onClick={() => setRefundTarget(null)}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleRefundSubmit}>
              <div className="adash-modal-body" style={{ display: "grid", gap: 12 }}>
                <div style={{ fontSize: 13, color: "#52525b" }}>
                  Booking: <strong>{refundTarget.booking?.bookingCode}</strong> • Max refundable:{" "}
                  <strong>
                    {formatPaiseToInr((refundTarget.amountPaise || 0) - (refundTarget.refund?.amountPaise || 0))}
                  </strong>
                </div>
                <div className="adash-field">
                  <label htmlFor="refund-amount-inr">Refund Amount (INR) *</label>
                  <input
                    id="refund-amount-inr"
                    type="number"
                    step="0.01"
                    min="1"
                    required
                    value={refundAmountInr}
                    onChange={(e) => setRefundAmountInr(e.target.value)}
                  />
                </div>
                <div className="adash-field">
                  <label htmlFor="refund-reason">Reason *</label>
                  <textarea
                    id="refund-reason"
                    rows={3}
                    required
                    value={refundReason}
                    onChange={(e) => setRefundReason(e.target.value)}
                    placeholder="Reason for refund..."
                  />
                </div>
              </div>
              <div className="adash-modal-foot">
                <button type="button" className="adash-btn-secondary" onClick={() => setRefundTarget(null)}>
                  Cancel
                </button>
                <button type="submit" className="adash-btn-danger" disabled={busy}>
                  {busy ? "Processing..." : "Confirm Refund"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
