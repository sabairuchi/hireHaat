import test from "node:test";
import assert from "node:assert/strict";
import crypto from "crypto";
import {
  verifyRazorpaySignature,
  verifyWebhookSignature,
  createOrder,
  verifyPayment,
  selectCodPayment,
  confirmCodCollection,
  initiateRefund,
} from "../controllers/paymentController.js";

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

test("verifyRazorpaySignature accepts valid HMAC-SHA256 signature and rejects tampered ones", () => {
  const secret = "rzp_test_secret_123";
  const orderId = "order_test_001";
  const paymentId = "pay_test_001";
  const validSignature = crypto
    .createHmac("sha256", secret)
    .update(`${orderId}|${paymentId}`)
    .digest("hex");

  assert.equal(
    verifyRazorpaySignature({ orderId, paymentId, signature: validSignature, secret }),
    true
  );
  assert.equal(
    verifyRazorpaySignature({ orderId: "order_tampered", paymentId, signature: validSignature, secret }),
    false
  );
  assert.equal(
    verifyRazorpaySignature({ orderId, paymentId, signature: "bad_sig", secret }),
    false
  );
});

test("verifyWebhookSignature validates raw request body with HMAC-SHA256", () => {
  const secret = "whsec_test_123";
  const rawBody = Buffer.from(JSON.stringify({ event: "payment.captured" }), "utf8");
  const signature = crypto.createHmac("sha256", secret).update(rawBody).digest("hex");

  assert.equal(verifyWebhookSignature({ rawBody, signature, secret }), true);
  assert.equal(
    verifyWebhookSignature({
      rawBody: Buffer.from(JSON.stringify({ event: "payment.failed" }), "utf8"),
      signature,
      secret,
    }),
    false
  );
});

test("createOrder rejects missing or invalid bookingId", async () => {
  const req = { body: { bookingId: "invalid-id" }, user: { _id: "65f000000000000000000001" } };
  const res = createMockRes();
  await createOrder(req, res);
  assert.equal(res.statusCode, 400);
  assert.equal(res.body.success, false);
});

test("verifyPayment rejects missing required Razorpay fields", async () => {
  const req = {
    body: { bookingId: "65f000000000000000000001" },
    user: { _id: "65f000000000000000000001" },
  };
  const res = createMockRes();
  await verifyPayment(req, res);
  assert.equal(res.statusCode, 400);
  assert.equal(res.body.success, false);
});

test("initiateRefund rejects invalid paymentId", async () => {
  const req = { params: { paymentId: "not-an-objectid" }, body: { reason: "Customer cancelled" } };
  const res = createMockRes();
  await initiateRefund(req, res);
  assert.equal(res.statusCode, 400);
  assert.equal(res.body.success, false);
});

test("selectCodPayment rejects invalid bookingId", async () => {
  const req = { body: { bookingId: "bad-id" }, user: { _id: "65f000000000000000000001" } };
  const res = createMockRes();
  await selectCodPayment(req, res);
  assert.equal(res.statusCode, 400);
  assert.equal(res.body.success, false);
});

test("confirmCodCollection rejects invalid bookingId", async () => {
  const req = { params: { bookingId: "bad-id" }, body: {}, user: { _id: "65f000000000000000000002" } };
  const res = createMockRes();
  await confirmCodCollection(req, res);
  assert.equal(res.statusCode, 400);
  assert.equal(res.body.success, false);
});

import {
  getRazorpayKeyId,
  getRazorpayKeySecret,
  isRazorpayConfigured,
} from "../config/razorpay.js";

test("Razorpay config resolves both RAZORPAY_KEY_* and RAZORPAY_API_* variable names", () => {
  const prev = {
    k: process.env.RAZORPAY_KEY_ID,
    s: process.env.RAZORPAY_KEY_SECRET,
    ak: process.env.RAZORPAY_API_KEY,
    as: process.env.RAZORPAY_API_SECRET,
  };
  try {
    delete process.env.RAZORPAY_KEY_ID;
    delete process.env.RAZORPAY_KEY_SECRET;
    process.env.RAZORPAY_API_KEY = "rzp_test_fallback_id";
    process.env.RAZORPAY_API_SECRET = "test_fallback_secret";

    assert.equal(isRazorpayConfigured(), true);
    assert.equal(getRazorpayKeyId(), "rzp_test_fallback_id");
    assert.equal(getRazorpayKeySecret(), "test_fallback_secret");
  } finally {
    if (prev.k === undefined) delete process.env.RAZORPAY_KEY_ID;
    else process.env.RAZORPAY_KEY_ID = prev.k;
    if (prev.s === undefined) delete process.env.RAZORPAY_KEY_SECRET;
    else process.env.RAZORPAY_KEY_SECRET = prev.s;
    if (prev.ak === undefined) delete process.env.RAZORPAY_API_KEY;
    else process.env.RAZORPAY_API_KEY = prev.ak;
    if (prev.as === undefined) delete process.env.RAZORPAY_API_SECRET;
    else process.env.RAZORPAY_API_SECRET = prev.as;
  }
});
