/* Vercel Serverless Function: /api/universal-resolve
 * Resolver All-in-One Downloader sisi server dengan validasi ketat tipe media
 * (video / audio / thumbnail) dan pelaporan galat Bahasa Indonesia yang jujur.
 */

const FETCH_TIMEOUT_MS = 5000;
const DIRECT_FALLBACK_TIMEOUT_MS = 6500;
const PROBE_TIMEOUT_MS = 3500;
const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/133.0.0.0 Safari/537.36";

const BROWSER_HTML_HEADERS = {
  "User-Agent": USER_AGENT,
  Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
  "Accept-Language": "id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7",
  "Sec-Fetch-Dest": "document",
  "Sec-Fetch-Mode": "navigate",
  "Sec-Fetch-Site": "none",
  "Upgrade-Insecure-Requests": "1"
};

const JSON_API_HEADERS = {
  "User-Agent": USER_AGENT,
  Accept: "application/json",
  "Accept-Language": "id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7"
};

const DEFAULT_COBALT_INSTANCES = [
  "https://api.cobalt.tools/",
  "https://cobalt-backend.canine.tools/",
  "https://cobalt-api.meowing.de/"
];

const DEFAULT_PIPED_INSTANCES = [
  "https://api.piped.private.coffee"
];

const DEFAULT_INVIDIOUS_INSTANCES = [
  "https://yt.chocolatemoo53.com"
];

let cachedInvidiousHosts = {
  fetchedAt: 0,
  hosts: []
};

const PRIVATE_HOST_PATTERNS = [
  /^localhost$/i,
  /\.localhost$/i,
  /\.local$/i,
  /\.internal$/i,
  /\.home\.arpa$/i,
  /^metadata\.google\.internal$/i
];

function isPrivateOrReservedIpv4(host) {
  const m = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (!m) return false;
  const a = Number(m[1]);
  const b = Number(m[2]);
  if (a === 10 || a === 127 || a === 0) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  if (a >= 224) return true;
  return false;
}

