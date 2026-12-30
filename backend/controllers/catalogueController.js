import path from "node:path";
import mongoose from "mongoose";
import ServiceCategory from "../models/serviceCategory.js";
import Service from "../models/service.js";
import ProviderService from "../models/providerService.js";
import CuratedProvider from "../models/curatedProvider.js";
import {
  CATALOGUE_IMAGE_FILENAME_REGEX,
  getCatalogueImageDir,
  getStoredCatalogueImageFromMongo,
  removeStoredCatalogueImage,
  storeCatalogueImage,
} from "../utils/catalogueImageStorage.js";
import { ensureCatalogueSeeded } from "../utils/seedCatalogue.js";

const OBJECT_ID_REGEX = /^[0-9a-fA-F]{24}$/;
const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const EXCLUDED_SERVICE_REGEX =
  /\b(paint|painting|repaint|repainting|painter|carpenter|carpentry|wall[- ]?putty|wall[- ]?crack|waterproof|waterproofing|dampness)\b/i;

const escapeRegex = (str = "") => str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export function toCatalogueSlug(value = "") {
  return String(value)
    .toLowerCase()
    .trim()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function hasExcludedKeyword(name = "") {
  return EXCLUDED_SERVICE_REGEX.test(String(name));
}

function parseBooleanFlag(value, defaultValue = true) {
  if (typeof value === "boolean") return value;
  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    if (normalized === "true" || normalized === "1") return true;
    if (normalized === "false" || normalized === "0") return false;
  }
  return defaultValue;
}

function parseDisplayOrder(value, defaultValue = 0) {
  if (value === undefined || value === null || value === "") return defaultValue;
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) return null;
  return Math.floor(num);
}

function parseVariants(raw) {
  let list = [];
  if (Array.isArray(raw)) {
    list = raw;
  } else if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith("[")) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) {
          list = parsed;
        }
      } catch {
        list = trimmed.split(",");
      }
    } else {
      list = trimmed.split(",");
    }
  }

  const seen = new Set();
  const result = [];
  for (const item of list) {
    const cleaned = String(item ?? "").trim().slice(0, 60);
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(cleaned);
    if (result.length >= 12) break;
  }
  return result;
}

function parsePriceValue(raw) {
  if (raw === undefined || raw === null || raw === "") return null;
  const num = Number(raw);
  if (!Number.isFinite(num) || num < 0) return NaN;
  return Math.round(num * 100) / 100;
}

function parseVariantPrices(raw) {
  let list = [];
  if (Array.isArray(raw)) {
    list = raw;
  } else if (typeof raw === "string" && raw.trim()) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) list = parsed;
    } catch {
      return [];
    }
  }
  const seen = new Set();
  const result = [];
  for (const item of list) {
    const variantName = String(item?.variantName ?? "").trim().slice(0, 60);
    const price = parsePriceValue(item?.price);
    if (!variantName || price === null || Number.isNaN(price)) continue;
    const key = variantName.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push({ variantName, price });
    if (result.length >= 12) break;
  }
  return result;
}

async function getCatalogueSummaryCounts() {
  const [totalCategories, activeCategories, totalServices, activeServices] =
    await Promise.all([
      ServiceCategory.countDocuments({}),
      ServiceCategory.countDocuments({ isActive: true }),
      Service.countDocuments({}),
      Service.countDocuments({ isActive: true }),
    ]);

  return {
    totalCategories,
    activeCategories,
    totalServices,
    activeServices,
  };
}

async function countCategoryDependencies(categoryDoc) {
  const [servicesCount, curatedProvidersCount] = await Promise.all([
    Service.countDocuments({ category: categoryDoc._id }),
    CuratedProvider.countDocuments({ category: categoryDoc.name }),
  ]);

  let bookingsCount = 0;
  const collections = await mongoose.connection.db
    .listCollections({ name: "bookings" })
    .toArray();
  if (collections.length > 0) {
    bookingsCount = await mongoose.connection.db
      .collection("bookings")
      .countDocuments({
        $or: [
          { categoryId: categoryDoc._id },
          { category: categoryDoc.name },
        ],
      });
  }

  return {
    servicesCount,
    curatedProvidersCount,
    bookingsCount,
    total: servicesCount + curatedProvidersCount + bookingsCount,
  };
}

