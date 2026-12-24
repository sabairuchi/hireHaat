import apiClient, { setAccessToken } from "./apiClient";

/**
 * Register a new customer account via POST /api/auth/register
 */
export async function registerCustomer({ fullName, email, phone, password }) {
  return registerWithRole({ fullName, email, phone, password, role: "customer" });
}

/**
 * Register a new service provider account via POST /api/auth/register
 */
export async function registerProvider({ fullName, email, phone, password }) {
  return registerWithRole({ fullName, email, phone, password, role: "provider" });
}

async function registerWithRole({ fullName, email, phone, password, role }) {
  const response = await apiClient.post("/auth/register", {
    fullName: fullName.trim(),
    email: email.trim().toLowerCase(),
    phone: phone.trim(),
    password,
    role,
  });
  return response.data;
}

/**
 * Shared login + role enforcement helper
 */
async function loginWithRole({ email, password, expectedRole, verifyEndpoint, portalLabel }) {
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

  if (user.role !== expectedRole) {
    try {
      await apiClient.post("/auth/logout", {});
    } catch {
      // Ignore logout cleanup error
    }
    setAccessToken(null);
    const roleError = new Error(
      `This account is registered as "${user.role}". Please sign in using the ${user.role} portal instead of ${portalLabel}.`
    );
    roleError.code = "ROLE_MISMATCH";
    throw roleError;
  }

  setAccessToken(accessToken);

  // Confirm role-specific route access with backend authorizeRoles(...)
  await apiClient.get(verifyEndpoint);

  return {
    accessToken,
    user,
    message: payload.message,
  };
}

/**
 * Authenticate user via POST /api/auth/login and enforce customer role
 */
export async function loginCustomer({ email, password }) {
  return loginWithRole({
    email,
    password,
    expectedRole: "customer",
    verifyEndpoint: "/auth/customer-only",
    portalLabel: "Customer Login",
  });
}

/**
 * Authenticate user via POST /api/auth/login and enforce provider role
 */
export async function loginProvider({ email, password }) {
  return loginWithRole({
    email,
    password,
    expectedRole: "provider",
    verifyEndpoint: "/auth/provider-only",
    portalLabel: "Provider Login",
  });
}

/**
 * Authenticate user via POST /api/auth/login and enforce admin role
 */
export async function loginAdmin({ email, password }) {
  return loginWithRole({
    email,
    password,
    expectedRole: "admin",
    verifyEndpoint: "/auth/admin-only",
    portalLabel: "Admin Portal",
  });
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

/**
 * Reset account password via POST /api/auth/reset-password/:token
 */
export async function resetPassword({ token, password }) {
  const response = await apiClient.post(
    `/auth/reset-password/${encodeURIComponent(token)}`,
    { password }
  );
  return response.data;
}

/**
 * Verify customer email address via POST /api/auth/verify-email/:token
 */
export async function verifyEmailToken(token) {
  const response = await apiClient.post(
    `/auth/verify-email/${encodeURIComponent(token)}`,
    {}
  );
  return response.data;
}

/**
 * Verify customer email address via 6-digit code POST /api/auth/verify-email-code
 */
export async function verifyEmailCode({ email, code }) {
  const response = await apiClient.post("/auth/verify-email-code", {
    email: email.trim().toLowerCase(),
    code: String(code || "").trim(),
  });
  return response.data;
}

/**
 * Resend customer email verification code via POST /api/auth/resend-verification
 */
export async function resendVerificationEmail(email) {
  const response = await apiClient.post("/auth/resend-verification", {
    email: email.trim().toLowerCase(),
  });
  return response.data;
}
