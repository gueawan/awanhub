/* ============================================================
   Vercel Serverless Function: /api/photobooth-pair
   Menyimpan dan memuat sesi foto sisi kiri (WebP ringan) untuk
   mode Bersama Pasangan (Jarak Jauh) di Photo Booth AWAN Hub.
   Dilengkapi validasi tipe data URI ketat, batas ukuran payload,
   sanitasi ID, dan batas TTL memori/tmp agar aman di produksi.
   ============================================================ */

import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const STORE_TTL_MS = 2 * 60 * 60 * 1000; // 2 jam
const MAX_SESSIONS = 120;
const MAX_PHOTOS = 4;
const MAX_SINGLE_PHOTO_CHARS = 180_000;
const MAX_TOTAL_PAYLOAD_CHARS = 760_000;
const PAIR_ID_REGEX = /^[A-Za-z0-9_-]{8,32}$/;
const ALLOWED_IMAGE_DATA_URI = /^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/=]+$/;

const ALLOWED_FRAMES = new Set([
  "minimal", "polaroid", "lace", "filmstrip", "kraft",
  "pastel", "neon", "letter", "grid", "ribbon",
  "cloudSky", "daisyGarden", "y2kChrome", "strawberryMilk"
]);
const ALLOWED_SLOT_SHAPES = new Set([
  "rounded", "circle", "heart", "star", "cloud",
  "flower", "pill", "stamp", "arch"
]);
const ALLOWED_FILTERS = new Set([
  "normal", "bwClassic", "bwContrast", "sepia", "vintage90",
  "softGlow", "golden", "coolTone", "fadedRetro", "softPink",
  "dreamyGlow", "y2kCyber", "ccd2000s", "fisheye", "kaleidoscope",
  "vhsGlitch", "duotonePastel", "halftoneComic", "warmKodak", "coolFuji"
]);
const ALLOWED_DECORS = new Set([
  "none", "sparkles", "ribbonHearts", "starsSnow",
  "retroStickers", "autoDate", "greeting", "poseGuide",
  "catBunnyEars", "coquetteBow", "cloudsRainbow", "daisyCherry",
  "kawaiiSparkle", "crownStars", "retroGlasses", "comicBubbles"
]);
const ALLOWED_RATIOS = new Set(["4:3", "1:1", "3:4"]);

const memoryStore = new Map();
const TMP_DIR = path.resolve(os.tmpdir(), "awan-photobooth-pair");

export function isValidPairId(id) {
  return typeof id === "string" && PAIR_ID_REGEX.test(id);
}

export function isValidPhotoDataUri(value) {
  return (
    typeof value === "string" &&
    value.length >= 32 &&
    value.length <= MAX_SINGLE_PHOTO_CHARS &&
    ALLOWED_IMAGE_DATA_URI.test(value)
  );
}

export function sanitizeCaption(raw) {
  if (typeof raw !== "string") return "";
  return raw.replace(/[\u0000-\u001F\u007F<>]/g, "").trim().slice(0, 60);
}

export function validatePairPayload(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { ok: false, error: "Format data sesi tidak valid." };
  }
  const photos = body.photos;
  if (!Array.isArray(photos) || photos.length < 1 || photos.length > MAX_PHOTOS) {
    return { ok: false, error: "Harus menyertakan 1 sampai 4 foto sisi kiri." };
  }

  let totalChars = 0;
  const cleanPhotos = [];
  for (let i = 0; i < photos.length; i++) {
    const item = photos[i];
    if (!isValidPhotoDataUri(item)) {
      return { ok: false, error: "Format gambar tidak didukung atau ukuran terlalu besar (maks 180 KB per foto)." };
    }
    totalChars += item.length;
    if (totalChars > MAX_TOTAL_PAYLOAD_CHARS) {
      return { ok: false, error: "Total ukuran 4 foto melebihi batas aman (760 KB)." };
    }
    cleanPhotos.push(item);
  }

  const frame = ALLOWED_FRAMES.has(body.frame) ? body.frame : "polaroid";
  const slotShape = ALLOWED_SLOT_SHAPES.has(body.slotShape) ? body.slotShape : "rounded";
  const filter = ALLOWED_FILTERS.has(body.filter) ? body.filter : "normal";
  const decor = ALLOWED_DECORS.has(body.decor) ? body.decor : "none";
  const ratio = ALLOWED_RATIOS.has(body.ratio) ? body.ratio : "4:3";
  const caption = sanitizeCaption(body.caption);

  return {
    ok: true,
    data: {
      photos: cleanPhotos,
      frame,
      slotShape,
      filter,
      decor,
      ratio,
      caption
    }
  };
}