async function countServiceDependencies(serviceDoc) {
  const curatedProvidersCount = await CuratedProvider.countDocuments({
    services: serviceDoc.name,
  });

  let bookingsCount = 0;
  const collections = await mongoose.connection.db
    .listCollections({ name: "bookings" })
    .toArray();
  if (collections.length > 0) {
    bookingsCount = await mongoose.connection.db
      .collection("bookings")
      .countDocuments({
        $or: [
          { serviceId: serviceDoc._id },
          { service: serviceDoc.name },
          { serviceSlug: serviceDoc.slug },
        ],
      });
  }

  return {
    curatedProvidersCount,
    bookingsCount,
    total: curatedProvidersCount + bookingsCount,
  };
}

/* ============================================================================
 * PUBLIC CATALOGUE ENDPOINTS
 * ============================================================================ */

export const publicListCategories = async (req, res) => {
  try {
    await ensureCatalogueSeeded();
    const categories = await ServiceCategory.find({ isActive: true })
      .select("name slug description image displayOrder isActive")
      .sort({ displayOrder: 1, name: 1 })
      .lean();

    return res.status(200).json({
      success: true,
      data: categories,
    });
  } catch {
    return res.status(500).json({
      success: false,
      message: "Unable to load service categories.",
    });
  }
};

export const publicListServices = async (req, res) => {
  try {
    await ensureCatalogueSeeded();

    const activeCategories = await ServiceCategory.find({ isActive: true })
      .select("_id name slug description image displayOrder")
      .sort({ displayOrder: 1, name: 1 })
      .lean();

    const activeCategoryIds = activeCategories.map((c) => c._id);
    const filter = {
      isActive: true,
      category: { $in: activeCategoryIds },
    };

    const categoryQuery = String(req.query?.category ?? "").trim();
    if (categoryQuery && categoryQuery.toLowerCase() !== "all") {
      const matchedCat = activeCategories.find(
        (c) =>
          String(c._id) === categoryQuery ||
          c.slug === categoryQuery.toLowerCase() ||
          c.name.toLowerCase() === categoryQuery.toLowerCase()
      );
      if (!matchedCat) {
        return res.status(200).json({
          success: true,
          data: {
            categories: activeCategories,
            services: [],
          },
        });
      }
      filter.category = matchedCat._id;
    }

    const search = String(req.query?.search ?? "").trim();
    if (search) {
      const rx = new RegExp(escapeRegex(search), "i");
      filter.$or = [
        { name: rx },
        { shortDescription: rx },
        { fullDescription: rx },
      ];
    }

    const minPrice = parsePriceValue(req.query?.minPrice);
    const maxPrice = parsePriceValue(req.query?.maxPrice);
    if (minPrice !== null && !Number.isNaN(minPrice)) {
      filter.basePrice = { ...(filter.basePrice || {}), $gte: minPrice };
    }
    if (maxPrice !== null && !Number.isNaN(maxPrice)) {
      filter.basePrice = { ...(filter.basePrice || {}), $lte: maxPrice };
    }

    const sortKey = String(req.query?.sort ?? "order").trim().toLowerCase();
    const sortSpec =
      sortKey === "price_asc"
        ? { basePrice: 1, displayOrder: 1, name: 1 }
        : sortKey === "price_desc"
          ? { basePrice: -1, displayOrder: 1, name: 1 }
          : sortKey === "popular"
            ? { isPopular: -1, displayOrder: 1, name: 1 }
            : { displayOrder: 1, name: 1 };

    const [services, approvedOfferings] = await Promise.all([
      Service.find(filter)
        .populate("category", "name slug description image displayOrder isActive")
        .sort(sortSpec)
        .lean(),
      ProviderService.find({
        approvalStatus: "approved",
        isActive: true,
      })
        .populate({
          path: "provider",
          select: "verificationStatus availabilityStatus user",
          populate: { path: "user", select: "accountStatus" },
        })
        .select("service provider")
        .lean(),
    ]);

    const availableServiceIds = new Set(
      approvedOfferings
        .filter(
          (off) =>
            off.provider &&
            off.provider.verificationStatus === "approved" &&
            off.provider.availabilityStatus === "available" &&
            off.provider.user &&
            off.provider.user.accountStatus === "active"
        )
        .map((off) => String(off.service))
    );

    const availableOnly = String(req.query?.availableOnly ?? "").toLowerCase() === "true";

    const allowedServices = services
      .filter((svc) => !hasExcludedKeyword(svc.name))
      .map((svc) => ({
        ...svc,
        hasAvailableProvider: availableServiceIds.has(String(svc._id)),
      }))
      .filter((svc) => (!availableOnly ? true : svc.hasAvailableProvider));

    return res.status(200).json({
      success: true,
      data: {
        categories: activeCategories,
        services: allowedServices,
      },
    });
  } catch {
    return res.status(500).json({
      success: false,
      message: "Unable to load services catalogue.",
    });
  }
};