export function isAllowedPublicUrl(raw) {
  if (typeof raw !== "string" || !raw.trim() || raw.length > 2048) return false;
  let parsed;
  try {
    parsed = new URL(raw.trim());
  } catch {
    return false;
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return false;
  if (parsed.username || parsed.password) return false;

  const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (!host || !host.includes(".")) return false;

  if (/^\d+\.\d+\.\d+\.\d+$/.test(host) || host.includes(":") || /^\d+$/.test(host)) {
    return false;
  }
  if (isPrivateOrReservedIpv4(host)) return false;
  if (PRIVATE_HOST_PATTERNS.some((rx) => rx.test(host))) return false;

  return true;
}

export function getCobaltInstances(envInstances) {
  const list = [];
  const rawEnv = typeof envInstances === "string"
    ? envInstances
    : (typeof process !== "undefined" && process.env && process.env.COBALT_INSTANCES) || "";
  if (rawEnv.trim()) {
    for (const entry of rawEnv.split(",")) {
      const clean = entry.trim();
      if (isAllowedPublicUrl(clean)) {
        const normalized = clean.endsWith("/") ? clean : clean + "/";
        if (!list.includes(normalized)) list.push(normalized);
      }
    }
  }
  for (const fallback of DEFAULT_COBALT_INSTANCES) {
    if (!list.includes(fallback)) list.push(fallback);
  }
  return list;
}

export function detectMediaPlatform(urlStr) {
  try {
    const u = new URL(urlStr);
    const host = u.hostname.toLowerCase().replace(/^www\./, "");
    if (/(^|\.)(tiktok\.com|tiktokv\.com)$/.test(host)) return "tiktok";
    if (/(^|\.)(youtube\.com|youtu\.be|youtube-nocookie\.com)$/.test(host)) return "youtube";
    if (/(^|\.)(x\.com|twitter\.com|fxtwitter\.com|vxtwitter\.com)$/.test(host)) return "x";
    if (/(^|\.)(instagram\.com|instagr\.am)$/.test(host)) return "instagram";
    if (/(^|\.)(facebook\.com|fb\.watch|fb\.com)$/.test(host)) return "facebook";
    if (/(^|\.)(pinterest\.com|pin\.it)$/.test(host)) return "pinterest";
  } catch {
    // Abaikan URL tidak valid
  }
  return "web";
}

export function resolveRequestedKind(preset, downloadMode) {
  const p = String(preset || "").toLowerCase();
  const dm = String(downloadMode || "").toLowerCase();
  if (p === "thumb" || p === "thumbnail" || p === "cover") return "thumbnail";
  if (p === "audio" || dm === "audio") return "audio";
  return "video";
}

export function buildCobaltRequestBody(cleanUrl, options = {}) {
  const preset = String(options.preset || "").toLowerCase();
  const downloadMode =
    options.downloadMode === "audio" || preset === "audio" ? "audio" : "auto";
  const body = {
    url: cleanUrl,
    downloadMode,
    filenameStyle: "pretty"
  };
  if (downloadMode === "audio") {
    body.audioFormat = options.audioFormat === "wav" || options.audioFormat === "ogg" ? options.audioFormat : "mp3";
  } else {
    const q = String(options.videoQuality || preset || "max");
    body.videoQuality = ["2160", "1440", "1080", "720", "480", "360"].includes(q) ? q : "max";
    body.tiktokFullAudio = true;
  }
  return body;
}

function formatHttpStatusLabel(status, extraCode = "") {
  const s = Number(status) || 0;
  let base = s ? `HTTP ${s}` : "Galat";
  if (s === 400) base = "HTTP 400 Permintaan Tidak Valid";
  else if (s === 401) base = "HTTP 401 Butuh Autentikasi";
  else if (s === 403) base = "HTTP 403 Diblokir";
  else if (s === 404) base = "HTTP 404 Tidak Ditemukan";
  else if (s === 410) base = "HTTP 410 Tautan Kedaluwarsa";
  else if (s === 422) base = "HTTP 422 Format Tidak Sesuai";
  else if (s === 429) base = "HTTP 429 Batas Permintaan";
  else if (s === 500) base = "HTTP 500 Galat Server";
  else if (s === 502) base = "HTTP 502 Gangguan Gateway";
  else if (s === 503) base = "HTTP 503 Layanan Tidak Tersedia";
  else if (s === 504) base = "HTTP 504 Waktu Habis";
  const cleanExtra = String(extraCode || "").trim();
  if (cleanExtra && cleanExtra !== `http_${s}`) {
    return `${base} (${cleanExtra})`;
  }
  return base;
}

function formatFetchError(err, timeoutMs) {
  const isTimeout = err && (err.name === "AbortError" || err.name === "TimeoutError");
  if (isTimeout) {
    return { status: 504, code: "timeout", reason: `Waktu habis (${timeoutMs}ms)` };
  }
  const causeCode = err && err.cause && err.cause.code ? String(err.cause.code) : "";
  const msg = causeCode || (err && err.message ? String(err.message).slice(0, 80) : "fetch_failed");
  return { status: 0, code: "network_error", reason: `Gangguan jaringan (${msg})` };
}

async function fetchWithTimeout(url, options = {}, timeoutMs = FETCH_TIMEOUT_MS, fetchFn = fetch) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetchFn(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

function sanitizeMediaUrl(u, baseOrigin = "") {
  const s = String(u || "").trim();
  if (!s) return "";
  if (/^https?:\/\//i.test(s)) return s;
  if (s.startsWith("//")) return "https:" + s;
  if (s.startsWith("/") && baseOrigin) return baseOrigin.replace(/\/+$/, "") + s;
  return "";
}

function unescapeHtmlAndJsonUrl(raw) {
  if (!raw) return "";
  return String(raw)
    .replace(/\\u0026/gi, "&")
    .replace(/\\u002F/gi, "/")
    .replace(/\\u003D/gi, "=")
    .replace(/\\\//g, "/")
    .replace(/&amp;/gi, "&")
    .trim();
}

export function sanitizeFilename(name, fallback) {
  const clean = String(name || "")
    .replace(/[^\w.\- ()]+/g, "_")
    .replace(/\s+/g, "_")
    .slice(0, 90)
    .trim();
  return clean || fallback;
}

function extractYouTubeId(urlStr) {
  try {
    const u = new URL(urlStr);
    const host = u.hostname.toLowerCase();
    if (host.includes("youtu.be")) return u.pathname.replace(/^\/+/, "").split("/")[0];
    if (u.searchParams.get("v")) return u.searchParams.get("v");
    const m = u.pathname.match(/\/(shorts|embed|live)\/([a-zA-Z0-9_-]{6,})/);
    if (m) return m[2];
  } catch {
    // Abaikan
  }
  return "";
}

function extractMetaContent(html, propName) {
  const escaped = propName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const rx1 = new RegExp(`<meta[^>]+(?:property|name)=["']${escaped}["'][^>]+content=["']([^"']+)["']`, "i");
  const rx2 = new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${escaped}["']`, "i");
  const m = html.match(rx1) || html.match(rx2);
  return m ? unescapeHtmlAndJsonUrl(m[1]) : "";
}

function parseQualityHeight(label) {
  const m = String(label || "").match(/(\d{3,4})p/i);
  return m ? Number(m[1]) : 0;
}

function pickBestStreamByPreset(streams, preset) {
  if (!Array.isArray(streams) || !streams.length) return null;
  const targetMax = preset === "720" ? 720 : preset === "1080" ? 1080 : 4320;
  const sorted = streams
    .map((item) => ({
      item,
      height: Number(item.height) || parseQualityHeight(item.qualityLabel || item.quality)
    }))
    .sort((a, b) => b.height - a.height);

  const within = sorted.find((entry) => entry.height > 0 && entry.height <= targetMax);
  return (within && within.item) || sorted[0].item;
}

/* ---------- Validasi Ketat Tipe Media (Anti Silent Fallback ke Gambar) ---------- */

const IMAGE_EXT_RE = /\.(?:jpe?g|png|webp|avif|gif|bmp|heic|heif|svg)(?:$|[?#])/i;
const VIDEO_EXT_RE = /\.(?:mp4|webm|mov|m4v|mkv)(?:$|[?#])/i;
const AUDIO_EXT_RE = /\.(?:mp3|m4a|aac|ogg|opus|wav|flac)(?:$|[?#])/i;

export function inferMediaKindFromUrl(urlStr, filename = "", mimeHint = "") {
  const mime = String(mimeHint || "").toLowerCase().split(";")[0].trim();
  if (mime.startsWith("image/")) return "image";
  if (mime.startsWith("video/")) return "video";
  if (mime.startsWith("audio/")) return "audio";

  const rawUrl = String(urlStr || "").trim();
  const fn = String(filename || "").trim();

  let pathname = "";
  let host = "";
  let search = "";
  try {
    const parsed = new URL(rawUrl);
    pathname = parsed.pathname.toLowerCase();
    host = parsed.hostname.toLowerCase();
    search = parsed.search.toLowerCase();
  } catch {
    pathname = rawUrl.toLowerCase();
  }

  /* Cek pola URL yang pasti gambar terlebih dahulu */
  if (
    IMAGE_EXT_RE.test(pathname) ||
    /[?&](?:format|fm|ext)=(?:jpe?g|png|webp|avif|gif)\b/i.test(search) ||
    /[?&](?:mime|mime_type)=image/i.test(search)
  ) {
    return "image";
  }
  if (/^i\.ytimg\.com$|^i\.pinimg\.com$|^pbs\.twimg\.com$/i.test(host) && !pathname.includes("/video")) {
    return "image";
  }
  if (IMAGE_EXT_RE.test(fn) && !VIDEO_EXT_RE.test(pathname) && !AUDIO_EXT_RE.test(pathname)) {
    return "image";
  }

  /* Cek pola URL audio */
  if (AUDIO_EXT_RE.test(pathname) || /[?&](?:mime|mime_type)=audio/i.test(search)) {
    return "audio";
  }
  if (AUDIO_EXT_RE.test(fn) && !VIDEO_EXT_RE.test(pathname)) {
    return "audio";
  }

  /* Cek pola URL video */
  if (
    VIDEO_EXT_RE.test(pathname) ||
    /[?&](?:mime|mime_type)=video/i.test(search) ||
    /video\.twimg\.com|v\d*\.pinimg\.com\/videos\/|tikwm\.com\/video\/media|videoplayback/i.test(rawUrl)
  ) {
    return "video";
  }
  if (VIDEO_EXT_RE.test(fn)) {
    return "video";
  }

  return "unknown";
}

function defaultMimeForKind(kind, urlStr = "", filename = "") {
  const combined = `${urlStr} ${filename}`.toLowerCase();
  if (kind === "image") {
    if (/\.png\b/.test(combined)) return "image/png";
    if (/\.webp\b/.test(combined)) return "image/webp";
    return "image/jpeg";
  }
  if (kind === "audio") {
    if (/\.m4a\b/.test(combined)) return "audio/mp4";
    if (/\.webm\b/.test(combined)) return "audio/webm";
    if (/\.wav\b/.test(combined)) return "audio/wav";
    if (/\.ogg\b/.test(combined)) return "audio/ogg";
    return "audio/mpeg";
  }
  if (/\.webm\b/.test(combined)) return "video/webm";
  return "video/mp4";
}

async function probeMediaContentType(url, fetchFn, timeoutMs = PROBE_TIMEOUT_MS) {
  if (!isAllowedPublicUrl(url)) return "";
  try {
    const headRes = await fetchWithTimeout(
      url,
      { method: "HEAD", headers: { "User-Agent": USER_AGENT, Accept: "*/*" }, redirect: "follow" },
      timeoutMs,
      fetchFn
    );
    const ct = String((headRes.headers && headRes.headers.get("content-type")) || "").toLowerCase().split(";")[0].trim();
    if (headRes.ok && ct) return ct;
    if (headRes.status === 405 || headRes.status === 403 || !ct) {
      const rangeRes = await fetchWithTimeout(
        url,
        {
          method: "GET",
          headers: { "User-Agent": USER_AGENT, Accept: "*/*", Range: "bytes=0-0" },
          redirect: "follow"
        },
        timeoutMs,
        fetchFn
      );
      const rct = String((rangeRes.headers && rangeRes.headers.get("content-type")) || "").toLowerCase().split(";")[0].trim();
      if (rangeRes.body && typeof rangeRes.body.cancel === "function") {
        rangeRes.body.cancel().catch(() => {});
      }
      if ((rangeRes.ok || rangeRes.status === 206) && rct) return rct;
    }
  } catch {
    // Abaikan jika probe jaringan gagal; fallback ke inferensi URL/ekstensi
  }
  return "";
}

function recordThumb(ctx, thumbUrl, platform) {
  const safe = sanitizeMediaUrl(thumbUrl);
  if (!safe) return;
  if (!ctx.fallbackThumb) {
    ctx.fallbackThumb = {
      url: safe,
      filename: `${platform || "awan"}_sampul.jpg`,
      mediaType: "image",
      mimeType: defaultMimeForKind("image", safe)
    };
  }
}

export async function validateResolvedCandidate(candidate, requestedKind, ctx, fetchFn, skipProbe = false) {
  if (!candidate || typeof candidate !== "object") return null;

  if (candidate.thumb) {
    recordThumb(ctx, candidate.thumb, ctx.platform);
  }

  /* Validasi mode picker (carousel / multi-media) */
  if (candidate.status === "picker" && Array.isArray(candidate.picker)) {
    const normalizedItems = candidate.picker
      .map((item) => {
        const safeUrl = sanitizeMediaUrl(item && item.url);
        if (!safeUrl) return null;
        const inferred = inferMediaKindFromUrl(safeUrl, "", "");
        const declared = item && item.type === "photo" ? "image" : (item && item.type === "video" ? "video" : inferred);
        const finalType = inferred === "image" ? "image" : (declared === "image" ? "image" : "video");
        const safeThumb = sanitizeMediaUrl(item && item.thumb) || (finalType === "image" ? safeUrl : "");
        if (safeThumb) recordThumb(ctx, safeThumb, ctx.platform);
        return {
          type: finalType === "image" ? "photo" : "video",
          mediaType: finalType,
          mimeType: defaultMimeForKind(finalType, safeUrl),
          url: safeUrl,
          thumb: safeThumb
        };
      })
      .filter(Boolean);

    if (requestedKind === "thumbnail") {
      const firstThumb = (normalizedItems[0] && (normalizedItems[0].thumb || normalizedItems[0].url)) || (ctx.fallbackThumb && ctx.fallbackThumb.url);
      if (!firstThumb) return null;
      return {
        status: "redirect",
        url: firstThumb,
        thumb: firstThumb,
        filename: `${ctx.platform || "media"}_sampul.jpg`,
        mediaType: "image",
        mimeType: defaultMimeForKind("image", firstThumb),
        provider: candidate.provider || "Resolver",
        source: candidate.source || "picker-thumb"
      };
    }

    if (requestedKind === "audio") {
      const audioUrl = sanitizeMediaUrl(candidate.audio);
      if (audioUrl && inferMediaKindFromUrl(audioUrl) !== "image") {
        return {
          status: "redirect",
          url: audioUrl,
          thumb: (ctx.fallbackThumb && ctx.fallbackThumb.url) || "",
          filename: sanitizeFilename(candidate.filename, `${ctx.platform || "media"}_audio.mp3`),
          mediaType: "audio",
          mimeType: defaultMimeForKind("audio", audioUrl),
          provider: candidate.provider || "Resolver",
          source: candidate.source || "picker-audio"
        };
      }
      ctx.photoOnlyDetected = normalizedItems.length > 0 && normalizedItems.every((i) => i.mediaType === "image");
      return null;
    }

    /* requestedKind === "video": HANYA terima item video asli */
    const videoItems = normalizedItems.filter((i) => i.mediaType === "video");
    if (videoItems.length === 0) {
      if (normalizedItems.length > 0) ctx.photoOnlyDetected = true;
      return null;
    }
    if (videoItems.length === 1) {
      return {
        status: "redirect",
        url: videoItems[0].url,
        thumb: videoItems[0].thumb || (ctx.fallbackThumb && ctx.fallbackThumb.url) || "",
        audio: sanitizeMediaUrl(candidate.audio),
        filename: sanitizeFilename(candidate.filename, `${ctx.platform || "media"}_video.mp4`),
        mediaType: "video",
        mimeType: videoItems[0].mimeType,
        provider: candidate.provider || "Resolver",
        source: candidate.source || "picker-video"
      };
    }
    return {
      status: "picker",
      picker: videoItems,
      audio: sanitizeMediaUrl(candidate.audio),
      mediaType: "video",
      provider: candidate.provider || "Resolver",
      source: candidate.source || "picker-video"
    };
  }

  /* Validasi mode single redirect / tunnel */
  const safeUrl = sanitizeMediaUrl(candidate.url);
  if (!safeUrl) return null;

  const inferred = inferMediaKindFromUrl(safeUrl, candidate.filename || "", candidate.mimeType || "");
  let probedMime = String(candidate.mimeType || "").toLowerCase().split(";")[0].trim();

  if (requestedKind === "thumbnail") {
    if (inferred === "video" || inferred === "audio") {
      return null;
    }
    if (!probedMime) probedMime = defaultMimeForKind("image", safeUrl, candidate.filename);
    return {
      ...candidate,
      url: safeUrl,
      thumb: sanitizeMediaUrl(candidate.thumb) || safeUrl,
      mediaType: "image",
      mimeType: probedMime
    };
  }

  if (requestedKind === "video") {
    if (inferred === "image") {
      recordThumb(ctx, safeUrl, ctx.platform);
      ctx.photoOnlyDetected = true;
      return null;
    }
    if (inferred === "audio") {
      return null;
    }
    if (!skipProbe && (inferred === "unknown" || candidate.source === "cobalt")) {
      probedMime = await probeMediaContentType(safeUrl, fetchFn, PROBE_TIMEOUT_MS);
      if (probedMime.startsWith("image/")) {
        recordThumb(ctx, safeUrl, ctx.platform);
        ctx.photoOnlyDetected = true;
        return null;
      }
      if (probedMime.startsWith("text/html") || probedMime.startsWith("application/json")) {
        return null;
      }
    }
    const finalMime = probedMime && probedMime.startsWith("video/")
      ? probedMime
      : defaultMimeForKind("video", safeUrl, candidate.filename);
    return {
      ...candidate,
      url: safeUrl,
      mediaType: "video",
      mimeType: finalMime
    };
  }

  /* requestedKind === "audio" */
  if (inferred === "image") {
    recordThumb(ctx, safeUrl, ctx.platform);
    ctx.photoOnlyDetected = true;
    return null;
  }
  if (!skipProbe && (inferred === "unknown" || candidate.source === "cobalt")) {
    probedMime = await probeMediaContentType(safeUrl, fetchFn, PROBE_TIMEOUT_MS);
    if (probedMime.startsWith("image/")) {
      recordThumb(ctx, safeUrl, ctx.platform);
      ctx.photoOnlyDetected = true;
      return null;
    }
    if (probedMime.startsWith("text/html") || probedMime.startsWith("application/json")) {
      return null;
    }
  }
  const finalAudioMime = probedMime && (probedMime.startsWith("audio/") || probedMime.startsWith("video/"))
    ? probedMime
    : defaultMimeForKind("audio", safeUrl, candidate.filename);
  return {
    ...candidate,
    url: safeUrl,
    mediaType: "audio",
    mimeType: finalAudioMime
  };
}

/* ---------- 1. Cobalt Multi-Instance Resolver ---------- */

async function probeSingleCobaltInstance(endpoint, body, fetchFn, timeoutMs, outerSignal) {
  const hostLabel = (() => {
    try {
      return new URL(endpoint).hostname;
    } catch {
      return "cobalt";
    }
  })();

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const onOuterAbort = () => controller.abort();
  if (outerSignal) {
    if (outerSignal.aborted) {
      clearTimeout(timer);
      return { ok: false, provider: hostLabel, status: 0, code: "aborted", reason: "Dibatalkan" };
    }
    outerSignal.addEventListener("abort", onOuterAbort, { once: true });
  }

  try {
    const headers = {
      Accept: "application/json",
      "Content-Type": "application/json",
      "User-Agent": USER_AGENT
    };
    const apiKey = typeof process !== "undefined" && process.env && process.env.COBALT_API_KEY
      ? String(process.env.COBALT_API_KEY).trim()
      : "";
    if (apiKey) {
      headers.Authorization = `Api-Key ${apiKey}`;
    }

    const res = await fetchFn(endpoint, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
      signal: controller.signal
    });

    const data = await res.json().catch(() => null);
    if (!data || typeof data !== "object") {
      return {
        ok: false,
        provider: hostLabel,
        status: res.status,
        code: `http_${res.status}`,
        reason: formatHttpStatusLabel(res.status)
      };
    }

    if ((data.status === "tunnel" || data.status === "redirect") && sanitizeMediaUrl(data.url)) {
      return {
        ok: true,
        provider: hostLabel,
        result: {
          status: data.status,
          url: sanitizeMediaUrl(data.url),
          filename: sanitizeFilename(data.filename, body.downloadMode === "audio" ? "awan-audio.mp3" : "awan-video.mp4"),
          provider: "Cobalt (" + hostLabel + ")",
          source: "cobalt"
        }
      };
    }

    if (data.status === "picker" && Array.isArray(data.picker) && data.picker.length > 0) {
      const items = data.picker
        .map((item) => ({
          type: item && item.type === "photo" ? "photo" : "video",
          url: sanitizeMediaUrl(item && item.url),
          thumb: sanitizeMediaUrl(item && item.thumb)
        }))
        .filter((item) => Boolean(item.url));
      if (items.length > 0) {
        return {
          ok: true,
          provider: hostLabel,
          result: {
            status: "picker",
            picker: items,
            audio: sanitizeMediaUrl(data.audio),
            provider: "Cobalt (" + hostLabel + ")",
            source: "cobalt"
          }
        };
      }
    }

    const code = (data.error && data.error.code) || `http_${res.status}`;
    return {
      ok: false,
      provider: hostLabel,
      status: res.status,
      code: String(code),
      reason: formatHttpStatusLabel(res.status, String(code))
    };
  } catch (err) {
    const info = formatFetchError(err, timeoutMs);
    return { ok: false, provider: hostLabel, ...info };
  } finally {
    clearTimeout(timer);
    if (outerSignal) {
      outerSignal.removeEventListener("abort", onOuterAbort);
    }
  }
}

async function tryCobaltInstances(cleanUrl, body, instances, fetchFn, timeoutMs) {
  const attempted = [];
  if (!instances.length) return { ok: false, attempted };

  const raceController = new AbortController();
  return new Promise((resolve) => {
    let settled = false;
    let remaining = instances.length;

    instances.forEach((endpoint) => {
      probeSingleCobaltInstance(endpoint, body, fetchFn, timeoutMs, raceController.signal)
        .then((probe) => {
          if (settled) return;
          if (probe.ok) {
            settled = true;
            raceController.abort();
            resolve({ ok: true, result: probe.result, attempted });
            return;
          }
          attempted.push({
            provider: probe.provider,
            status: probe.status || 0,
            code: probe.code || "error",
            reason: probe.reason || "Galat"
          });
          remaining -= 1;
          if (remaining === 0) {
            settled = true;
            resolve({ ok: false, attempted });
          }
        })
        .catch(() => {
          if (settled) return;
          attempted.push({ provider: "cobalt", status: 0, code: "unexpected_error", reason: "Galat tak terduga" });
          remaining -= 1;
          if (remaining === 0) {
            settled = true;
            resolve({ ok: false, attempted });
          }
        });
    });
  });
}

/* ---------- 2. TikTok Direct Resolvers (TikWM + Retry, TiklyDown, oEmbed) ---------- */

async function tryTikTokDirectFallback(cleanUrl, preset, requestedKind, ctx, fetchFn, timeoutMs, attempted) {
  const tikwmOrigin = "https://www.tikwm.com";
  let tikwmLastErr = null;

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetchWithTimeout(
        `${tikwmOrigin}/api/?url=${encodeURIComponent(cleanUrl)}&hd=1`,
        { headers: JSON_API_HEADERS },
        timeoutMs,
        fetchFn
      );
      if (!res.ok) {
        tikwmLastErr = {
          provider: "tikwm.com",
          status: res.status,
          code: `http_${res.status}`,
          reason: formatHttpStatusLabel(res.status)
        };
        if (attempt === 0 && (res.status === 429 || res.status >= 500)) {
          await new Promise((r) => setTimeout(r, 1100));
          continue;
        }
        break;
      }
      const json = await res.json().catch(() => null);
      if (json && json.code === 0 && json.data) {
        const d = json.data;
        const author = sanitizeFilename((d.author && d.author.unique_id) || "tiktok", "tiktok");
        const cover = sanitizeMediaUrl(d.origin_cover || d.cover || d.ai_dynamic_cover, tikwmOrigin);
        const music = sanitizeMediaUrl(d.music || (d.music_info && d.music_info.play), tikwmOrigin);
        const hdPlay = sanitizeMediaUrl(d.hdplay || d.play, tikwmOrigin);
        const sdPlay = sanitizeMediaUrl(d.play || d.hdplay, tikwmOrigin);
        if (cover) recordThumb(ctx, cover, "tiktok");

        if (requestedKind === "thumbnail") {
          if (cover) {
            return {
              status: "redirect",
              url: cover,
              thumb: cover,
              title: String(d.title || ""),
              filename: `${author}_sampul.jpg`,
              mediaType: "image",
              mimeType: "image/jpeg",
              provider: "TikWM (Server Langsung)",
              source: "tikwm-fallback"
            };
          }
          break;
        }

        if (requestedKind === "audio") {
          if (music) {
            return {
              status: "redirect",
              url: music,
              thumb: cover,
              title: String((d.music_info && d.music_info.title) || d.title || ""),
              filename: `${author}_audio.mp3`,
              mediaType: "audio",
              mimeType: "audio/mpeg",
              provider: "TikWM (Server Langsung)",
              source: "tikwm-fallback"
            };
          }
          tikwmLastErr = {
            provider: "tikwm.com",
            status: 422,
            code: "no_audio_found",
            reason: "HTTP 422 (Stream audio tidak ditemukan pada postingan TikTok ini)"
          };
          break;
        }

        /* requestedKind === "video" */
        if (Array.isArray(d.images) && d.images.length > 0 && !hdPlay && !sdPlay) {
          const firstPhoto = sanitizeMediaUrl(d.images[0], tikwmOrigin);
          if (firstPhoto) recordThumb(ctx, firstPhoto, "tiktok");
          ctx.photoOnlyDetected = true;
          tikwmLastErr = {
            provider: "tikwm.com",
            status: 422,
            code: "photo_only_post",
            reason: "HTTP 422 (Postingan TikTok ini berupa slide foto, bukan video)"
          };
          break;
        }

        const chosenVideo = preset === "720" ? (sdPlay || hdPlay) : (hdPlay || sdPlay);
        if (chosenVideo && inferMediaKindFromUrl(chosenVideo) !== "image") {
          return {
            status: "redirect",
            url: chosenVideo,
            thumb: cover,
            audio: music,
            title: String(d.title || ""),
            filename: `${author}_nowm.mp4`,
            mediaType: "video",
            mimeType: "video/mp4",
            provider: "TikWM (Server Langsung)",
            source: "tikwm-fallback"
          };
        }
        tikwmLastErr = {
          provider: "tikwm.com",
          status: 422,
          code: "no_video_found",
          reason: "HTTP 422 (Stream video tidak ditemukan di respons TikWM)"
        };
        break;
      }

      const apiMsg = String((json && json.msg) || "respons_tidak_valid");
      const isRate = /1\s*request|limit|frequent/i.test(apiMsg);
      tikwmLastErr = {
        provider: "tikwm.com",
        status: isRate ? 429 : 400,
        code: isRate ? "rate_limit" : "api_error",
        reason: isRate ? `HTTP 429 Batas Permintaan (${apiMsg})` : `Galat API (${apiMsg})`
      };
      if (attempt === 0 && isRate) {
        await new Promise((r) => setTimeout(r, 1100));
        continue;
      }
      break;
    } catch (err) {
      tikwmLastErr = { provider: "tikwm.com", ...formatFetchError(err, timeoutMs) };
      if (attempt === 0) {
        await new Promise((r) => setTimeout(r, 350));
      }
    }
  }
  if (tikwmLastErr) attempted.push(tikwmLastErr);

  try {
    const fbRes = await fetchWithTimeout(
      `https://api.tiklydown.eu.org/api/download?url=${encodeURIComponent(cleanUrl)}`,
      { headers: JSON_API_HEADERS },
      timeoutMs,
      fetchFn
    );
    if (fbRes.ok) {
      const fb = await fbRes.json().catch(() => null);
      if (fb && typeof fb === "object") {
        const video = fb.video && typeof fb.video === "object" ? fb.video : {};
        const music = fb.music && typeof fb.music === "object" ? fb.music : {};
        const cover = sanitizeMediaUrl(video.origin_cover || video.cover || fb.cover);
        const audioUrl = sanitizeMediaUrl(music.play_url || music.play || fb.music);
        const noWm = sanitizeMediaUrl(video.noWatermarkHd || video.noWatermark || video.no_watermark || fb.play);
        if (cover) recordThumb(ctx, cover, "tiktok");

        if (requestedKind === "thumbnail" && cover) {
          return {
            status: "redirect",
            url: cover,
            thumb: cover,
            filename: "tiktok_sampul.jpg",
            mediaType: "image",
            mimeType: "image/jpeg",
            provider: "TiklyDown (Server Langsung)",
            source: "tiklydown-fallback"
          };
        }
        if (requestedKind === "audio" && audioUrl) {
          return {
            status: "redirect",
            url: audioUrl,
            thumb: cover,
            filename: "tiktok_audio.mp3",
            mediaType: "audio",
            mimeType: "audio/mpeg",
            provider: "TiklyDown (Server Langsung)",
            source: "tiklydown-fallback"
          };
        }
        if (requestedKind === "video" && noWm && inferMediaKindFromUrl(noWm) !== "image") {
          return {
            status: "redirect",
            url: noWm,
            thumb: cover,
            audio: audioUrl,
            filename: "tiktok_nowm.mp4",
            mediaType: "video",
            mimeType: "video/mp4",
            provider: "TiklyDown (Server Langsung)",
            source: "tiklydown-fallback"
          };
        }
      }
      attempted.push({
        provider: "api.tiklydown.eu.org",
        status: 422,
        code: "no_media_found",
        reason: "HTTP 422 (Media sesuai format tidak tersedia)"
      });
    } else {
      attempted.push({
        provider: "api.tiklydown.eu.org",
        status: fbRes.status,
        code: `http_${fbRes.status}`,
        reason: formatHttpStatusLabel(fbRes.status)
      });
    }
  } catch (err) {
    attempted.push({ provider: "api.tiklydown.eu.org", ...formatFetchError(err, timeoutMs) });
  }

  if (requestedKind === "thumbnail") {
    try {
      const oeRes = await fetchWithTimeout(
        `https://www.tiktok.com/oembed?url=${encodeURIComponent(cleanUrl)}`,
        { headers: JSON_API_HEADERS },
        timeoutMs,
        fetchFn
      );
      if (oeRes.ok) {
        const oe = await oeRes.json().catch(() => null);
        const thumbUrl = sanitizeMediaUrl(oe && oe.thumbnail_url);
        if (thumbUrl) {
          return {
            status: "redirect",
            url: thumbUrl,
            thumb: thumbUrl,
            title: String((oe && oe.title) || ""),
            filename: "tiktok_sampul.jpg",
            mediaType: "image",
            mimeType: "image/jpeg",
            provider: "TikTok oEmbed",
            source: "tiktok-oembed-fallback"
          };
        }
      } else {
        attempted.push({
          provider: "tiktok.com/oembed",
          status: oeRes.status,
          code: `http_${oeRes.status}`,
          reason: formatHttpStatusLabel(oeRes.status)
        });
      }
    } catch (err) {
      attempted.push({ provider: "tiktok.com/oembed", ...formatFetchError(err, timeoutMs) });
    }
  }

  return null;
}

/* ---------- 3. X / Twitter Direct Resolvers (FxTwitter + VxTwitter) ---------- */

async function tryXTwitterDirectFallback(cleanUrl, requestedKind, ctx, fetchFn, timeoutMs, attempted) {
  const u = (() => {
    try {
      return new URL(cleanUrl);
    } catch {
      return null;
    }
  })();
  if (!u) return null;
  const match = u.pathname.match(/\/([^/]+)\/status\/(\d+)/i);
  if (!match) {
    attempted.push({
      provider: "x-parser",
      status: 400,
      code: "invalid_status_url",
      reason: "HTTP 400 (Format tautan X harus menyertakan /status/ID)"
    });
    return null;
  }
  const user = match[1];
  const statusId = match[2];

  /* Jalur 1: FxTwitter API */
  try {
    const apiUrl = `https://api.fxtwitter.com/${encodeURIComponent(user)}/status/${encodeURIComponent(statusId)}`;
    const res = await fetchWithTimeout(apiUrl, { headers: JSON_API_HEADERS }, timeoutMs, fetchFn);
    if (res.ok) {
      const json = await res.json().catch(() => null);
      const tweet = json && json.tweet;
      const media = tweet && tweet.media;
      if (media) {
        const videos = (Array.isArray(media.videos) ? media.videos : [])
          .map((v) => ({
            url: sanitizeMediaUrl(v && v.url),
            thumb: sanitizeMediaUrl(v && v.thumbnail_url)
          }))
          .filter((v) => Boolean(v.url) && inferMediaKindFromUrl(v.url) !== "image");
        const photos = (Array.isArray(media.photos) ? media.photos : [])
          .map((p) => sanitizeMediaUrl(p && p.url))
          .filter(Boolean);

        const bestThumb = (videos[0] && videos[0].thumb) || photos[0] || "";
        if (bestThumb) recordThumb(ctx, bestThumb, "x");

        if (requestedKind === "thumbnail") {
          if (bestThumb) {
            return {
              status: "redirect",
              url: bestThumb,
              thumb: bestThumb,
              filename: `x_${statusId}_sampul.jpg`,
              mediaType: "image",
              mimeType: defaultMimeForKind("image", bestThumb),
              provider: "FxTwitter API",
              source: "fxtwitter-fallback"
            };
          }
        } else if (videos.length === 1) {
          return {
            status: "redirect",
            url: videos[0].url,
            thumb: videos[0].thumb || bestThumb,
            filename: requestedKind === "audio" ? `x_${statusId}_audio.mp4` : `x_${statusId}.mp4`,
            mediaType: requestedKind === "audio" ? "audio" : "video",
            mimeType: "video/mp4",
            provider: "FxTwitter API",
            source: "fxtwitter-fallback"
          };
        } else if (videos.length > 1) {
          return {
            status: "picker",
            picker: videos.map((v) => ({ type: "video", url: v.url, thumb: v.thumb })),
            mediaType: "video",
            provider: "FxTwitter API",
            source: "fxtwitter-fallback"
          };
        } else if (photos.length > 0) {
          ctx.photoOnlyDetected = true;
          attempted.push({
            provider: "api.fxtwitter.com",
            status: 422,
            code: "photo_only_post",
            reason: "HTTP 422 (Postingan X hanya berisi gambar, tidak ada video)"
          });
        }
      }
      if (!ctx.photoOnlyDetected) {
        attempted.push({
          provider: "api.fxtwitter.com",
          status: 404,
          code: "no_media_in_post",
          reason: "HTTP 404 (Postingan X tidak memiliki media video atau foto)"
        });
      }
    } else {
      attempted.push({
        provider: "api.fxtwitter.com",
        status: res.status,
        code: `http_${res.status}`,
        reason: formatHttpStatusLabel(res.status)
      });
    }
  } catch (err) {
    attempted.push({ provider: "api.fxtwitter.com", ...formatFetchError(err, timeoutMs) });
  }

  /* Jalur 2: VxTwitter API */
  try {
    const vxUrl = `https://api.vxtwitter.com/${encodeURIComponent(user)}/status/${encodeURIComponent(statusId)}`;
    const vxRes = await fetchWithTimeout(vxUrl, { headers: JSON_API_HEADERS }, timeoutMs, fetchFn);
    if (vxRes.ok) {
      const vx = await vxRes.json().catch(() => null);
      const extended = vx && Array.isArray(vx.media_extended) ? vx.media_extended : [];
      if (extended.length > 0) {
        const items = extended
          .map((m) => ({
            type: m && (m.type === "video" || m.type === "gif") ? "video" : "photo",
            url: sanitizeMediaUrl(m && m.url),
            thumb: sanitizeMediaUrl(m && (m.thumbnail_url || m.url))
          }))
          .filter((item) => Boolean(item.url));
        const bestThumb = (items[0] && items[0].thumb) || "";
        if (bestThumb) recordThumb(ctx, bestThumb, "x");

        if (requestedKind === "thumbnail" && bestThumb) {
          return {
            status: "redirect",
            url: bestThumb,
            thumb: bestThumb,
            filename: `x_${statusId}_sampul.jpg`,
            mediaType: "image",
            mimeType: defaultMimeForKind("image", bestThumb),
            provider: "VxTwitter API",
            source: "vxtwitter-fallback"
          };
        }

        const videoItems = items.filter((i) => i.type === "video" && inferMediaKindFromUrl(i.url) !== "image");
        if (videoItems.length === 1) {
          return {
            status: "redirect",
            url: videoItems[0].url,
            thumb: videoItems[0].thumb || bestThumb,
            filename: requestedKind === "audio" ? `x_${statusId}_audio.mp4` : `x_${statusId}.mp4`,
            mediaType: requestedKind === "audio" ? "audio" : "video",
            mimeType: "video/mp4",
            provider: "VxTwitter API",
            source: "vxtwitter-fallback"
          };
        }
        if (videoItems.length > 1) {
          return {
            status: "picker",
            picker: videoItems,
            mediaType: "video",
            provider: "VxTwitter API",
            source: "vxtwitter-fallback"
          };
        }
        if (items.length > 0) {
          ctx.photoOnlyDetected = true;
          attempted.push({
            provider: "api.vxtwitter.com",
            status: 422,
            code: "photo_only_post",
            reason: "HTTP 422 (Postingan X hanya berisi gambar, bukan video)"
          });
          return null;
        }
      }
      attempted.push({
        provider: "api.vxtwitter.com",
        status: 404,
        code: "no_media_in_post",
        reason: "HTTP 404 (Tidak ada media di postingan)"
      });
    } else {
      attempted.push({
        provider: "api.vxtwitter.com",
        status: vxRes.status,
        code: `http_${vxRes.status}`,
        reason: formatHttpStatusLabel(vxRes.status)
      });
    }
  } catch (err) {
    attempted.push({ provider: "api.vxtwitter.com", ...formatFetchError(err, timeoutMs) });
  }

  return null;
}

/* ---------- 4. YouTube Direct Resolvers (Thumbnail HD, Piped, Invidious) ---------- */

async function tryYouTubeThumbFallback(cleanUrl, fetchFn, timeoutMs) {
  const ytId = extractYouTubeId(cleanUrl);
  if (!ytId) return null;
  const maxres = `https://i.ytimg.com/vi/${encodeURIComponent(ytId)}/maxresdefault.jpg`;
  const hq = `https://i.ytimg.com/vi/${encodeURIComponent(ytId)}/hqdefault.jpg`;
  let chosen = maxres;
  try {
    const head = await fetchWithTimeout(maxres, { method: "HEAD", headers: { "User-Agent": USER_AGENT } }, Math.min(timeoutMs, 3000), fetchFn);
    if (!head.ok) chosen = hq;
  } catch {
    chosen = maxres;
  }
  return {
    status: "redirect",
    url: chosen,
    thumb: chosen,
    altThumb: hq,
    filename: `youtube_${ytId}_thumbnail.jpg`,
    mediaType: "image",
    mimeType: "image/jpeg",
    provider: "YouTube Direct Thumbnail",
    source: "youtube-thumb-fallback"
  };
}

async function getDynamicInvidiousInstances(fetchFn) {
  const now = Date.now();
  if (cachedInvidiousHosts.hosts.length && now - cachedInvidiousHosts.fetchedAt < 10 * 60 * 1000) {
    return cachedInvidiousHosts.hosts;
  }
  const merged = [...DEFAULT_INVIDIOUS_INSTANCES];
  try {
    const res = await fetchWithTimeout(
      "https://api.invidious.io/instances.json?sort_by=health",
      { headers: JSON_API_HEADERS },
      3000,
      fetchFn
    );
    if (res.ok) {
      const list = await res.json().catch(() => null);
      if (Array.isArray(list)) {
        for (const entry of list) {
          const host = Array.isArray(entry) ? entry[0] : "";
          const meta = Array.isArray(entry) ? entry[1] : null;
          if (host && meta && meta.type === "https" && meta.api === true) {
            const origin = `https://${host}`;
            if (!merged.includes(origin)) merged.push(origin);
            if (merged.length >= 4) break;
          }
        }
      }
    }
  } catch {
    // Pakai daftar bawaan
  }
  cachedInvidiousHosts = { fetchedAt: now, hosts: merged };
  return merged;
}

async function tryYouTubeDirectFallback(cleanUrl, preset, requestedKind, ctx, fetchFn, timeoutMs, attempted) {
  const ytId = extractYouTubeId(cleanUrl);
  if (!ytId) {
    attempted.push({
      provider: "youtube-parser",
      status: 400,
      code: "invalid_youtube_id",
      reason: "HTTP 400 (ID video YouTube tidak ditemukan pada URL)"
    });
    return null;
  }

  const fallbackThumb = `https://i.ytimg.com/vi/${encodeURIComponent(ytId)}/hqdefault.jpg`;
  recordThumb(ctx, fallbackThumb, "youtube");
  const wantsAudio = requestedKind === "audio";

  /* Jalur 1: Piped API publik aktif */
  for (const base of DEFAULT_PIPED_INSTANCES) {
    const hostLabel = base.replace(/^https?:\/\//i, "");
    try {
      const res = await fetchWithTimeout(
        `${base}/streams/${encodeURIComponent(ytId)}`,
        { headers: JSON_API_HEADERS },
        timeoutMs,
        fetchFn
      );
      if (!res.ok) {
        attempted.push({
          provider: hostLabel,
          status: res.status,
          code: `http_${res.status}`,
          reason: formatHttpStatusLabel(res.status)
        });
        continue;
      }
      const data = await res.json().catch(() => null);
      if (!data || typeof data !== "object") {
        attempted.push({
          provider: hostLabel,
          status: 502,
          code: "invalid_json",
          reason: "HTTP 502 (Respons Piped bukan JSON valid)"
        });
        continue;
      }
      const titleSlug = sanitizeFilename(data.title || `youtube_${ytId}`, `youtube_${ytId}`);
      const thumb = sanitizeMediaUrl(data.thumbnailUrl) || fallbackThumb;
      if (thumb) recordThumb(ctx, thumb, "youtube");

      const audioStreams = Array.isArray(data.audioStreams)
        ? data.audioStreams
          .filter((s) => s && sanitizeMediaUrl(s.url))
          .sort((a, b) => (Number(b.bitrate) || 0) - (Number(a.bitrate) || 0))
        : [];
      const bestAudioUrl = audioStreams[0] ? sanitizeMediaUrl(audioStreams[0].url) : "";

      if (wantsAudio && bestAudioUrl) {
        const isMp4Audio = String(audioStreams[0].mimeType || "").includes("mp4");
        return {
          status: "redirect",
          url: bestAudioUrl,
          thumb,
          title: String(data.title || ""),
          filename: `${titleSlug}.${isMp4Audio ? "m4a" : "webm"}`,
          mediaType: "audio",
          mimeType: isMp4Audio ? "audio/mp4" : "audio/webm",
          provider: `Piped (${hostLabel})`,
          source: "piped-fallback"
        };
      }

      const muxedVideos = Array.isArray(data.videoStreams)
        ? data.videoStreams.filter(
          (s) => s && !s.videoOnly && sanitizeMediaUrl(s.url) && /mp4/i.test(String(s.mimeType || ""))
        )
        : [];
      const chosen = pickBestStreamByPreset(muxedVideos, preset);
      if (!wantsAudio && chosen && sanitizeMediaUrl(chosen.url)) {
        return {
          status: "redirect",
          url: sanitizeMediaUrl(chosen.url),
          thumb,
          audio: bestAudioUrl,
          title: String(data.title || ""),
          filename: `${titleSlug}.mp4`,
          mediaType: "video",
          mimeType: "video/mp4",
          provider: `Piped (${hostLabel})`,
          source: "piped-fallback"
        };
      }

      attempted.push({
        provider: hostLabel,
        status: 404,
        code: wantsAudio ? "no_audio_stream" : "no_video_stream",
        reason: wantsAudio
          ? "HTTP 404 (Stream audio belum tersedia di node Piped ini)"
          : "HTTP 404 (Stream MP4 tidak tersedia di node Piped ini)"
      });
    } catch (err) {
      attempted.push({ provider: hostLabel, ...formatFetchError(err, timeoutMs) });
    }
  }

  /* Jalur 2: Invidious API publik aktif */
  const invInstances = await getDynamicInvidiousInstances(fetchFn);
  for (const base of invInstances) {
    const hostLabel = base.replace(/^https?:\/\//i, "");
    try {
      const res = await fetchWithTimeout(
        `${base}/api/v1/videos/${encodeURIComponent(ytId)}?fields=title,videoId,formatStreams,adaptiveFormats,videoThumbnails`,
        { headers: JSON_API_HEADERS },
        timeoutMs,
        fetchFn
      );
      if (!res.ok) {
        attempted.push({
          provider: hostLabel,
          status: res.status,
          code: `http_${res.status}`,
          reason: formatHttpStatusLabel(res.status)
        });
        continue;
      }
      const data = await res.json().catch(() => null);
      if (!data || typeof data !== "object") {
        attempted.push({
          provider: hostLabel,
          status: 502,
          code: "invalid_json",
          reason: "HTTP 502 (Respons Invidious tidak valid)"
        });
        continue;
      }
      const titleSlug = sanitizeFilename(data.title || `youtube_${ytId}`, `youtube_${ytId}`);
      const thumb = sanitizeMediaUrl(
        data.videoThumbnails && data.videoThumbnails[0] && data.videoThumbnails[0].url
      ) || fallbackThumb;
      if (thumb) recordThumb(ctx, thumb, "youtube");

      const audioStreams = Array.isArray(data.adaptiveFormats)
        ? data.adaptiveFormats
          .filter((s) => s && String(s.type || "").startsWith("audio/") && sanitizeMediaUrl(s.url))
          .sort((a, b) => (Number(b.bitrate) || 0) - (Number(a.bitrate) || 0))
        : [];
      const bestMp4Audio = audioStreams.find((s) => String(s.type || "").includes("audio/mp4")) || audioStreams[0];
      const bestAudioUrl = bestMp4Audio ? sanitizeMediaUrl(bestMp4Audio.url) : "";

      if (wantsAudio && bestAudioUrl) {
        const isMp4Audio = String(bestMp4Audio.type || "").includes("audio/mp4");
        return {
          status: "redirect",
          url: bestAudioUrl,
          thumb,
          title: String(data.title || ""),
          filename: `${titleSlug}.${isMp4Audio ? "m4a" : "webm"}`,
          mediaType: "audio",
          mimeType: isMp4Audio ? "audio/mp4" : "audio/webm",
          provider: `Invidious (${hostLabel})`,
          source: "invidious-fallback"
        };
      }

      const muxed = Array.isArray(data.formatStreams)
        ? data.formatStreams.filter((s) => s && sanitizeMediaUrl(s.url) && /mp4/i.test(String(s.container || s.type || "")))
        : [];
      const chosen = pickBestStreamByPreset(muxed, preset);
      if (!wantsAudio && chosen && sanitizeMediaUrl(chosen.url)) {
        return {
          status: "redirect",
          url: sanitizeMediaUrl(chosen.url),
          thumb,
          audio: bestAudioUrl,
          title: String(data.title || ""),
          filename: `${titleSlug}.mp4`,
          mediaType: "video",
          mimeType: "video/mp4",
          provider: `Invidious (${hostLabel})`,
          source: "invidious-fallback"
        };
      }

      attempted.push({
        provider: hostLabel,
        status: 404,
        code: "no_streams",
        reason: "HTTP 404 (Stream media tidak tersedia di node Invidious)"
      });
    } catch (err) {
      attempted.push({ provider: hostLabel, ...formatFetchError(err, timeoutMs) });
    }
  }

  return null;
}

/* ---------- 5. Pinterest Direct Parser (Anti Silent Fallback ke Gambar) ---------- */

async function tryPinterestDirectFallback(cleanUrl, requestedKind, ctx, fetchFn, timeoutMs, attempted) {
  try {
    const res = await fetchWithTimeout(
      cleanUrl,
      { headers: BROWSER_HTML_HEADERS, redirect: "follow" },
      timeoutMs,
      fetchFn
    );
    if (!res.ok) {
      attempted.push({
        provider: "pinterest.com",
        status: res.status,
        code: `http_${res.status}`,
        reason: formatHttpStatusLabel(res.status)
      });
      return null;
    }
    const html = await res.text();
    const ogImage = extractMetaContent(html, "og:image");
    const origImgMatch = html.match(/https:\/\/i\.pinimg\.com\/originals\/[^"'\\\s<>]+/i);
    const bestImg = sanitizeMediaUrl(origImgMatch ? unescapeHtmlAndJsonUrl(origImgMatch[0]) : ogImage);
    if (bestImg) recordThumb(ctx, bestImg, "pinterest");

    const mp4Matches = html.match(/https:\\?\/\\?\/v\d*\.pinimg\.com\\?\/videos\\?\/[^"'\\\s<>]+\.mp4/gi) || [];
    const ogVideo = extractMetaContent(html, "og:video") || extractMetaContent(html, "og:video:secure_url");
    const candidateVideo = sanitizeMediaUrl(
      (mp4Matches[0] ? unescapeHtmlAndJsonUrl(mp4Matches[0]) : "") || ogVideo
    );
    const bestVideo = candidateVideo && inferMediaKindFromUrl(candidateVideo) !== "image" ? candidateVideo : "";

    if (requestedKind === "thumbnail") {
      if (bestImg) {
        return {
          status: "redirect",
          url: bestImg,
          thumb: bestImg,
          filename: "pinterest_sampul.jpg",
          mediaType: "image",
          mimeType: defaultMimeForKind("image", bestImg),
          provider: "Pinterest Direct",
          source: "pinterest-direct"
        };
      }
      attempted.push({
        provider: "pinterest.com",
        status: 404,
        code: "no_thumb_found",
        reason: "HTTP 404 (Gambar sampul Pin tidak ditemukan)"
      });
      return null;
    }

    if (bestVideo) {
      return {
        status: "redirect",
        url: bestVideo,
        thumb: bestImg,
        filename: requestedKind === "audio" ? "pinterest_audio.mp4" : "pinterest_video.mp4",
        mediaType: requestedKind === "audio" ? "audio" : "video",
        mimeType: "video/mp4",
        provider: "Pinterest Direct",
        source: "pinterest-direct"
      };
    }

    if (bestImg) {
      ctx.photoOnlyDetected = true;
      attempted.push({
        provider: "pinterest.com",
        status: 422,
        code: "photo_only_post",
        reason: "HTTP 422 (Pin Pinterest ini hanya berupa gambar, tidak mengandung video)"
      });
      return null;
    }

    attempted.push({
      provider: "pinterest.com",
      status: 404,
      code: "no_media_found",
      reason: "HTTP 404 (Media Pin tidak ditemukan pada halaman)"
    });
  } catch (err) {
    attempted.push({ provider: "pinterest.com", ...formatFetchError(err, timeoutMs) });
  }
  return null;
}

/* ---------- 6. Instagram Multi-Strategy Extractor (GraphQL + Embed + Page, Anti Image-as-Video) ---------- */

function extractInstagramVideoFromJsonObject(node, videoUrls, thumbUrls) {
  if (!node || typeof node !== "object") return;
  if (typeof node.video_url === "string") {
    const u = sanitizeMediaUrl(unescapeHtmlAndJsonUrl(node.video_url));
    if (u && inferMediaKindFromUrl(u) !== "image") videoUrls.push(u);
  }
  if (Array.isArray(node.video_versions)) {
    for (const v of node.video_versions) {
      const u = sanitizeMediaUrl(unescapeHtmlAndJsonUrl(v && v.url));
      if (u && inferMediaKindFromUrl(u) !== "image") videoUrls.push(u);
    }
  }
  if (typeof node.display_url === "string") {
    const t = sanitizeMediaUrl(unescapeHtmlAndJsonUrl(node.display_url));
    if (t) thumbUrls.push(t);
  }
  if (node.image_versions2 && Array.isArray(node.image_versions2.candidates)) {
    for (const c of node.image_versions2.candidates) {
      const t = sanitizeMediaUrl(unescapeHtmlAndJsonUrl(c && c.url));
      if (t) thumbUrls.push(t);
    }
  }
  const sidecar = node.edge_sidecar_to_children && Array.isArray(node.edge_sidecar_to_children.edges)
    ? node.edge_sidecar_to_children.edges
    : [];
  for (const edge of sidecar) {
    if (edge && edge.node) extractInstagramVideoFromJsonObject(edge.node, videoUrls, thumbUrls);
  }
  if (Array.isArray(node.carousel_media)) {
    for (const item of node.carousel_media) {
      extractInstagramVideoFromJsonObject(item, videoUrls, thumbUrls);
    }
  }
}

function extractInstagramMediaFromHtml(html) {
  const videoCandidates = [];
  const thumbCandidates = [];

  const videoRegexes = [
    /"video_url"\s*:\s*"([^"]+)"/gi,
    /"video_versions"\s*:\s*\[\s*\{[^}]*"url"\s*:\s*"([^"]+)"/gi,
    /src="(https:\/\/[^"]*(?:cdninstagram|fbcdn)[^"]*\.mp4[^"]*)"/gi,
    /"(https:\\?\/\\?\/[^"]*(?:cdninstagram|fbcdn)[^"]*\.mp4[^"]*)"/gi
  ];
  for (const rx of videoRegexes) {
    let match;
    while ((match = rx.exec(html)) !== null) {
      const u = sanitizeMediaUrl(unescapeHtmlAndJsonUrl(match[1]));
      if (u && inferMediaKindFromUrl(u) !== "image" && !videoCandidates.includes(u)) {
        videoCandidates.push(u);
      }
    }
  }

  const ogVideo = sanitizeMediaUrl(extractMetaContent(html, "og:video:secure_url") || extractMetaContent(html, "og:video"));
  if (ogVideo && inferMediaKindFromUrl(ogVideo) !== "image" && !videoCandidates.includes(ogVideo)) {
    videoCandidates.push(ogVideo);
  }

  const thumbRegexes = [
    /"display_url"\s*:\s*"([^"]+)"/gi,
    /class="EmbeddedMediaImage"[^>]+src="([^"]+)"/gi
  ];
  for (const rx of thumbRegexes) {
    let match;
    while ((match = rx.exec(html)) !== null) {
      const t = sanitizeMediaUrl(unescapeHtmlAndJsonUrl(match[1]));
      if (t && !thumbCandidates.includes(t)) thumbCandidates.push(t);
    }
  }
  const ogImg = sanitizeMediaUrl(extractMetaContent(html, "og:image"));
  if (ogImg && !thumbCandidates.includes(ogImg)) thumbCandidates.push(ogImg);

  return { videoCandidates, thumbCandidates };
}

async function tryInstagramDirectFallback(cleanUrl, requestedKind, ctx, fetchFn, timeoutMs, attempted) {
  const m = cleanUrl.match(/instagram\.com\/(?:[^/]+\/)?(p|reel|reels|tv)\/([A-Za-z0-9_-]+)/i);
  if (!m) {
    attempted.push({
      provider: "instagram-parser",
      status: 400,
      code: "invalid_instagram_url",
      reason: "HTTP 400 (Gunakan tautan post atau Reel Instagram publik)"
    });
    return null;
  }
  const kind = m[1].toLowerCase() === "reels" ? "reel" : m[1].toLowerCase();
  const shortcode = m[2];
  const isReelUrl = kind === "reel" || kind === "tv";

  /* Strategi 1: Instagram GraphQL Public Query (paling akurat untuk video_url Reel/Post) */
  const gqlDocIds = ["8845758582119845", "10015901848480474"];
  for (const docId of gqlDocIds) {
    try {
      const params = new URLSearchParams({
        variables: JSON.stringify({ shortcode }),
        doc_id: docId
      });
      const res = await fetchWithTimeout(
        "https://www.instagram.com/graphql/query",
        {
          method: "POST",
          headers: {
            "User-Agent": USER_AGENT,
            Accept: "*/*",
            "Content-Type": "application/x-www-form-urlencoded",
            "X-IG-App-ID": "936619743392459",
            "X-ASBD-ID": "129477",
            "X-FB-LSD": "AVqbxe3J_YA",
            Origin: "https://www.instagram.com",
            Referer: `https://www.instagram.com/${kind}/${shortcode}/`
          },
          body: params.toString()
        },
        Math.min(timeoutMs, 5000),
        fetchFn
      );
      if (res.ok) {
        const json = await res.json().catch(() => null);
        const mediaNode =
          (json && json.data && (json.data.xdt_shortcode_media || json.data.shortcode_media)) || null;
        if (mediaNode) {
          const videos = [];
          const thumbs = [];
          extractInstagramVideoFromJsonObject(mediaNode, videos, thumbs);
          const bestThumb = thumbs[0] || "";
          if (bestThumb) recordThumb(ctx, bestThumb, "instagram");

          if (requestedKind === "thumbnail" && bestThumb) {
            return {
              status: "redirect",
              url: bestThumb,
              thumb: bestThumb,
              filename: `instagram_${shortcode}_sampul.jpg`,
              mediaType: "image",
              mimeType: defaultMimeForKind("image", bestThumb),
              provider: "Instagram GraphQL",
              source: "instagram-graphql"
            };
          }
          if (videos.length === 1) {
            return {
              status: "redirect",
              url: videos[0],
              thumb: bestThumb,
              filename: requestedKind === "audio" ? `instagram_${shortcode}_audio.mp4` : `instagram_${shortcode}.mp4`,
              mediaType: requestedKind === "audio" ? "audio" : "video",
              mimeType: "video/mp4",
              provider: "Instagram GraphQL",
              source: "instagram-graphql"
            };
          }
          if (videos.length > 1) {
            return {
              status: "picker",
              picker: videos.map((v) => ({ type: "video", url: v, thumb: bestThumb })),
              mediaType: "video",
              provider: "Instagram GraphQL",
              source: "instagram-graphql"
            };
          }
          if (bestThumb && !mediaNode.is_video && !isReelUrl) {
            ctx.photoOnlyDetected = true;
          }
          attempted.push({
            provider: "instagram.com/graphql",
            status: 422,
            code: mediaNode.is_video || isReelUrl ? "video_url_missing" : "photo_only_post",
            reason: mediaNode.is_video || isReelUrl
              ? "HTTP 422 (URL video tidak disertakan pada respons GraphQL)"
              : "HTTP 422 (Postingan Instagram ini hanya berisi foto, bukan video)"
          });
          break;
        }
      } else {
        attempted.push({
          provider: "instagram.com/graphql",
          status: res.status,
          code: `http_${res.status}`,
          reason: formatHttpStatusLabel(res.status)
        });
      }
    } catch (err) {
      attempted.push({ provider: "instagram.com/graphql", ...formatFetchError(err, timeoutMs) });
    }
  }

  /* Strategi 2: Instagram Direct Embed (/embed/captioned/ & /embed/) */
  const embedUrls = [
    `https://www.instagram.com/${kind}/${encodeURIComponent(shortcode)}/embed/captioned/`,
    `https://www.instagram.com/${kind}/${encodeURIComponent(shortcode)}/embed/`
  ];

  for (const embedUrl of embedUrls) {
    try {
      const res = await fetchWithTimeout(
        embedUrl,
        { headers: BROWSER_HTML_HEADERS, redirect: "follow" },
        timeoutMs,
        fetchFn
      );
      if (!res.ok) {
        attempted.push({
          provider: "instagram.com/embed",
          status: res.status,
          code: `http_${res.status}`,
          reason: formatHttpStatusLabel(res.status)
        });
        continue;
      }
      const html = await res.text();
      const { videoCandidates, thumbCandidates } = extractInstagramMediaFromHtml(html);
      const bestVideo = videoCandidates[0] || "";
      const bestThumb = thumbCandidates[0] || "";
      if (bestThumb) recordThumb(ctx, bestThumb, "instagram");

      if (requestedKind === "thumbnail" && bestThumb) {
        return {
          status: "redirect",
          url: bestThumb,
          thumb: bestThumb,
          filename: `instagram_${shortcode}_sampul.jpg`,
          mediaType: "image",
          mimeType: defaultMimeForKind("image", bestThumb),
          provider: "Instagram Direct Embed",
          source: "instagram-embed"
        };
      }

      if (bestVideo) {
        return {
          status: "redirect",
          url: bestVideo,
          thumb: bestThumb,
          filename: requestedKind === "audio" ? `instagram_${shortcode}_audio.mp4` : `instagram_${shortcode}.mp4`,
          mediaType: requestedKind === "audio" ? "audio" : "video",
          mimeType: "video/mp4",
          provider: "Instagram Direct Embed",
          source: "instagram-embed"
        };
      }

      /* DILARANG silent fallback ke bestThumb saat user meminta video/audio! */
      const isBlocked = /login|checkpoint|challenge/i.test(html) && !bestThumb;
      if (bestThumb && !isReelUrl && !/Watch on Instagram|video_url|is_video\\":true/i.test(html)) {
        ctx.photoOnlyDetected = true;
      }
      attempted.push({
        provider: "instagram.com/embed",
        status: isBlocked ? 403 : 422,
        code: isBlocked ? "login_required" : "no_video_in_embed",
        reason: isBlocked
          ? "HTTP 403 Diblokir (Instagram meminta login atau membatasi IP server)"
          : "HTTP 422 (Embed publik Instagram hanya memuat sampul gambar, tanpa URL video)"
      });
      break;
    } catch (err) {
      attempted.push({ provider: "instagram.com/embed", ...formatFetchError(err, timeoutMs) });
    }
  }

  return null;
}

/* ---------- 7. Facebook Direct Parser (Anti Silent Fallback ke Gambar) ---------- */

async function tryFacebookDirectFallback(cleanUrl, requestedKind, preset, ctx, fetchFn, timeoutMs, attempted) {
  try {
    const res = await fetchWithTimeout(
      cleanUrl,
      { headers: BROWSER_HTML_HEADERS, redirect: "follow" },
      timeoutMs,
      fetchFn
    );
    if (!res.ok) {
      attempted.push({
        provider: "facebook.com",
        status: res.status,
        code: `http_${res.status}`,
        reason: formatHttpStatusLabel(res.status)
      });
      return null;
    }
    const html = await res.text();
    const hdMatch =
      html.match(/"browser_native_hd_url"\s*:\s*"([^"]+)"/i) ||
      html.match(/"playable_url_quality_hd"\s*:\s*"([^"]+)"/i);
    const sdMatch =
      html.match(/"browser_native_sd_url"\s*:\s*"([^"]+)"/i) ||
      html.match(/"playable_url"\s*:\s*"([^"]+)"/i);
    const ogVideo = extractMetaContent(html, "og:video:secure_url") || extractMetaContent(html, "og:video");
    const ogImage = extractMetaContent(html, "og:image");

    const hdUrl = sanitizeMediaUrl(hdMatch ? unescapeHtmlAndJsonUrl(hdMatch[1]) : "");
    const sdUrl = sanitizeMediaUrl(sdMatch ? unescapeHtmlAndJsonUrl(sdMatch[1]) : "");
    const rawVideo = preset === "720"
      ? (sdUrl || hdUrl || sanitizeMediaUrl(ogVideo))
      : (hdUrl || sdUrl || sanitizeMediaUrl(ogVideo));
    const chosenVideo = rawVideo && inferMediaKindFromUrl(rawVideo) !== "image" ? rawVideo : "";
    const thumbUrl = sanitizeMediaUrl(ogImage);
    if (thumbUrl) recordThumb(ctx, thumbUrl, "facebook");

    if (requestedKind === "thumbnail") {
      if (thumbUrl) {
        return {
          status: "redirect",
          url: thumbUrl,
          thumb: thumbUrl,
          filename: "facebook_sampul.jpg",
          mediaType: "image",
          mimeType: defaultMimeForKind("image", thumbUrl),
          provider: "Facebook Direct",
          source: "facebook-direct"
        };
      }
      attempted.push({
        provider: "facebook.com",
        status: 404,
        code: "no_thumb_found",
        reason: "HTTP 404 (Sampul gambar publik tidak ditemukan)"
      });
      return null;
    }

    if (chosenVideo) {
      return {
        status: "redirect",
        url: chosenVideo,
        thumb: thumbUrl,
        filename: requestedKind === "audio" ? "facebook_audio.mp4" : "facebook_video.mp4",
        mediaType: requestedKind === "audio" ? "audio" : "video",
        mimeType: "video/mp4",
        provider: "Facebook Direct",
        source: "facebook-direct"
      };
    }

    const blocked = /login|checkpoint|must log in/i.test(html);
    attempted.push({
      provider: "facebook.com",
      status: blocked ? 403 : 422,
      code: blocked ? "login_required" : "no_video_found",
      reason: blocked
        ? "HTTP 403 Diblokir (Facebook membatasi akses IP server atau butuh login)"
        : "HTTP 422 (Stream video publik Facebook tidak ditemukan)"
    });
  } catch (err) {
    attempted.push({ provider: "facebook.com", ...formatFetchError(err, timeoutMs) });
  }
  return null;
}

