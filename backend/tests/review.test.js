import test from "node:test";
import assert from "node:assert/strict";
import {
  createReview,
  approveReview,
  rejectReview,
  deleteReview,
  getPublicProviderReviews,
  getPublicServiceReviews,
} from "../controllers/reviewController.js";
import { authorizeRoles } from "../middleware/roleMiddleware.js";

function createMockRes() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
}

test("createReview rejects invalid bookingId, out-of-range rating, and short comment", async () => {
  const user = { _id: "65f000000000000000000001" };

  const res1 = createMockRes();
  await createReview({ body: { bookingId: "bad", rating: 5, comment: "Great work" }, user }, res1);
  assert.equal(res1.statusCode, 400);

  const res2 = createMockRes();
  await createReview(
    { body: { bookingId: "65f000000000000000000002", rating: 0, comment: "Great work" }, user },
    res2
  );
  assert.equal(res2.statusCode, 400);

  const res3 = createMockRes();
  await createReview(
    { body: { bookingId: "65f000000000000000000002", rating: 6, comment: "Great work" }, user },
    res3
  );
  assert.equal(res3.statusCode, 400);

  const res4 = createMockRes();
  await createReview(
    { body: { bookingId: "65f000000000000000000002", rating: 5, comment: "ok" }, user },
    res4
  );
  assert.equal(res4.statusCode, 400);
});

test("approveReview, rejectReview, and deleteReview validate IDs and rejection reason", async () => {
  const res1 = createMockRes();
  await approveReview({ params: { reviewId: "bad-id" }, body: {} }, res1);
  assert.equal(res1.statusCode, 400);

  const res2 = createMockRes();
  await rejectReview(
    { params: { reviewId: "65f000000000000000000003" }, body: { reason: "" } },
    res2
  );
  assert.equal(res2.statusCode, 400);

  const res3 = createMockRes();
  await deleteReview({ params: { reviewId: "bad-id" } }, res3);
  assert.equal(res3.statusCode, 400);
});

test("public review endpoints reject invalid providerId and serviceId", async () => {
  const res1 = createMockRes();
  await getPublicProviderReviews({ params: { providerId: "bad" }, query: {} }, res1);
  assert.equal(res1.statusCode, 400);

  const res2 = createMockRes();
  await getPublicServiceReviews({ params: { serviceId: "bad" }, query: {} }, res2);
  assert.equal(res2.statusCode, 400);
});

test("authorizeRoles blocks customers from admin review moderation and providers from customer review submission", () => {
  const adminGuard = authorizeRoles("admin");
  const custRes = createMockRes();
  adminGuard({ user: { role: "customer" } }, custRes, () => {});
  assert.equal(custRes.statusCode, 403);

  const customerGuard = authorizeRoles("customer");
  const provRes = createMockRes();
  customerGuard({ user: { role: "provider" } }, provRes, () => {});
  assert.equal(provRes.statusCode, 403);
});
