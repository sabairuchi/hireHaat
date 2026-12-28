export function percentToBps(percent) {
  const num = Number(percent);
  if (!Number.isFinite(num) || num < 0 || num > 100) return null;
  return Math.round(num * 100);
}

export function bpsToPercent(bps) {
  if (bps === null || bps === undefined || !Number.isInteger(bps)) return null;
  return Number((bps / 100).toFixed(2));
}

export function calculateCommissionSnapshot({ grossAmountPaise, rateBps }) {
  if (
    !Number.isInteger(grossAmountPaise) ||
    grossAmountPaise <= 0 ||
    rateBps === null ||
    rateBps === undefined ||
    !Number.isInteger(rateBps) ||
    rateBps < 0 ||
    rateBps > 10000
  ) {
    return null;
  }

  const commissionAmountPaise = Math.round((grossAmountPaise * rateBps) / 10000);
  const providerSharePaise = grossAmountPaise - commissionAmountPaise;

  return {
    commissionRateBps: rateBps,
    grossAmountPaise,
    commissionAmountPaise,
    providerSharePaise,
    refundedAmountPaise: 0,
    refundedCommissionPaise: 0,
    netCommissionPaise: commissionAmountPaise,
    netProviderSharePaise: providerSharePaise,
    calculatedAt: new Date(),
  };
}

export function applyRefundToCommissionSnapshot({ snapshot, totalRefundedPaise }) {
  if (!snapshot || !Number.isInteger(snapshot.grossAmountPaise) || snapshot.grossAmountPaise <= 0) {
    return null;
  }

  const clampedRefund = Math.max(
    0,
    Math.min(snapshot.grossAmountPaise, Math.round(Number(totalRefundedPaise) || 0))
  );
  const refundedCommissionPaise = Math.round(
    (clampedRefund * snapshot.commissionRateBps) / 10000
  );
  const refundedProviderSharePaise = clampedRefund - refundedCommissionPaise;

  return {
    commissionRateBps: snapshot.commissionRateBps,
    grossAmountPaise: snapshot.grossAmountPaise,
    commissionAmountPaise: snapshot.commissionAmountPaise,
    providerSharePaise: snapshot.providerSharePaise,
    refundedAmountPaise: clampedRefund,
    refundedCommissionPaise,
    netCommissionPaise: Math.max(0, snapshot.commissionAmountPaise - refundedCommissionPaise),
    netProviderSharePaise: Math.max(0, snapshot.providerSharePaise - refundedProviderSharePaise),
    calculatedAt: snapshot.calculatedAt || new Date(),
  };
}

export function summarizeCommissionPayments(payments = []) {
  const byMethod = {
    razorpay: { grossPaise: 0, commissionPaise: 0, providerSharePaise: 0, refundedCommissionPaise: 0, count: 0 },
    cod: { grossPaise: 0, commissionPaise: 0, providerSharePaise: 0, refundedCommissionPaise: 0, count: 0 },
  };

  let grossCollectedPaise = 0;
  let commissionEarnedPaise = 0;
  let providerSharePaise = 0;
  let refundedCommissionPaise = 0;
  let netCommissionPaise = 0;
  let eligibleTransactionsCount = 0;
  let untrackedTransactionsCount = 0;

  for (const p of payments) {
    // Only captured or refunded payments are eligible; exclude failed, created, attempted, pending_collection
    if (!["captured", "refunded"].includes(p.status)) continue;

    const snap = p.commissionSnapshot;
    if (!snap || snap.grossAmountPaise == null) {
      untrackedTransactionsCount += 1;
      continue;
    }

    const method = p.paymentMethod === "cod" ? "cod" : "razorpay";
    eligibleTransactionsCount += 1;

    const gross = snap.grossAmountPaise || 0;
    const comm = snap.commissionAmountPaise || 0;
    const provShare = snap.netProviderSharePaise ?? snap.providerSharePaise ?? 0;
    const refComm = snap.refundedCommissionPaise || 0;
    const netComm = snap.netCommissionPaise ?? Math.max(0, comm - refComm);

    grossCollectedPaise += gross;
    commissionEarnedPaise += comm;
    providerSharePaise += provShare;
    refundedCommissionPaise += refComm;
    netCommissionPaise += netComm;

    byMethod[method].grossPaise += gross;
    byMethod[method].commissionPaise += comm;
    byMethod[method].providerSharePaise += provShare;
    byMethod[method].refundedCommissionPaise += refComm;
    byMethod[method].count += 1;
  }

  return {
    grossCollectedPaise,
    commissionEarnedPaise,
    providerSharePaise,
    refundedCommissionPaise,
    netCommissionPaise,
    eligibleTransactionsCount,
    untrackedTransactionsCount,
    byMethod,
  };
}
