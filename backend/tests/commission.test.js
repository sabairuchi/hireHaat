import test from "node:test";
import assert from "node:assert/strict";
import {
  applyRefundToCommissionSnapshot,
  bpsToPercent,
  calculateCommissionSnapshot,
  percentToBps,
  summarizeCommissionPayments,
} from "../utils/commission.js";
import { adminUpdateCommissionSettings } from "../controllers/commissionController.js";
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

test("percentToBps and bpsToPercent convert accurately without float drift", () => {
  assert.equal(percentToBps(10), 1000);
  assert.equal(percentToBps(12.35), 1235);
  assert.equal(percentToBps(-1), null);
  assert.equal(percentToBps(101), null);
  assert.equal(bpsToPercent(1235), 12.35);
  assert.equal(bpsToPercent(null), null);
});

test("calculateCommissionSnapshot computes integer paise accurately and preserves rounding", () => {
  const snap = calculateCommissionSnapshot({ grossAmountPaise: 99900, rateBps: 1250 }); // 12.5%
  assert.equal(snap.grossAmountPaise, 99900);
  assert.equal(snap.commissionAmountPaise, 12488); // Math.round(99900 * 1250 / 10000) = 12487.5 -> 12488
  assert.equal(snap.providerSharePaise, 87412);
  assert.equal(snap.commissionAmountPaise + snap.providerSharePaise, 99900);
  assert.equal(snap.netCommissionPaise, 12488);
  assert.equal(snap.netProviderSharePaise, 87412);

  // Disabled / missing rate returns null (never invents a rate)
  assert.equal(calculateCommissionSnapshot({ grossAmountPaise: 50000, rateBps: null }), null);
});

test("applyRefundToCommissionSnapshot adjusts commission for partial and full refunds", () => {
  const snap = calculateCommissionSnapshot({ grossAmountPaise: 100000, rateBps: 1000 }); // 10% -> 10000

  const partial = applyRefundToCommissionSnapshot({ snapshot: snap, totalRefundedPaise: 40000 });
  assert.equal(partial.refundedAmountPaise, 40000);
  assert.equal(partial.refundedCommissionPaise, 4000);
  assert.equal(partial.netCommissionPaise, 6000);
  assert.equal(partial.netProviderSharePaise, 54000);

  const full = applyRefundToCommissionSnapshot({ snapshot: snap, totalRefundedPaise: 100000 });
  assert.equal(full.refundedCommissionPaise, 10000);
  assert.equal(full.netCommissionPaise, 0);
  assert.equal(full.netProviderSharePaise, 0);
});

test("summarizeCommissionPayments excludes pending COD, failed, and untracked historical payments", () => {
  const snap1 = calculateCommissionSnapshot({ grossAmountPaise: 100000, rateBps: 1000 }); // 10%
  const snap2 = calculateCommissionSnapshot({ grossAmountPaise: 50000, rateBps: 2000 }); // 20% (historical rate preserved)
  const refundedSnap = applyRefundToCommissionSnapshot({
    snapshot: calculateCommissionSnapshot({ grossAmountPaise: 40000, rateBps: 1000 }),
    totalRefundedPaise: 20000,
  });

  const summary = summarizeCommissionPayments([
    { status: "captured", paymentMethod: "razorpay", commissionSnapshot: snap1 },
    { status: "captured", paymentMethod: "cod", commissionSnapshot: snap2 },
    { status: "pending_collection", paymentMethod: "cod", commissionSnapshot: snap1 }, // excluded
    { status: "failed", paymentMethod: "razorpay", commissionSnapshot: snap1 }, // excluded
    { status: "captured", paymentMethod: "razorpay", commissionSnapshot: null }, // untracked historical
    { status: "refunded", paymentMethod: "razorpay", commissionSnapshot: refundedSnap },
  ]);

  assert.equal(summary.eligibleTransactionsCount, 3);
  assert.equal(summary.untrackedTransactionsCount, 1);
  assert.equal(summary.grossCollectedPaise, 190000);
  assert.equal(summary.commissionEarnedPaise, 24000);
  assert.equal(summary.refundedCommissionPaise, 2000);
  assert.equal(summary.netCommissionPaise, 22000);
  assert.equal(summary.byMethod.razorpay.count, 2);
  assert.equal(summary.byMethod.cod.count, 1);
});

test("adminUpdateCommissionSettings rejects enabling without a valid rate", async () => {
  const req = { body: { commissionEnabled: true, commissionRatePercent: null }, user: { _id: "65f000000000000000000001" } };
  const res = createMockRes();
  await adminUpdateCommissionSettings(req, res);
  assert.equal(res.statusCode, 400);
  assert.equal(res.body.success, false);
});

test("authorizeRoles blocks non-admins from commission settings", () => {
  const guard = authorizeRoles("admin");
  const custRes = createMockRes();
  guard({ user: { role: "customer" } }, custRes, () => {});
  assert.equal(custRes.statusCode, 403);

  const provRes = createMockRes();
  guard({ user: { role: "provider" } }, provRes, () => {});
  assert.equal(provRes.statusCode, 403);
});
