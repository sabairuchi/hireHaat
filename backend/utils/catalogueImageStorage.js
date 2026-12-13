import crypto from "crypto";
import fs from "node:fs/promises";
import path from "node:path";

const catalogueStorageDir = path.resolve(process.cwd(), "uploads", "catalogue");
const EXTENSIONS = { jpeg: ".jpg", png: ".png", webp: ".webp" };
export const CATALOGUE_IMAGE_FILENAME_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp)$/;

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

export const storeCatalogueImage = async ({
  buffer,
  detectedType,
  directory = catalogueStorageDir,
}) => {
  const extension = EXTENSIONS[detectedType];
  if (!extension || !Buffer.isBuffer(buffer)) {
    throw new Error("Invalid validated image.");
  }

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
  const targetPath = resolveImagePath(directory, filename);
  await fs.rm(targetPath, { force: true });
};
