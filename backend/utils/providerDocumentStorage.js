import crypto from "crypto";
import fs from "node:fs/promises";
import path from "node:path";

const storageDirectory = path.resolve(process.cwd(), "uploads", "provider-documents");
const EXTENSIONS = { pdf: ".pdf", jpeg: ".jpg", png: ".png" };
const GENERATED_FILENAME = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(pdf|jpg|png)$/;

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

export const storeProviderDocument = async ({ buffer, detectedType, directory = storageDirectory }) => {
  const extension = EXTENSIONS[detectedType];
  if (!extension || !Buffer.isBuffer(buffer)) throw new Error("Invalid validated document.");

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
};

export const removeStoredProviderDocument = async ({ filename, directory = storageDirectory }) => {
  const { resolvedFilePath } = resolveStoragePath(directory, filename);
  await fs.rm(resolvedFilePath, { force: true });
};

export const getStoredProviderDocumentPath = async ({ filename, directory = storageDirectory }) => {
  const { resolvedFilePath } = resolveStoragePath(directory, filename);
  await fs.access(resolvedFilePath);
  return resolvedFilePath;
};
