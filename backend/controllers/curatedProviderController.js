import path from "node:path";
import CuratedProvider from "../models/curatedProvider.js";
import {
  ALL_ALLOWED_CURATED_SERVICES,
  CURATED_CATEGORIES,
} from "../constants/serviceCatalogue.js";
import {
  CURATED_IMAGE_FILENAME_REGEX,
  getCuratedImageDir,
  removeStoredCuratedImage,
  storeCuratedImage,
} from "../utils/curatedImageStorage.js";

const OBJECT_ID_REGEX = /^[0-9a-fA-F]{24}$/;

function toSlugBase(text = "") {
  const cleaned = String(text)
    .toLowerCase()
    .trim()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return cleaned || "professional";
}

async function generateUniqueSlug(baseInput, excludeId = null) {
  const base = toSlugBase(baseInput);
  let candidate = base;
  let suffix = 2;

  while (true) {
    const query = excludeId
      ? { slug: candidate, _id: { $ne: excludeId } }
      : { slug: candidate };
    const exists = await CuratedProvider.exists(query);
    if (!exists) return candidate;
    candidate = `${base}-${suffix}`;
    suffix += 1;
  }
}

function parseServicesField(rawServices) {
  if (rawServices === undefined || rawServices === null || rawServices === "") {
    return [];
  }
  if (Array.isArray(rawServices)) {
    return rawServices.map((item) => String(item).trim()).filter(Boolean);
  }
  if (typeof rawServices === "string") {
    const trimmed = rawServices.trim();
    if (trimmed.startsWith("[")) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) {
          return parsed.map((item) => String(item).trim()).filter(Boolean);
        }
      } catch {
        // Fall back to comma-separated parsing
      }
    }
    return trimmed
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return null;
}

function validateCuratedPayload(body, { isUpdate = false } = {}) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: "Request body must be an object." };
  }

  const fullName =
    body.fullName !== undefined ? String(body.fullName).trim() : undefined;
  const profession =
    body.profession !== undefined ? String(body.profession).trim() : undefined;
  const category =
    body.category !== undefined ? String(body.category).trim() : undefined;
  const location =
    body.location !== undefined ? String(body.location).trim() : undefined;
  const shortDescription =
    body.shortDescription !== undefined
      ? String(body.shortDescription).trim()
      : undefined;
  const about =
    body.about !== undefined ? String(body.about).trim() : undefined;
  const visibility =
    body.visibility !== undefined ? String(body.visibility).trim() : undefined;

  if (!isUpdate || fullName !== undefined) {
    if (!fullName || fullName.length < 2 || fullName.length > 100) {
      return { error: "Full name must be between 2 and 100 characters." };
    }
  }

  if (!isUpdate || profession !== undefined) {
    if (!profession || profession.length < 2 || profession.length > 120) {
      return { error: "Profession must be between 2 and 120 characters." };
    }
  }

  if (!isUpdate || category !== undefined) {
    if (!category || !CURATED_CATEGORIES.includes(category)) {
      return { error: "Select a valid HireHaat service category." };
    }
  }

  let services;
  if (!isUpdate || body.services !== undefined) {
    services = parseServicesField(body.services);
    if (services === null) {
      return { error: "Services must be a valid list of service names." };
    }
    const invalidService = services.find(
      (svc) => !ALL_ALLOWED_CURATED_SERVICES.includes(svc)
    );
    if (invalidService) {
      return {
        error: `Unsupported service selected: ${invalidService}.`,
      };
    }
  }

  let experience;
  if (body.experience !== undefined) {
    if (body.experience === "" || body.experience === null) {
      experience = null;
    } else {
      const parsedExp = Number(body.experience);
      if (Number.isNaN(parsedExp) || parsedExp < 0 || parsedExp > 80) {
        return { error: "Experience must be a number between 0 and 80." };
      }
      experience = Math.round(parsedExp * 10) / 10;
    }
  }

  if (location !== undefined && location.length > 150) {
    return { error: "Location must be 150 characters or fewer." };
  }
  if (shortDescription !== undefined && shortDescription.length > 280) {
    return { error: "Short description must be 280 characters or fewer." };
  }
  if (about !== undefined && about.length > 2000) {
    return { error: "About introduction must be 2000 characters or fewer." };
  }

  if (
    visibility !== undefined &&
    !["published", "hidden"].includes(visibility)
  ) {
    return { error: "Visibility must be published or hidden." };
  }

  const data = {};
  if (fullName !== undefined) data.fullName = fullName;
  if (profession !== undefined) data.profession = profession;
  if (category !== undefined) data.category = category;
  if (services !== undefined) data.services = [...new Set(services)];
  if (experience !== undefined) data.experience = experience;
  if (location !== undefined) data.location = location;
  if (shortDescription !== undefined) data.shortDescription = shortDescription;
  if (about !== undefined) data.about = about;
  if (visibility !== undefined) data.visibility = visibility;

  return { data };
}