export const publicGetServiceBySlug = async (req, res) => {
  try {
    await ensureCatalogueSeeded();
    const slug = String(req.params.slug ?? "").trim().toLowerCase();
    if (!SLUG_REGEX.test(slug)) {
      return res.status(404).json({
        success: false,
        message: "Service not found.",
      });
    }

    const service = await Service.findOne({ slug, isActive: true })
      .populate("category", "name slug description image displayOrder isActive")
      .lean();

    if (!service || !service.category || !service.category.isActive || hasExcludedKeyword(service.name)) {
      return res.status(404).json({
        success: false,
        message: "Service not found or currently unavailable.",
      });
    }

    const activeCategories = await ServiceCategory.find({ isActive: true })
      .select("_id")
      .lean();
    const activeCatIds = activeCategories.map((c) => c._id);

    const sameCategory = await Service.find({
      _id: { $ne: service._id },
      category: service.category._id,
      isActive: true,
    })
      .populate("category", "name slug")
      .sort({ displayOrder: 1, name: 1 })
      .limit(6)
      .lean();

    let related = sameCategory;
    if (related.length < 6) {
      const otherServices = await Service.find({
        _id: { $ne: service._id, $nin: related.map((s) => s._id) },
        category: { $in: activeCatIds },
        isActive: true,
      })
        .populate("category", "name slug")
        .sort({ displayOrder: 1, name: 1 })
        .limit(6 - related.length)
        .lean();
      related = [...related, ...otherServices];
    }

    const rawOfferings = await ProviderService.find({
      service: service._id,
      approvalStatus: "approved",
      isActive: true,
    })
      .populate({
        path: "provider",
        select: "businessName experienceYears serviceAreas availabilityStatus verificationStatus user",
        populate: { path: "user", select: "fullName accountStatus" },
      })
      .sort({ createdAt: -1 })
      .lean();

    const offerings = rawOfferings.filter(
      (item) =>
        item.provider &&
        item.provider.verificationStatus === "approved" &&
        item.provider.user &&
        item.provider.user.accountStatus === "active"
    );

    return res.status(200).json({
      success: true,
      data: {
        service,
        relatedServices: related,
        offerings,
      },
    });
  } catch {
    return res.status(500).json({
      success: false,
      message: "Unable to fetch service details.",
    });
  }
};

/* ============================================================================
 * ADMIN CATALOGUE SUMMARY
 * ============================================================================ */

export const adminGetCatalogueSummary = async (req, res) => {
  try {
    await ensureCatalogueSeeded();
    const summary = await getCatalogueSummaryCounts();
    return res.status(200).json({
      success: true,
      data: summary,
    });
  } catch {
    return res.status(500).json({
      success: false,
      message: "Unable to load catalogue summary.",
    });
  }
};

/* ============================================================================
 * ADMIN CATEGORY MANAGEMENT
 * ============================================================================ */

export const adminListCategories = async (req, res) => {
  try {
    await ensureCatalogueSeeded();
    const search = String(req.query?.search ?? "").trim();
    const status = String(req.query?.status ?? "").trim().toLowerCase();

    const filter = {};
    if (status === "active") filter.isActive = true;
    if (status === "inactive") filter.isActive = false;
    if (search) {
      const rx = new RegExp(escapeRegex(search), "i");
      filter.$or = [{ name: rx }, { slug: rx }, { description: rx }];
    }

    const [categories, serviceCounts, summary] = await Promise.all([
      ServiceCategory.find(filter)
        .sort({ displayOrder: 1, name: 1 })
        .lean(),
      Service.aggregate([
        {
          $group: {
            _id: "$category",
            totalServices: { $sum: 1 },
            activeServices: {
              $sum: { $cond: [{ $eq: ["$isActive", true] }, 1, 0] },
            },
          },
        },
      ]),
      getCatalogueSummaryCounts(),
    ]);

    const countMap = new Map(
      serviceCounts.map((row) => [
        String(row._id),
        { totalServices: row.totalServices, activeServices: row.activeServices },
      ])
    );

    const items = categories.map((cat) => {
      const counts = countMap.get(String(cat._id)) || {
        totalServices: 0,
        activeServices: 0,
      };
      return {
        ...cat,
        ...counts,
      };
    });

    return res.status(200).json({
      success: true,
      data: {
        items,
        summary,
      },
    });
  } catch {
    return res.status(500).json({
      success: false,
      message: "Unable to load categories.",
    });
  }
};

