import crypto from "crypto";
import validator from "validator";
import SupportEnquiry, {
  ENQUIRY_STATUSES,
  ENQUIRY_TYPES,
} from "../models/supportEnquiry.js";
import { notifyAdmins } from "../utils/notifications.js";

const OBJECT_ID_REGEX = /^[0-9a-fA-F]{24}$/;
const PHONE_REGEX = /^\+?[0-9]{7,15}$/;
const escapeRegex = (str = "") => str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function generateEnquiryCode() {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const randPart = crypto.randomBytes(2).toString("hex").toUpperCase();
  return `ENQ-${datePart}-${randPart}`;
}

export const submitContactEnquiry = async (req, res) => {
  try {
    const fullName = String(req.body?.fullName ?? "").trim();
    const email = String(req.body?.email ?? "").trim().toLowerCase();
    const phone = String(req.body?.phone ?? "").trim();
    const enquiryType = String(req.body?.enquiryType ?? "").trim();
    const subject = String(req.body?.subject ?? "").trim();
    const message = String(req.body?.message ?? "").trim();

    if (fullName.length < 2 || fullName.length > 100) {
      return res.status(400).json({
        success: false,
        message: "Please enter your full name (2–100 characters).",
      });
    }
    if (!email || !validator.isEmail(email) || email.length > 254) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid email address.",
      });
    }
    if (phone && !PHONE_REGEX.test(phone)) {
      return res.status(400).json({
        success: false,
        message: "Phone number must contain 7–15 digits (optional + prefix).",
      });
    }
    if (!ENQUIRY_TYPES.includes(enquiryType)) {
      return res.status(400).json({
        success: false,
        message: "Please select a valid enquiry type.",
      });
    }
    if (subject.length < 3 || subject.length > 180) {
      return res.status(400).json({
        success: false,
        message: "Subject must be between 3 and 180 characters.",
      });
    }
    if (message.length < 10 || message.length > 3000) {
      return res.status(400).json({
        success: false,
        message: "Message must be between 10 and 3000 characters.",
      });
    }

    const created = await SupportEnquiry.create({
      enquiryCode: generateEnquiryCode(),
      fullName,
      email,
      phone,
      enquiryType,
      subject,
      message,
      status: "new",
      statusHistory: [
        {
          status: "new",
          changedBy: null,
          changedAt: new Date(),
          note: "Enquiry submitted via Contact Us page.",
        },
      ],
    });

    await notifyAdmins({
      title: "New Support Enquiry",
      message: `${created.enquiryCode}: ${created.subject || created.enquiryType} from ${created.fullName}.`,
      type: "support_enquiry",
      relatedEntityId: String(created._id),
      link: "/admin/support",
      dedupeKeyPrefix: `support_enquiry:${created._id}`,
    });

    return res.status(201).json({
      success: true,
      message: "Your enquiry has been submitted successfully. Our team will review it shortly.",
      data: {
        enquiryCode: created.enquiryCode,
        status: created.status,
      },
    });
  } catch {
    return res.status(500).json({
      success: false,
      message: "Unable to submit your enquiry right now. Please try again later.",
    });
  }
};

