import Provider from "../models/provider.js";
import Service from "../models/service.js";
import ProviderService, {
  OFFERING_APPROVAL_STATUSES,
} from "../models/providerService.js";
import {
  removeStoredCatalogueImage,
  storeCatalogueImage,
} from "../utils/catalogueImageStorage.js";

const OBJECT_ID_REGEX = /^[0-9a-fA-F]{24}$/;
const FORBIDDEN_PROVIDER_FIELDS = [
  "basePrice",
  "variantPrices",
  "pricingType",
  "currency",
  "approvalStatus",
  "reviewedBy",
  "reviewedAt",
];

function hasForbiddenPriceOrModerationField(body = {}) {
  return FORBIDDEN_PROVIDER_FIELDS.some((key) => body[key] !== undefined);
}

function parseSelectedVariants(raw, allowedVariants = []) {
  let list = [];
  if (Array.isArray(raw)) {
    list = raw;
  } else if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith("[")) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) list = parsed;
      } catch {
        list = trimmed.split(",");
      }
    } else {
      list = trimmed.split(",");
    }
  }

  const allowedSet = new Set(allowedVariants.map((v) => v.toLowerCase()));
  const seen = new Set();
  const result = [];
  for (const item of list) {
    const cleaned = String(item ?? "").trim().slice(0, 60);
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (allowedSet.size > 0 && !allowedSet.has(key)) continue;
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(cleaned);
  }
  return result;
}

/* ============================================================================
 * PROVIDER OFFERING ENDPOINTS (Option B: No price fields allowed)
 * ============================================================================ */

export const listMyOfferings = async (req, res) => {
  try {
    const provider = await Provider.findOne({ user: req.user._id }).select("_id").lean();
    if (!provider) {
      return res.status(404).json({ success: false, message: "Provider profile not found." });
    }

    const offerings = await ProviderService.find({ provider: provider._id })
      .populate("service", "name slug variants pricingType basePrice currency variantPrices estimatedDuration isActive")
      .populate("category", "name slug isActive")
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({ success: true, data: offerings });
  } catch {
    return res.status(500).json({ success: false, message: "Unable to load your service offerings." });
  }
};

export const createProviderOffering = async (req, res) => {
  if (hasForbiddenPriceOrModerationField(req.body)) {
    return res.status(403).json({
      success: false,
      message: "Pricing and approval fields are admin-controlled and cannot be set by providers.",
    });
  }

  let storedImage = "";
  try {
    const provider = await Provider.findOne({ user: req.user._id }).select("_id").lean();
    if (!provider) {
      return res.status(404).json({ success: false, message: "Provider profile not found." });
    }

    const serviceId = String(req.body?.service ?? "").trim();
    const description = String(req.body?.description ?? "").trim();

    if (!OBJECT_ID_REGEX.test(serviceId)) {
      return res.status(400).json({ success: false, message: "Please select a valid catalogue service." });
    }
    if (description.length > 1000) {
      return res.status(400).json({ success: false, message: "Description must be 1000 characters or fewer." });
    }

    const serviceDoc = await Service.findById(serviceId)
      .populate("category", "_id isActive")
      .lean();

    if (!serviceDoc || !serviceDoc.isActive || !serviceDoc.category || !serviceDoc.category.isActive) {
      return res.status(400).json({
        success: false,
        message: "Selected service is unavailable or inactive.",
      });
    }

    const selectedVariants = parseSelectedVariants(
      req.body?.selectedVariants,
      serviceDoc.variants || []
    );

    if (req.file && req.validatedCatalogueImage) {
      storedImage = await storeCatalogueImage({
        buffer: req.file.buffer,
        detectedType: req.validatedCatalogueImage.detectedType,
      });
    }

    const created = await ProviderService.create({
      provider: provider._id,
      service: serviceDoc._id,
      category: serviceDoc.category._id,
      description,
      image: storedImage,
      selectedVariants,
      isActive: true,
      approvalStatus: "pending",
    });

    const populated = await ProviderService.findById(created._id)
      .populate("service", "name slug variants pricingType basePrice currency variantPrices estimatedDuration isActive")
      .populate("category", "name slug isActive")
      .lean();

    return res.status(201).json({
      success: true,
      message: "Service offering submitted for admin approval.",
      data: populated,
    });
  } catch (err) {
    if (storedImage) {
      await removeStoredCatalogueImage(storedImage).catch(() => {});
    }
    if (err?.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "You have already created an offering for this service.",
      });
    }
    console.error("[createProviderOffering]", err?.code || err?.name, err?.message);
    return res.status(500).json({
      success: false,
      message: "Unable to create service offering.",
    });
  }
};

