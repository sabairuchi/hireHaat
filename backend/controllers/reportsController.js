import User from "../models/user.js";
import Provider from "../models/provider.js";
import CuratedProvider from "../models/curatedProvider.js";
import ServiceCategory from "../models/serviceCategory.js";
import Service from "../models/service.js";
import SupportEnquiry from "../models/supportEnquiry.js";
import Booking from "../models/booking.js";
import Payment from "../models/payment.js";
import Review from "../models/review.js";
import { ensureCatalogueSeeded } from "../utils/seedCatalogue.js";

function resolveDateWindow(query = {}) {
  const range = String(query.range || "30d");
  const now = new Date();
  let end = new Date(now);
  end.setHours(23, 59, 59, 999);

  let start = new Date(now);
  start.setHours(0, 0, 0, 0);

  if (range === "7d") {
    start.setDate(start.getDate() - 6);
  } else if (range === "90d") {
    start.setDate(start.getDate() - 89);
  } else if (range === "year") {
    start = new Date(now.getFullYear(), 0, 1, 0, 0, 0, 0);
  } else if (range === "custom" && query.startDate && query.endDate) {
    const parsedStart = new Date(query.startDate);
    const parsedEnd = new Date(query.endDate);
    if (!Number.isNaN(parsedStart.getTime()) && !Number.isNaN(parsedEnd.getTime())) {
      parsedStart.setHours(0, 0, 0, 0);
      parsedEnd.setHours(23, 59, 59, 999);
      if (parsedStart <= parsedEnd) {
        start = parsedStart;
        end = parsedEnd;
      }
    }
  } else {
    // Default 30d
    start.setDate(start.getDate() - 29);
  }

  return { range, start, end };
}

async function aggregateDailyGrowth(role, start, end) {
  const rows = await User.aggregate([
    {
      $match: {
        role,
        createdAt: { $gte: start, $lte: end },
      },
    },
    {
      $group: {
        _id: {
          $dateToString: { format: "%Y-%m-%d", date: "$createdAt" },
        },
        count: { $sum: 1 },
      },
    },
    { $sort: { _id: 1 } },
  ]);

  return rows.map((r) => ({ date: r._id, count: r.count }));
}

async function aggregateDailyBookings(start, end) {
  const rows = await Booking.aggregate([
    {
      $match: {
        createdAt: { $gte: start, $lte: end },
      },
    },
    {
      $group: {
        _id: {
          $dateToString: { format: "%Y-%m-%d", date: "$createdAt" },
        },
        count: { $sum: 1 },
      },
    },
    { $sort: { _id: 1 } },
  ]);

  return rows.map((r) => ({ date: r._id, count: r.count }));
}

async function aggregateDailyRevenue(start, end) {
  const rows = await Payment.aggregate([
    {
      $match: {
        status: "captured",
        createdAt: { $gte: start, $lte: end },
      },
    },
    {
      $group: {
        _id: {
          date: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
          paymentMethod: "$paymentMethod",
        },
        totalPaise: { $sum: "$amountPaise" },
      },
    },
    { $sort: { "_id.date": 1 } },
  ]);

  const byDate = new Map();
  for (const row of rows) {
    const date = row._id.date;
    const entry = byDate.get(date) || { date, razorpayPaise: 0, codPaise: 0, totalPaise: 0 };
    if (row._id.paymentMethod === "cod") {
      entry.codPaise += row.totalPaise || 0;
    } else {
      entry.razorpayPaise += row.totalPaise || 0;
    }
    entry.totalPaise = entry.razorpayPaise + entry.codPaise;
    byDate.set(date, entry);
  }

  return Array.from(byDate.values()).sort((a, b) => a.date.localeCompare(b.date));
}

