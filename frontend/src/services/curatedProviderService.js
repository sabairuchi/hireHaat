import apiClient from "./apiClient";

const API_BASE =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api";
const BACKEND_ORIGIN = API_BASE.replace(/\/api\/?$/, "");

export function resolveCuratedImageUrl(profileImage) {
  if (!profileImage) return "";
  if (/^https?:\/\//i.test(profileImage)) return profileImage;
  return `${BACKEND_ORIGIN}${profileImage.startsWith("/") ? "" : "/"}${profileImage}`;
}

export function buildCuratedProviderFormData(fields, file = null, removeImage = false) {
  const fd = new FormData();
  fd.append("fullName", fields.fullName.trim());
  fd.append("profession", fields.profession.trim());
  fd.append("category", fields.category);
  fd.append("services", JSON.stringify(fields.services || []));
  if (fields.experience !== "" && fields.experience !== null && fields.experience !== undefined) {
    fd.append("experience", String(fields.experience));
  } else {
    fd.append("experience", "");
  }
  fd.append("location", (fields.location || "").trim());
  fd.append("shortDescription", (fields.shortDescription || "").trim());
  fd.append("about", (fields.about || "").trim());
  fd.append("visibility", fields.visibility || "hidden");
  if (file) {
    fd.append("profileImage", file);
  } else if (removeImage) {
    fd.append("removeImage", "true");
  }
  return fd;
}

/* Admin APIs */
export async function adminFetchCuratedProviders(params = {}) {
  const response = await apiClient.get("/admin/curated-providers", { params });
  return response.data?.data;
}

export async function adminCreateCuratedProvider(formData) {
  const response = await apiClient.post("/admin/curated-providers", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return response.data;
}

export async function adminUpdateCuratedProvider(id, formData) {
  const response = await apiClient.put(`/admin/curated-providers/${id}`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return response.data;
}

export async function adminToggleCuratedVisibility(id, visibility) {
  const response = await apiClient.patch(`/admin/curated-providers/${id}/visibility`, {
    visibility,
  });
  return response.data;
}

export async function adminDeleteCuratedProvider(id) {
  const response = await apiClient.delete(`/admin/curated-providers/${id}`);
  return response.data;
}

/* Public APIs */
export async function fetchPublicCuratedProviders(params = {}) {
  const response = await apiClient.get("/curated-providers", { params });
  return response.data?.data;
}

export async function fetchPublicCuratedProviderBySlug(slug) {
  const response = await apiClient.get(
    `/curated-providers/${encodeURIComponent(slug)}`
  );
  return response.data?.data;
}
