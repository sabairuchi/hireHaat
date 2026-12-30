import crypto from "crypto";
import fs from "node:fs/promises";
import path from "node:path";
import mongoose from "mongoose";
import StoredFile from "../models/StoredFile.js";

const catalogueStorageDir = path.resolve(process.cwd(), "uploads", "catalogue");
const EXTENSIONS = { jpeg: ".jpg", png: ".png", webp: ".webp" };
const MIME_TYPES = { jpeg: "image/jpeg", png: "image/png", webp: "image/webp" };
const READ_ONLY_FS_CODES = new Set(["EROFS", "EACCES", "EPERM"]);

export const CATALOGUE_IMAGE_FILENAME_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp)$/;

const isDbConnected = () => mongoose.connection.readyState === 1;
const isVercelDefaultDir = (directory) =>
  Boolean(process.env.VERCEL) && path.resolve(directory) === catalogueStorageDir;

export function getCatalogueImageDir() {
  return catalogueStorageDir;
}

const resolveImagePath = (directory, filename) => {
  if (!CATALOGUE_IMAGE_FILENAME_REGEX.test(filename)) {
    throw new Error("Invalid catalogue image filename.");
  }
  const resolvedDir = path.resolve(directory);
  const resolvedFile = path.resolve(resolvedDir, filename);
  const relativePath = path.relative(resolvedDir, resolvedFile);
  if (
    !relativePath ||
    relativePath.startsWith("..") ||
    path.isAbsolute(relativePath)
  ) {
    throw new Error("Invalid catalogue image storage path.");
  }
  return resolvedFile;
};

const storeImageInMongo = async ({ buffer, filename, detectedType }) => {
  await StoredFile.create({
    filename,
    bucket: "catalogue",
    mimeType: MIME_TYPES[detectedType],
    fileSize: buffer.length,
    checksum: crypto.createHash("sha256").update(buffer).digest("hex"),
    data: buffer,
  });
  return `/uploads/catalogue/${filename}`;
};

export const storeCatalogueImage = async ({
  buffer,
  detectedType,
  directory = catalogueStorageDir,
}) => {
  const extension = EXTENSIONS[detectedType];
  if (!extension || !Buffer.isBuffer(buffer)) {
    throw new Error("Invalid validated image.");
  }

  if (isVercelDefaultDir(directory) && isDbConnected()) {
    const filename = `${crypto.randomUUID()}${extension}`;
    return storeImageInMongo({ buffer, filename, detectedType });
  }

  try {
    await fs.mkdir(path.resolve(directory), { recursive: true });
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const filename = `${crypto.randomUUID()}${extension}`;
      const targetPath = resolveImagePath(directory, filename);
      try {
        await fs.writeFile(targetPath, buffer, { flag: "wx" });
        return `/uploads/catalogue/${filename}`;
      } catch (error) {
        if (error.code !== "EEXIST") throw error;
      }
    }
    throw new Error("Unable to store catalogue image.");
  } catch (error) {
    if (READ_ONLY_FS_CODES.has(error?.code) && isDbConnected()) {
      const filename = `${crypto.randomUUID()}${extension}`;
      return storeImageInMongo({ buffer, filename, detectedType });
    }
    throw error;
  }
};

export const removeStoredCatalogueImage = async (
  imageUrl,
  directory = catalogueStorageDir
) => {
  if (
    typeof imageUrl !== "string" ||
    !imageUrl.startsWith("/uploads/catalogue/")
  ) {
    return;
  }
  const filename = imageUrl.replace("/uploads/catalogue/", "");
  if (!CATALOGUE_IMAGE_FILENAME_REGEX.test(filename)) return;
  if (isDbConnected()) {
    await StoredFile.deleteOne({ bucket: "catalogue", filename }).catch(() => {});
  }
  const targetPath = resolveImagePath(directory, filename);
  await fs.rm(targetPath, { force: true }).catch(() => {});
};

export const getStoredCatalogueImageFromMongo = async (filename) => {
  if (!CATALOGUE_IMAGE_FILENAME_REGEX.test(filename) || !isDbConnected()) {
    return null;
  }
  const stored = await StoredFile.findOne({ bucket: "catalogue", filename })
    .select("data mimeType")
    .lean();
  if (!stored?.data) return null;
  const buffer = Buffer.isBuffer(stored.data)
    ? stored.data
    : Buffer.from(stored.data.buffer || stored.data);
  return { buffer, mimeType: stored.mimeType };
};
