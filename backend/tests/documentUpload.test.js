import assert from "node:assert/strict";
import test from "node:test";
import { MAX_DOCUMENT_SIZE_BYTES, validateDocumentFile } from "../middleware/documentUpload.js";

const file = (buffer, mimetype) => ({ buffer, mimetype });

test("document validation accepts PDF, JPEG, and PNG signatures", () => {
  const pdf = validateDocumentFile(file(Buffer.from("%PDF-1.7\n"), "application/pdf"));
  const jpeg = validateDocumentFile(file(Buffer.from([0xff, 0xd8, 0xff, 0xe0]), "image/jpeg"));
  const png = validateDocumentFile(file(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), "image/png"));

  assert.equal(pdf.detectedType, "pdf");
  assert.equal(jpeg.detectedType, "jpeg");
  assert.equal(png.detectedType, "png");
});

test("document validation rejects empty and unsupported file content", () => {
  assert.throws(
    () => validateDocumentFile(file(Buffer.alloc(0), "application/pdf")),
    { message: "Empty documents are not allowed." },
  );
  assert.throws(
    () => validateDocumentFile(file(Buffer.from("not a document"), "application/pdf")),
    { message: "Only PDF, JPEG, and PNG documents are allowed." },
  );
});

test("document validation rejects MIME and signature mismatches", () => {
  assert.throws(
    () => validateDocumentFile(file(Buffer.from([0xff, 0xd8, 0xff, 0xe0]), "application/pdf")),
    { message: "Document MIME type does not match its content." },
  );
});

test("document validation enforces the 5 MB file-size limit", () => {
  const oversizedPdf = Buffer.concat([
    Buffer.from("%PDF-1.7\n"),
    Buffer.alloc(MAX_DOCUMENT_SIZE_BYTES),
  ]);
  assert.throws(
    () => validateDocumentFile(file(oversizedPdf, "application/pdf")),
    { message: "Document must be 5 MB or smaller." },
  );
});
