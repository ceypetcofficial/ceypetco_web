const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const express = require("express");
let sharp = null;
try {
  sharp = require("sharp");
} catch (error) {
  console.warn("sharp is unavailable; serving original uploaded images:", error.message);
}

const router = express.Router();
const SOURCE_DIR = path.resolve(__dirname, "../../uploads/images");
const CACHE_DIR = path.resolve(__dirname, "../../uploads-cache/images");
const CACHE_VERSION = "v2";
const SUPPORTED_EXTENSIONS = new Set([".jpg", ".jpeg", ".png", ".webp", ".avif"]);
const ALLOWED_WIDTHS = [480, 768, 1024, 1280, 1600, 1920];
const activeConversions = new Map();

const containedImagePath = (filename) => {
  if (!filename || filename !== path.basename(filename) || filename.includes("\0")) return null;
  if (!SUPPORTED_EXTENSIONS.has(path.extname(filename).toLowerCase())) return null;
  const resolved = path.resolve(SOURCE_DIR, filename);
  return resolved.startsWith(`${SOURCE_DIR}${path.sep}`) ? resolved : null;
};

const requestedWidth = (value) => {
  const width = Number.parseInt(value, 10);
  if (!Number.isFinite(width)) return 1600;
  return ALLOWED_WIDTHS.reduce((nearest, candidate) => (
    Math.abs(candidate - width) < Math.abs(nearest - width) ? candidate : nearest
  ), ALLOWED_WIDTHS[0]);
};

const cachePathFor = (filename, width) => {
  const key = crypto
    .createHash("sha256")
    .update(`${CACHE_VERSION}:${filename}:${width}`)
    .digest("hex")
    .slice(0, 24);
  return path.join(CACHE_DIR, `${key}-${width}.webp`);
};

const ensureOptimizedImage = async (source, target, width) => {
  try {
    await fs.promises.access(target, fs.constants.R_OK);
    return target;
  } catch {
    // Generate the cached rendition below.
  }

  if (activeConversions.has(target)) return activeConversions.get(target);

  const conversion = (async () => {
    await fs.promises.mkdir(CACHE_DIR, { recursive: true });
    const temporary = `${target}.${process.pid}.${crypto.randomBytes(6).toString("hex")}.tmp`;
    try {
      await sharp(source, { failOn: "error", limitInputPixels: 80_000_000 })
        .rotate()
        .resize({ width, withoutEnlargement: true, fit: "inside" })
        .webp({ quality: 78, effort: 2, smartSubsample: true })
        .toFile(temporary);
      await fs.promises.rename(temporary, target);
      return target;
    } finally {
      await fs.promises.rm(temporary, { force: true }).catch(() => {});
    }
  })();

  activeConversions.set(target, conversion);
  try {
    return await conversion;
  } finally {
    activeConversions.delete(target);
  }
};

router.get("/:filename", async (req, res) => {
  const source = containedImagePath(req.params.filename);
  if (!source) return res.status(404).end();

  try {
    await fs.promises.access(source, fs.constants.R_OK);
  } catch {
    return res.status(404).end();
  }

  const width = requestedWidth(req.query.width);
  const target = cachePathFor(req.params.filename, width);

  if (!sharp) {
    res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
    return res.sendFile(source);
  }

  try {
    await ensureOptimizedImage(source, target, width);
    res.type("image/webp");
    res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
    return res.sendFile(target, { maxAge: "1y", immutable: true });
  } catch (error) {
    console.error("Image optimization failed:", error);
    // A malformed or unusual source must not leave the public page without an
    // image. Fall back to the validated original while retaining browser cache.
    res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
    return res.sendFile(source);
  }
});

module.exports = router;
