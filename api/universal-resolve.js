/* ============================================================
   Vercel Serverless Function: /api/universal-resolve
   Memproses permintaan unduhan All-in-One Downloader dari sisi
   server agar bebas blokir CORS browser pada api.cobalt.tools,
   dengan rotasi otomatis beberapa instance Cobalt publik aktif
   serta jalur cadangan langsung (TikTok, X/Twitter, YouTube).
   ============================================================ */

const FETCH_TIMEOUT_MS = 4500;
const DIRECT_FALLBACK_TIMEOUT_MS = 6000;
const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";

const DEFAULT_COBALT_INSTANCES = [
  "https://api.cobalt.tools/",
  "https://cobalt-api.kwiatekmiki.com/",
  "https://cobalt-backend.canine.tools/",
  "https://cbl.imput.net/",
  "https://cobalt.api.timelessnesses.me/"
];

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

  /* Tolak semua alamat IP mentah (IPv4 maupun IPv6) dan host internal/loopback */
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
    // Abaikan
  }
  return "web";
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

function sanitizeFilename(name, fallback) {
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
      return { ok: false, provider: hostLabel, reason: "aborted" };
    }
    outerSignal.addEventListener("abort", onOuterAbort, { once: true });
  }

  try {
    const res = await fetchFn(endpoint, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        "User-Agent": USER_AGENT
      },
      body: JSON.stringify(body),
      signal: controller.signal
    });

    const data = await res.json().catch(() => null);
    if (!data || typeof data !== "object") {
      return { ok: false, provider: hostLabel, reason: "HTTP " + res.status };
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

    const code = (data.error && data.error.code) || ("http_" + res.status);
    return { ok: false, provider: hostLabel, reason: String(code) };
  } catch (err) {
    const isTimeout = err && (err.name === "AbortError" || err.name === "TimeoutError");
    return { ok: false, provider: hostLabel, reason: isTimeout ? "timeout" : "network_error" };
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

  /* Jalankan beberapa instance Cobalt secara paralel agar gagal-cepat (< 4.5 detik) tanpa hang beruntun */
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
          attempted.push({ provider: probe.provider, reason: probe.reason });
          remaining -= 1;
          if (remaining === 0) {
            settled = true;
            resolve({ ok: false, attempted });
          }
        })
        .catch(() => {
          if (settled) return;
          attempted.push({ provider: "cobalt", reason: "unexpected_error" });
          remaining -= 1;
          if (remaining === 0) {
            settled = true;
            resolve({ ok: false, attempted });
          }
        });
    });
  });
}

