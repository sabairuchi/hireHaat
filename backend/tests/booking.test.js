import test from "node:test";
import assert from "node:assert/strict";
import {
  buildPriceSnapshot,
  createBooking,
  cancelMyBooking,
  getMyBookingById,
  parseDurationMinutes,
  updateProviderBookingStatus,
  adminUpdateBookingStatus,
} from "../controllers/bookingController.js";
import { authorizeRoles } from "../middleware/roleMiddleware.js";

const mockRes = () => {
  const res = { statusCode: 200, body: null };
  res.status = (code) => {
    res.statusCode = code;
    return res;
  };
  res.json = (payload) => {
    res.body = payload;
    return res;
  };
  return res;
};

test("parseDurationMinutes parses mins/hours and falls back safely", () => {
  assert.equal(parseDurationMinutes("45-60 mins"), 60);
  assert.equal(parseDurationMinutes("1.5 hrs"), 90);
  assert.equal(parseDurationMinutes(""), 60);
  assert.equal(parseDurationMinutes("10 mins"), 60);
});

test("buildPriceSnapshot calculates integer paise accurately for fixed services", () => {
  const snapshot = buildPriceSnapshot(
    {
      pricingType: "fixed",
      basePrice: 499.5,
      variantPrices: [
        { variantName: "Split AC", price: 199.25 },
        { variantName: "Window AC", price: 100 },
      ],
    },
    ["split ac"]
  );

  assert.deepEqual(snapshot, {
    pricingType: "fixed",
    basePricePaise: 49950,
    variantTotalPaise: 19925,
    totalAmountPaise: 69875,
    currency: "INR",
  });
});

test("buildPriceSnapshot stores null amounts for quotation-based services", () => {
  const snapshot = buildPriceSnapshot(
    {
      pricingType: "quotation",
      basePrice: 500,
      variantPrices: [{ variantName: "Split AC", price: 200 }],
    },
    ["Split AC"]
  );

  assert.deepEqual(snapshot, {
    pricingType: "quotation",
    basePricePaise: null,
    variantTotalPaise: 0,
    totalAmountPaise: null,
    currency: "INR",
  });
});

test("createBooking rejects invalid providerServiceId, date/time, and past slots", async () => {
  let res = mockRes();
  await createBooking(
    { user: { _id: "507f1f77bcf86cd799439011" }, body: { providerServiceId: "bad-id" } },
    res
  );
  assert.equal(res.statusCode, 400);

  res = mockRes();
  await createBooking(
    {
      user: { _id: "507f1f77bcf86cd799439011" },
      body: {
        providerServiceId: "507f1f77bcf86cd799439012",
        scheduledDate: "2020-01-01",
        scheduledTime: "10:00",
      },
    },
    res
  );
  assert.equal(res.statusCode, 400);
});

test("booking IDOR/validation guards reject malformed IDs and missing reasons", async () => {
  let res = mockRes();
  await getMyBookingById({ params: { id: "not-an-id" }, user: { _id: "507f1f77bcf86cd799439011" } }, res);
  assert.equal(res.statusCode, 400);

  res = mockRes();
  await cancelMyBooking(
    { params: { id: "507f1f77bcf86cd799439012" }, body: { reason: "no" }, user: { _id: "507f1f77bcf86cd799439011" } },
    res
  );
  assert.equal(res.statusCode, 400);

  res = mockRes();
  await updateProviderBookingStatus(
    { params: { id: "507f1f77bcf86cd799439012" }, body: { status: "confirmed" }, user: { _id: "507f1f77bcf86cd799439011" } },
    res
  );
  assert.equal(res.statusCode, 400);

  res = mockRes();
  await adminUpdateBookingStatus(
    { params: { id: "507f1f77bcf86cd799439012" }, body: { status: "completed" }, user: { _id: "507f1f77bcf86cd799439011" } },
    res
  );
  assert.equal(res.statusCode, 400);
});

test("booking role middleware blocks unauthorized roles", () => {
  const customerOnly = authorizeRoles("customer");
  const providerOnly = authorizeRoles("provider");

  let nextCalled = false;
  let res = mockRes();
  customerOnly({ user: { role: "provider" } }, res, () => {
    nextCalled = true;
  });
  assert.equal(nextCalled, false);
  assert.equal(res.statusCode, 403);

  res = mockRes();
  providerOnly({ user: { role: "customer" } }, res, () => {
    nextCalled = true;
  });
  assert.equal(nextCalled, false);
  assert.equal(res.statusCode, 403);
});