function purgeExpiredMemory() {
  const now = Date.now();
  for (const [key, entry] of memoryStore.entries()) {
    if (!entry || entry.expiresAt <= now) {
      memoryStore.delete(key);
    }
  }
  while (memoryStore.size > MAX_SESSIONS) {
    const oldestKey = memoryStore.keys().next().value;
    if (!oldestKey) break;
    memoryStore.delete(oldestKey);
  }
}

function resolveSafeTmpPath(pairId) {
  if (!isValidPairId(pairId)) return null;
  const resolved = path.resolve(TMP_DIR, pairId + ".json");
  if (!resolved.startsWith(TMP_DIR + path.sep)) return null;
  return resolved;
}

function saveSession(id, payload) {
  purgeExpiredMemory();
  const record = {
    id,
    createdAt: Date.now(),
    expiresAt: Date.now() + STORE_TTL_MS,
    ...payload
  };
  memoryStore.set(id, record);
  try {
    fs.mkdirSync(TMP_DIR, { recursive: true });
    const filePath = resolveSafeTmpPath(id);
    if (filePath) {
      fs.writeFileSync(filePath, JSON.stringify(record), "utf8");
    }
  } catch {
    // Tetap gunakan penyimpanan memori jika sistem berkas tidak bisa ditulis
  }
  return record;
}

function loadSession(id) {
  purgeExpiredMemory();
  const cached = memoryStore.get(id);
  if (cached && cached.expiresAt > Date.now()) {
    return cached;
  }
  try {
    const filePath = resolveSafeTmpPath(id);
    if (filePath && fs.existsSync(filePath)) {
      const parsed = JSON.parse(fs.readFileSync(filePath, "utf8"));
      if (parsed && parsed.expiresAt > Date.now() && Array.isArray(parsed.photos)) {
        memoryStore.set(id, parsed);
        return parsed;
      }
      try { fs.unlinkSync(filePath); } catch {}
    }
  } catch {
    // Abaikan kesalahan baca berkas sementara
  }
  return null;
}

export function clearMemorySessionsForTest() {
  memoryStore.clear();
}

function parseRequestBody(req) {
  if (req && req.body && typeof req.body === "object") {
    return req.body;
  }
  if (req && typeof req.body === "string") {
    try {
      return JSON.parse(req.body);
    } catch {
      return null;
    }
  }
  return null;
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");

  if (req.method === "OPTIONS") {
    res.setHeader("Allow", "GET, POST, OPTIONS");
    return res.status(204).end();
  }

  if (req.method === "POST") {
    const body = parseRequestBody(req);
    const validated = validatePairPayload(body);
    if (!validated.ok) {
      return res.status(400).json({ ok: false, error: validated.error });
    }
    const id = crypto.randomBytes(9).toString("base64url");
    const saved = saveSession(id, validated.data);
    return res.status(201).json({
      ok: true,
      id: saved.id,
      expiresAt: saved.expiresAt,
      photoCount: saved.photos.length
    });
  }

  if (req.method === "GET") {
    const id = req.query && typeof req.query.id === "string" ? req.query.id.trim() : "";
    if (!isValidPairId(id)) {
      return res.status(400).json({ ok: false, error: "ID tautan pasangan tidak valid." });
    }
    const session = loadSession(id);
    if (!session) {
      return res.status(404).json({ ok: false, error: "Sesi pasangan tidak ditemukan atau sudah kedaluwarsa." });
    }
    return res.status(200).json({
      ok: true,
      id: session.id,
      photos: session.photos,
      frame: session.frame,
      slotShape: session.slotShape || "rounded",
      filter: session.filter,
      decor: session.decor,
      ratio: session.ratio,
      caption: session.caption,
      createdAt: session.createdAt,
      expiresAt: session.expiresAt
    });
  }

  res.setHeader("Allow", "GET, POST, OPTIONS");
  return res.status(405).json({ ok: false, error: "Metode HTTP tidak diizinkan." });
}