async function tryTikTokDirectFallback(cleanUrl, preset, downloadMode, fetchFn, timeoutMs) {
  const tikwmOrigin = "https://www.tikwm.com";
  try {
    const res = await fetchWithTimeout(
      `${tikwmOrigin}/api/?url=${encodeURIComponent(cleanUrl)}&hd=1`,
      { headers: { "User-Agent": USER_AGENT, Accept: "application/json" } },
      timeoutMs,
      fetchFn
    );
    if (res.ok) {
      const json = await res.json().catch(() => null);
      if (json && json.code === 0 && json.data) {
        const d = json.data;
        const author = sanitizeFilename((d.author && d.author.unique_id) || "tiktok", "tiktok");
        const cover = sanitizeMediaUrl(d.cover || d.origin_cover || d.ai_dynamic_cover, tikwmOrigin);
        const music = sanitizeMediaUrl(d.music || (d.music_info && d.music_info.play), tikwmOrigin);
        const hdPlay = sanitizeMediaUrl(d.hdplay || d.play, tikwmOrigin);
        const sdPlay = sanitizeMediaUrl(d.play || d.hdplay, tikwmOrigin);

        if (preset === "thumb" && cover) {
          return {
            status: "redirect",
            url: cover,
            thumb: cover,
            title: String(d.title || ""),
            filename: `${author}_cover.jpg`,
            provider: "Server Cadangan TikTok (TikWM)",
            source: "tikwm-fallback"
          };
        }
        if ((preset === "audio" || downloadMode === "audio") && music) {
          return {
            status: "redirect",
            url: music,
            thumb: cover,
            title: String((d.music_info && d.music_info.title) || d.title || ""),
            filename: `${author}_audio.mp3`,
            provider: "Server Cadangan TikTok (TikWM)",
            source: "tikwm-fallback"
          };
        }
        if (Array.isArray(d.images) && d.images.length > 0) {
          const items = d.images
            .map((imgUrl) => {
              const safe = sanitizeMediaUrl(imgUrl, tikwmOrigin);
              return safe ? { type: "photo", url: safe, thumb: safe } : null;
            })
            .filter(Boolean);
          if (items.length > 0) {
            return {
              status: "picker",
              picker: items,
              audio: music,
              thumb: cover,
              title: String(d.title || ""),
              provider: "Server Cadangan TikTok (TikWM)",
              source: "tikwm-fallback"
            };
          }
        }
        const chosenVideo = preset === "720" ? (sdPlay || hdPlay) : (hdPlay || sdPlay);
        if (chosenVideo) {
          return {
            status: "redirect",
            url: chosenVideo,
            thumb: cover,
            audio: music,
            title: String(d.title || ""),
            filename: `${author}_nowm.mp4`,
            provider: "Server Cadangan TikTok (TikWM)",
            source: "tikwm-fallback"
          };
        }
      }
    }
  } catch {
    // Lanjut ke TiklyDown
  }

  try {
    const fbRes = await fetchWithTimeout(
      `https://api.tiklydown.eu.org/api/download?url=${encodeURIComponent(cleanUrl)}`,
      { headers: { "User-Agent": USER_AGENT, Accept: "application/json" } },
      timeoutMs,
      fetchFn
    );
    if (fbRes.ok) {
      const fb = await fbRes.json().catch(() => null);
      if (fb && typeof fb === "object") {
        const video = fb.video && typeof fb.video === "object" ? fb.video : {};
        const music = fb.music && typeof fb.music === "object" ? fb.music : {};
        const cover = sanitizeMediaUrl(video.cover || video.origin_cover || fb.cover);
        const audioUrl = sanitizeMediaUrl(music.play_url || music.play || fb.music);
        const noWm = sanitizeMediaUrl(video.noWatermarkHd || video.noWatermark || video.no_watermark || fb.play);

        if (preset === "thumb" && cover) {
          return {
            status: "redirect",
            url: cover,
            thumb: cover,
            filename: "tiktok_cover.jpg",
            provider: "Server Cadangan TikTok (TiklyDown)",
            source: "tiklydown-fallback"
          };
        }
        if ((preset === "audio" || downloadMode === "audio") && audioUrl) {
          return {
            status: "redirect",
            url: audioUrl,
            thumb: cover,
            filename: "tiktok_audio.mp3",
            provider: "Server Cadangan TikTok (TiklyDown)",
            source: "tiklydown-fallback"
          };
        }
        if (noWm) {
          return {
            status: "redirect",
            url: noWm,
            thumb: cover,
            audio: audioUrl,
            filename: "tiktok_nowm.mp4",
            provider: "Server Cadangan TikTok (TiklyDown)",
            source: "tiklydown-fallback"
          };
        }
      }
    }
  } catch {
    // Abaikan
  }
  if (preset === "thumb") {
    try {
      const oeRes = await fetchWithTimeout(
        `https://www.tiktok.com/oembed?url=${encodeURIComponent(cleanUrl)}`,
        { headers: { "User-Agent": USER_AGENT, Accept: "application/json" } },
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
            filename: "tiktok_cover.jpg",
            provider: "Server Cadangan TikTok (oEmbed)",
            source: "tiktok-oembed-fallback"
          };
        }
      }
    } catch {
      // Abaikan
    }
  }
  return null;
}

