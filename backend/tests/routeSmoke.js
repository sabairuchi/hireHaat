import assert from "node:assert/strict";
import authRoutes from "../routes/authRoutes.js";
import customerRoutes from "../routes/customerRoutes.js";
import providerRoutes from "../routes/providerRoutes.js";
import adminRoutes from "../routes/adminRoutes.js";
import curatedProviderRoutes from "../routes/curatedProviderRoutes.js";
import catalogueRoutes from "../routes/catalogueRoutes.js";
import contactRoutes from "../routes/contactRoutes.js";

const routePaths = (router) => router.stack.filter((layer) => layer.route).map((layer) => `${Object.keys(layer.route.methods)[0].toUpperCase()} ${layer.route.path}`);
for (const router of [authRoutes, customerRoutes, providerRoutes, adminRoutes, curatedProviderRoutes, catalogueRoutes, contactRoutes]) {
  assert.equal(typeof router, "function");
  assert.ok(Array.isArray(router.stack));
}
assert.ok(routePaths(authRoutes).includes("POST /forgot-password"));
assert.ok(routePaths(authRoutes).includes("POST /reset-password/:token"));
assert.deepEqual(routePaths(providerRoutes), [
  "GET /profile",
  "PUT /profile",
  "POST /documents",
  "GET /documents",
  "GET /documents/:documentId/download",
  "POST /verification/submit",
  "GET /offerings",
  "POST /offerings",
  "PUT /offerings/:id",
  "PATCH /offerings/:id/status",
]);
assert.deepEqual(routePaths(adminRoutes), [
  "GET /users",
  "PATCH /users/:id/status",
  "GET /customers",
  "GET /customers/:id",
  "GET /providers",
  "GET /providers/verifications",
  "GET /providers/:id",
  "PATCH /providers/:id/verification",
  "GET /providers/:providerId/documents",
  "GET /providers/:providerId/documents/:documentId/download",
  "GET /curated-providers",
  "POST /curated-providers",
  "GET /curated-providers/:id",
  "PUT /curated-providers/:id",
  "PATCH /curated-providers/:id/visibility",
  "DELETE /curated-providers/:id",
  "GET /catalogue/summary",
  "GET /catalogue/categories",
  "POST /catalogue/categories",
  "PUT /catalogue/categories/:id",
  "PATCH /catalogue/categories/:id/status",
  "DELETE /catalogue/categories/:id",
  "GET /catalogue/services",
  "POST /catalogue/services",
  "PUT /catalogue/services/:id",
  "PATCH /catalogue/services/:id/status",
  "DELETE /catalogue/services/:id",
  "GET /offerings",
  "PATCH /offerings/:id/review",
  "GET /bookings",
  "PATCH /bookings/:id/status",
  "GET /enquiries",
  "GET /enquiries/:id",
  "PATCH /enquiries/:id",
  "GET /reports",
  "GET /reports/commission",
  "GET /settings/commission",
  "PUT /settings/commission",
  "GET /profile",
  "PUT /profile",
  "PUT /change-password",
]);
assert.deepEqual(routePaths(curatedProviderRoutes), ["GET /", "GET /:slug"]);
assert.deepEqual(routePaths(catalogueRoutes), ["GET /categories", "GET /services", "GET /services/:slug"]);
assert.deepEqual(routePaths(contactRoutes), ["POST /"]);
console.log("Route import and endpoint smoke checks passed.");
