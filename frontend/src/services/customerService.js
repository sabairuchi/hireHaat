import apiClient from "./apiClient";

/**
 * Fetch authenticated customer profile via GET /api/customer/profile
 */
export async function fetchCustomerProfile() {
  const response = await apiClient.get("/customer/profile");
  return response.data?.data;
}

/**
 * Update authenticated customer profile via PUT /api/customer/profile
 */
export async function updateCustomerProfile({ fullName, phone }) {
  const response = await apiClient.put("/customer/profile", {
    fullName: fullName.trim(),
    phone: phone.trim(),
  });
  return response.data;
}

/**
 * Fetch saved addresses via GET /api/customer/addresses
 */
export async function fetchCustomerAddresses() {
  const response = await apiClient.get("/customer/addresses");
  return response.data?.data || [];
}

/**
 * Add a new address via POST /api/customer/addresses
 */
export async function addCustomerAddress(addressInput) {
  const payload = {
    label: addressInput.label || "Home",
    houseNumber: addressInput.houseNumber.trim(),
    street: addressInput.street.trim(),
    city: addressInput.city.trim(),
    state: addressInput.state.trim(),
    pincode: addressInput.pincode.trim(),
    landmark: (addressInput.landmark || "").trim(),
    isDefault: Boolean(addressInput.isDefault),
  };
  const response = await apiClient.post("/customer/addresses", payload);
  return response.data;
}

/**
 * Update an existing address via PUT /api/customer/addresses/:id
 */
export async function updateCustomerAddress(addressId, addressInput) {
  const payload = {};
  if (addressInput.label !== undefined) payload.label = addressInput.label;
  if (addressInput.houseNumber !== undefined) payload.houseNumber = addressInput.houseNumber.trim();
  if (addressInput.street !== undefined) payload.street = addressInput.street.trim();
  if (addressInput.city !== undefined) payload.city = addressInput.city.trim();
  if (addressInput.state !== undefined) payload.state = addressInput.state.trim();
  if (addressInput.pincode !== undefined) payload.pincode = addressInput.pincode.trim();
  if (addressInput.landmark !== undefined) payload.landmark = addressInput.landmark.trim();
  if (addressInput.isDefault !== undefined) payload.isDefault = Boolean(addressInput.isDefault);

  const response = await apiClient.put(`/customer/addresses/${addressId}`, payload);
  return response.data;
}

/**
 * Delete an address via DELETE /api/customer/addresses/:id
 */
export async function deleteCustomerAddress(addressId) {
  const response = await apiClient.delete(`/customer/addresses/${addressId}`);
  return response.data;
}
