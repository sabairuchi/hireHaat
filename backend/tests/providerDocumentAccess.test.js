import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import mongoose from "mongoose";
import Provider from "../models/provider.js";
import { downloadProviderDocument as downloadAdminDocument, listProviderDocuments as listAdminDocuments } from "../controllers/adminController.js";
import { downloadProviderDocument, listProviderDocuments } from "../controllers/providerController.js";
import { authorizeRoles } from "../middleware/roleMiddleware.js";
import { sendProviderDocumentDownload } from "../utils/providerDocumentAccess.js";
import { storeProviderDocument } from "../utils/providerDocumentStorage.js";

const response = () => {
  const result = { statusCode: null, body: null, download: null };
  return {
    result,
    headersSent: false,
    status(code) {
      result.statusCode = code;
      return this;
    },
    json(body) {
      result.body = body;
      return this;
    },
    download(filePath, downloadName, options, callback) {
      result.download = { filePath, downloadName, options };
      callback();
    },
  };
};

const temporaryDirectory = async () => fs.mkdtemp(path.join(os.tmpdir(), "hirehaat-document-access-"));
const makeDocument = async (directory) => {
  const stored = await storeProviderDocument({
    buffer: Buffer.from("%PDF-1.7\ntemporary document"),
    detectedType: "pdf",
    directory,
  });
  return {
    documentId: crypto.randomUUID(),
    documentType: "identity_proof",
    filename: stored.filename,
    mimeType: "application/pdf",
    fileSize: stored.fileSize,
    checksum: stored.checksum,
    uploadedAt: stored.uploadedAt,
  };
};

test("a provider can list only safe metadata for its own documents and download its stored file", async () => {
  const directory = await temporaryDirectory();
  const original = Provider.findOne;
  const providerId = new mongoose.Types.ObjectId();
  const document = await makeDocument(directory);
  let query;
  Provider.findOne = async (filter) => {
    query = filter;
    return { user: providerId, documents: [document] };
  };

  try {
    const listResponse = response();
    await listProviderDocuments({ user: { _id: providerId } }, listResponse);
    assert.equal(query.user, providerId);
    assert.deepEqual(listResponse.result.body.data, [{
      documentId: document.documentId,
      documentType: "identity_proof",
      mimeType: "application/pdf",
      fileSize: document.fileSize,
      uploadedAt: document.uploadedAt,
    }]);
    assert.equal("filename" in listResponse.result.body.data[0], false);

    const downloadResponse = response();
    await sendProviderDocumentDownload(downloadResponse, document, { directory });
    assert.equal(downloadResponse.result.download.filePath, path.join(directory, document.filename));
    assert.equal(downloadResponse.result.download.downloadName, "provider-document.pdf");
    assert.equal(downloadResponse.result.download.options.headers["Content-Type"], "application/pdf");
  } finally {
    Provider.findOne = original;
    await fs.rm(directory, { recursive: true, force: true });
  }
});

test("a provider cannot retrieve another provider's document", async () => {
  const original = Provider.findOne;
  const ownerId = new mongoose.Types.ObjectId();
  const documentId = crypto.randomUUID();
  let query;
  Provider.findOne = async (filter) => {
    query = filter;
    return null;
  };

  try {
    const res = response();
    await downloadProviderDocument({ user: { _id: ownerId }, params: { documentId } }, res);
    assert.equal(res.result.statusCode, 404);
    assert.equal(res.result.body.message, "Document not found.");
    assert.equal(query.user, ownerId);
    assert.equal(query["documents.documentId"], documentId);
  } finally {
    Provider.findOne = original;
  }
});

test("an admin can retrieve safe metadata and is restricted by provider and document IDs for downloads", async () => {
  const originalFindById = Provider.findById;
  const originalFindOne = Provider.findOne;
  const providerId = new mongoose.Types.ObjectId();
  const documentId = crypto.randomUUID();
  const document = {
    documentId,
    documentType: "address_proof",
    filename: `${crypto.randomUUID()}.pdf`,
    mimeType: "application/pdf",
    fileSize: 10,
    checksum: "a".repeat(64),
    uploadedAt: new Date(),
  };
  let downloadQuery;
  Provider.findById = async () => ({ _id: providerId, documents: [document] });
  Provider.findOne = async (filter) => {
    downloadQuery = filter;
    return null;
  };

  try {
    const listResponse = response();
    await listAdminDocuments({ params: { providerId: providerId.toString() } }, listResponse);
    assert.equal(listResponse.result.statusCode, null);
    assert.equal("filename" in listResponse.result.body.data[0], false);

    const downloadResponse = response();
    await downloadAdminDocument({ params: { providerId: providerId.toString(), documentId } }, downloadResponse);
    assert.equal(downloadResponse.result.statusCode, 404);
    assert.equal(downloadQuery._id, providerId.toString());
    assert.equal(downloadQuery["documents.documentId"], documentId);
  } finally {
    Provider.findById = originalFindById;
    Provider.findOne = originalFindOne;
  }
});

test("non-admin users are rejected by the existing admin authorization middleware", () => {
  const res = response();
  let nextCalled = false;
  authorizeRoles("admin")({ user: { role: "provider" } }, res, () => {
    nextCalled = true;
  });
  assert.equal(res.result.statusCode, 403);
  assert.equal(nextCalled, false);
});

test("unknown IDs, missing files, and traversal metadata do not expose a file", async () => {
  const original = Provider.findOne;
  const providerId = new mongoose.Types.ObjectId();
  const missingDirectory = await temporaryDirectory();
  const traversalDirectory = await temporaryDirectory();
  Provider.findOne = async () => null;

  try {
    const unknownResponse = response();
    await downloadProviderDocument({ user: { _id: providerId }, params: { documentId: crypto.randomUUID() } }, unknownResponse);
    assert.equal(unknownResponse.result.statusCode, 404);

    const missingResponse = response();
    await sendProviderDocumentDownload(missingResponse, {
      filename: `${crypto.randomUUID()}.pdf`,
      mimeType: "application/pdf",
    }, { directory: missingDirectory });
    assert.equal(missingResponse.result.statusCode, 404);
    assert.equal(missingResponse.result.body.message, "Document file not found.");

    const traversalResponse = response();
    await sendProviderDocumentDownload(traversalResponse, {
      filename: "../../server.js",
      mimeType: "application/pdf",
    }, { directory: traversalDirectory });
    assert.equal(traversalResponse.result.statusCode, 404);
    assert.equal(traversalResponse.result.download, null);
  } finally {
    Provider.findOne = original;
    await fs.rm(missingDirectory, { recursive: true, force: true });
    await fs.rm(traversalDirectory, { recursive: true, force: true });
  }
});
