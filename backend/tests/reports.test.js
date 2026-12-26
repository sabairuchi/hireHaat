import test from "node:test";
import assert from "node:assert/strict";
import { summarizePaymentRows } from "../controllers/reportsController.js";

test("summarizePaymentRows excludes pending COD and refunded amounts from net collected revenue", () => {
  const rows = [
    { _id: { paymentMethod: "razorpay", status: "captured" }, totalPaise: 150000, refundPaise: 0 },
    { _id: { paymentMethod: "cod", status: "captured" }, totalPaise: 50000, refundPaise: 0 },
    { _id: { paymentMethod: "cod", status: "pending_collection" }, totalPaise: 75000, refundPaise: 0 },
    { _id: { paymentMethod: "razorpay", status: "refunded" }, totalPaise: 40000, refundPaise: 25000 },
    { _id: { paymentMethod: "razorpay", status: "failed" }, totalPaise: 99000, refundPaise: 0 },
  ];

  const summary = summarizePaymentRows(rows);
  assert.equal(summary.razorpayCollectedPaise, 150000);
  assert.equal(summary.codCollectedPaise, 50000);
  assert.equal(summary.pendingCodPaise, 75000);
  assert.equal(summary.totalRefundedPaise, 25000);
  assert.equal(summary.netCollectedRevenuePaise, 200000);
});

test("summarizePaymentRows handles empty rows safely", () => {
  const summary = summarizePaymentRows([]);
  assert.deepEqual(summary, {
    razorpayCollectedPaise: 0,
    codCollectedPaise: 0,
    pendingCodPaise: 0,
    totalRefundedPaise: 0,
    netCollectedRevenuePaise: 0,
  });
});
