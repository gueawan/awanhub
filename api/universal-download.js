/* Vercel Serverless Function: /api/universal-download
 * Proxy streaming aman dengan header Content-Disposition: attachment
 * agar tombol "Unduh Sekarang" langsung mengunduh berkas tanpa kendala CORS.
 */

import { isAllowedPublicUrl, sanitizeFilename } from "./universal-resolve.js";

const DOWNLOAD_TIMEOUT_MS = 20000;
const MAX_STREAM_BYTES = 120 * 1024 * 1024;
const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/133.0.0.0 Safari/537.36";

function getPlatformReferer(targetUrl) {
  try {
    const host = new URL(targetUrl).hostname.toLowerCase();
    if (/instagram|cdninstagram|fbcdn/.test(host)) return "https://www.instagram.com/";
    if (/tiktok|tikwm|musical\.ly|byteoversea/.test(host)) return "https://www.tiktok.com/";
    if (/twimg|twitter|x\.com/.test(host)) return "https://x.com/";
    if (/pinimg|pinterest/.test(host)) return "https://www.pinterest.com/";
    if (/facebook|fbcdn/.test(host)) return "https://www.facebook.com/";
    if (/ytimg|googlevideo|youtube/.test(host)) return "https://www.youtube.com/";
  } catch {
    // Abaikan
  }
  return "";
}

function extFromMime(mime) {
  const ct = String(mime || "").toLowerCase().split(";")[0].trim();
  if (ct === "video/mp4") return ".mp4";
  if (ct === "video/webm") return ".webm";
  if (ct === "video/quicktime") return ".mov";
  if (ct === "audio/mpeg" || ct === "audio/mp3") return ".mp3";
  if (ct === "audio/mp4" || ct === "audio/x-m4a") return ".m4a";
  if (ct === "audio/webm") return ".webm";
  if (ct === "audio/ogg") return ".ogg";
  if (ct === "audio/wav") return ".wav";
  if (ct === "image/png") return ".png";
  if (ct === "image/webp") return ".webp";
  if (ct === "image/gif") return ".gif";
  if (ct === "image/jpeg" || ct === "image/jpg") return ".jpg";
  return "";
}

function ensureSafeFilenameWithExt(rawName, mime, expect) {
  const fallbackBase = expect === "audio" ? "awan-audio" : (expect === "image" ? "awan-sampul" : "awan-video");
  let clean = sanitizeFilename(rawName, fallbackBase);
  const ext = extFromMime(mime);
  if (ext && !/\.[a-z0-9]{2,5}$/i.test(clean)) {
    clean += ext;
  } else if (ext && expect === "video" && /\.(?:jpe?g|png|webp|gif)$/i.test(clean)) {
    clean = clean.replace(/\.[a-z0-9]{2,5}$/i, ext);
  }
  return clean;
}

function validateUpstreamMime(contentType, expect) {
  const ct = String(contentType || "").toLowerCase().split(";")[0].trim();
  if (!ct) return { ok: true };
  if (ct.startsWith("text/html") || ct.startsWith("application/xhtml")) {
    return {
      ok: false,
      message: "Tautan media kedaluwarsa atau diblokir oleh server sumber (mengembalikan halaman HTML)."
    };
  }
  if (expect === "video" && ct.startsWith("image/")) {
    return {
      ok: false,
      message: "Berkas dari server sumber berupa gambar, bukan video. Unduhan dibatalkan agar tidak salah format."
    };
  }
  if (expect === "audio" && ct.startsWith("image/")) {
    return {
      ok: false,
      message: "Berkas dari server sumber berupa gambar, bukan audio. Unduhan dibatalkan."
    };
  }
  return { ok: true };
}

function sendJsonError(res, status, code, message, isHead) {
  if (res.headersSent) {
    res.end();
    return;
  }
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  if (code) {
    res.setHeader("X-Awan-Error-Code", String(code));
  }
  if (isHead) {
    return res.status(status).end();
  }
  res.status(status).json({
    status: "error",
    httpStatus: status,
    error: { code, httpStatus: status, message }
  });
}

function readQueryParam(req, key) {
  const q = req && req.query && req.query[key];
  if (Array.isArray(q)) return String(q[0] || "").trim();
  if (typeof q === "string") return q.trim();
  try {
    const parsed = new URL(req.url || "", "http://localhost");
    return (parsed.searchParams.get(key) || "").trim();
  } catch {
    return "";
  }
}

