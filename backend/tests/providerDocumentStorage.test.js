import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import mongoose from "mongoose";
import Provider from "../models/provider.js";
import { persistProviderDocument, uploadProviderDocument } from "../controllers/providerController.js";

const validPdf = Buffer.from("%PDF-1.7\nprovider document test");
const validation = { detectedType: "pdf", mimeType: "application/pdf" };

const temporaryDirectory = async () => fs.mkdtemp(path.join(os.tmpdir(), "hirehaat-provider-documents-"));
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

test("provider document storage writes generated files and metadata without raw bytes", async () => {
  const directory = await temporaryDirectory();
  const originalFindOne = Provider.findOne;
  const original = Provider.findOneAndUpdate;
  const providerId = new mongoose.Types.ObjectId();
  let updateCall;
  Provider.findOne = async () => ({ _id: providerId, verificationStatus: "draft", documents: [] });
  Provider.findOneAndUpdate = async (...args) => {
    updateCall = args;
    return { _id: providerId };
  };

  try {
    const metadata = await persistProviderDocument({
      providerId,
      documentType: "identity_proof",
      file: { buffer: validPdf },
      validation,
      directory,
    });
    const storedFile = path.join(directory, metadata.filename);

    assert.match(metadata.filename, /^[0-9a-f-]+\.pdf$/);
    assert.equal(metadata.fileSize, validPdf.length);
    assert.match(metadata.checksum, /^[a-f0-9]{64}$/);
    assert.equal("buffer" in metadata, false);
    assert.equal(await fs.readFile(storedFile, "utf8"), validPdf.toString("utf8"));
    assert.equal(updateCall[0].user, providerId);
    assert.deepEqual(updateCall[1].$push.documents, metadata);
  } finally {
    Provider.findOne = originalFindOne;
    Provider.findOneAndUpdate = original;
    await fs.rm(directory, { recursive: true, force: true });
  }
});

test("provider document persistence is owner-scoped and removes files when no owned profile matches", async () => {
  const directory = await temporaryDirectory();
  const originalFindOne = Provider.findOne;
  const original = Provider.findOneAndUpdate;
  const ownerId = new mongoose.Types.ObjectId();
  Provider.findOne = async () => null;

  try {
    await assert.rejects(
      persistProviderDocument({
        providerId: ownerId,
        documentType: "address_proof",
        file: { buffer: validPdf },
        validation,
        directory,
      }),
      { message: "Provider profile not found." },
    );
    assert.deepEqual(await fs.readdir(directory), []);
  } finally {
    Provider.findOne = originalFindOne;
    Provider.findOneAndUpdate = original;
    await fs.rm(directory, { recursive: true, force: true });
  }
});

test("provider document persistence cleans up files when metadata storage fails", async () => {
  const directory = await temporaryDirectory();
  const originalFindOne = Provider.findOne;
  const original = Provider.findOneAndUpdate;
  Provider.findOne = async () => ({ _id: new mongoose.Types.ObjectId(), verificationStatus: "draft", documents: [] });
  Provider.findOneAndUpdate = async () => {
    throw new Error("database unavailable");
  };

  try {
    await assert.rejects(
      persistProviderDocument({
        providerId: new mongoose.Types.ObjectId(),
        documentType: "address_proof",
        file: { buffer: validPdf },
        validation,
        directory,
      }),
      { message: "database unavailable" },
    );
    assert.deepEqual(await fs.readdir(directory), []);
  } finally {
    Provider.findOne = originalFindOne;
    Provider.findOneAndUpdate = original;
    await fs.rm(directory, { recursive: true, force: true });
  }
});

test("provider document upload rejects invalid document types before writing a file", async () => {
  const res = response();
  await uploadProviderDocument({
    body: { documentType: "untrusted_type" },
    file: { buffer: validPdf },
    documentValidation: validation,
    user: { _id: new mongoose.Types.ObjectId() },
  }, res);

  assert.equal(res.result.statusCode, 400);
  assert.equal(res.result.body.message, "Provide a valid document type.");
});

test("the server does not expose uploaded files through express.static", async () => {
  const serverSource = await fs.readFile(new URL("../server.js", import.meta.url), "utf8");
  assert.equal(serverSource.includes("express.static"), false);
});