/* ---------- 8. Ringkasan Galat Diagnostik Jujur (Bahasa Indonesia) ---------- */

function buildUpstreamErrorSummary(platform, requestedKind, ctx, attempted) {
  const statuses = attempted.map((a) => Number(a && a.status) || 0).filter(Boolean);
  const hasNoMediaInPost = attempted.some((a) => String((a && a.code) || "") === "no_media_in_post");
  const has429 = statuses.includes(429);
  const hasTimeout = statuses.every((s) => s === 504) && statuses.length > 0;
  const fallbackThumb = ctx && ctx.fallbackThumb ? ctx.fallbackThumb : null;
  const photoOnly = Boolean(ctx && ctx.photoOnlyDetected);

  let httpStatus = 422;
  let code = "media_extract_failed";
  let message = "Video tidak bisa diambil dari tautan ini. Coba ulangi atau pastikan postingan bersifat publik.";

  if (requestedKind === "thumbnail") {
    httpStatus = has429 ? 429 : 404;
    code = "thumbnail_not_found";
    message = "Sampul atau thumbnail tidak bisa diambil dari tautan ini. Pastikan postingan bersifat publik.";
  } else if (requestedKind === "audio") {
    httpStatus = has429 ? 429 : 422;
    code = photoOnly ? "photo_only_post" : "audio_extract_failed";
    message = photoOnly
      ? "Tautan ini hanya berisi gambar dan tidak memiliki trek audio. Gunakan tombol di bawah jika ingin mengunduh sampulnya saja."
      : "Audio tidak bisa diambil dari tautan ini. Coba ulangi atau pastikan postingan berisi video atau audio publik.";
  } else {
    /* requestedKind === "video" */
    if (photoOnly) {
      httpStatus = 422;
      code = "photo_only_post";
      message = "Tautan ini hanya berisi foto/gambar dan tidak memiliki video. Gunakan tombol di bawah jika ingin mengunduh gambar sampulnya saja.";
    } else if (hasNoMediaInPost) {
      httpStatus = 404;
      code = "no_media_in_post";
      message = "Postingan ditemukan tetapi tidak memiliki video atau media yang bisa diunduh.";
    } else if (has429 && !fallbackThumb) {
      httpStatus = 429;
      code = "upstream_rate_limited";
      message = "Server penyedia sedang membatasi permintaan sementara (HTTP 429). Coba lagi beberapa saat.";
    } else if (hasTimeout && !fallbackThumb) {
      httpStatus = 504;
      code = "upstream_timeout";
      message = "Waktu tunggu server penyedia habis (HTTP 504). Coba ulangi beberapa saat lagi.";
    } else {
      httpStatus = 422;
      code = "video_extract_failed";
      message = "Video tidak bisa diambil dari tautan ini. Coba ulangi atau pastikan postingan bersifat publik.";
    }
  }

  const detail = attempted
    .map((item) => `${item.provider}: ${item.reason || item.code || "galat"}`)
    .join(" | ");

  return {
    httpStatus,
    body: {
      status: "error",
      platform,
      requestedKind,
      httpStatus,
      fallbackThumb,
      error: {
        code,
        httpStatus,
        message,
        detail
      },
      triedCount: attempted.length,
      attempted
    }
  };
}

