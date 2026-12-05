import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import mongoose from "mongoose";
import User from "../models/user.js";
import Provider from "../models/provider.js";
import { reviewVerificationRequest } from "../controllers/adminController.js";
import { registerUser } from "../controllers/authControllers.js";
import { persistProviderDocument, submitProviderVerification } from "../controllers/providerController.js";
import { storeProviderDocument } from "../utils/providerDocumentStorage.js";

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

const document = (documentType) => ({
  documentId: crypto.randomUUID(),
  documentType,
  filename: `${crypto.randomUUID()}.pdf`,
  mimeType: "application/pdf",
  fileSize: 10,
  checksum: "a".repeat(64),
  uploadedAt: new Date(),
});
const temporaryDirectory = async () => fs.mkdtemp(path.join(os.tmpdir(), "hirehaat-verification-"));

test("new provider registration creates a draft profile", async () => {
  const originals = { findOne: User.findOne, create: User.create, providerCreate: Provider.create };
  let profile;
  User.findOne = async () => null;
  User.create = async () => ({
    _id: new mongoose.Types.ObjectId(), fullName: "Draft Provider", email: "draft@example.com", phone: "9876543210",
    role: "provider", accountStatus: "active", isEmailVerified: false,
  });
  Provider.create = async (input) => {
    profile = input;
    return input;
  };

  try {
    const res = response();
    await registerUser({ body: {
      fullName: "Draft Provider", email: "draft@example.com", phone: "9876543210", password: "password123", role: "provider",
    } }, res);
    assert.equal(res.result.statusCode, 201);
    assert.equal(profile.verificationStatus, "draft");
  } finally {
    User.findOne = originals.findOne;
    User.create = originals.create;
    Provider.create = originals.providerCreate;
  }
});

test("verification submission identifies missing identity and address proofs", async () => {
  const original = Provider.findOne;
  const providerId = new mongoose.Types.ObjectId();
  try {
    Provider.findOne = async () => ({ _id: providerId, verificationStatus: "draft", documents: [document("address_proof")] });
    const missingIdentity = response();
    await submitProviderVerification({ user: { _id: providerId } }, missingIdentity);
    assert.equal(missingIdentity.result.statusCode, 400);
    assert.match(missingIdentity.result.body.message, /identity_proof/);

    Provider.findOne = async () => ({ _id: providerId, verificationStatus: "draft", documents: [document("identity_proof")] });
    const missingAddress = response();
    await submitProviderVerification({ user: { _id: providerId } }, missingAddress);
    assert.equal(missingAddress.result.statusCode, 400);
    assert.match(missingAddress.result.body.message, /address_proof/);
  } finally {
    Provider.findOne = original;
  }
});

test("verification submission atomically moves complete draft and rejected providers to pending", async () => {
  const originals = { findOne: Provider.findOne, findOneAndUpdate: Provider.findOneAndUpdate };
  const providerId = new mongoose.Types.ObjectId();
  const documents = [document("identity_proof"), document("address_proof")];
  let updateCall;
  Provider.findOne = async () => ({ _id: providerId, verificationStatus: "rejected", documents });
  Provider.findOneAndUpdate = async (...args) => {
    updateCall = args;
    return { _id: providerId };
  };

  try {
    const res = response();
    await submitProviderVerification({ user: { _id: providerId } }, res);
    assert.equal(res.result.statusCode, null);
    assert.equal(res.result.body.success, true);
    assert.deepEqual(updateCall[0].verificationStatus, { $in: ["draft", "rejected"] });
    assert.deepEqual(updateCall[0]["documents.documentType"].$all, ["identity_proof", "address_proof"]);
    assert.deepEqual(updateCall[1].$set, { verificationStatus: "pending", rejectionReason: "", reviewedBy: null, reviewedAt: null });
  } finally {
    Provider.findOne = originals.findOne;
    Provider.findOneAndUpdate = originals.findOneAndUpdate;
  }
});