export const updateProviderOffering = async (req, res) => {
  if (!OBJECT_ID_REGEX.test(req.params.id ?? "")) {
    return res.status(400).json({ success: false, message: "Invalid offering ID." });
  }
  if (hasForbiddenPriceOrModerationField(req.body)) {
    return res.status(403).json({
      success: false,
      message: "Pricing and approval fields are admin-controlled and cannot be modified by providers.",
    });
  }

  let newStoredImage = "";
  try {
    const provider = await Provider.findOne({ user: req.user._id }).select("_id").lean();
    if (!provider) {
      return res.status(404).json({ success: false, message: "Provider profile not found." });
    }

    const existing = await ProviderService.findOne({
      _id: req.params.id,
      provider: provider._id,
    });
    if (!existing) {
      return res.status(404).json({ success: false, message: "Service offering not found." });
    }

    const serviceDoc = await Service.findById(existing.service).lean();
    const description =
      req.body?.description !== undefined
        ? String(req.body.description).trim()
        : existing.description;

    if (description.length > 1000) {
      return res.status(400).json({
        success: false,
        message: "Description must be 1000 characters or fewer.",
      });
    }

    const selectedVariants =
      req.body?.selectedVariants !== undefined
        ? parseSelectedVariants(req.body.selectedVariants, serviceDoc?.variants || [])
        : existing.selectedVariants;

    const removeImage = String(req.body?.removeImage ?? "").toLowerCase() === "true";
    const oldImage = existing.image;
    let nextImage = existing.image;

    if (req.file && req.validatedCatalogueImage) {
      newStoredImage = await storeCatalogueImage({
        buffer: req.file.buffer,
        detectedType: req.validatedCatalogueImage.detectedType,
      });
      nextImage = newStoredImage;
    } else if (removeImage) {
      nextImage = "";
    }

    existing.description = description;
    existing.selectedVariants = selectedVariants;
    existing.image = nextImage;

    // Resubmitting a rejected offering moves it back to pending review
    if (existing.approvalStatus === "rejected") {
      existing.approvalStatus = "pending";
      existing.rejectionReason = "";
      existing.reviewedBy = null;
      existing.reviewedAt = null;
    }

    await existing.save();

    if (oldImage && (newStoredImage || removeImage) && oldImage !== nextImage) {
      await removeStoredCatalogueImage(oldImage).catch(() => {});
    }

    const populated = await ProviderService.findById(existing._id)
      .populate("service", "name slug variants pricingType basePrice currency variantPrices estimatedDuration isActive")
      .populate("category", "name slug isActive")
      .lean();

    return res.status(200).json({
      success: true,
      message: "Service offering updated successfully.",
      data: populated,
    });
  } catch {
    if (newStoredImage) {
      await removeStoredCatalogueImage(newStoredImage).catch(() => {});
    }
    return res.status(500).json({
      success: false,
      message: "Unable to update service offering.",
    });
  }
};

export const toggleProviderOfferingStatus = async (req, res) => {
  if (!OBJECT_ID_REGEX.test(req.params.id ?? "")) {
    return res.status(400).json({ success: false, message: "Invalid offering ID." });
  }

  try {
    const provider = await Provider.findOne({ user: req.user._id }).select("_id").lean();
    if (!provider) {
      return res.status(404).json({ success: false, message: "Provider profile not found." });
    }

    const existing = await ProviderService.findOne({
      _id: req.params.id,
      provider: provider._id,
    });
    if (!existing) {
      return res.status(404).json({ success: false, message: "Service offering not found." });
    }

    const nextActive =
      typeof req.body?.isActive === "boolean" ? req.body.isActive : !existing.isActive;
    existing.isActive = nextActive;
    await existing.save();

    return res.status(200).json({
      success: true,
      message: nextActive ? "Offering activated." : "Offering deactivated.",
      data: existing,
    });
  } catch {
    return res.status(500).json({
      success: false,
      message: "Unable to update offering status.",
    });
  }
};