export async function resolveUniversalMedia(payload, deps = {}) {
  const fetchFn = deps.fetchFn || fetch;
  const timeoutMs = Number(deps.timeoutMs) > 0 ? Number(deps.timeoutMs) : FETCH_TIMEOUT_MS;
  const skipProbe = Boolean(deps.skipProbe);
  const rawUrl = String((payload && payload.url) || "").trim();

  if (!isAllowedPublicUrl(rawUrl)) {
    return {
      httpStatus: 400,
      body: {
        status: "error",
        httpStatus: 400,
        error: {
          code: "invalid_url",
          httpStatus: 400,
          message: "Tautan URL tidak valid atau tidak diizinkan. Gunakan tautan publik https:// dari media sosial."
        }
      }
    };
  }

  const preset = String((payload && payload.preset) || "hd-no-wm").toLowerCase();
  const cobaltBody = buildCobaltRequestBody(rawUrl, payload);
  const requestedKind = resolveRequestedKind(preset, cobaltBody.downloadMode);
  const platform = detectMediaPlatform(rawUrl);
  const ctx = { platform, fallbackThumb: null, photoOnlyDetected: false };

  /* Shortcut thumbnail YouTube resolusi tertinggi */
  if (platform === "youtube" && requestedKind === "thumbnail") {
    const ytThumb = await tryYouTubeThumbFallback(rawUrl, fetchFn, timeoutMs);
    if (ytThumb) return { httpStatus: 200, body: ytThumb };
  }

  const directTimeoutMs = Number(deps.timeoutMs) > 0 ? Number(deps.timeoutMs) : DIRECT_FALLBACK_TIMEOUT_MS;
  const fallbackAttempted = [];

  /* 1. Jalur ekstraktor langsung per platform */
  let directCandidate = null;
  if (platform === "tiktok") {
    directCandidate = await tryTikTokDirectFallback(rawUrl, preset, requestedKind, ctx, fetchFn, directTimeoutMs, fallbackAttempted);
  } else if (platform === "x") {
    directCandidate = await tryXTwitterDirectFallback(rawUrl, requestedKind, ctx, fetchFn, directTimeoutMs, fallbackAttempted);
  } else if (platform === "youtube") {
    directCandidate = await tryYouTubeDirectFallback(rawUrl, preset, requestedKind, ctx, fetchFn, directTimeoutMs, fallbackAttempted);
  } else if (platform === "pinterest") {
    directCandidate = await tryPinterestDirectFallback(rawUrl, requestedKind, ctx, fetchFn, directTimeoutMs, fallbackAttempted);
  } else if (platform === "instagram") {
    directCandidate = await tryInstagramDirectFallback(rawUrl, requestedKind, ctx, fetchFn, directTimeoutMs, fallbackAttempted);
  } else if (platform === "facebook") {
    directCandidate = await tryFacebookDirectFallback(rawUrl, requestedKind, preset, ctx, fetchFn, directTimeoutMs, fallbackAttempted);
  }

  if (directCandidate) {
    const validatedDirect = await validateResolvedCandidate(directCandidate, requestedKind, ctx, fetchFn, skipProbe);
    if (validatedDirect) {
      return { httpStatus: 200, body: validatedDirect };
    }
    fallbackAttempted.push({
      provider: directCandidate.provider || platform,
      status: 422,
      code: "media_type_mismatch",
      reason: `HTTP 422 (Hasil bukan ${requestedKind === "audio" ? "audio" : (requestedKind === "thumbnail" ? "gambar" : "video")} yang valid)`
    });
  }

  /* 2. Rotasi paralel instance Cobalt (dengan validasi ketat anti gambar saat minta video/audio) */
  const instances = getCobaltInstances(deps.envInstances);
  const cobaltAttempt = await tryCobaltInstances(rawUrl, cobaltBody, instances, fetchFn, timeoutMs);
  if (cobaltAttempt.ok && cobaltAttempt.result) {
    const validatedCobalt = await validateResolvedCandidate(cobaltAttempt.result, requestedKind, ctx, fetchFn, skipProbe);
    if (validatedCobalt) {
      return { httpStatus: 200, body: validatedCobalt };
    }
    cobaltAttempt.attempted.push({
      provider: cobaltAttempt.result.provider || "cobalt",
      status: 422,
      code: "media_type_mismatch",
      reason: `HTTP 422 (Respons Cobalt bukan ${requestedKind === "audio" ? "audio" : (requestedKind === "thumbnail" ? "gambar" : "video")} yang valid)`
    });
  }

  const allAttempted = fallbackAttempted.concat(cobaltAttempt.attempted);
  return buildUpstreamErrorSummary(platform, requestedKind, ctx, allAttempted);
}

