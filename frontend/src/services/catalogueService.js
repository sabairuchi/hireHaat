import apiClient from "./apiClient";
import {
  ALL_SERVICES_CATALOGUE,
  SERVICE_CATEGORIES,
} from "../data/allServicesData";

const API_BASE =
  import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.PROD ? "/api" : "http://localhost:5000/api");
const BACKEND_ORIGIN = API_BASE.replace(/\/api\/?$/, "");

const STATIC_CATEGORY_BY_SLUG = new Map(
  SERVICE_CATEGORIES.map((cat) => [
    cat.id
      .toLowerCase()
      .replace(/&/g, "and")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, ""),
    cat,
  ])
);

const STATIC_CATEGORY_BY_NAME = new Map(
  SERVICE_CATEGORIES.map((cat) => [cat.title.toLowerCase(), cat])
);

const STATIC_SERVICE_BY_SLUG = new Map(
  ALL_SERVICES_CATALOGUE.map((svc) => [svc.slug, svc])
);

export function resolveCatalogueImageUrl(imagePath) {
  if (!imagePath) return "";
  if (/^https?:\/\//i.test(imagePath) || imagePath.startsWith("data:") || imagePath.startsWith("/assets")) {
    return imagePath;
  }
  return `${BACKEND_ORIGIN}${imagePath.startsWith("/") ? "" : "/"}${imagePath}`;
}

export function resolveCategoryFallbackImage(cat) {
  if (cat?.image) return resolveCatalogueImageUrl(cat.image);
  const bySlug = STATIC_CATEGORY_BY_SLUG.get(String(cat?.slug || "").toLowerCase());
  if (bySlug?.image) return bySlug.image;
  const byName = STATIC_CATEGORY_BY_NAME.get(String(cat?.name || "").toLowerCase());
  if (byName?.image) return byName.image;
  return SERVICE_CATEGORIES[0]?.image || "";
}

export function resolveServiceFallbackImage(svc, categoryName = "") {
  if (svc?.image) return resolveCatalogueImageUrl(svc.image);
  const bySlug = STATIC_SERVICE_BY_SLUG.get(String(svc?.slug || "").toLowerCase());
  if (bySlug?.image) return bySlug.image;
  const catFallback = STATIC_CATEGORY_BY_NAME.get(String(categoryName || "").toLowerCase());
  if (catFallback?.image) return catFallback.image;
  return ALL_SERVICES_CATALOGUE[0]?.image || "";
}

export function normalizePublicCategory(cat) {
  return {
    _id: cat._id,
    id: cat.name,
    title: cat.name,
    name: cat.name,
    slug: cat.slug,
    description: cat.description || "",
    image: resolveCategoryFallbackImage(cat),
    rawImage: cat.image || "",
    displayOrder: cat.displayOrder ?? 0,
    isActive: Boolean(cat.isActive),
  };
}

export function normalizePublicService(svc) {
  const categoryName =
    typeof svc.category === "object" && svc.category !== null
      ? svc.category.name
      : String(svc.category || "");
  const categorySlug =
    typeof svc.category === "object" && svc.category !== null
      ? svc.category.slug
      : "";
  const categoryId =
    typeof svc.category === "object" && svc.category !== null
      ? svc.category._id
      : svc.category;

  return {
    _id: svc._id,
    id: svc._id || svc.slug,
    slug: svc.slug,
    name: svc.name,
    category: categoryName,
    categoryId: categoryId || "",
    categorySlug: categorySlug || "",
    description: svc.shortDescription || svc.fullDescription || svc.description || "",
    shortDescription: svc.shortDescription || "",
    fullDescription: svc.fullDescription || "",
    variants: Array.isArray(svc.variants) ? svc.variants : [],
    pricingType: svc.pricingType || "fixed",
    basePrice: svc.basePrice ?? null,
    currency: svc.currency || "INR",
    variantPrices: Array.isArray(svc.variantPrices) ? svc.variantPrices : [],
    estimatedDuration: svc.estimatedDuration || "",
    hasAvailableProvider: Boolean(svc.hasAvailableProvider),
    image: resolveServiceFallbackImage(svc, categoryName),
    rawImage: svc.image || "",
    displayOrder: svc.displayOrder ?? 0,
    isPopular: Boolean(svc.isPopular),
    isActive: svc.isActive !== false,
  };
}