export default async function handler(req, res) {
  const method = String((req && req.method) || "GET").toUpperCase();
  if (method === "OPTIONS") {
    res.setHeader("Allow", "GET, HEAD, OPTIONS");
    return res.status(204).end();
  }
  if (method !== "GET" && method !== "HEAD") {
    return sendJsonError(res, 405, "method_not_allowed", "Gunakan metode GET atau HEAD untuk mengunduh berkas.");
  }

  const rawUrl = readQueryParam(req, "url");
  const rawFilename = readQueryParam(req, "filename");
  const expect = readQueryParam(req, "expect").toLowerCase();

  const isHead = method === "HEAD";
  if (!isAllowedPublicUrl(rawUrl)) {
    return sendJsonError(res, 400, "invalid_url", "URL media tidak valid atau tidak diizinkan untuk diunduh.", isHead);
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), DOWNLOAD_TIMEOUT_MS);
  const onClose = () => controller.abort();
  if (typeof res.on === "function") {
    res.on("close", onClose);
  }

  try {
    const headers = {
      "User-Agent": USER_AGENT,
      Accept: "*/*"
    };
    const referer = getPlatformReferer(rawUrl);
    if (referer) headers.Referer = referer;
    if (method === "HEAD") {
      headers.Range = "bytes=0-0";
    }

    /* Pakai GET Range 0-0 saat preflight HEAD agar tetap jalan pada CDN yang menolak HEAD */
    const upstreamRes = await fetch(rawUrl, {
      method: "GET",
      headers,
      redirect: "follow",
      signal: controller.signal
    });

    if (upstreamRes.url && !isAllowedPublicUrl(upstreamRes.url)) {
      if (upstreamRes.body && typeof upstreamRes.body.cancel === "function") {
        upstreamRes.body.cancel().catch(() => {});
      }
      return sendJsonError(res, 403, "blocked_redirect", "Tujuan pengalihan tautan tidak diizinkan.", isHead);
    }

    if (!upstreamRes.ok && upstreamRes.status !== 206) {
      if (upstreamRes.body && typeof upstreamRes.body.cancel === "function") {
        upstreamRes.body.cancel().catch(() => {});
      }
      return sendJsonError(
        res,
        upstreamRes.status >= 400 && upstreamRes.status < 600 ? upstreamRes.status : 502,
        `http_${upstreamRes.status}`,
        `Server media menolak permintaan unduhan (HTTP ${upstreamRes.status}). Tautan mungkin sudah kedaluwarsa, coba proses ulang.`,
        isHead
      );
    }

    const contentType = upstreamRes.headers.get("content-type") || "application/octet-stream";
    const mimeCheck = validateUpstreamMime(contentType, expect);
    if (!mimeCheck.ok) {
      if (upstreamRes.body && typeof upstreamRes.body.cancel === "function") {
        upstreamRes.body.cancel().catch(() => {});
      }
      return sendJsonError(res, 422, "mime_mismatch", mimeCheck.message, isHead);
    }

    const finalFilename = ensureSafeFilenameWithExt(rawFilename, contentType, expect);
    const asciiName = finalFilename.replace(/["\\\r\n]/g, "_");
    const encodedName = encodeURIComponent(finalFilename);

    res.setHeader("Content-Type", contentType);
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${asciiName}"; filename*=UTF-8''${encodedName}`
    );
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Awan-Media-Type", contentType.split(";")[0].trim());

    if (method === "HEAD") {
      if (upstreamRes.body && typeof upstreamRes.body.cancel === "function") {
        upstreamRes.body.cancel().catch(() => {});
      }
      return res.status(200).end();
    }

    const contentLength = upstreamRes.headers.get("content-length");
    if (contentLength && Number(contentLength) > 0 && Number(contentLength) <= MAX_STREAM_BYTES) {
      res.setHeader("Content-Length", contentLength);
    }

    res.status(200);
    if (!upstreamRes.body || typeof upstreamRes.body.getReader !== "function") {
      const buf = Buffer.from(await upstreamRes.arrayBuffer());
      res.end(buf);
      return;
    }

    const reader = upstreamRes.body.getReader();
    let totalBytes = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      totalBytes += value.byteLength;
      if (totalBytes > MAX_STREAM_BYTES) {
        await reader.cancel().catch(() => {});
        break;
      }
      if (!res.writableEnded) {
        const canContinue = res.write(Buffer.from(value));
        if (!canContinue && typeof res.once === "function") {
          await new Promise((resolve) => res.once("drain", resolve));
        }
      }
    }
    if (!res.writableEnded) res.end();
  } catch (err) {
    const isTimeout = err && (err.name === "AbortError" || err.name === "TimeoutError");
    if (isTimeout) {
      return sendJsonError(res, 504, "download_timeout", "Waktu tunggu unduhan dari server media habis. Coba ulangi.", isHead);
    }
    const detail = err && err.message ? String(err.message).slice(0, 120) : "gangguan jaringan";
    return sendJsonError(res, 502, "download_failed", `Gagal mengunduh berkas dari server sumber (${detail}).`, isHead);
  } finally {
    clearTimeout(timer);
    if (typeof res.off === "function") {
      res.off("close", onClose);
    }
  }
}
