import { useEffect, useState } from "react";
import { AlertCircle, Download, RefreshCw } from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { extractApiErrorMessage } from "../../services/apiClient";
import { formatPaiseToInr } from "../../services/bookingService";
import { adminFetchReports } from "../../services/adminExpansionService";
import CommissionReportSection from "./CommissionReportSection";

const STATUS_COLORS = {
  pending: "#facc15",
  in_progress: "#3b82f6",
  completed: "#16a34a",
  cancelled: "#ef4444",
  rejected: "#71717a",
};

const REVENUE_COLORS = {
  razorpay: "#111111",
  cod: "#facc15",
  pending_cod: "#f59e0b",
  refunded: "#ef4444",
};

function ChartCard({ title, subtitle, isEmpty, emptyText, children }) {
  return (
    <div
      style={{
        background: "#ffffff",
        border: "1px solid #e4e4e7",
        borderRadius: 16,
        padding: 20,
        boxShadow: "0 4px 16px rgba(17, 17, 17, 0.03)",
        display: "flex",
        flexDirection: "column",
        gap: 12,
        minWidth: 0,
      }}
    >
      <div>
        <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: "#111111" }}>
          {title}
        </h3>
        {subtitle && (
          <p style={{ margin: "3px 0 0", fontSize: 12.5, color: "#71717a" }}>
            {subtitle}
          </p>
        )}
      </div>

      {isEmpty ? (
        <div
          style={{
            padding: "36px 16px",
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
        <div style={{ width: "100%", height: 250 }}>{children}</div>
      )}
    </div>
  );
}

