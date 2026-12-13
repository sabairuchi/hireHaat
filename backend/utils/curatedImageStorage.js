import crypto from "crypto";
import fs from "node:fs/promises";
import path from "node:path";

const curatedStorageDir = path.resolve(
  process.cwd(),
  "uploads",
  "curated-providers"
);
const EXTENSIONS = { jpeg: ".jpg", png: ".png", webp: ".webp" };
export const CURATED_IMAGE_FILENAME_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp)$/;

export function getCuratedImageDir() {
  return curatedStorageDir;
}

const resolveImagePath = (directory, filename) => {
  if (!CURATED_IMAGE_FILENAME_REGEX.test(filename)) {
    throw new Error("Invalid curated image filename.");
  }
  const resolvedDir = path.resolve(directory);
  const resolvedFile = path.resolve(resolvedDir, filename);
  const relativePath = path.relative(resolvedDir, resolvedFile);
  if (
    !relativePath ||
    relativePath.startsWith("..") ||
    path.isAbsolute(relativePath)
  ) {
    throw new Error("Invalid curated image storage path.");
  }
  return resolvedFile;
};

export const storeCuratedImage = async ({
  buffer,
  detectedType,
  directory = curatedStorageDir,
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
      return `/uploads/curated-providers/${filename}`;
    } catch (error) {
      if (error.code !== "EEXIST") throw error;
    }
  }
  throw new Error("Unable to store curated provider image.");
};

export const removeStoredCuratedImage = async (
  profileImageUrl,
  directory = curatedStorageDir
) => {
  if (
    typeof profileImageUrl !== "string" ||
    !profileImageUrl.startsWith("/uploads/curated-providers/")
  ) {
    return;
  }
  const filename = profileImageUrl.replace("/uploads/curated-providers/", "");
  if (!CURATED_IMAGE_FILENAME_REGEX.test(filename)) return;
  const targetPath = resolveImagePath(directory, filename);
  await fs.rm(targetPath, { force: true });
};