async function tryXTwitterDirectFallback(cleanUrl, preset, fetchFn, timeoutMs) {
  const u = (() => {
    try {
      return new URL(cleanUrl);
    } catch {
      return null;
    }
  })();
  if (!u) return null;
  const match = u.pathname.match(/\/([^/]+)\/status\/(\d+)/i);
  if (!match) return null;
  const user = match[1];
  const statusId = match[2];

  /* Jalur 1: FxTwitter API */
  try {
    const apiUrl = `https://api.fxtwitter.com/${encodeURIComponent(user)}/status/${encodeURIComponent(statusId)}`;
    const res = await fetchWithTimeout(
      apiUrl,
      { headers: { "User-Agent": USER_AGENT, Accept: "application/json" } },
      timeoutMs,
      fetchFn
    );
    if (res.ok) {
      const json = await res.json().catch(() => null);
      const tweet = json && json.tweet;
      const media = tweet && tweet.media;
      if (media) {
        const videos = Array.isArray(media.videos) ? media.videos : [];
        const photos = Array.isArray(media.photos) ? media.photos : [];

        if (preset === "thumb") {
          const thumb = sanitizeMediaUrl(
            (videos[0] && videos[0].thumbnail_url) || (photos[0] && photos[0].url)
          );
          if (thumb) {
            return {
              status: "redirect",
              url: thumb,
              thumb,
              filename: `x_${statusId}_thumb.jpg`,
              provider: "Server Cadangan X (FxTwitter)",
              source: "fxtwitter-fallback"
            };
          }
        }

        if (videos.length === 1 && sanitizeMediaUrl(videos[0].url)) {
          return {
            status: "redirect",
            url: sanitizeMediaUrl(videos[0].url),
            thumb: sanitizeMediaUrl(videos[0].thumbnail_url),
            filename: `x_${statusId}.mp4`,
            provider: "Server Cadangan X (FxTwitter)",
            source: "fxtwitter-fallback"
          };
        }

        const allItems = [];
        for (const v of videos) {
          const safe = sanitizeMediaUrl(v && v.url);
          if (safe) allItems.push({ type: "video", url: safe, thumb: sanitizeMediaUrl(v.thumbnail_url) });
        }
        for (const p of photos) {
          const safe = sanitizeMediaUrl(p && p.url);
          if (safe) allItems.push({ type: "photo", url: safe, thumb: safe });
        }
        if (allItems.length === 1) {
          return {
            status: "redirect",
            url: allItems[0].url,
            thumb: allItems[0].thumb,
            filename: `x_${statusId}.${allItems[0].type === "photo" ? "jpg" : "mp4"}`,
            provider: "Server Cadangan X (FxTwitter)",
            source: "fxtwitter-fallback"
          };
        }
        if (allItems.length > 1) {
          return {
            status: "picker",
            picker: allItems,
            provider: "Server Cadangan X (FxTwitter)",
            source: "fxtwitter-fallback"
          };
        }
      }
    }
  } catch {
    // Lanjut ke VxTwitter
  }

  /* Jalur 2: VxTwitter API */
  try {
    const vxUrl = `https://api.vxtwitter.com/${encodeURIComponent(user)}/status/${encodeURIComponent(statusId)}`;
    const vxRes = await fetchWithTimeout(
      vxUrl,
      { headers: { "User-Agent": USER_AGENT, Accept: "application/json" } },
      timeoutMs,
      fetchFn
    );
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
        if (preset === "thumb" && items[0] && items[0].thumb) {
          return {
            status: "redirect",
            url: items[0].thumb,
            thumb: items[0].thumb,
            filename: `x_${statusId}_thumb.jpg`,
            provider: "Server Cadangan X (VxTwitter)",
            source: "vxtwitter-fallback"
          };
        }
        if (items.length === 1) {
          return {
            status: "redirect",
            url: items[0].url,
            thumb: items[0].thumb,
            filename: `x_${statusId}.${items[0].type === "photo" ? "jpg" : "mp4"}`,
            provider: "Server Cadangan X (VxTwitter)",
            source: "vxtwitter-fallback"
          };
        }
        if (items.length > 1) {
          return {
            status: "picker",
            picker: items,
            provider: "Server Cadangan X (VxTwitter)",
            source: "vxtwitter-fallback"
          };
        }
      }
    }
  } catch {
    // Abaikan
  }
  return null;
}