/* ==========================================================================
   ADMIN CONTROLLERS
   ========================================================================== */

export const adminListCuratedProviders = async (req, res) => {
  try {
    const { search = "", category = "", visibility = "" } = req.query ?? {};
    const filter = {};

    if (typeof search === "string" && search.trim()) {
      const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      filter.$or = [
        { fullName: { $regex: escaped, $options: "i" } },
        { profession: { $regex: escaped, $options: "i" } },
      ];
    }

    if (typeof category === "string" && CURATED_CATEGORIES.includes(category)) {
      filter.category = category;
    }

    if (
      typeof visibility === "string" &&
      ["published", "hidden"].includes(visibility)
    ) {
      filter.visibility = visibility;
    }

    const [items, total, published, hidden] = await Promise.all([
      CuratedProvider.find(filter)
        .sort({ createdAt: -1 })
        .limit(200)
        .lean(),
      CuratedProvider.countDocuments({}),
      CuratedProvider.countDocuments({ visibility: "published" }),
      CuratedProvider.countDocuments({ visibility: "hidden" }),
    ]);

    return res.status(200).json({
      success: true,
      data: {
        items,
        summary: { total, published, hidden },
      },
    });
  } catch {
    return res.status(500).json({
      success: false,
      message: "Unable to fetch curated providers.",
    });
  }
};

export const adminCreateCuratedProvider = async (req, res) => {
  const { error, data } = validateCuratedPayload(req.body, { isUpdate: false });
  if (error) {
    return res.status(400).json({ success: false, message: error });
  }

  let storedImagePath = "";
  try {
    if (req.file && req.curatedImageValidation) {
      storedImagePath = await storeCuratedImage({
        buffer: req.file.buffer,
        detectedType: req.curatedImageValidation.detectedType,
      });
    }

    const slug = await generateUniqueSlug(req.body.slug || data.fullName);

    const created = await CuratedProvider.create({
      ...data,
      slug,
      profileImage: storedImagePath,
      visibility: data.visibility || "hidden",
      createdBy: req.user._id,
    });

    return res.status(201).json({
      success: true,
      message: "Curated provider created successfully.",
      data: created,
    });
  } catch (err) {
    if (storedImagePath) {
      await removeStoredCuratedImage(storedImagePath).catch(() => {});
    }
    if (err?.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "A curated provider with this slug already exists.",
      });
    }
    return res.status(500).json({
      success: false,
      message: "Unable to create curated provider.",
    });
  }
};

export const adminGetCuratedProviderById = async (req, res) => {
  if (!OBJECT_ID_REGEX.test(req.params.id ?? "")) {
    return res
      .status(400)
      .json({ success: false, message: "Invalid curated provider ID." });
  }

  try {
    const provider = await CuratedProvider.findById(req.params.id).lean();
    if (!provider) {
      return res
        .status(404)
        .json({ success: false, message: "Curated provider not found." });
    }
    return res.status(200).json({ success: true, data: provider });
  } catch {
    return res.status(500).json({
      success: false,
      message: "Unable to fetch curated provider.",
    });
  }
};

export const adminUpdateCuratedProvider = async (req, res) => {
  if (!OBJECT_ID_REGEX.test(req.params.id ?? "")) {
    return res
      .status(400)
      .json({ success: false, message: "Invalid curated provider ID." });
  }

  const { error, data } = validateCuratedPayload(req.body, { isUpdate: true });
  if (error) {
    return res.status(400).json({ success: false, message: error });
  }

  let newStoredImage = "";
  try {
    const existing = await CuratedProvider.findById(req.params.id);
    if (!existing) {
      return res
        .status(404)
        .json({ success: false, message: "Curated provider not found." });
    }

    const oldImage = existing.profileImage;
    if (req.file && req.curatedImageValidation) {
      newStoredImage = await storeCuratedImage({
        buffer: req.file.buffer,
        detectedType: req.curatedImageValidation.detectedType,
      });
      data.profileImage = newStoredImage;
    } else if (req.body?.removeImage === "true" || req.body?.removeImage === true) {
      data.profileImage = "";
    }

    if (req.body?.slug && String(req.body.slug).trim()) {
      data.slug = await generateUniqueSlug(req.body.slug, existing._id);
    } else if (data.fullName && data.fullName !== existing.fullName && !req.body?.slug) {
      data.slug = await generateUniqueSlug(data.fullName, existing._id);
    }

    const updated = await CuratedProvider.findByIdAndUpdate(
      existing._id,
      { $set: data },
      { new: true, runValidators: true }
    );

    if (
      oldImage &&
      (newStoredImage || data.profileImage === "") &&
      oldImage !== updated.profileImage
    ) {
      await removeStoredCuratedImage(oldImage).catch(() => {});
    }

    return res.status(200).json({
      success: true,
      message: "Curated provider updated successfully.",
      data: updated,
    });
  } catch (err) {
    if (newStoredImage) {
      await removeStoredCuratedImage(newStoredImage).catch(() => {});
    }
    if (err?.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "A curated provider with this slug already exists.",
      });
    }
    return res.status(500).json({
      success: false,
      message: "Unable to update curated provider.",
    });
  }
};