/* ============================================================================
 * ADMIN OFFERING MODERATION ENDPOINTS
 * ============================================================================ */

export const adminListOfferings = async (req, res) => {
  try {
    const approvalStatus = String(req.query?.approvalStatus ?? "").trim().toLowerCase();
    const serviceId = String(req.query?.service ?? "").trim();
    const providerId = String(req.query?.provider ?? "").trim();
    const rawPage = Number(req.query?.page ?? 1);
    const rawLimit = Number(req.query?.limit ?? 12);
    const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;
    const limit =
      Number.isFinite(rawLimit) && rawLimit >= 1
        ? Math.min(Math.floor(rawLimit), 100)
        : 12;

    const filter = {};
    if (OFFERING_APPROVAL_STATUSES.includes(approvalStatus)) {
      filter.approvalStatus = approvalStatus;
    }
    if (OBJECT_ID_REGEX.test(serviceId)) {
      filter.service = serviceId;
    }
    if (OBJECT_ID_REGEX.test(providerId)) {
      filter.provider = providerId;
    }

    const [items, filteredTotal, total, pending, approved, rejected, suspended] =
      await Promise.all([
        ProviderService.find(filter)
          .populate({
            path: "provider",
            select: "businessName verificationStatus availabilityStatus user",
            populate: { path: "user", select: "fullName email phone accountStatus" },
          })
          .populate("service", "name slug pricingType basePrice currency estimatedDuration")
          .populate("category", "name slug")
          .sort({ createdAt: -1 })
          .skip((page - 1) * limit)
          .limit(limit)
          .lean(),
        ProviderService.countDocuments(filter),
        ProviderService.countDocuments({}),
        ProviderService.countDocuments({ approvalStatus: "pending" }),
        ProviderService.countDocuments({ approvalStatus: "approved" }),
        ProviderService.countDocuments({ approvalStatus: "rejected" }),
        ProviderService.countDocuments({ approvalStatus: "suspended" }),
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
        summary: { total, pending, approved, rejected, suspended },
      },
    });
  } catch {
    return res.status(500).json({
      success: false,
      message: "Unable to load provider service offerings.",
    });
  }
};

export const adminReviewOffering = async (req, res) => {
  if (!OBJECT_ID_REGEX.test(req.params.id ?? "")) {
    return res.status(400).json({ success: false, message: "Invalid offering ID." });
  }

  const approvalStatus = String(req.body?.approvalStatus ?? "").trim().toLowerCase();
  const rejectionReason = String(req.body?.rejectionReason ?? "").trim();

  if (!OFFERING_APPROVAL_STATUSES.includes(approvalStatus)) {
    return res.status(400).json({
      success: false,
      message: "Invalid approval status.",
    });
  }

  if (
    ["rejected", "suspended"].includes(approvalStatus) &&
    rejectionReason.length < 3
  ) {
    return res.status(400).json({
      success: false,
      message: "Provide a reason (at least 3 characters) when rejecting or suspending an offering.",
    });
  }

  try {
    const updated = await ProviderService.findByIdAndUpdate(
      req.params.id,
      {
        $set: {
          approvalStatus,
          rejectionReason: ["rejected", "suspended"].includes(approvalStatus)
            ? rejectionReason.slice(0, 1000)
            : "",
          reviewedBy: req.user?._id || null,
          reviewedAt: new Date(),
        },
      },
      { new: true, runValidators: true }
    )
      .populate({
        path: "provider",
        select: "businessName verificationStatus user",
        populate: { path: "user", select: "fullName email" },
      })
      .populate("service", "name slug")
      .populate("category", "name slug")
      .lean();

    if (!updated) {
      return res.status(404).json({ success: false, message: "Service offering not found." });
    }

    return res.status(200).json({
      success: true,
      message: `Offering marked as ${approvalStatus}.`,
      data: updated,
    });
  } catch {
    return res.status(500).json({
      success: false,
      message: "Unable to review service offering.",
    });
  }
};