export function summarizePaymentRows(rows = []) {
  let razorpayCollectedPaise = 0;
  let codCollectedPaise = 0;
  let pendingCodPaise = 0;
  let totalRefundedPaise = 0;

  for (const row of rows) {
    const method = row?._id?.paymentMethod || "razorpay";
    const status = row?._id?.status;
    if (status === "captured") {
      if (method === "cod") codCollectedPaise += row.totalPaise || 0;
      else razorpayCollectedPaise += row.totalPaise || 0;
    } else if (status === "pending_collection" && method === "cod") {
      pendingCodPaise += row.totalPaise || 0;
    } else if (status === "refunded") {
      totalRefundedPaise += row.refundPaise || row.totalPaise || 0;
    }
  }

  const netCollectedRevenuePaise = razorpayCollectedPaise + codCollectedPaise;
  return {
    razorpayCollectedPaise,
    codCollectedPaise,
    pendingCodPaise,
    totalRefundedPaise,
    netCollectedRevenuePaise,
  };
}

export const adminGetReports = async (req, res) => {
  try {
    await ensureCatalogueSeeded();
    const { range, start, end } = resolveDateWindow(req.query);

    const [
      totalCustomers,
      totalProviders,
      approvedProviders,
      pendingVerifications,
      rejectedProviders,
      draftProviders,
      totalCuratedProviders,
      publishedCuratedProviders,
      totalServices,
      activeServices,
      totalCategories,
      activeCategories,
      totalEnquiries,
      newEnquiries,
      inProgressEnquiries,
      resolvedEnquiries,
      closedEnquiries,
      customerGrowth,
      providerGrowth,
      bookingTrend,
      revenueTrend,
      categoriesList,
      servicesByCategoryRaw,
      curatedByCategoryRaw,
      totalBookings,
      completedBookings,
      pendingBookings,
      cancelledBookings,
      rejectedBookings,
      inProgressBookings,
      bookingValueRaw,
      capturedRevenueRaw,
      totalReviews,
      approvedReviews,
      pendingReviews,
      avgReviewRaw,
    ] = await Promise.all([
      User.countDocuments({ role: "customer" }),
      Provider.countDocuments({}),
      Provider.countDocuments({ verificationStatus: "approved" }),
      Provider.countDocuments({ verificationStatus: "pending" }),
      Provider.countDocuments({ verificationStatus: "rejected" }),
      Provider.countDocuments({ verificationStatus: "draft" }),
      CuratedProvider.countDocuments({}),
      CuratedProvider.countDocuments({ visibility: "published" }),
      Service.countDocuments({}),
      Service.countDocuments({ isActive: true }),
      ServiceCategory.countDocuments({}),
      ServiceCategory.countDocuments({ isActive: true }),
      SupportEnquiry.countDocuments({}),
      SupportEnquiry.countDocuments({ status: "new" }),
      SupportEnquiry.countDocuments({ status: "in_progress" }),
      SupportEnquiry.countDocuments({ status: "resolved" }),
      SupportEnquiry.countDocuments({ status: "closed" }),
      aggregateDailyGrowth("customer", start, end),
      aggregateDailyGrowth("provider", start, end),
      aggregateDailyBookings(start, end),
      aggregateDailyRevenue(start, end),
      ServiceCategory.find({}).select("name isActive").sort({ displayOrder: 1, name: 1 }).lean(),
      Service.aggregate([
        { $group: { _id: "$category", serviceCount: { $sum: 1 } } },
      ]),
      CuratedProvider.aggregate([
        { $group: { _id: "$category", curatedCount: { $sum: 1 } } },
      ]),
      Booking.countDocuments({}),
      Booking.countDocuments({ status: "completed" }),
      Booking.countDocuments({ status: "pending" }),
      Booking.countDocuments({ status: "cancelled" }),
      Booking.countDocuments({ status: "rejected" }),
      Booking.countDocuments({ status: "in_progress" }),
      Booking.aggregate([
        {
          $match: {
            "priceSnapshot.pricingType": "fixed",
            "priceSnapshot.totalAmountPaise": { $type: "number" },
            status: { $nin: ["cancelled", "rejected"] },
          },
        },
        { $group: { _id: null, totalPaise: { $sum: "$priceSnapshot.totalAmountPaise" } } },
      ]),
      Payment.aggregate([
        {
          $group: {
            _id: { paymentMethod: "$paymentMethod", status: "$status" },
            totalPaise: { $sum: "$amountPaise" },
            refundPaise: { $sum: { $ifNull: ["$refund.amountPaise", 0] } },
          },
        },
      ]),
      Review.countDocuments({}),
      Review.countDocuments({ status: "approved" }),
      Review.countDocuments({ status: "pending" }),
      Review.aggregate([
        { $match: { status: "approved" } },
        { $group: { _id: null, avg: { $avg: "$rating" } } },
      ]),
    ]);

    const {
      razorpayCollectedPaise,
      codCollectedPaise,
      pendingCodPaise,
      totalRefundedPaise,
      netCollectedRevenuePaise,
    } = summarizePaymentRows(capturedRevenueRaw || []);

    const svcMap = new Map(
      servicesByCategoryRaw.map((row) => [String(row._id), row.serviceCount])
    );
    const curatedMap = new Map(
      curatedByCategoryRaw.map((row) => [row._id, row.curatedCount])
    );

    const categoryDistribution = categoriesList.map((cat) => ({
      category: cat.name,
      isActive: Boolean(cat.isActive),
      services: svcMap.get(String(cat._id)) || 0,
      curatedProviders: curatedMap.get(cat.name) || 0,
    }));

    return res.status(200).json({
      success: true,
      data: {
        window: {
          range,
          startDate: start.toISOString().slice(0, 10),
          endDate: end.toISOString().slice(0, 10),
        },
        overview: {
          totalCustomers,
          totalRegisteredProviders: totalProviders,
          approvedProviders,
          pendingVerifications,
          totalCuratedProviders,
          publishedCuratedProviders,
          totalServices,
          activeServices,
          totalCategories,
          activeCategories,
          totalEnquiries,
          totalBookings,
          completedBookings,
          pendingBookings,
          cancelledBookings,
          rejectedBookings,
          inProgressBookings,
          totalBookingValuePaise: bookingValueRaw?.[0]?.totalPaise || 0,
          razorpayCollectedPaise,
          codCollectedPaise,
          pendingCodPaise,
          totalRefundedPaise,
          netCollectedRevenuePaise,
          totalRevenue: Math.round(netCollectedRevenuePaise / 100),
          totalRevenuePaise: netCollectedRevenuePaise,
          totalReviews,
          approvedReviews,
          pendingReviews,
          averageApprovedRating: Number((avgReviewRaw?.[0]?.avg || 0).toFixed(2)),
        },
        charts: {
          customerGrowth,
          providerGrowth,
          bookingTrend,
          revenueTrend,
          verificationDistribution: [
            { label: "Approved", status: "approved", count: approvedProviders },
            { label: "Pending", status: "pending", count: pendingVerifications },
            { label: "Rejected", status: "rejected", count: rejectedProviders },
            { label: "Draft", status: "draft", count: draftProviders },
          ],
          categoryDistribution,
          enquiryDistribution: [
            { label: "New", status: "new", count: newEnquiries },
            { label: "In Progress", status: "in_progress", count: inProgressEnquiries },
            { label: "Resolved", status: "resolved", count: resolvedEnquiries },
            { label: "Closed", status: "closed", count: closedEnquiries },
          ],
          bookingStatusDistribution: [
            { label: "Pending", status: "pending", count: pendingBookings },
            { label: "In Progress", status: "in_progress", count: inProgressBookings },
            { label: "Completed", status: "completed", count: completedBookings },
            { label: "Cancelled", status: "cancelled", count: cancelledBookings },
            { label: "Rejected", status: "rejected", count: rejectedBookings },
          ],
          revenueBreakdown: [
            { label: "Razorpay Collected", method: "razorpay", amountPaise: razorpayCollectedPaise },
            { label: "COD Collected", method: "cod", amountPaise: codCollectedPaise },
            { label: "Pending COD", method: "pending_cod", amountPaise: pendingCodPaise },
            { label: "Refunded", method: "refunded", amountPaise: totalRefundedPaise },
          ],
        },
        unavailableMetrics: {},
      },
    });
  } catch {
    return res.status(500).json({
      success: false,
      message: "Unable to generate marketplace analytics report.",
    });
  }
};