export const adminCreateCategory = async (req, res) => {
  let storedImagePath = "";
  try {
    await ensureCatalogueSeeded();

    const name = String(req.body?.name ?? "").trim();
    const rawSlug = String(req.body?.slug ?? "").trim();
    const slug = rawSlug ? toCatalogueSlug(rawSlug) : toCatalogueSlug(name);
    const description = String(req.body?.description ?? "").trim();
    const displayOrder = parseDisplayOrder(req.body?.displayOrder, 0);
    const isActive = parseBooleanFlag(req.body?.isActive, true);

    if (name.length < 2 || name.length > 100) {
      return res.status(400).json({
        success: false,
        message: "Category name must be between 2 and 100 characters.",
      });
    }
    if (!slug || !SLUG_REGEX.test(slug)) {
      return res.status(400).json({
        success: false,
        message: "Provide a valid URL-friendly category slug.",
      });
    }
    if (description.length > 500) {
      return res.status(400).json({
        success: false,
        message: "Description must be 500 characters or fewer.",
      });
    }
    if (displayOrder === null) {
      return res.status(400).json({
        success: false,
        message: "Display order must be a non-negative integer.",
      });
    }

    const duplicate = await ServiceCategory.findOne({
      $or: [
        { name: new RegExp(`^${escapeRegex(name)}$`, "i") },
        { slug },
      ],
    }).lean();

    if (duplicate) {
      const isNameDup = duplicate.name.toLowerCase() === name.toLowerCase();
      return res.status(409).json({
        success: false,
        message: isNameDup
          ? "A category with this name already exists."
          : "A category with this slug already exists.",
      });
    }

    if (req.file && req.validatedCatalogueImage) {
      storedImagePath = await storeCatalogueImage({
        buffer: req.file.buffer,
        detectedType: req.validatedCatalogueImage.detectedType,
      });
    }

    const created = await ServiceCategory.create({
      name,
      slug,
      description,
      image: storedImagePath,
      displayOrder,
      isActive,
      createdBy: req.user?._id || null,
      updatedBy: req.user?._id || null,
    });

    return res.status(201).json({
      success: true,
      message: "Category created successfully.",
      data: created,
    });
  } catch (err) {
    if (storedImagePath) {
      await removeStoredCatalogueImage(storedImagePath).catch(() => {});
    }
    if (err?.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Category name or slug already exists.",
      });
    }
    return res.status(500).json({
      success: false,
      message: "Unable to create category.",
    });
  }
};

export const adminUpdateCategory = async (req, res) => {
  if (!OBJECT_ID_REGEX.test(req.params.id ?? "")) {
    return res.status(400).json({ success: false, message: "Invalid category ID." });
  }

  let newStoredImage = "";
  try {
    await ensureCatalogueSeeded();
    const existing = await ServiceCategory.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ success: false, message: "Category not found." });
    }

    const name = String(req.body?.name ?? existing.name).trim();
    const rawSlug =
      req.body?.slug !== undefined ? String(req.body.slug).trim() : existing.slug;
    const slug = rawSlug ? toCatalogueSlug(rawSlug) : toCatalogueSlug(name);
    const description =
      req.body?.description !== undefined
        ? String(req.body.description).trim()
        : existing.description;
    const displayOrder =
      req.body?.displayOrder !== undefined
        ? parseDisplayOrder(req.body.displayOrder, existing.displayOrder)
        : existing.displayOrder;
    const isActive =
      req.body?.isActive !== undefined
        ? parseBooleanFlag(req.body.isActive, existing.isActive)
        : existing.isActive;
    const removeImage = parseBooleanFlag(req.body?.removeImage, false);

    if (name.length < 2 || name.length > 100) {
      return res.status(400).json({
        success: false,
        message: "Category name must be between 2 and 100 characters.",
      });
    }
    if (!slug || !SLUG_REGEX.test(slug)) {
      return res.status(400).json({
        success: false,
        message: "Provide a valid URL-friendly category slug.",
      });
    }
    if (description.length > 500) {
      return res.status(400).json({
        success: false,
        message: "Description must be 500 characters or fewer.",
      });
    }
    if (displayOrder === null) {
      return res.status(400).json({
        success: false,
        message: "Display order must be a non-negative integer.",
      });
    }

    const duplicate = await ServiceCategory.findOne({
      _id: { $ne: existing._id },
      $or: [
        { name: new RegExp(`^${escapeRegex(name)}$`, "i") },
        { slug },
      ],
    }).lean();

    if (duplicate) {
      const isNameDup = duplicate.name.toLowerCase() === name.toLowerCase();
      return res.status(409).json({
        success: false,
        message: isNameDup
          ? "Another category with this name already exists."
          : "Another category with this slug already exists.",
      });
    }

    const oldImage = existing.image;
    const oldName = existing.name;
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

    existing.name = name;
    existing.slug = slug;
    existing.description = description;
    existing.displayOrder = displayOrder;
    existing.isActive = isActive;
    existing.image = nextImage;
    existing.updatedBy = req.user?._id || null;

    await existing.save();

    if (oldName !== name) {
      await CuratedProvider.updateMany(
        { category: oldName },
        { $set: { category: name } }
      ).catch(() => {});
    }

    if (oldImage && (newStoredImage || removeImage) && oldImage !== nextImage) {
      await removeStoredCatalogueImage(oldImage).catch(() => {});
    }

    return res.status(200).json({
      success: true,
      message: "Category updated successfully.",
      data: existing,
    });
  } catch (err) {
    if (newStoredImage) {
      await removeStoredCatalogueImage(newStoredImage).catch(() => {});
    }
    if (err?.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Another category with this name or slug already exists.",
      });
    }
    return res.status(500).json({
      success: false,
      message: "Unable to update category.",
    });
  }
};

