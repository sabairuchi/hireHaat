import crypto from "crypto";
import fs from "node:fs/promises";
import path from "node:path";
import mongoose from "mongoose";
import StoredFile from "../models/StoredFile.js";

const storageDirectory = path.resolve(process.cwd(), "uploads", "provider-documents");
const EXTENSIONS = { pdf: ".pdf", jpeg: ".jpg", png: ".png" };
const MIME_TYPES = { pdf: "application/pdf", jpeg: "image/jpeg", png: "image/png" };
const GENERATED_FILENAME = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(pdf|jpg|png)$/;
const READ_ONLY_FS_CODES = new Set(["EROFS", "EACCES", "EPERM"]);

const isDbConnected = () => mongoose.connection.readyState === 1;
const isVercelDefaultDir = (directory) =>
  Boolean(process.env.VERCEL) && path.resolve(directory) === storageDirectory;

const resolveStoragePath = (directory, filename) => {
  if (!GENERATED_FILENAME.test(filename)) throw new Error("Invalid stored document filename.");
  const resolvedDirectory = path.resolve(directory);
  const resolvedFilePath = path.resolve(resolvedDirectory, filename);
  const relativePath = path.relative(resolvedDirectory, resolvedFilePath);
  if (!relativePath || relativePath.startsWith("..") || path.isAbsolute(relativePath)) {
    throw new Error("Invalid document storage path.");
  }
  return { resolvedDirectory, resolvedFilePath };
};

const storeInMongo = async ({ buffer, filename, detectedType }) => {
  const checksum = crypto.createHash("sha256").update(buffer).digest("hex");
  const uploadedAt = new Date();
  await StoredFile.create({
    filename,
    bucket: "provider-documents",
    mimeType: MIME_TYPES[detectedType],
    fileSize: buffer.length,
    checksum,
    data: buffer,
  });
  return {
    filename,
    fileSize: buffer.length,
    checksum,
    uploadedAt,
  };
};

export const storeProviderDocument = async ({ buffer, detectedType, directory = storageDirectory }) => {
  const extension = EXTENSIONS[detectedType];
  if (!extension || !Buffer.isBuffer(buffer)) throw new Error("Invalid validated document.");

  if (isVercelDefaultDir(directory) && isDbConnected()) {
    const filename = `${crypto.randomUUID()}${extension}`;
    return storeInMongo({ buffer, filename, detectedType });
  }

  try {
    await fs.mkdir(path.resolve(directory), { recursive: true, mode: 0o700 });
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const filename = `${crypto.randomUUID()}${extension}`;
      const { resolvedFilePath } = resolveStoragePath(directory, filename);
      try {
        await fs.writeFile(resolvedFilePath, buffer, { flag: "wx", mode: 0o600 });
        return {
          filename,
          fileSize: buffer.length,
          checksum: crypto.createHash("sha256").update(buffer).digest("hex"),
          uploadedAt: new Date(),
        };
      } catch (error) {
        if (error.code !== "EEXIST") throw error;
      }
    }
    throw new Error("Unable to allocate document storage.");
  } catch (error) {
    if (READ_ONLY_FS_CODES.has(error?.code) && isDbConnected()) {
      const filename = `${crypto.randomUUID()}${extension}`;
      return storeInMongo({ buffer, filename, detectedType });
    }
    throw error;
  }
};

export const removeStoredProviderDocument = async ({ filename, directory = storageDirectory }) => {
  const { resolvedFilePath } = resolveStoragePath(directory, filename);
  if (isDbConnected()) {
    await StoredFile.deleteOne({ bucket: "provider-documents", filename }).catch(() => {});
  }
  await fs.rm(resolvedFilePath, { force: true }).catch(() => {});
};

export const getStoredProviderDocumentPath = async ({ filename, directory = storageDirectory }) => {
  const { resolvedFilePath } = resolveStoragePath(directory, filename);
  await fs.access(resolvedFilePath);
  return resolvedFilePath;
};

export const getStoredProviderDocumentBuffer = async ({ filename, directory = storageDirectory }) => {
  const { resolvedFilePath } = resolveStoragePath(directory, filename);
  try {
    const buffer = await fs.readFile(resolvedFilePath);
    return { buffer, source: "disk", filePath: resolvedFilePath };
  } catch (error) {
    if (isDbConnected()) {
      const stored = await StoredFile.findOne({ bucket: "provider-documents", filename })
        .select("data mimeType")
        .lean();
      if (stored?.data) {
        return {
          buffer: Buffer.isBuffer(stored.data) ? stored.data : Buffer.from(stored.data.buffer || stored.data),
          source: "mongo",
          mimeType: stored.mimeType,
        };
      }
    }
    throw error;
  }
};