test("pending and approved providers cannot submit verification again", async () => {
  const original = Provider.findOne;
  const providerId = new mongoose.Types.ObjectId();
  const documents = [document("identity_proof"), document("address_proof")];
  try {
    Provider.findOne = async () => ({ _id: providerId, verificationStatus: "pending", documents });
    const pending = response();
    await submitProviderVerification({ user: { _id: providerId } }, pending);
    assert.equal(pending.result.statusCode, 409);

    Provider.findOne = async () => ({ _id: providerId, verificationStatus: "approved", documents });
    const approved = response();
    await submitProviderVerification({ user: { _id: providerId } }, approved);
    assert.equal(approved.result.statusCode, 409);
  } finally {
    Provider.findOne = original;
  }
});

test("pending and approved providers cannot replace documents", async () => {
  const directory = await temporaryDirectory();
  const original = Provider.findOne;
  const providerId = new mongoose.Types.ObjectId();
  try {
    for (const verificationStatus of ["pending", "approved"]) {
      Provider.findOne = async () => ({
        _id: providerId,
        verificationStatus,
        documents: [document("identity_proof"), document("address_proof")],
      });
      await assert.rejects(
        persistProviderDocument({
          providerId,
          documentType: "identity_proof",
          file: { buffer: Buffer.from("%PDF-1.7\nblocked") },
          validation: { detectedType: "pdf", mimeType: "application/pdf" },
          directory,
        }),
        { message: "Documents can only be changed while verification is draft or rejected." },
      );
    }
    assert.deepEqual(await fs.readdir(directory), []);
  } finally {
    Provider.findOne = original;
    await fs.rm(directory, { recursive: true, force: true });
  }
});

test("a rejected provider can replace a document, remove the old file, and resubmit", async () => {
  const directory = await temporaryDirectory();
  const originals = { findOne: Provider.findOne, findOneAndUpdate: Provider.findOneAndUpdate };
  const providerId = new mongoose.Types.ObjectId();
  const oldStored = await storeProviderDocument({ buffer: Buffer.from("%PDF-1.7\nold"), detectedType: "pdf", directory });
  const identity = { ...document("identity_proof"), ...oldStored, mimeType: "application/pdf" };
  const address = document("address_proof");
  let updateCount = 0;
  Provider.findOne = async () => ({ _id: providerId, verificationStatus: "rejected", documents: [identity, address] });
  Provider.findOneAndUpdate = async () => {
    updateCount += 1;
    return { _id: providerId };
  };

  try {
    await persistProviderDocument({
      providerId,
      documentType: "identity_proof",
      file: { buffer: Buffer.from("%PDF-1.7\nreplacement") },
      validation: { detectedType: "pdf", mimeType: "application/pdf" },
      directory,
    });
    assert.equal(await fs.access(path.join(directory, oldStored.filename)).then(() => true).catch(() => false), false);

    const res = response();
    await submitProviderVerification({ user: { _id: providerId } }, res);
    assert.equal(res.result.body.success, true);
    assert.equal(updateCount, 2);
  } finally {
    Provider.findOne = originals.findOne;
    Provider.findOneAndUpdate = originals.findOneAndUpdate;
    await fs.rm(directory, { recursive: true, force: true });
  }
});

test("admin rejection requires a reason and review remains limited to complete pending providers", async () => {
  const original = Provider.findOneAndUpdate;
  const providerId = new mongoose.Types.ObjectId();
  const adminId = new mongoose.Types.ObjectId();
  let reviewFilter;
  Provider.findOneAndUpdate = (...args) => {
    reviewFilter = args[0];
    return { select: async () => null };
  };

  try {
    const missingReason = response();
    await reviewVerificationRequest({ params: { id: providerId.toString() }, body: { status: "rejected", rejectionReason: "  " }, user: { _id: adminId } }, missingReason);
    assert.equal(missingReason.result.statusCode, 400);

    const pendingReview = response();
    await reviewVerificationRequest({ params: { id: providerId.toString() }, body: { status: "approved" }, user: { _id: adminId } }, pendingReview);
    assert.equal(pendingReview.result.statusCode, 404);
    assert.equal(reviewFilter.verificationStatus, "pending");
    assert.deepEqual(reviewFilter["documents.documentType"].$all, ["identity_proof", "address_proof"]);
  } finally {
    Provider.findOneAndUpdate = original;
  }
});
