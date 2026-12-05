import assert from "node:assert/strict";
import test from "node:test";
import mongoose from "mongoose";
import User from "../models/user.js";
import Provider from "../models/provider.js";
import { changeAccountStatus } from "../controllers/adminController.js";
import { loginUser, registerUser } from "../controllers/authControllers.js";
import { updateCustomerProfile } from "../controllers/customerController.js";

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

test("admin cannot suspend itself when the target ObjectId uses uppercase hex", async () => {
  const id = new mongoose.Types.ObjectId();
  const original = User.findByIdAndUpdate;
  let updateCalled = false;
  User.findByIdAndUpdate = () => {
    updateCalled = true;
  };

  try {
    const res = response();
    await changeAccountStatus({
      body: { status: "suspended" },
      params: { id: id.toString().toUpperCase() },
      user: { _id: id },
    }, res);

    assert.equal(res.result.statusCode, 400);
    assert.equal(res.result.body.message, "You cannot deactivate your own admin account.");
    assert.equal(updateCalled, false);
  } finally {
    User.findByIdAndUpdate = original;
  }
});

test("provider registration removes only its newly created user if profile creation fails", async () => {
  const originals = {
    findOne: User.findOne,
    create: User.create,
    deleteOne: User.deleteOne,
    providerCreate: Provider.create,
  };
  const newUserId = new mongoose.Types.ObjectId();
  let cleanupFilter;
  User.findOne = async () => null;
  User.create = async () => ({
    _id: newUserId,
    fullName: "Test Provider",
    email: "provider@example.com",
    phone: "9876543210",
    role: "provider",
    accountStatus: "active",
    isEmailVerified: false,
  });
  User.deleteOne = async (filter) => {
    cleanupFilter = filter;
    return { deletedCount: 1 };
  };
  Provider.create = async () => {
    throw new Error("profile write failed");
  };

  try {
    const res = response();
    await registerUser({
      body: {
        fullName: "Test Provider",
        email: "provider@example.com",
        phone: "9876543210",
        password: "password123",
        role: "provider",
      },
    }, res);

    assert.equal(res.result.statusCode, 500);
    assert.deepEqual(cleanupFilter, { _id: newUserId });
  } finally {
    User.findOne = originals.findOne;
    User.create = originals.create;
    User.deleteOne = originals.deleteOne;
    Provider.create = originals.providerCreate;
  }
});

test("login returns 400 when the request body is missing", async () => {
  const res = response();
  await loginUser({}, res);
  assert.equal(res.result.statusCode, 400);
  assert.equal(res.result.body.message, "Request body must be an object.");
});

test("customer profile update rejects an empty body", async () => {
  const res = response();
  await updateCustomerProfile({ body: {}, user: { _id: new mongoose.Types.ObjectId() } }, res);
  assert.equal(res.result.statusCode, 400);
  assert.equal(res.result.body.message, "Provide at least one profile field to update.");
});
