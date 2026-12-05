import apiClient, { setAccessToken } from "./apiClient";

/**
 * Register a new customer account via POST /api/auth/register
 */
export async function registerCustomer({ fullName, email, phone, password }) {
  const response = await apiClient.post("/auth/register", {
    fullName: fullName.trim(),
    email: email.trim().toLowerCase(),
    phone: phone.trim(),
    password,
    role: "customer",
  });
  return response.data;
}

/**
 * Authenticate user via POST /api/auth/login and enforce customer role
 */
export async function loginCustomer({ email, password }) {
  const response = await apiClient.post("/auth/login", {
    email: email.trim().toLowerCase(),
    password,
  });

  const payload = response.data;
  const user = payload?.data?.user;
  const accessToken = payload?.data?.accessToken;

  if (!user || !accessToken) {
    throw new Error("Invalid authentication response from server.");
  }

  // Strict customer role validation before accepting session
  if (user.role !== "customer") {
    try {
      await apiClient.post("/auth/logout", {});
    } catch {
      // Ignore logout cleanup error
    }
    setAccessToken(null);
    const roleError = new Error(
      `This account is registered as "${user.role}". Please sign in using the ${user.role} portal instead of Customer Login.`
    );
    roleError.code = "ROLE_MISMATCH";
    throw roleError;
  }

  setAccessToken(accessToken);

  // Confirm customer-only route access with backend authorizeRoles("customer")
  await apiClient.get("/auth/customer-only");

  return {
    accessToken,
    user,
    message: payload.message,
  };
}

/**
 * Refresh access token using httpOnly refreshToken cookie
 */
export async function refreshSession() {
  const response = await apiClient.post("/auth/refresh", {});
  const newToken = response.data?.data?.accessToken;
  if (!newToken) {
    throw new Error("Unable to refresh session.");
  }
  setAccessToken(newToken);
  return newToken;
}

/**
 * Fetch authenticated user details from GET /api/auth/me
 */
export async function getCurrentUser() {
  const response = await apiClient.get("/auth/me");
  return response.data?.data;
}

/**
 * Verify customer-only access via GET /api/auth/customer-only
 */
export async function verifyCustomerRole() {
  const response = await apiClient.get("/auth/customer-only");
  return response.data;
}

/**
 * Logout user via POST /api/auth/logout and clear in-memory token
 */
export async function logoutUser() {
  try {
    await apiClient.post("/auth/logout", {});
  } finally {
    setAccessToken(null);
  }
}

/**
 * Request password reset link via POST /api/auth/forgot-password
 */
export async function requestPasswordReset(email) {
  const response = await apiClient.post("/auth/forgot-password", {
    email: email.trim().toLowerCase(),
  });
  return response.data;
}