function tryYouTubeThumbFallback(cleanUrl, preset) {
  if (preset !== "thumb") return null;
  const ytId = extractYouTubeId(cleanUrl);
  if (!ytId) return null;
  const thumb = `https://i.ytimg.com/vi/${encodeURIComponent(ytId)}/maxresdefault.jpg`;
  return {
    status: "redirect",
    url: thumb,
    thumb,
    filename: `youtube_${ytId}_thumbnail.jpg`,
    provider: "Server Cadangan YouTube Thumbnail",
    source: "youtube-thumb-fallback"
  };
}

export async function resolveUniversalMedia(payload, deps = {}) {
  const fetchFn = deps.fetchFn || fetch;
  const timeoutMs = Number(deps.timeoutMs) > 0 ? Number(deps.timeoutMs) : FETCH_TIMEOUT_MS;
  const rawUrl = String((payload && payload.url) || "").trim();

  if (!isAllowedPublicUrl(rawUrl)) {
    return {
      httpStatus: 400,
      body: {
        status: "error",
        error: {
          code: "invalid_url",
          message: "Tautan URL tidak valid atau tidak diizinkan. Gunakan tautan publik https:// dari media sosial."
        }
      }
    };
  }

  const preset = String((payload && payload.preset) || "hd-no-wm").toLowerCase();
  const cobaltBody = buildCobaltRequestBody(rawUrl, payload);
  const platform = detectMediaPlatform(rawUrl);

  /* Shortcut thumbnail YouTube tanpa membebani server upstream */
  if (platform === "youtube" && preset === "thumb") {
    const ytThumb = tryYouTubeThumbFallback(rawUrl, preset);
    if (ytThumb) return { httpStatus: 200, body: ytThumb };
  }

  const directTimeoutMs = Number(deps.timeoutMs) > 0 ? Number(deps.timeoutMs) : DIRECT_FALLBACK_TIMEOUT_MS;
  const fallbackAttempted = [];

  /* 1. Jalur cadangan langsung cepat untuk TikTok dan X agar tetap responsif saat instance Cobalt membatasi */
  if (platform === "tiktok") {
    const ttResult = await tryTikTokDirectFallback(rawUrl, preset, cobaltBody.downloadMode, fetchFn, directTimeoutMs);
    if (ttResult) return { httpStatus: 200, body: ttResult };
    fallbackAttempted.push({ provider: "tikwm/tiklydown", reason: "unavailable" });
  }

  if (platform === "x") {
    const xResult = await tryXTwitterDirectFallback(rawUrl, preset, fetchFn, directTimeoutMs);
    if (xResult) return { httpStatus: 200, body: xResult };
    fallbackAttempted.push({ provider: "fxtwitter/vxtwitter", reason: "unavailable" });
  }

  /* 2. Rotasi paralel beberapa instance Cobalt publik aktif dari sisi server */
  const instances = getCobaltInstances(deps.envInstances);
  const cobaltAttempt = await tryCobaltInstances(rawUrl, cobaltBody, instances, fetchFn, timeoutMs);
  if (cobaltAttempt.ok) {
    return { httpStatus: 200, body: cobaltAttempt.result };
  }

  const allAttempted = fallbackAttempted.concat(cobaltAttempt.attempted);
  return {
    httpStatus: 502,
    body: {
      status: "error",
      platform,
      error: {
        code: "upstream_unavailable",
        message:
          "Semua server resolver publik sedang sibuk atau membatasi tautan ini. Pastikan tautan bersifat publik, tunggu beberapa saat, atau coba ulang."
      },
      triedCount: allAttempted.length,
      attempted: allAttempted
    }
  };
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
      error: { code: "method_not_allowed", message: "Gunakan metode POST untuk memproses unduhan." }
    });
  }

  const body = await readJsonBody(req);
  if (!body || typeof body !== "object") {
    return sendJson(res, 400, {
      status: "error",
      error: { code: "invalid_body", message: "Format permintaan JSON tidak valid." }
    });
  }

  try {
    const resolved = await resolveUniversalMedia(body);
    return sendJson(res, resolved.httpStatus, resolved.body);
  } catch {
    return sendJson(res, 502, {
      status: "error",
      error: {
        code: "server_error",
        message: "Terjadi gangguan sementara saat memproses tautan di server."
      }
    });
  }
}