export default function ReportsAnalyticsManager() {
  const [range, setRange] = useState("30d");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [reloadTick, setReloadTick] = useState(0);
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
  }, [range, startDate, endDate, reloadTick]);

  const handleExportCsv = () => {
    if (!report) return;
    const ov = report.overview || {};
    const c = report.charts || {};
    const lines = [
      ["Section", "Metric / Label", "Value", "Extra"],
      ["Overview", "Total Customers", ov.totalCustomers ?? 0, ""],
      ["Overview", "Total Registered Providers", ov.totalRegisteredProviders ?? 0, ""],
      ["Overview", "Approved Providers", ov.approvedProviders ?? 0, ""],
      ["Overview", "Pending Provider Verifications", ov.pendingVerifications ?? 0, ""],
      ["Overview", "Total Curated Providers", ov.totalCuratedProviders ?? 0, ""],
      ["Overview", "Total Services", ov.totalServices ?? 0, ""],
      ["Overview", "Total Categories", ov.totalCategories ?? 0, ""],
      ["Overview", "Support Enquiries", ov.totalEnquiries ?? 0, ""],
      ["Bookings", "Total Bookings", ov.totalBookings ?? 0, ""],
      ["Bookings", "Completed Bookings", ov.completedBookings ?? 0, ""],
      ["Bookings", "Pending Bookings", ov.pendingBookings ?? 0, ""],
      ["Bookings", "In Progress Bookings", ov.inProgressBookings ?? 0, ""],
      ["Bookings", "Cancelled Bookings", ov.cancelledBookings ?? 0, ""],
      ["Bookings", "Rejected Bookings", ov.rejectedBookings ?? 0, ""],
      ["Bookings", "Total Booking Value (INR)", ((ov.totalBookingValuePaise || 0) / 100).toFixed(2), "Excludes cancelled/rejected"],
      ["Revenue", "Net Collected Revenue (INR)", ((ov.netCollectedRevenuePaise || 0) / 100).toFixed(2), "Captured Razorpay + COD"],
      ["Revenue", "Razorpay Collected (INR)", ((ov.razorpayCollectedPaise || 0) / 100).toFixed(2), ""],
      ["Revenue", "COD Collected (INR)", ((ov.codCollectedPaise || 0) / 100).toFixed(2), ""],
      ["Revenue", "Pending COD Collection (INR)", ((ov.pendingCodPaise || 0) / 100).toFixed(2), "Not counted as collected revenue"],
      ["Revenue", "Total Refunded (INR)", ((ov.totalRefundedPaise || 0) / 100).toFixed(2), ""],
      ["Reviews", "Total Reviews", ov.totalReviews ?? 0, ""],
      ["Reviews", "Approved Reviews", ov.approvedReviews ?? 0, ""],
      ["Reviews", "Pending Reviews", ov.pendingReviews ?? 0, ""],
      ["Reviews", "Average Approved Rating", ov.averageApprovedRating ?? 0, ""],
      ...(c.bookingStatusDistribution || []).map((b) => [
        "Booking Status",
        b.label,
        b.count,
        "",
      ]),
      ...(c.bookingTrend || []).map((b) => [
        "Booking Trend",
        b.date,
        b.count,
        "",
      ]),
      ...(c.revenueTrend || []).map((r) => [
        "Revenue Trend",
        r.date,
        ((r.totalPaise || 0) / 100).toFixed(2),
        `Razorpay: ${((r.razorpayPaise || 0) / 100).toFixed(2)} | COD: ${((r.codPaise || 0) / 100).toFixed(2)}`,
      ]),
      ...(c.verificationDistribution || []).map((v) => [
        "Verification Distribution",
        v.label,
        v.count,
        "",
      ]),
      ...(c.categoryDistribution || []).map((cat) => [
        "Category Distribution",
        cat.category,
        cat.services,
        `Curated Providers: ${cat.curatedProviders}`,
      ]),
      ...(c.customerGrowth || []).map((g) => [
        "Customer Growth",
        g.date,
        g.count,
        "",
      ]),
      ...(c.providerGrowth || []).map((g) => [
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

  const bookingStatusData = (charts.bookingStatusDistribution || []).map((r) => ({
    label: r.label,
    status: r.status,
    count: r.count || 0,
  }));
  const hasAnyBookings = bookingStatusData.some((r) => r.count > 0);

  const revenueBreakdownData = (charts.revenueBreakdown || []).map((r) => ({
    label: r.label,
    method: r.method,
    amountInr: Number(((r.amountPaise || 0) / 100).toFixed(2)),
  }));
  const hasAnyRevenueBreakdown = revenueBreakdownData.some((r) => r.amountInr > 0);

  const bookingTrendData = (charts.bookingTrend || []).map((r) => ({
    date: r.date,
    bookings: r.count || 0,
  }));

  const revenueTrendData = (charts.revenueTrend || []).map((r) => ({
    date: r.date,
    razorpay: Number(((r.razorpayPaise || 0) / 100).toFixed(2)),
    cod: Number(((r.codPaise || 0) / 100).toFixed(2)),
  }));

  // Merge daily customer and provider growth by date
  const growthMap = new Map();
  for (const r of charts.customerGrowth || []) {
    growthMap.set(r.date, { date: r.date, customers: r.count || 0, providers: 0 });
  }
  for (const r of charts.providerGrowth || []) {
    const entry = growthMap.get(r.date) || { date: r.date, customers: 0, providers: 0 };
    entry.providers = r.count || 0;
    growthMap.set(r.date, entry);
  }
  const combinedGrowthData = Array.from(growthMap.values()).sort((a, b) =>
    a.date.localeCompare(b.date)
  );

  const verificationData = (charts.verificationDistribution || []).map((r) => ({
    label: r.label,
    count: r.count || 0,
  }));

  const categoryData = (charts.categoryDistribution || []).map((r) => ({
    label: `${r.category}${r.isActive ? "" : " (Inactive)"}`,
    services: r.services || 0,
    curatedProviders: r.curatedProviders || 0,
  }));

  const enquiryData = (charts.enquiryDistribution || []).map((r) => ({
    label: r.label,
    count: r.count || 0,
  }));

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <div className="adash-header">
        <div>
          <h1 className="adash-title">Reports &amp; Analytics</h1>
          <p className="adash-subtitle">
            Live marketplace metrics, booking activity, revenue breakdown, and review stats from MongoDB.
          </p>
        </div>

        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button
            type="button"
            className="adash-btn-secondary"
            onClick={() => {
              setLoading(true);
              setReloadTick((t) => t + 1);
            }}
            disabled={loading}
          >
            <RefreshCw size={15} />
            <span>Refresh</span>
          </button>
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
      </div>

      {/* Date Range Filters */}
      <div className="adash-toolbar">
        <select
          value={range}
          onChange={(e) => {
            setLoading(true);
            setRange(e.target.value);
          }}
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
              onChange={(e) => {
                setLoading(true);
                setStartDate(e.target.value);
              }}
              aria-label="Start date"
              style={{ flex: "0 0 auto", minWidth: 150 }}
            />
            <input
              type="date"
              value={endDate}
              onChange={(e) => {
                setLoading(true);
                setEndDate(e.target.value);
              }}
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

      {/* Collected Revenue & Payment Breakdown */}
      <div
        className="adash-summary-grid"
        style={{ gridTemplateColumns: "repeat(auto-fit, minmax(185px, 1fr))" }}
      >
        <div className="adash-summary-card">
          <div className="adash-summary-label">Net Collected Revenue</div>
          <div className="adash-summary-value">
            {loading ? "…" : formatPaiseToInr(ov.netCollectedRevenuePaise || 0)}
          </div>
          <div style={{ fontSize: 11, color: "#71717a", marginTop: 2 }}>
            Captured Razorpay + COD
          </div>
        </div>
        <div className="adash-summary-card">
          <div className="adash-summary-label">Razorpay Collected</div>
          <div className="adash-summary-value">
            {loading ? "…" : formatPaiseToInr(ov.razorpayCollectedPaise || 0)}
          </div>
        </div>
        <div className="adash-summary-card">
          <div className="adash-summary-label">COD Collected</div>
          <div className="adash-summary-value">
            {loading ? "…" : formatPaiseToInr(ov.codCollectedPaise || 0)}
          </div>
        </div>
        <div className="adash-summary-card">
          <div className="adash-summary-label">Pending COD</div>
          <div className="adash-summary-value">
            {loading ? "…" : formatPaiseToInr(ov.pendingCodPaise || 0)}
          </div>
          <div style={{ fontSize: 11, color: "#71717a", marginTop: 2 }}>
            Not counted as revenue
          </div>
        </div>
        <div className="adash-summary-card">
          <div className="adash-summary-label">Refunded Amount</div>
          <div className="adash-summary-value">
            {loading ? "…" : formatPaiseToInr(ov.totalRefundedPaise || 0)}
          </div>
        </div>
        <div className="adash-summary-card">
          <div className="adash-summary-label">Total Booking Value</div>
          <div className="adash-summary-value">
            {loading ? "…" : formatPaiseToInr(ov.totalBookingValuePaise || 0)}
          </div>
          <div style={{ fontSize: 11, color: "#71717a", marginTop: 2 }}>
            Fixed snapshots (excl. cancelled)
          </div>
        </div>
      </div>

      {/* Bookings & Reviews Metrics */}
      <div
        className="adash-summary-grid"
        style={{ gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))" }}
      >
        <div className="adash-summary-card">
          <div className="adash-summary-label">Total Bookings</div>
          <div className="adash-summary-value">{loading ? "…" : ov.totalBookings ?? 0}</div>
        </div>
        <div className="adash-summary-card">
          <div className="adash-summary-label">Completed</div>
          <div className="adash-summary-value">{loading ? "…" : ov.completedBookings ?? 0}</div>
        </div>
        <div className="adash-summary-card">
          <div className="adash-summary-label">Pending</div>
          <div className="adash-summary-value">{loading ? "…" : ov.pendingBookings ?? 0}</div>
        </div>
        <div className="adash-summary-card">
          <div className="adash-summary-label">In Progress</div>
          <div className="adash-summary-value">{loading ? "…" : ov.inProgressBookings ?? 0}</div>
        </div>
        <div className="adash-summary-card">
          <div className="adash-summary-label">Cancelled</div>
          <div className="adash-summary-value">{loading ? "…" : ov.cancelledBookings ?? 0}</div>
        </div>
        <div className="adash-summary-card">
          <div className="adash-summary-label">Rejected</div>
          <div className="adash-summary-value">{loading ? "…" : ov.rejectedBookings ?? 0}</div>
        </div>
        <div className="adash-summary-card">
          <div className="adash-summary-label">Total Reviews</div>
          <div className="adash-summary-value">{loading ? "…" : ov.totalReviews ?? 0}</div>
          <div style={{ fontSize: 11, color: "#71717a", marginTop: 2 }}>
            {ov.approvedReviews ?? 0} approved • {ov.pendingReviews ?? 0} pending
          </div>
        </div>
        <div className="adash-summary-card">
          <div className="adash-summary-label">Avg Rating</div>
          <div className="adash-summary-value">
            {loading ? "…" : ov.averageApprovedRating ? `${ov.averageApprovedRating} ★` : "—"}
          </div>
        </div>
      </div>

      {/* Platform Overview Metrics */}
      <div
        className="adash-summary-grid"
        style={{ gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))" }}
      >
        <div className="adash-summary-card">
          <div className="adash-summary-label">Total Customers</div>
          <div className="adash-summary-value">{loading ? "…" : ov.totalCustomers ?? 0}</div>
        </div>
        <div className="adash-summary-card">
          <div className="adash-summary-label">Registered Providers</div>
          <div className="adash-summary-value">
            {loading ? "…" : ov.totalRegisteredProviders ?? 0}
          </div>
        </div>
        <div className="adash-summary-card">
          <div className="adash-summary-label">Approved Providers</div>
          <div className="adash-summary-value">{loading ? "…" : ov.approvedProviders ?? 0}</div>
        </div>
        <div className="adash-summary-card">
          <div className="adash-summary-label">Pending Verifications</div>
          <div className="adash-summary-value">
            {loading ? "…" : ov.pendingVerifications ?? 0}
          </div>
        </div>
        <div className="adash-summary-card">
          <div className="adash-summary-label">Services / Categories</div>
          <div className="adash-summary-value">
            {loading ? "…" : `${ov.totalServices ?? 0} / ${ov.totalCategories ?? 0}`}
          </div>
        </div>
        <div className="adash-summary-card">
          <div className="adash-summary-label">Support Enquiries</div>
          <div className="adash-summary-value">{loading ? "…" : ov.totalEnquiries ?? 0}</div>
        </div>
      </div>

      {/* Interactive Charts Grid */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))",
          gap: 18,
        }}
      >
        <ChartCard
          title="Booking Status Distribution"
          subtitle="Current count of bookings by lifecycle status"
          isEmpty={!hasAnyBookings}
          emptyText="No bookings recorded yet."
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={bookingStatusData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f4f4f5" />
              <XAxis dataKey="label" tick={{ fontSize: 12 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
              <Tooltip />
              <Legend />
              <Bar dataKey="count" name="Bookings" radius={[6, 6, 0, 0]}>
                {bookingStatusData.map((entry) => (
                  <Cell key={entry.status} fill={STATUS_COLORS[entry.status] || "#111111"} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard
          title="Revenue Breakdown (INR)"
          subtitle="Collected vs pending COD vs refunded payments"
          isEmpty={!hasAnyRevenueBreakdown}
          emptyText="No payment transactions recorded yet."
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={revenueBreakdownData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f4f4f5" />
              <XAxis dataKey="label" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip formatter={(value) => [`₹${Number(value).toLocaleString("en-IN")}`, "Amount"]} />
              <Legend />
              <Bar dataKey="amountInr" name="Amount (₹)" radius={[6, 6, 0, 0]}>
                {revenueBreakdownData.map((entry) => (
                  <Cell key={entry.method} fill={REVENUE_COLORS[entry.method] || "#111111"} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard
          title="Booking Trend"
          subtitle="Daily bookings created in selected window"
          isEmpty={bookingTrendData.length === 0}
          emptyText="No bookings recorded in this date range."
        >
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={bookingTrendData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f4f4f5" />
              <XAxis dataKey="date" tick={{ fontSize: 11 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
              <Tooltip />
              <Legend />
              <Area
                type="monotone"
                dataKey="bookings"
                name="Bookings"
                stroke="#111111"
                fill="#fef08a"
                strokeWidth={2}
              />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard
          title="Collected Revenue Trend (INR)"
          subtitle="Daily captured Razorpay vs COD revenue"
          isEmpty={revenueTrendData.length === 0}
          emptyText="No captured payments recorded in this date range."
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={revenueTrendData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f4f4f5" />
              <XAxis dataKey="date" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip formatter={(value) => [`₹${Number(value).toLocaleString("en-IN")}`]} />
              <Legend />
              <Bar dataKey="razorpay" name="Razorpay (₹)" stackId="a" fill="#111111" radius={[0, 0, 0, 0]} />
              <Bar dataKey="cod" name="COD (₹)" stackId="a" fill="#facc15" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard
          title="User Registration Growth"
          subtitle="Daily customer and provider signups"
          isEmpty={combinedGrowthData.length === 0}
          emptyText="No registrations recorded in this date range."
        >
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={combinedGrowthData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f4f4f5" />
              <XAxis dataKey="date" tick={{ fontSize: 11 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="customers" name="Customers" stroke="#eab308" strokeWidth={2} />
              <Line type="monotone" dataKey="providers" name="Providers" stroke="#111111" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard
          title="Provider Verification Status"
          subtitle="Current verification lifecycle distribution"
          isEmpty={verificationData.every((r) => r.count === 0)}
          emptyText="No provider profiles found."
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={verificationData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f4f4f5" />
              <XAxis dataKey="label" tick={{ fontSize: 12 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
              <Tooltip />
              <Bar dataKey="count" name="Providers" fill="#facc15" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard
          title="Service Category Distribution"
          subtitle="Services and curated providers per category"
          isEmpty={categoryData.length === 0}
          emptyText="No categories found."
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={categoryData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f4f4f5" />
              <XAxis dataKey="label" tick={{ fontSize: 11 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
              <Tooltip />
              <Legend />
              <Bar dataKey="services" name="Services" fill="#111111" radius={[6, 6, 0, 0]} />
              <Bar dataKey="curatedProviders" name="Curated Pros" fill="#facc15" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard
          title="Support Enquiries Breakdown"
          subtitle="Current enquiry status distribution"
          isEmpty={enquiryData.every((r) => r.count === 0)}
          emptyText="No support enquiries recorded yet."
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={enquiryData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f4f4f5" />
              <XAxis dataKey="label" tick={{ fontSize: 12 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
              <Tooltip />
              <Bar dataKey="count" name="Enquiries" fill="#facc15" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <CommissionReportSection />
    </div>
  );
}
