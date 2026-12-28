import { useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, Download, Percent, Save } from "lucide-react";
import { extractApiErrorMessage } from "../../services/apiClient";
import { formatPaiseToInr } from "../../services/bookingService";
import {
  adminFetchCommissionReport,
  adminFetchCommissionSettings,
  adminUpdateCommissionSettings,
} from "../../services/adminExpansionService";

export default function CommissionReportSection() {
  const [settings, setSettings] = useState(null);
  const [report, setReport] = useState(null);
  const [enabled, setEnabled] = useState(false);
  const [rateInput, setRateInput] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", text: "" });

  const loadAll = () => {
    setLoading(true);
    Promise.all([adminFetchCommissionSettings(), adminFetchCommissionReport()])
      .then(([s, r]) => {
        setSettings(s || null);
        setEnabled(Boolean(s?.commissionEnabled));
        setRateInput(
          s?.commissionRatePercent !== null && s?.commissionRatePercent !== undefined
            ? String(s.commissionRatePercent)
            : ""
        );
        setReport(r || null);
      })
      .catch((error) => {
        setFeedback({
          type: "error",
          text: extractApiErrorMessage(error, "Unable to load commission data."),
        });
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    let active = true;
    Promise.all([adminFetchCommissionSettings(), adminFetchCommissionReport()])
      .then(([s, r]) => {
        if (!active) return;
        setSettings(s || null);
        setEnabled(Boolean(s?.commissionEnabled));
        setRateInput(
          s?.commissionRatePercent !== null && s?.commissionRatePercent !== undefined
            ? String(s.commissionRatePercent)
            : ""
        );
        setReport(r || null);
      })
      .catch((error) => {
        if (active) {
          setFeedback({
            type: "error",
            text: extractApiErrorMessage(error, "Unable to load commission data."),
          });
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSavePolicy = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFeedback({ type: "", text: "" });
    try {
      const payload = {
        commissionEnabled: enabled,
        commissionRatePercent: rateInput === "" ? null : Number(rateInput),
      };
      const res = await adminUpdateCommissionSettings(payload);
      setFeedback({
        type: "success",
        text: res?.message || "Commission policy saved.",
      });
      loadAll();
    } catch (error) {
      setFeedback({
        type: "error",
        text: extractApiErrorMessage(error, "Unable to save commission policy."),
      });
    } finally {
      setSaving(false);
    }
  };

  const handleExportCsv = () => {
    const txs = report?.transactions || [];
    if (txs.length === 0) return;
    const lines = [
      [
        "Booking",
        "Customer",
        "Provider",
        "Method",
        "Status",
        "Rate (%)",
        "Gross (INR)",
        "Commission (INR)",
        "Refund Adj (INR)",
        "Net Commission (INR)",
        "Provider Share (INR)",
      ],
      ...txs.map((t) => [
        t.bookingCode,
        t.customerName,
        t.providerName,
        t.paymentMethod,
        t.status,
        t.ratePercent,
        ((t.grossAmountPaise || 0) / 100).toFixed(2),
        ((t.commissionAmountPaise || 0) / 100).toFixed(2),
        ((t.refundedCommissionPaise || 0) / 100).toFixed(2),
        ((t.netCommissionPaise || 0) / 100).toFixed(2),
        ((t.netProviderSharePaise || 0) / 100).toFixed(2),
      ]),
    ];
    const csvText = lines
      .map((row) => row.map((c) => `"${String(c ?? "").replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csvText], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "hirehaat-commission-report.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  const sum = report?.summary || {};
  const txs = report?.transactions || [];
  const byMethod = sum.byMethod || { razorpay: {}, cod: {} };

  return (
    <section
      style={{
        background: "#ffffff",
        border: "1px solid #e4e4e7",
        borderRadius: 16,
        padding: 20,
        display: "flex",
        flexDirection: "column",
        gap: 18,
      }}
      aria-label="Commission Tracking and Reporting"
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: "#111111", display: "flex", alignItems: "center", gap: 8 }}>
            <Percent size={18} />
            <span>Commission Tracking &amp; Policy</span>
          </h2>
          <p style={{ margin: "3px 0 0", fontSize: 12.5, color: "#71717a" }}>
            Configure platform commission for future captured payments. Historical snapshots never change retroactively.
          </p>
        </div>
        <button
          type="button"
          className="adash-btn-secondary"
          onClick={handleExportCsv}
          disabled={txs.length === 0}
        >
          <Download size={14} />
          <span>Export Commission CSV</span>
        </button>
      </div>

      {!loading && !settings?.configured && (
        <div className="auth-banner auth-banner-warn" role="status">
          <AlertCircle size={16} />
          <span>
            No commission policy is configured yet. Set a rate below and enable tracking to record commission snapshots on future captured payments.
          </span>
        </div>
      )}

      {feedback.text && (
        <div
          className={`auth-banner ${feedback.type === "error" ? "auth-banner-error" : "auth-banner-success"}`}
          role="status"
        >
          {feedback.type === "error" ? <AlertCircle size={16} /> : <CheckCircle2 size={16} />}
          <span>{feedback.text}</span>
        </div>
      )}

      <form
        onSubmit={handleSavePolicy}
        style={{
          display: "flex",
          gap: 14,
          alignItems: "center",
          flexWrap: "wrap",
          padding: 14,
          borderRadius: 12,
          background: "#fafafa",
          border: "1px solid #e4e4e7",
        }}
      >
        <label style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: 13.5, fontWeight: 700, cursor: "pointer" }}>
          <input
            type="checkbox"
            checked={enabled}
            onChange={(e) => setEnabled(e.target.checked)}
          />
          <span>Enable Commission Tracking</span>
        </label>

        <div style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
          <label htmlFor="commission-rate-input" style={{ fontSize: 13, fontWeight: 600 }}>
            Rate (%):
          </label>
          <input
            id="commission-rate-input"
            type="number"
            min="0"
            max="100"
            step="0.01"
            placeholder="e.g. 10"
            value={rateInput}
            onChange={(e) => setRateInput(e.target.value)}
            style={{
              width: 110,
              padding: "7px 10px",
              borderRadius: 8,
              border: "1.5px solid #d4d4d8",
              fontSize: 13.5,
            }}
          />
        </div>

        <button type="submit" className="adash-btn-yellow" disabled={saving}>
          <Save size={14} />
          <span>{saving ? "Saving..." : "Save Policy"}</span>
        </button>
      </form>

      <div
        className="adash-summary-grid"
        style={{ gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))" }}
      >
        <div className="adash-summary-card">
          <div className="adash-summary-label">Gross Tracked Value</div>
          <div className="adash-summary-value">
            {loading ? "…" : formatPaiseToInr(sum.grossCollectedPaise || 0)}
          </div>
        </div>
        <div className="adash-summary-card">
          <div className="adash-summary-label">Platform Commission</div>
          <div className="adash-summary-value">
            {loading ? "…" : formatPaiseToInr(sum.netCommissionPaise || 0)}
          </div>
        </div>
        <div className="adash-summary-card">
          <div className="adash-summary-label">Provider Share</div>
          <div className="adash-summary-value">
            {loading ? "…" : formatPaiseToInr(sum.providerSharePaise || 0)}
          </div>
          <div style={{ fontSize: 11, color: "#71717a", marginTop: 2 }}>
            Calculated only (not payout)
          </div>
        </div>
        <div className="adash-summary-card">
          <div className="adash-summary-label">Refund Adjustments</div>
          <div className="adash-summary-value">
            {loading ? "…" : formatPaiseToInr(sum.refundedCommissionPaise || 0)}
          </div>
        </div>
        <div className="adash-summary-card">
          <div className="adash-summary-label">Razorpay / COD Commission</div>
          <div className="adash-summary-value" style={{ fontSize: 16 }}>
            {loading
              ? "…"
              : `${formatPaiseToInr(byMethod.razorpay?.commissionPaise || 0)} / ${formatPaiseToInr(byMethod.cod?.commissionPaise || 0)}`}
          </div>
        </div>
      </div>

      {txs.length === 0 ? (
        <div
          style={{
            padding: "24px 16px",
            textAlign: "center",
            fontSize: 13.5,
            color: "#71717a",
            background: "#fafafa",
            borderRadius: 10,
            border: "1px dashed #d4d4d8",
          }}
        >
          No transactions with a recorded commission snapshot yet.
          {(sum.untrackedTransactionsCount || 0) > 0 && (
            <div style={{ marginTop: 4, fontSize: 12 }}>
              ({sum.untrackedTransactionsCount} historical captured payment(s) occurred before a commission policy was active.)
            </div>
          )}
        </div>
      ) : (
        <div className="adash-table-wrap">
          <table className="adash-table">
            <thead>
              <tr>
                <th>Booking</th>
                <th>Customer</th>
                <th>Provider</th>
                <th>Method</th>
                <th>Rate</th>
                <th>Gross</th>
                <th>Commission</th>
                <th>Refund Adj</th>
                <th>Net Comm.</th>
                <th>Provider Share</th>
              </tr>
            </thead>
            <tbody>
              {txs.map((t) => (
                <tr key={t._id}>
                  <td>{t.bookingCode}</td>
                  <td>{t.customerName}</td>
                  <td>{t.providerName}</td>
                  <td style={{ textTransform: "uppercase", fontSize: 12, fontWeight: 700 }}>
                    {t.paymentMethod}
                  </td>
                  <td>{t.ratePercent}%</td>
                  <td>{formatPaiseToInr(t.grossAmountPaise)}</td>
                  <td>{formatPaiseToInr(t.commissionAmountPaise)}</td>
                  <td>{formatPaiseToInr(t.refundedCommissionPaise)}</td>
                  <td><strong>{formatPaiseToInr(t.netCommissionPaise)}</strong></td>
                  <td>{formatPaiseToInr(t.netProviderSharePaise)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
