import { useEffect, useState } from "react";
import { AlertCircle, BarChart3, Download, Info } from "lucide-react";
import { extractApiErrorMessage } from "../../services/apiClient";
import { adminFetchReports } from "../../services/adminExpansionService";

function BarSeriesCard({ title, subtitle, rows, emptyText, color = "#facc15" }) {
  const maxVal = Math.max(1, ...rows.map((r) => r.value || 0));

  return (
    <div
      style={{
        background: "#ffffff",
        border: "1px solid #e4e4e7",
        borderRadius: 16,
        padding: 20,
        boxShadow: "0 4px 16px rgba(17, 17, 17, 0.03)",
      }}
    >
      <div style={{ marginBottom: 14 }}>
        <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: "#111111" }}>
          {title}
        </h3>
        {subtitle && (
          <p style={{ margin: "3px 0 0", fontSize: 12.5, color: "#71717a" }}>
            {subtitle}
          </p>
        )}
      </div>

      {rows.length === 0 ? (
        <div
          style={{
            padding: "28px 16px",
            textAlign: "center",
            fontSize: 13.5,
            color: "#71717a",
            background: "#fafafa",
            borderRadius: 10,
            border: "1px dashed #d4d4d8",
          }}
        >
          {emptyText}
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {rows.map((row) => {
            const widthPct = Math.round(((row.value || 0) / maxVal) * 100);
            return (
              <div key={row.label} style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    fontSize: 13,
                    fontWeight: 600,
                    color: "#27272a",
                  }}
                >
                  <span>{row.label}</span>
                  <span>{row.value}</span>
                </div>
                <div
                  style={{
                    height: 9,
                    borderRadius: 999,
                    background: "#f4f4f5",
                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      width: `${Math.max(row.value > 0 ? 4 : 0, widthPct)}%`,
                      height: "100%",
                      borderRadius: 999,
                      background: color,
                      transition: "width 0.3s ease",
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function ReportsAnalyticsManager() {
  const [range, setRange] = useState("30d");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (range === "custom" && (!startDate || !endDate)) return;
    let active = true;
    const params = { range };
    if (range === "custom" && startDate && endDate) {
      params.startDate = startDate;
      params.endDate = endDate;
    }

    adminFetchReports(params)
      .then((data) => {
        if (!active) return;
        setReport(data || null);
        setErrorMsg("");
      })
      .catch((error) => {
        if (!active) return;
        setErrorMsg(
          extractApiErrorMessage(error, "Unable to load marketplace analytics.")
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [range, startDate, endDate]);

  const handleExportCsv = () => {
    if (!report) return;
    const ov = report.overview || {};
    const lines = [
      ["Section", "Metric / Label", "Value", "Extra"],
      ["Overview", "Total Customers", ov.totalCustomers ?? 0, ""],
      ["Overview", "Total Registered Providers", ov.totalRegisteredProviders ?? 0, ""],
      ["Overview", "Approved Providers", ov.approvedProviders ?? 0, ""],
      ["Overview", "Pending Provider Verifications", ov.pendingVerifications ?? 0, ""],
      ["Overview", "Total Curated Providers", ov.totalCuratedProviders ?? 0, ""],
      ["Overview", "Total Services", ov.totalServices ?? 0, ""],
      ["Overview", "Total Categories", ov.totalCategories ?? 0, ""],
      ["Overview", "Total Enquiries", ov.totalEnquiries ?? 0, ""],
      ["Overview", "Total Bookings", "Unavailable", "Booking backend not implemented"],
      ["Overview", "Total Revenue", "Unavailable", "Payment backend not implemented"],
      ...(report.charts?.verificationDistribution || []).map((v) => [
        "Verification Distribution",
        v.label,
        v.count,
        "",
      ]),
      ...(report.charts?.categoryDistribution || []).map((c) => [
        "Category Distribution",
        c.category,
        c.services,
        `Curated Providers: ${c.curatedProviders}`,
      ]),
      ...(report.charts?.customerGrowth || []).map((g) => [
        "Customer Growth",
        g.date,
        g.count,
        "",
      ]),
      ...(report.charts?.providerGrowth || []).map((g) => [
        "Provider Growth",
        g.date,
        g.count,
        "",
      ]),
    ];

    const csvText = lines
      .map((row) =>
        row.map((cell) => `"${String(cell ?? "").replace(/"/g, '""')}"`).join(",")
      )
      .join("\n");

    const blob = new Blob([csvText], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `hirehaat-analytics-${report.window?.startDate || "report"}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const ov = report?.overview || {};
  const charts = report?.charts || {};

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <div className="adash-header">
        <div>
          <h1 className="adash-title">Reports &amp; Analytics</h1>
          <p className="adash-subtitle">
            Real-time marketplace metrics aggregated directly from MongoDB records.
          </p>
        </div>

        <button
          type="button"
          className="adash-btn-yellow"
          onClick={handleExportCsv}
          disabled={!report}
        >
          <Download size={16} />
          <span>Export CSV Report</span>
        </button>
      </div>

      {/* Date Range Filters */}
      <div className="adash-toolbar">
        <select
          value={range}
          onChange={(e) => setRange(e.target.value)}
          aria-label="Select date range"
        >
          <option value="7d">Last 7 Days</option>
          <option value="30d">Last 30 Days</option>
          <option value="90d">Last 90 Days</option>
          <option value="year">This Year</option>
          <option value="custom">Custom Date Range</option>
        </select>

        {range === "custom" && (
          <>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              aria-label="Start date"
              style={{ flex: "0 0 auto", minWidth: 150 }}
            />
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              aria-label="End date"
              style={{ flex: "0 0 auto", minWidth: 150 }}
            />
          </>
        )}

        {report?.window && (
          <span style={{ fontSize: 13, color: "#52525b", marginLeft: "auto" }}>
            Window: {report.window.startDate} to {report.window.endDate}
          </span>
        )}
      </div>

      {errorMsg && (
        <div className="auth-banner auth-banner-error" role="alert">
          <AlertCircle size={16} />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Overview Metrics */}
      <div
        className="adash-summary-grid"
        style={{ gridTemplateColumns: "repeat(auto-fit, minmax(175px, 1fr))" }}
      >
        <div className="adash-summary-card">
          <div className="adash-summary-label">Total Customers</div>
          <div className="adash-summary-value">
            {loading ? "…" : ov.totalCustomers ?? 0}
          </div>
        </div>
        <div className="adash-summary-card">
          <div className="adash-summary-label">Registered Providers</div>
          <div className="adash-summary-value">
            {loading ? "…" : ov.totalRegisteredProviders ?? 0}
          </div>
        </div>
        <div className="adash-summary-card">
          <div className="adash-summary-label">Approved Providers</div>
          <div className="adash-summary-value">
            {loading ? "…" : ov.approvedProviders ?? 0}
          </div>
        </div>
        <div className="adash-summary-card">
          <div className="adash-summary-label">Pending Verifications</div>
          <div className="adash-summary-value">
            {loading ? "…" : ov.pendingVerifications ?? 0}
          </div>
        </div>
        <div className="adash-summary-card">
          <div className="adash-summary-label">Curated Providers</div>
          <div className="adash-summary-value">
            {loading ? "…" : ov.totalCuratedProviders ?? 0}
          </div>
        </div>
        <div className="adash-summary-card">
          <div className="adash-summary-label">Total Services</div>
          <div className="adash-summary-value">
            {loading ? "…" : ov.totalServices ?? 0}
          </div>
        </div>
        <div className="adash-summary-card">
          <div className="adash-summary-label">Total Categories</div>
          <div className="adash-summary-value">
            {loading ? "…" : ov.totalCategories ?? 0}
          </div>
        </div>
        <div className="adash-summary-card">
          <div className="adash-summary-label">Support Enquiries</div>
          <div className="adash-summary-value">
            {loading ? "…" : ov.totalEnquiries ?? 0}
          </div>
        </div>
        <div className="adash-summary-card">
          <div className="adash-summary-label">Total Bookings</div>
          <div className="adash-summary-value" style={{ color: "#71717a" }}>
            —
          </div>
          <div style={{ fontSize: 11, color: "#a1a1aa", marginTop: 2 }}>
            Booking backend unavailable
          </div>
        </div>
        <div className="adash-summary-card">
          <div className="adash-summary-label">Total Revenue</div>
          <div className="adash-summary-value" style={{ color: "#71717a" }}>
            —
          </div>
          <div style={{ fontSize: 11, color: "#a1a1aa", marginTop: 2 }}>
            Payment backend unavailable
          </div>
        </div>
      </div>

      {/* Charts Grid */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
          gap: 18,
        }}
      >
        <BarSeriesCard
          title="Customer Registration Growth"
          subtitle="Daily customer signups in selected window"
          rows={(charts.customerGrowth || []).map((r) => ({
            label: r.date,
            value: r.count,
          }))}
          emptyText="No customer registrations recorded in this date range."
          color="#facc15"
        />

        <BarSeriesCard
          title="Provider Registration Growth"
          subtitle="Daily provider signups in selected window"
          rows={(charts.providerGrowth || []).map((r) => ({
            label: r.date,
            value: r.count,
          }))}
          emptyText="No provider registrations recorded in this date range."
          color="#111111"
        />

        <BarSeriesCard
          title="Provider Verification Status"
          subtitle="Current verification lifecycle distribution"
          rows={(charts.verificationDistribution || []).map((r) => ({
            label: r.label,
            value: r.count,
          }))}
          emptyText="No provider profiles found."
          color="#facc15"
        />

        <BarSeriesCard
          title="Service Category Distribution"
          subtitle="Services per category across the catalogue"
          rows={(charts.categoryDistribution || []).map((r) => ({
            label: `${r.category}${r.isActive ? "" : " (Inactive)"}`,
            value: r.services,
          }))}
          emptyText="No categories found."
          color="#111111"
        />

        <BarSeriesCard
          title="Support Enquiries Breakdown"
          subtitle="Current enquiry status distribution"
          rows={(charts.enquiryDistribution || []).map((r) => ({
            label: r.label,
            value: r.count,
          }))}
          emptyText="No support enquiries recorded yet."
          color="#facc15"
        />

        {/* Unavailable Booking/Revenue Notice */}
        <div
          style={{
            background: "#ffffff",
            border: "1px solid #e4e4e7",
            borderRadius: 16,
            padding: 20,
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            gap: 10,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8, color: "#111111" }}>
            <BarChart3 size={18} />
            <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800 }}>
              Booking &amp; Revenue Trends
            </h3>
          </div>
          <div
            style={{
              padding: 16,
              borderRadius: 12,
              background: "#fafafa",
              border: "1px dashed #d4d4d8",
              fontSize: 13.5,
              color: "#52525b",
              lineHeight: 1.55,
              display: "flex",
              gap: 10,
            }}
          >
            <Info size={18} style={{ flexShrink: 0, marginTop: 2, color: "#71717a" }} />
            <span>
              Booking trends, booking status distribution, and revenue charts are unavailable
              because the Booking and Payment backend models are not yet implemented. No financial
              figures are fabricated.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
