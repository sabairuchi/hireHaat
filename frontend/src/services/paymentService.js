import api from "./apiClient";

export const createPaymentOrder = async (bookingId) => {
  const { data } = await api.post("/payments/create-order", { bookingId });
  return data?.data;
};

export const verifyRazorpayPayment = async (payload) => {
  const { data } = await api.post("/payments/verify", payload);
  return data;
};

export const selectCodPayment = async (bookingId) => {
  const { data } = await api.post("/payments/cod", { bookingId });
  return data;
};

export const confirmCodCollection = async (bookingId, note = "") => {
  const { data } = await api.post(`/payments/provider/cod/${bookingId}/confirm`, { note });
  return data;
};

export const getMyPayments = async () => {
  const { data } = await api.get("/payments/my");
  return data?.data || [];
};

export const getAdminPayments = async (params = {}) => {
  const { data } = await api.get("/payments/admin", { params });
  return {
    payments: data?.data || [],
    summary: data?.summary || {},
  };
};

export const initiatePaymentRefund = async (paymentId, payload) => {
  const { data } = await api.post(`/payments/admin/${paymentId}/refund`, payload);
  return data;
};