export const adminToggleCategoryStatus = async (req, res) => {
  if (!OBJECT_ID_REGEX.test(req.params.id ?? "")) {
    return res.status(400).json({ success: false, message: "Invalid category ID." });
  }

  try {
    const existing = await ServiceCategory.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ success: false, message: "Category not found." });
    }

    const nextActive =
      req.body?.isActive !== undefined
        ? parseBooleanFlag(req.body.isActive, existing.isActive)
        : !existing.isActive;

    existing.isActive = nextActive;
    existing.updatedBy = req.user?._id || null;
    await existing.save();

    return res.status(200).json({
      success: true,
      message: nextActive
        ? `Category "${existing.name}" activated.`
        : `Category "${existing.name}" deactivated.`,
      data: existing,
    });
  } catch {
    return res.status(500).json({
      success: false,
      message: "Unable to update category status.",
    });
  }
};

export const adminDeleteCategory = async (req, res) => {
  if (!OBJECT_ID_REGEX.test(req.params.id ?? "")) {
    return res.status(400).json({ success: false, message: "Invalid category ID." });
  }

  try {
    const existing = await ServiceCategory.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ success: false, message: "Category not found." });
    }

    const deps = await countCategoryDependencies(existing);
    if (deps.total > 0) {
      return res.status(409).json({
        success: false,
        message: `Cannot permanently delete "${existing.name}" because it is referenced by ${deps.servicesCount} service(s) and ${deps.curatedProvidersCount + deps.bookingsCount} provider/booking record(s). Deactivate it instead.`,
        dependencies: deps,
      });
    }

    const oldImage = existing.image;
    await ServiceCategory.deleteOne({ _id: existing._id });
    if (oldImage) {
      await removeStoredCatalogueImage(oldImage).catch(() => {});
    }

    return res.status(200).json({
      success: true,
      message: `Category "${existing.name}" permanently deleted.`,
    });
  } catch {
    return res.status(500).json({
      success: false,
      message: "Unable to delete category.",
    });
  }
};

/* ============================================================================
 * ADMIN SERVICE MANAGEMENT
 * ============================================================================ */

export const adminListServices = async (req, res) => {
  try {
    await ensureCatalogueSeeded();
    const search = String(req.query?.search ?? "").trim();
    const categoryId = String(req.query?.category ?? "").trim();
    const status = String(req.query?.status ?? "").trim().toLowerCase();

    const filter = {};
    if (status === "active") filter.isActive = true;
    if (status === "inactive") filter.isActive = false;
    if (categoryId && OBJECT_ID_REGEX.test(categoryId)) {
      filter.category = categoryId;
    }
    if (search) {
      const rx = new RegExp(escapeRegex(search), "i");
      filter.$or = [
        { name: rx },
        { slug: rx },
        { shortDescription: rx },
        { fullDescription: rx },
      ];
    }

    const [services, summary] = await Promise.all([
      Service.find(filter)
        .populate("category", "name slug isActive")
        .sort({ displayOrder: 1, name: 1 })
        .lean(),
      getCatalogueSummaryCounts(),
    ]);

    return res.status(200).json({
      success: true,
      data: {
        items: services,
        summary,
      },
    });
  } catch {
    return res.status(500).json({
      success: false,
      message: "Unable to load services.",
    });
  }
};

