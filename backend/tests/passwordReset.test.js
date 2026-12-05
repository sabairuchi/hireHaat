import assert from "node:assert/strict";
import test from "node:test";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import User from "../models/user.js";
import { forgotPassword, resetPassword } from "../controllers/authControllers.js";

const response = () => {
  const result = { statusCode: null, body: null };
  return {
    result,
    status(code) {
      result.statusCode = code;
      return this;
    },
    json(body) {
      result.body = body;
      return this;
    },
  };
};

const validToken = "a".repeat(64);

test("forgot password rejects a missing email", async () => {
  const res = response();
  await forgotPassword({ body: {} }, res);
  assert.equal(res.result.statusCode, 400);
  assert.equal(res.result.body.message, "Please provide a valid email address.");
});

test("forgot password returns the generic response for an unknown email", async () => {
  const originalFindOne = User.findOne;
  User.findOne = async () => null;

  try {
    const res = response();
    await forgotPassword({ body: { email: "unknown@example.com" } }, res);
    assert.equal(res.result.statusCode, 200);
    assert.deepEqual(res.result.body, {
      success: true,
      message: "If an account exists for this email, a password reset link has been sent.",
    });
  } finally {
    User.findOne = originalFindOne;
  }
});

test("forgot password stores only a token hash and uses mocked email delivery", async () => {
  const originals = {
    findOne: User.findOne,
    updateOne: User.updateOne,
    fetch: global.fetch,
    resendKey: process.env.RESEND_API_KEY,
    emailFrom: process.env.EMAIL_FROM,
    frontendUrl: process.env.FRONTEND_URL,
  };
  const updates = [];
  process.env.RESEND_API_KEY = "test-resend-key";
  process.env.EMAIL_FROM = "test@example.com";
  process.env.FRONTEND_URL = "https://example.com";
  User.findOne = async () => ({ _id: "user-id", email: "known@example.com" });
  User.updateOne = async (filter, update) => {
    updates.push({ filter, update });
    return { modifiedCount: 1 };
  };
  global.fetch = async () => ({ ok: true });

  try {
    const res = response();
    await forgotPassword({ body: { email: "KNOWN@EXAMPLE.COM" } }, res);
    assert.equal(res.result.statusCode, 200);
    assert.equal(updates.length, 1);
    assert.match(updates[0].update.$set.passwordResetToken, /^[a-f0-9]{64}$/);
    assert.ok(updates[0].update.$set.passwordResetExpires > new Date());
  } finally {
    User.findOne = originals.findOne;
    User.updateOne = originals.updateOne;
    global.fetch = originals.fetch;
    if (originals.resendKey === undefined) delete process.env.RESEND_API_KEY;
    else process.env.RESEND_API_KEY = originals.resendKey;
    if (originals.emailFrom === undefined) delete process.env.EMAIL_FROM;
    else process.env.EMAIL_FROM = originals.emailFrom;
    if (originals.frontendUrl === undefined) delete process.env.FRONTEND_URL;
    else process.env.FRONTEND_URL = originals.frontendUrl;
  }
});

test("reset password rejects expired tokens", async () => {
  const original = User.findOneAndUpdate;
  let filter;
  User.findOneAndUpdate = async (query) => {
    filter = query;
    return null;
  };

  try {
    const res = response();
    await resetPassword({ params: { token: validToken }, body: { password: "newpassword123" } }, res);
    assert.equal(res.result.statusCode, 400);
    assert.equal(res.result.body.message, "Invalid or expired reset token.");
    assert.equal(filter.passwordResetToken, crypto.createHash("sha256").update(validToken).digest("hex"));
    assert.ok(filter.passwordResetExpires.$gt instanceof Date);
  } finally {
    User.findOneAndUpdate = original;
  }
});

test("reset password rejects malformed tokens", async () => {
  const res = response();
  await resetPassword({ params: { token: "invalid" }, body: { password: "newpassword123" } }, res);
  assert.equal(res.result.statusCode, 400);
  assert.equal(res.result.body.message, "Provide a valid reset token and password.");
});

test("reset password updates credentials, invalidates refresh sessions, and prevents reuse", async () => {
  const original = User.findOneAndUpdate;
  const updates = [];
  let consumed = false;
  User.findOneAndUpdate = async (filter, update, options) => {
    updates.push({ filter, update, options });
    if (consumed) return null;
    consumed = true;
    return { _id: "user-id" };
  };

  try {
    const firstResponse = response();
    await resetPassword({ params: { token: validToken }, body: { password: "newpassword123" } }, firstResponse);
    assert.equal(firstResponse.result.statusCode, 200);
    assert.equal(updates[0].update.$set.refreshTokenHash, null);
    assert.deepEqual(updates[0].update.$unset, { passwordResetToken: 1, passwordResetExpires: 1 });
    assert.equal(await bcrypt.compare("newpassword123", updates[0].update.$set.password), true);

    const secondResponse = response();
    await resetPassword({ params: { token: validToken }, body: { password: "anotherpassword123" } }, secondResponse);
    assert.equal(secondResponse.result.statusCode, 400);
    assert.equal(secondResponse.result.body.message, "Invalid or expired reset token.");
  } finally {
    User.findOneAndUpdate = original;
  }
});