function sendJson(res, status, data) {
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.status(status).json(data);
}

async function readJsonBody(req) {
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
  return new Promise((resolve) => {
    if (!req || typeof req.on !== "function") {
      resolve(null);
      return;
    }
    let raw = "";
    let tooLarge = false;
    req.on("data", (chunk) => {
      raw += chunk;
      if (raw.length > 32768) {
        tooLarge = true;
      }
    });
    req.on("end", () => {
      if (tooLarge || !raw.trim()) {
        resolve(null);
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch {
        resolve(null);
      }
    });
    req.on("error", () => resolve(null));
  });
}

export default async function handler(req, res) {
  if (req.method === "OPTIONS") {
    res.setHeader("Allow", "POST, OPTIONS");
    return res.status(204).end();
  }
  if (req.method !== "POST") {
    return sendJson(res, 405, {
      status: "error",
      httpStatus: 405,
      error: {
        code: "method_not_allowed",
        httpStatus: 405,
        message: "Metode tidak diizinkan. Gunakan metode POST untuk memproses unduhan."
      }
    });
  }

  const body = await readJsonBody(req);
  if (!body || typeof body !== "object") {
    return sendJson(res, 400, {
      status: "error",
      httpStatus: 400,
      error: {
        code: "invalid_body",
        httpStatus: 400,
        message: "Format permintaan JSON tidak valid."
      }
    });
  }

  try {
    const resolved = await resolveUniversalMedia(body);
    return sendJson(res, resolved.httpStatus, resolved.body);
  } catch (err) {
    const detail = err && err.message ? String(err.message).slice(0, 200) : "Galat internal server";
    return sendJson(res, 500, {
      status: "error",
      httpStatus: 500,
      error: {
        code: "server_error",
        httpStatus: 500,
        message: `Terjadi gangguan pada server resolver (${detail}).`,
        detail
      }
    });
  }
}