export const adminCreateService = async (req, res) => {
  let storedImagePath = "";
  try {
    await ensureCatalogueSeeded();

    const name = String(req.body?.name ?? "").trim();
    const rawSlug = String(req.body?.slug ?? "").trim();
    const slug = rawSlug ? toCatalogueSlug(rawSlug) : toCatalogueSlug(name);
    const categoryId = String(req.body?.category ?? "").trim();
    const shortDescription = String(req.body?.shortDescription ?? "").trim();
    const fullDescription = String(req.body?.fullDescription ?? "").trim();
    const displayOrder = parseDisplayOrder(req.body?.displayOrder, 0);
    const isActive = parseBooleanFlag(req.body?.isActive, true);
    const isPopular = parseBooleanFlag(req.body?.isPopular, false);
    const variants = parseVariants(req.body?.variants);

    if (name.length < 2 || name.length > 120) {
      return res.status(400).json({
        success: false,
        message: "Service name must be between 2 and 120 characters.",
      });
    }
    if (hasExcludedKeyword(name)) {
      return res.status(400).json({
        success: false,
        message: "Painting, Carpentry, and Wall-Crack Repair are excluded from the HireHaat catalogue.",
      });
    }
    if (!slug || !SLUG_REGEX.test(slug)) {
      return res.status(400).json({
        success: false,
        message: "Provide a valid URL-friendly service slug.",
      });
    }
    if (!OBJECT_ID_REGEX.test(categoryId)) {
      return res.status(400).json({
        success: false,
        message: "Please select a valid category.",
      });
    }

    const categoryDoc = await ServiceCategory.findById(categoryId).lean();
    if (!categoryDoc) {
      return res.status(404).json({
        success: false,
        message: "Selected category does not exist.",
      });
    }
    if (!categoryDoc.isActive) {
      return res.status(400).json({
        success: false,
        message: "Cannot assign a service to an inactive category.",
      });
    }
    if (shortDescription.length > 300) {
      return res.status(400).json({
        success: false,
        message: "Short description must be 300 characters or fewer.",
      });
    }
    if (fullDescription.length > 2500) {
      return res.status(400).json({
        success: false,
        message: "Full description must be 2500 characters or fewer.",
      });
    }
    if (displayOrder === null) {
      return res.status(400).json({
        success: false,
        message: "Display order must be a non-negative integer.",
      });
    }

    const duplicate = await Service.findOne({
      $or: [
        { name: new RegExp(`^${escapeRegex(name)}$`, "i") },
        { slug },
      ],
    }).lean();

    if (duplicate) {
      const isNameDup = duplicate.name.toLowerCase() === name.toLowerCase();
      return res.status(409).json({
        success: false,
        message: isNameDup
          ? "A service with this name already exists."
          : "A service with this slug already exists.",
      });
    }

    if (req.file && req.validatedCatalogueImage) {
      storedImagePath = await storeCatalogueImage({
        buffer: req.file.buffer,
        detectedType: req.validatedCatalogueImage.detectedType,
      });
    }

    const pricingType =
      req.body?.pricingType === "quotation" ? "quotation" : "fixed";
    const basePrice = parsePriceValue(req.body?.basePrice);
    if (Number.isNaN(basePrice)) {
      return res.status(400).json({
        success: false,
        message: "Base price must be a non-negative number.",
      });
    }
    const variantPrices = parseVariantPrices(req.body?.variantPrices);
    const estimatedDuration = String(req.body?.estimatedDuration ?? "")
      .trim()
      .slice(0, 60);

    const created = await Service.create({
      name,
      slug,
      category: categoryDoc._id,
      shortDescription,
      fullDescription,
      image: storedImagePath,
      variants,
      pricingType,
      basePrice,
      currency: "INR",
      variantPrices,
      estimatedDuration,
      displayOrder,
      isActive,
      isPopular,
      createdBy: req.user?._id || null,
      updatedBy: req.user?._id || null,
    });

    const populated = await Service.findById(created._id)
      .populate("category", "name slug isActive")
      .lean();

    return res.status(201).json({
      success: true,
      message: "Service created successfully.",
      data: populated,
    });
  } catch (err) {
    if (storedImagePath) {
      await removeStoredCatalogueImage(storedImagePath).catch(() => {});
    }
    if (err?.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Service name or slug already exists.",
      });
    }
    return res.status(500).json({
      success: false,
      message: "Unable to create service.",
    });
  }
};

