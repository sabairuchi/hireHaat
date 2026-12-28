import PlatformSettings from "../models/platformSettings.js";
import Payment from "../models/payment.js";
import {
  bpsToPercent,
  calculateCommissionSnapshot,
  percentToBps,
  summarizeCommissionPayments,
} from "../utils/commission.js";

export async function buildActiveCommissionSnapshot(grossAmountPaise) {
  const settings = await PlatformSettings.findOne({ key: "default" }).lean();
  if (!settings || !settings.commissionEnabled || settings.commissionRateBps === null) {
    return null;
  }
  return calculateCommissionSnapshot({
    grossAmountPaise,
    rateBps: settings.commissionRateBps,
  });
}

// GET /api/admin/settings/commission
export const adminGetCommissionSettings = async (req, res) => {
  try {
    const settings = await PlatformSettings.findOne({ key: "default" }).lean();
    return res.status(200).json({
      success: true,
      data: {
        configured: Boolean(settings && settings.commissionRateBps !== null),
        commissionEnabled: Boolean(settings?.commissionEnabled),
        commissionRateBps: settings?.commissionRateBps ?? null,
        commissionRatePercent:
          settings?.commissionRateBps != null ? bpsToPercent(settings.commissionRateBps) : null,
        updatedAt: settings?.updatedAt || null,
      },
    });
  } catch {
    return res.status(500).json({
      success: false,
      message: "Unable to load commission settings.",
    });
  }
};

// PUT /api/admin/settings/commission
export const adminUpdateCommissionSettings = async (req, res) => {
  try {
    const { commissionEnabled, commissionRatePercent } = req.body || {};
    const enabled = Boolean(commissionEnabled);

    let rateBps = null;
    if (commissionRatePercent !== null && commissionRatePercent !== undefined && commissionRatePercent !== "") {
      rateBps = percentToBps(commissionRatePercent);
      if (rateBps === null) {
        return res.status(400).json({
          success: false,
          message: "Commission rate must be a number between 0 and 100.",
        });
      }
    }

    if (enabled && rateBps === null) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid commission rate (0–100%) before enabling commission tracking.",
      });
    }

    const updated = await PlatformSettings.findOneAndUpdate(
      { key: "default" },
      {
        $set: {
          commissionEnabled: enabled,
          commissionRateBps: rateBps,
          updatedBy: req.user._id,
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    ).lean();

    return res.status(200).json({
      success: true,
      message: "Commission policy updated. Applies to future captured payments only.",
      data: {
        configured: updated.commissionRateBps !== null,
        commissionEnabled: Boolean(updated.commissionEnabled),
        commissionRateBps: updated.commissionRateBps,
        commissionRatePercent:
          updated.commissionRateBps != null ? bpsToPercent(updated.commissionRateBps) : null,
        updatedAt: updated.updatedAt,
      },
    });
  } catch {
    return res.status(500).json({
      success: false,
      message: "Unable to update commission settings.",
    });
  }
};

// GET /api/admin/reports/commission
export const adminGetCommissionReport = async (req, res) => {
  try {
    const [settings, payments] = await Promise.all([
      PlatformSettings.findOne({ key: "default" }).lean(),
      Payment.find({ status: { $in: ["captured", "refunded"] } })
        .populate("booking", "bookingCode scheduledDate status")
        .populate("customer", "fullName email")
        .populate("provider", "businessName")
        .sort({ createdAt: -1 })
        .limit(200)
        .lean(),
    ]);

    const summary = summarizeCommissionPayments(payments);
    const transactions = payments
      .filter((p) => p.commissionSnapshot && p.commissionSnapshot.grossAmountPaise != null)
      .map((p) => ({
        _id: p._id,
        bookingCode: p.booking?.bookingCode || "—",
        customerName: p.customer?.fullName || "—",
        providerName: p.provider?.businessName || "—",
        paymentMethod: p.paymentMethod || "razorpay",
        status: p.status,
        ratePercent: bpsToPercent(p.commissionSnapshot.commissionRateBps),
        grossAmountPaise: p.commissionSnapshot.grossAmountPaise,
        commissionAmountPaise: p.commissionSnapshot.commissionAmountPaise,
        refundedCommissionPaise: p.commissionSnapshot.refundedCommissionPaise || 0,
        netCommissionPaise: p.commissionSnapshot.netCommissionPaise,
        netProviderSharePaise: p.commissionSnapshot.netProviderSharePaise,
        calculatedAt: p.commissionSnapshot.calculatedAt,
      }));

    return res.status(200).json({
      success: true,
      data: {
        policy: {
          configured: Boolean(settings && settings.commissionRateBps !== null),
          commissionEnabled: Boolean(settings?.commissionEnabled),
          commissionRatePercent:
            settings?.commissionRateBps != null ? bpsToPercent(settings.commissionRateBps) : null,
        },
        summary,
        transactions,
      },
    });
  } catch {
    return res.status(500).json({
      success: false,
      message: "Unable to generate commission report.",
    });
  }
};
