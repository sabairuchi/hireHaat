import Razorpay from "razorpay";

export function getRazorpayKeyId() {
  return String(
    process.env.RAZORPAY_KEY_ID || process.env.RAZORPAY_API_KEY || ""
  ).trim();
}

export function getRazorpayKeySecret() {
  return String(
    process.env.RAZORPAY_KEY_SECRET || process.env.RAZORPAY_API_SECRET || ""
  ).trim();
}

export function isRazorpayConfigured() {
  return Boolean(getRazorpayKeyId() && getRazorpayKeySecret());
}

export function getRazorpayClient() {
  if (!isRazorpayConfigured()) {
    throw new Error("Razorpay credentials are not configured.");
  }
  return new Razorpay({
    key_id: getRazorpayKeyId(),
    key_secret: getRazorpayKeySecret(),
  });
}