export const adminUpdateService = async (req, res) => {
  if (!OBJECT_ID_REGEX.test(req.params.id ?? "")) {
    return res.status(400).json({ success: false, message: "Invalid service ID." });
  }

  let newStoredImage = "";
  try {
    await ensureCatalogueSeeded();
    const existing = await Service.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ success: false, message: "Service not found." });
    }

    const name = String(req.body?.name ?? existing.name).trim();
    const rawSlug =
      req.body?.slug !== undefined ? String(req.body.slug).trim() : existing.slug;
    const slug = rawSlug ? toCatalogueSlug(rawSlug) : toCatalogueSlug(name);
    const categoryId =
      req.body?.category !== undefined
        ? String(req.body.category).trim()
        : String(existing.category);
    const shortDescription =
      req.body?.shortDescription !== undefined
        ? String(req.body.shortDescription).trim()
        : existing.shortDescription;
    const fullDescription =
      req.body?.fullDescription !== undefined
        ? String(req.body.fullDescription).trim()
        : existing.fullDescription;
    const displayOrder =
      req.body?.displayOrder !== undefined
        ? parseDisplayOrder(req.body.displayOrder, existing.displayOrder)
        : existing.displayOrder;
    const isActive =
      req.body?.isActive !== undefined
        ? parseBooleanFlag(req.body.isActive, existing.isActive)
        : existing.isActive;
    const isPopular =
      req.body?.isPopular !== undefined
        ? parseBooleanFlag(req.body.isPopular, existing.isPopular)
        : existing.isPopular;
    const variants =
      req.body?.variants !== undefined
        ? parseVariants(req.body.variants)
        : existing.variants;
    const removeImage = parseBooleanFlag(req.body?.removeImage, false);

    if (name.length < 2 || name.length > 120) {
      return res.status(400).json({
        success: false,
        message: "Service name must be between 2 and 120 characters.",
      });
    }
    if (hasExcludedKeyword(name)) {
      return res.status(400).json({
        success: false,
        message: "Painting, Carpentry, and Wall-Crack Repair are excluded from the HireHaat catalogue.",
      });
    }
    if (!slug || !SLUG_REGEX.test(slug)) {
      return res.status(400).json({
        success: false,
        message: "Provide a valid URL-friendly service slug.",
      });
    }
    if (!OBJECT_ID_REGEX.test(categoryId)) {
      return res.status(400).json({
        success: false,
        message: "Please select a valid category.",
      });
    }

    const categoryDoc = await ServiceCategory.findById(categoryId).lean();
    if (!categoryDoc) {
      return res.status(404).json({
        success: false,
        message: "Selected category does not exist.",
      });
    }
    if (!categoryDoc.isActive) {
      return res.status(400).json({
        success: false,
        message: "Cannot assign a service to an inactive category.",
      });
    }
    if (shortDescription.length > 300) {
      return res.status(400).json({
        success: false,
        message: "Short description must be 300 characters or fewer.",
      });
    }
    if (fullDescription.length > 2500) {
      return res.status(400).json({
        success: false,
        message: "Full description must be 2500 characters or fewer.",
      });
    }
    if (displayOrder === null) {
      return res.status(400).json({
        success: false,
        message: "Display order must be a non-negative integer.",
      });
    }

    const duplicate = await Service.findOne({
      _id: { $ne: existing._id },
      $or: [
        { name: new RegExp(`^${escapeRegex(name)}$`, "i") },
        { slug },
      ],
    }).lean();

    if (duplicate) {
      const isNameDup = duplicate.name.toLowerCase() === name.toLowerCase();
      return res.status(409).json({
        success: false,
        message: isNameDup
          ? "Another service with this name already exists."
          : "Another service with this slug already exists.",
      });
    }

    const oldImage = existing.image;
    const oldName = existing.name;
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

    existing.name = name;
    existing.slug = slug;
    existing.category = categoryDoc._id;
    existing.shortDescription = shortDescription;
    existing.fullDescription = fullDescription;
    existing.variants = variants;
    existing.displayOrder = displayOrder;
    existing.isActive = isActive;
    if (req.body?.pricingType !== undefined) {
      existing.pricingType =
        req.body.pricingType === "quotation" ? "quotation" : "fixed";
    }
    if (req.body?.basePrice !== undefined) {
      const parsedBase = parsePriceValue(req.body.basePrice);
      if (Number.isNaN(parsedBase)) {
        return res.status(400).json({
          success: false,
          message: "Base price must be a non-negative number.",
        });
      }
      existing.basePrice = parsedBase;
    }
    if (req.body?.variantPrices !== undefined) {
      existing.variantPrices = parseVariantPrices(req.body.variantPrices);
    }
    if (req.body?.estimatedDuration !== undefined) {
      existing.estimatedDuration = String(req.body.estimatedDuration ?? "")
        .trim()
        .slice(0, 60);
    }

    existing.isPopular = isPopular;
    existing.image = nextImage;
    existing.updatedBy = req.user?._id || null;

    await existing.save();

    if (oldName !== name) {
      await CuratedProvider.updateMany(
        { services: oldName },
        { $set: { "services.$[elem]": name } },
        { arrayFilters: [{ elem: oldName }] }
      ).catch(() => {});
    }

    if (oldImage && (newStoredImage || removeImage) && oldImage !== nextImage) {
      await removeStoredCatalogueImage(oldImage).catch(() => {});
    }

    const populated = await Service.findById(existing._id)
      .populate("category", "name slug isActive")
      .lean();

    return res.status(200).json({
      success: true,
      message: "Service updated successfully.",
      data: populated,
    });
  } catch (err) {
    if (newStoredImage) {
      await removeStoredCatalogueImage(newStoredImage).catch(() => {});
    }
    if (err?.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Another service with this name or slug already exists.",
      });
    }
    return res.status(500).json({
      success: false,
      message: "Unable to update service.",
    });
  }
};