export function buildCategoryFormData(fields, file = null, removeImage = false) {
  const fd = new FormData();
  fd.append("name", fields.name.trim());
  if (fields.slug?.trim()) fd.append("slug", fields.slug.trim());
  fd.append("description", (fields.description || "").trim());
  fd.append("displayOrder", String(fields.displayOrder ?? 0));
  fd.append("isActive", String(Boolean(fields.isActive)));
  if (file) {
    fd.append("image", file);
  } else if (removeImage) {
    fd.append("removeImage", "true");
  }
  return fd;
}

export function buildServiceFormData(fields, file = null, removeImage = false) {
  const fd = new FormData();
  fd.append("name", fields.name.trim());
  if (fields.slug?.trim()) fd.append("slug", fields.slug.trim());
  fd.append("category", fields.category);
  fd.append("shortDescription", (fields.shortDescription || "").trim());
  fd.append("fullDescription", (fields.fullDescription || "").trim());
  fd.append("displayOrder", String(fields.displayOrder ?? 0));
  fd.append("isActive", String(Boolean(fields.isActive)));
  fd.append("isPopular", String(Boolean(fields.isPopular)));
  fd.append("variants", JSON.stringify(fields.variants || []));
  if (fields.pricingType) fd.append("pricingType", fields.pricingType);
  if (fields.basePrice !== undefined && fields.basePrice !== null && fields.basePrice !== "") {
    fd.append("basePrice", String(fields.basePrice));
  } else {
    fd.append("basePrice", "");
  }
  if (fields.variantPrices !== undefined) {
    fd.append("variantPrices", JSON.stringify(fields.variantPrices || []));
  }
  if (fields.estimatedDuration !== undefined) {
    fd.append("estimatedDuration", String(fields.estimatedDuration || "").trim());
  }
  if (file) {
    fd.append("image", file);
  } else if (removeImage) {
    fd.append("removeImage", "true");
  }
  return fd;
}

/* Public APIs */
export async function fetchPublicCatalogue(params = {}) {
  const response = await apiClient.get("/catalogue/services", { params });
  const payload = response.data?.data || {};
  return {
    categories: (payload.categories || []).map(normalizePublicCategory),
    services: (payload.services || []).map(normalizePublicService),
  };
}

export async function fetchPublicServiceBySlug(slug) {
  const response = await apiClient.get(
    `/catalogue/services/${encodeURIComponent(slug)}`
  );
  const payload = response.data?.data || {};
  return {
    service: payload.service ? normalizePublicService(payload.service) : null,
    relatedServices: (payload.relatedServices || []).map(normalizePublicService),
    offerings: Array.isArray(payload.offerings) ? payload.offerings : [],
  };
}

/* Admin APIs */
export async function adminFetchCatalogueSummary() {
  const response = await apiClient.get("/admin/catalogue/summary");
  return response.data?.data;
}

export async function adminFetchCategories(params = {}) {
  const response = await apiClient.get("/admin/catalogue/categories", { params });
  return response.data?.data;
}

export async function adminCreateCategory(formData) {
  const response = await apiClient.post("/admin/catalogue/categories", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return response.data;
}

export async function adminUpdateCategory(id, formData) {
  const response = await apiClient.put(`/admin/catalogue/categories/${id}`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return response.data;
}

export async function adminToggleCategoryStatus(id, isActive) {
  const response = await apiClient.patch(`/admin/catalogue/categories/${id}/status`, {
    isActive,
  });
  return response.data;
}

export async function adminDeleteCategory(id) {
  const response = await apiClient.delete(`/admin/catalogue/categories/${id}`);
  return response.data;
}

export async function adminFetchServices(params = {}) {
  const response = await apiClient.get("/admin/catalogue/services", { params });
  return response.data?.data;
}

export async function adminCreateService(formData) {
  const response = await apiClient.post("/admin/catalogue/services", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return response.data;
}

export async function adminUpdateService(id, formData) {
  const response = await apiClient.put(`/admin/catalogue/services/${id}`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return response.data;
}

export async function adminToggleServiceStatus(id, isActive) {
  const response = await apiClient.patch(`/admin/catalogue/services/${id}/status`, {
    isActive,
  });
  return response.data;
}

export async function adminDeleteService(id) {
  const response = await apiClient.delete(`/admin/catalogue/services/${id}`);
  return response.data;
}