export const adminUpdateCuratedVisibility = async (req, res) => {
  if (!OBJECT_ID_REGEX.test(req.params.id ?? "")) {
    return res
      .status(400)
      .json({ success: false, message: "Invalid curated provider ID." });
  }

  const { visibility } = req.body ?? {};
  if (!["published", "hidden"].includes(visibility)) {
    return res.status(400).json({
      success: false,
      message: "Visibility must be published or hidden.",
    });
  }

  try {
    const updated = await CuratedProvider.findByIdAndUpdate(
      req.params.id,
      { $set: { visibility } },
      { new: true, runValidators: true }
    );
    if (!updated) {
      return res
        .status(404)
        .json({ success: false, message: "Curated provider not found." });
    }
    return res.status(200).json({
      success: true,
      message: `Provider ${visibility === "published" ? "published" : "hidden"} successfully.`,
      data: updated,
    });
  } catch {
    return res.status(500).json({
      success: false,
      message: "Unable to update visibility.",
    });
  }
};

export const adminDeleteCuratedProvider = async (req, res) => {
  if (!OBJECT_ID_REGEX.test(req.params.id ?? "")) {
    return res
      .status(400)
      .json({ success: false, message: "Invalid curated provider ID." });
  }

  try {
    const deleted = await CuratedProvider.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res
        .status(404)
        .json({ success: false, message: "Curated provider not found." });
    }
    if (deleted.profileImage) {
      await removeStoredCuratedImage(deleted.profileImage).catch(() => {});
    }
    return res.status(200).json({
      success: true,
      message: "Curated provider deleted successfully.",
    });
  } catch {
    return res.status(500).json({
      success: false,
      message: "Unable to delete curated provider.",
    });
  }
};

/* ==========================================================================
   PUBLIC CONTROLLERS (READ-ONLY, PUBLISHED ONLY)
   ========================================================================== */

const PUBLIC_PROJECTION =
  "-_id fullName slug profileImage profession category services experience location shortDescription about";

export const publicListCuratedProviders = async (req, res) => {
  try {
    const {
      category = "",
      service = "",
      search = "",
      page = "1",
      limit = "12",
    } = req.query ?? {};

    const filter = { visibility: "published" };

    if (typeof category === "string" && CURATED_CATEGORIES.includes(category)) {
      filter.category = category;
    }

    if (
      typeof service === "string" &&
      ALL_ALLOWED_CURATED_SERVICES.includes(service)
    ) {
      filter.services = service;
    }

    if (typeof search === "string" && search.trim()) {
      const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      filter.$or = [
        { fullName: { $regex: escaped, $options: "i" } },
        { profession: { $regex: escaped, $options: "i" } },
      ];
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(24, Math.max(1, parseInt(limit, 10) || 12));
    const skip = (pageNum - 1) * limitNum;

    const [items, total] = await Promise.all([
      CuratedProvider.find(filter)
        .select(PUBLIC_PROJECTION)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),
      CuratedProvider.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      data: {
        items,
        pagination: {
          page: pageNum,
          limit: limitNum,
          total,
          totalPages: Math.max(1, Math.ceil(total / limitNum)),
        },
      },
    });
  } catch {
    return res.status(500).json({
      success: false,
      message: "Unable to fetch professionals directory.",
    });
  }
};

export const publicGetCuratedProviderBySlug = async (req, res) => {
  const slug = String(req.params.slug ?? "").trim().toLowerCase();
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    return res
      .status(400)
      .json({ success: false, message: "Invalid professional identifier." });
  }

  try {
    const provider = await CuratedProvider.findOne({
      slug,
      visibility: "published",
    })
      .select(PUBLIC_PROJECTION)
      .lean();

    if (!provider) {
      return res
        .status(404)
        .json({ success: false, message: "Professional profile not found." });
    }

    return res.status(200).json({ success: true, data: provider });
  } catch {
    return res.status(500).json({
      success: false,
      message: "Unable to fetch professional profile.",
    });
  }
};

export const serveCuratedProviderImage = async (req, res) => {
  const filename = String(req.params.filename ?? "");
  if (!CURATED_IMAGE_FILENAME_REGEX.test(filename)) {
    return res.status(404).json({ success: false, message: "Image not found." });
  }

  const filePath = path.resolve(getCuratedImageDir(), filename);
  res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
  res.setHeader("Cache-Control", "public, max-age=86400");
  return res.sendFile(filePath, (err) => {
    if (err && !res.headersSent) {
      res.status(404).json({ success: false, message: "Image not found." });
    }
  });
};
