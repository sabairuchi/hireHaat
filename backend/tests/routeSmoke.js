import assert from "node:assert/strict";
import authRoutes from "../routes/authRoutes.js";
import customerRoutes from "../routes/customerRoutes.js";
import providerRoutes from "../routes/providerRoutes.js";
import adminRoutes from "../routes/adminRoutes.js";

const routePaths = (router) => router.stack.filter((layer) => layer.route).map((layer) => `${Object.keys(layer.route.methods)[0].toUpperCase()} ${layer.route.path}`);
for (const router of [authRoutes, customerRoutes, providerRoutes, adminRoutes]) {
  assert.equal(typeof router, "function");
  assert.ok(Array.isArray(router.stack));
}
assert.ok(routePaths(authRoutes).includes("POST /forgot-password"));
assert.ok(routePaths(authRoutes).includes("POST /reset-password/:token"));
assert.deepEqual(routePaths(providerRoutes), ["GET /profile", "PUT /profile", "POST /documents", "GET /documents", "GET /documents/:documentId/download", "POST /verification/submit"]);
assert.deepEqual(routePaths(adminRoutes), ["GET /users", "PATCH /users/:id/status", "GET /providers/verifications", "PATCH /providers/:id/verification", "GET /providers/:providerId/documents", "GET /providers/:providerId/documents/:documentId/download"]);
console.log("Route import and endpoint smoke checks passed.");
