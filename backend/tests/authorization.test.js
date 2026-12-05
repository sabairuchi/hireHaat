import assert from "node:assert/strict";
import test from "node:test";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import User from "../models/user.js";
import { protect } from "../middleware/authMiddleware.js";
import { authorizeRoles } from "../middleware/roleMiddleware.js";

const SECRET = "test-access-secret";

const response = () => {
  const result = { statusCode: null, body: null };

  return {
    result,
    status(code) {
      result.statusCode = code;
      return this;
    },
    json(payload) {
      result.body = payload;
      return this;
    },
  };
};

const makeRequest = (token) => ({
  headers: token ? { authorization: `Bearer ${token}` } : {},
});

const makeToken = (id, options = {}) => jwt.sign({ id }, SECRET, options);

test("protect rejects requests without an access token", async () => {
  const res = response();
  let nextCalled = false;

  await protect(makeRequest(), res, () => {
    nextCalled = true;
  });

  assert.equal(res.result.statusCode, 401);
  assert.equal(nextCalled, false);
});

test("protect rejects invalid and expired access tokens", async () => {
  const originalSecret = process.env.JWT_ACCESS_SECRET;
  process.env.JWT_ACCESS_SECRET = SECRET;

  try {
    for (const token of [
      "invalid.token.value",
      makeToken(new mongoose.Types.ObjectId().toString(), { expiresIn: -1 }),
    ]) {
      const res = response();
      let nextCalled = false;

      await protect(makeRequest(token), res, () => {
        nextCalled = true;
      });

      assert.equal(res.result.statusCode, 401);
      assert.equal(nextCalled, false);
    }
  } finally {
    if (originalSecret === undefined) {
      delete process.env.JWT_ACCESS_SECRET;
    } else {
      process.env.JWT_ACCESS_SECRET = originalSecret;
    }
  }
});

test("protect rejects a token when its user no longer exists", async () => {
  const originalSecret = process.env.JWT_ACCESS_SECRET;
  const originalFindById = User.findById;
  process.env.JWT_ACCESS_SECRET = SECRET;
  User.findById = () => ({
    select: async () => null,
  });

  try {
    const token = makeToken(new mongoose.Types.ObjectId().toString());
    const res = response();

    await protect(makeRequest(token), res, () => {});

    assert.equal(res.result.statusCode, 401);
    assert.equal(res.result.body.message, "User no longer exists.");
  } finally {
    User.findById = originalFindById;
    if (originalSecret === undefined) {
      delete process.env.JWT_ACCESS_SECRET;
    } else {
      process.env.JWT_ACCESS_SECRET = originalSecret;
    }
  }
});

test("protect rejects suspended and deactivated accounts", async () => {
  const originalSecret = process.env.JWT_ACCESS_SECRET;
  const originalFindById = User.findById;
  process.env.JWT_ACCESS_SECRET = SECRET;

  try {
    for (const accountStatus of ["suspended", "deactivated"]) {
      User.findById = () => ({
        select: async () => ({
          _id: new mongoose.Types.ObjectId(),
          role: "customer",
          accountStatus,
        }),
      });

      const token = makeToken(new mongoose.Types.ObjectId().toString());
      const res = response();
      let nextCalled = false;

      await protect(makeRequest(token), res, () => {
        nextCalled = true;
      });

      assert.equal(res.result.statusCode, 403);
      assert.equal(nextCalled, false);
    }
  } finally {
    User.findById = originalFindById;
    if (originalSecret === undefined) {
      delete process.env.JWT_ACCESS_SECRET;
    } else {
      process.env.JWT_ACCESS_SECRET = originalSecret;
    }
  }
});

test("protect allows an active authenticated user", async () => {
  const originalSecret = process.env.JWT_ACCESS_SECRET;
  const originalFindById = User.findById;
  const userId = new mongoose.Types.ObjectId();
  process.env.JWT_ACCESS_SECRET = SECRET;

  const user = {
    _id: userId,
    role: "customer",
    accountStatus: "active",
  };

  User.findById = () => ({
    select: async () => user,
  });

  try {
    const token = makeToken(userId.toString());
    const req = makeRequest(token);
    const res = response();
    let nextCalled = false;

    await protect(req, res, () => {
      nextCalled = true;
    });

    assert.equal(nextCalled, true);
    assert.equal(req.user, user);
  } finally {
    User.findById = originalFindById;
    if (originalSecret === undefined) {
      delete process.env.JWT_ACCESS_SECRET;
    } else {
      process.env.JWT_ACCESS_SECRET = originalSecret;
    }
  }
});

test("authorizeRoles rejects customers and providers from admin routes", () => {
  for (const role of ["customer", "provider"]) {
    const res = response();
    let nextCalled = false;

    authorizeRoles("admin")({ user: { role } }, res, () => {
      nextCalled = true;
    });

    assert.equal(res.result.statusCode, 403);
    assert.equal(nextCalled, false);
  }
});

test("authorizeRoles allows an admin on admin routes", () => {
  const res = response();
  let nextCalled = false;

  authorizeRoles("admin")({ user: { role: "admin" } }, res, () => {
    nextCalled = true;
  });

  assert.equal(nextCalled, true);
  assert.equal(res.result.statusCode, null);
});