import api from "./apiClient";

export const submitCustomerReview = async (payload) => {
  const { data } = await api.post("/reviews", payload);
  return data;
};

export const getMyReviews = async () => {
  const { data } = await api.get("/reviews/my");
  return data?.data || [];
};

export const getProviderMyReviews = async () => {
  const { data } = await api.get("/reviews/provider/my");
  return {
    reviews: data?.data || [],
    summary: data?.summary || { averageRating: 0, totalReviews: 0, distribution: {} },
  };
};

export const getPublicReviews = async (limit = 10) => {
  const { data } = await api.get("/reviews/public", { params: { limit } });
  return data?.data || [];
};

export const getPublicProviderReviews = async (providerId, params = {}) => {
  const { data } = await api.get(`/reviews/provider/${providerId}`, { params });
  return {
    reviews: data?.data || [],
    summary: data?.summary || { averageRating: 0, totalReviews: 0, distribution: {} },
  };
};

export const getPublicServiceReviews = async (serviceId, params = {}) => {
  const { data } = await api.get(`/reviews/service/${serviceId}`, { params });
  return {
    reviews: data?.data || [],
    summary: data?.summary || { averageRating: 0, totalReviews: 0, distribution: {} },
  };
};

export const getAdminReviews = async (params = {}) => {
  const { data } = await api.get("/reviews/admin", { params });
  return {
    reviews: data?.data || [],
    summary: data?.summary || {},
  };
};

export const approveAdminReview = async (reviewId, adminResponse = "") => {
  const { data } = await api.patch(`/reviews/admin/${reviewId}/approve`, { adminResponse });
  return data;
};

export const rejectAdminReview = async (reviewId, reason) => {
  const { data } = await api.patch(`/reviews/admin/${reviewId}/reject`, { reason });
  return data;
};

export const deleteAdminReview = async (reviewId) => {
  const { data } = await api.delete(`/reviews/admin/${reviewId}`);
  return data;
};