export const adminToggleServiceStatus = async (req, res) => {
  if (!OBJECT_ID_REGEX.test(req.params.id ?? "")) {
    return res.status(400).json({ success: false, message: "Invalid service ID." });
  }

  try {
    const existing = await Service.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ success: false, message: "Service not found." });
    }

    const nextActive =
      req.body?.isActive !== undefined
        ? parseBooleanFlag(req.body.isActive, existing.isActive)
        : !existing.isActive;

    existing.isActive = nextActive;
    existing.updatedBy = req.user?._id || null;
    await existing.save();

    const populated = await Service.findById(existing._id)
      .populate("category", "name slug isActive")
      .lean();

    return res.status(200).json({
      success: true,
      message: nextActive
        ? `Service "${existing.name}" activated.`
        : `Service "${existing.name}" deactivated.`,
      data: populated,
    });
  } catch {
    return res.status(500).json({
      success: false,
      message: "Unable to update service status.",
    });
  }
};

export const adminDeleteService = async (req, res) => {
  if (!OBJECT_ID_REGEX.test(req.params.id ?? "")) {
    return res.status(400).json({ success: false, message: "Invalid service ID." });
  }

  try {
    const existing = await Service.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ success: false, message: "Service not found." });
    }

    const deps = await countServiceDependencies(existing);
    if (deps.total > 0) {
      return res.status(409).json({
        success: false,
        message: `Cannot permanently delete "${existing.name}" because it is referenced by ${deps.curatedProvidersCount + deps.bookingsCount} provider/booking record(s). Deactivate it instead.`,
        dependencies: deps,
      });
    }

    const oldImage = existing.image;
    await Service.deleteOne({ _id: existing._id });
    if (oldImage) {
      await removeStoredCatalogueImage(oldImage).catch(() => {});
    }

    return res.status(200).json({
      success: true,
      message: `Service "${existing.name}" permanently deleted.`,
    });
  } catch {
    return res.status(500).json({
      success: false,
      message: "Unable to delete service.",
    });
  }
};

export const serveCatalogueImage = async (req, res) => {
  const filename = String(req.params.filename ?? "");
  if (!CATALOGUE_IMAGE_FILENAME_REGEX.test(filename)) {
    return res.status(404).json({ success: false, message: "Image not found." });
  }

  const filePath = path.resolve(getCatalogueImageDir(), filename);
  res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
  res.setHeader("Cache-Control", "public, max-age=86400");
  return res.sendFile(filePath, async (err) => {
    if (!err || res.headersSent) return;
    try {
      const stored = await getStoredCatalogueImageFromMongo(filename);
      if (stored && !res.headersSent) {
        res.setHeader("Content-Type", stored.mimeType || "application/octet-stream");
        res.status(200).send(stored.buffer);
        return;
      }
    } catch {
      // Fall through to 404 response.
    }
    if (!res.headersSent) {
      res.status(404).json({ success: false, message: "Image not found." });
    }
  });
};