export const adminListEnquiries = async (req, res) => {
  try {
    const search = String(req.query?.search ?? "").trim();
    const enquiryType = String(req.query?.enquiryType ?? "").trim();
    const status = String(req.query?.status ?? "").trim();
    const dateFrom = String(req.query?.dateFrom ?? "").trim();
    const dateTo = String(req.query?.dateTo ?? "").trim();

    const rawPage = Number(req.query?.page ?? 1);
    const rawLimit = Number(req.query?.limit ?? 12);
    const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;
    const limit =
      Number.isFinite(rawLimit) && rawLimit >= 1
        ? Math.min(Math.floor(rawLimit), 100)
        : 12;

    const filter = {};
    if (ENQUIRY_TYPES.includes(enquiryType)) {
      filter.enquiryType = enquiryType;
    }
    if (ENQUIRY_STATUSES.includes(status)) {
      filter.status = status;
    }
    if (dateFrom || dateTo) {
      filter.createdAt = {};
      if (dateFrom) {
        const start = new Date(dateFrom);
        if (!Number.isNaN(start.getTime())) {
          filter.createdAt.$gte = start;
        }
      }
      if (dateTo) {
        const end = new Date(dateTo);
        if (!Number.isNaN(end.getTime())) {
          end.setHours(23, 59, 59, 999);
          filter.createdAt.$lte = end;
        }
      }
      if (Object.keys(filter.createdAt).length === 0) {
        delete filter.createdAt;
      }
    }
    if (search) {
      const rx = new RegExp(escapeRegex(search), "i");
      filter.$or = [
        { enquiryCode: rx },
        { fullName: rx },
        { email: rx },
        { subject: rx },
      ];
    }

    const [
      items,
      filteredTotal,
      total,
      newCount,
      inProgressCount,
      resolvedCount,
      closedCount,
    ] = await Promise.all([
      SupportEnquiry.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      SupportEnquiry.countDocuments(filter),
      SupportEnquiry.countDocuments({}),
      SupportEnquiry.countDocuments({ status: "new" }),
      SupportEnquiry.countDocuments({ status: "in_progress" }),
      SupportEnquiry.countDocuments({ status: "resolved" }),
      SupportEnquiry.countDocuments({ status: "closed" }),
    ]);

    return res.status(200).json({
      success: true,
      data: {
        items,
        pagination: {
          page,
          limit,
          total: filteredTotal,
          totalPages: Math.max(1, Math.ceil(filteredTotal / limit)),
        },
        summary: {
          total,
          new: newCount,
          in_progress: inProgressCount,
          resolved: resolvedCount,
          closed: closedCount,
        },
      },
    });
  } catch {
    return res.status(500).json({
      success: false,
      message: "Unable to load support enquiries.",
    });
  }
};

export const adminGetEnquiryById = async (req, res) => {
  if (!OBJECT_ID_REGEX.test(req.params.id ?? "")) {
    return res.status(400).json({ success: false, message: "Invalid enquiry ID." });
  }

  try {
    const enquiry = await SupportEnquiry.findById(req.params.id)
      .populate("statusHistory.changedBy", "fullName email")
      .lean();
    if (!enquiry) {
      return res.status(404).json({ success: false, message: "Enquiry not found." });
    }
    return res.status(200).json({ success: true, data: enquiry });
  } catch {
    return res.status(500).json({
      success: false,
      message: "Unable to retrieve enquiry details.",
    });
  }
};

export const adminUpdateEnquiry = async (req, res) => {
  if (!OBJECT_ID_REGEX.test(req.params.id ?? "")) {
    return res.status(400).json({ success: false, message: "Invalid enquiry ID." });
  }

  try {
    const existing = await SupportEnquiry.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ success: false, message: "Enquiry not found." });
    }

    const hasStatus = req.body?.status !== undefined;
    const hasNotes = req.body?.adminNotes !== undefined;

    if (!hasStatus && !hasNotes) {
      return res.status(400).json({
        success: false,
        message: "Provide a status update or admin notes.",
      });
    }

    if (hasStatus) {
      const nextStatus = String(req.body.status).trim();
      if (!ENQUIRY_STATUSES.includes(nextStatus)) {
        return res.status(400).json({
          success: false,
          message: "Invalid enquiry status.",
        });
      }
      if (nextStatus !== existing.status) {
        existing.status = nextStatus;
        existing.statusHistory.push({
          status: nextStatus,
          changedBy: req.user?._id || null,
          changedAt: new Date(),
          note: hasNotes ? String(req.body.adminNotes).trim().slice(0, 500) : "",
        });
      }
    }

    if (hasNotes) {
      const nextNotes = String(req.body.adminNotes ?? "").trim();
      if (nextNotes.length > 2000) {
        return res.status(400).json({
          success: false,
          message: "Admin notes must be 2000 characters or fewer.",
        });
      }
      existing.adminNotes = nextNotes;
    }

    await existing.save();

    const populated = await SupportEnquiry.findById(existing._id)
      .populate("statusHistory.changedBy", "fullName email")
      .lean();

    return res.status(200).json({
      success: true,
      message: "Enquiry updated successfully.",
      data: populated,
    });
  } catch {
    return res.status(500).json({
      success: false,
      message: "Unable to update enquiry.",
    });
  }
};
