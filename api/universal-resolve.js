/* ============================================================
   Vercel Serverless Function: /api/universal-resolve
   Memproses permintaan unduhan All-in-One Downloader dari sisi
   server agar bebas blokir CORS browser, dengan jalur resolver
   multi-provider aktif (TikWM, FxTwitter, Piped, Invidious,
   Pinterest/Instagram/Facebook parser, serta rotasi Cobalt)
   dan pelaporan diagnostik status HTTP asli per provider.
   ============================================================ */

const FETCH_TIMEOUT_MS = 5000;
const DIRECT_FALLBACK_TIMEOUT_MS = 6500;
const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/133.0.0.0 Safari/537.36";

const BROWSER_HTML_HEADERS = {
  "User-Agent": USER_AGENT,
  Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
  "Accept-Language": "en-US,en;q=0.9,id;q=0.8",
  "Sec-Fetch-Dest": "document",
  "Sec-Fetch-Mode": "navigate",
  "Sec-Fetch-Site": "none",
  "Upgrade-Insecure-Requests": "1"
};

const JSON_API_HEADERS = {
  "User-Agent": USER_AGENT,
  Accept: "application/json",
  "Accept-Language": "en-US,en;q=0.9,id;q=0.8"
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

function formatHttpStatusLabel(status, extraCode = "") {
  const s = Number(status) || 0;
  let base = s ? `HTTP ${s}` : "Error";
  if (s === 400) base = "HTTP 400 Bad Request";
  else if (s === 401) base = "HTTP 401 Unauthorized";
  else if (s === 403) base = "HTTP 403 Blocked";
  else if (s === 404) base = "HTTP 404 Not Found";
  else if (s === 410) base = "HTTP 410 Gone";
  else if (s === 429) base = "HTTP 429 Rate Limit";
  else if (s === 500) base = "HTTP 500 Server Error";
  else if (s === 502) base = "HTTP 502 Bad Gateway";
  else if (s === 503) base = "HTTP 503 Unavailable";
  else if (s === 504) base = "HTTP 504 Gateway Timeout";
  const cleanExtra = String(extraCode || "").trim();
  if (cleanExtra && cleanExtra !== `http_${s}`) {
    return `${base} (${cleanExtra})`;
  }
  return base;
}

function formatFetchError(err, timeoutMs) {
  const isTimeout = err && (err.name === "AbortError" || err.name === "TimeoutError");
  if (isTimeout) {
    return { status: 504, code: "timeout", reason: `Timeout (${timeoutMs}ms)` };
  }
  const causeCode = err && err.cause && err.cause.code ? String(err.cause.code) : "";
  const msg = causeCode || (err && err.message ? String(err.message).slice(0, 80) : "fetch_failed");
  return { status: 0, code: "network_error", reason: `Network Error (${msg})` };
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
    .replace(/\\\//g, "/")
    .replace(/&amp;/gi, "&")
    .trim();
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
      return { ok: false, provider: hostLabel, status: 0, code: "aborted", reason: "Aborted" };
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
            reason: probe.reason || "Error"
          });
          remaining -= 1;
          if (remaining === 0) {
            settled = true;
            resolve({ ok: false, attempted });
          }
        })
        .catch(() => {
          if (settled) return;
          attempted.push({ provider: "cobalt", status: 0, code: "unexpected_error", reason: "Unexpected Error" });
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

async function tryTikTokDirectFallback(cleanUrl, preset, downloadMode, fetchFn, timeoutMs, attempted) {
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
            provider: "TikWM (Direct Server)",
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
            provider: "TikWM (Direct Server)",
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
              provider: "TikWM (Direct Server)",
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
            provider: "TikWM (Direct Server)",
            source: "tikwm-fallback"
          };
        }
        tikwmLastErr = {
          provider: "tikwm.com",
          status: 404,
          code: "no_media_found",
          reason: "HTTP 404 (Media tidak ditemukan di respons TikWM)"
        };
        break;
      }

      const apiMsg = String((json && json.msg) || "invalid_response");
      const isRate = /1\s*request|limit|frequent/i.test(apiMsg);
      tikwmLastErr = {
        provider: "tikwm.com",
        status: isRate ? 429 : 400,
        code: isRate ? "rate_limit" : "api_error",
        reason: isRate ? `HTTP 429 Rate Limit (${apiMsg})` : `API Error (${apiMsg})`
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
        const cover = sanitizeMediaUrl(video.cover || video.origin_cover || fb.cover);
        const audioUrl = sanitizeMediaUrl(music.play_url || music.play || fb.music);
        const noWm = sanitizeMediaUrl(video.noWatermarkHd || video.noWatermark || video.no_watermark || fb.play);

        if (preset === "thumb" && cover) {
          return {
            status: "redirect",
            url: cover,
            thumb: cover,
            filename: "tiktok_cover.jpg",
            provider: "TiklyDown (Direct Server)",
            source: "tiklydown-fallback"
          };
        }
        if ((preset === "audio" || downloadMode === "audio") && audioUrl) {
          return {
            status: "redirect",
            url: audioUrl,
            thumb: cover,
            filename: "tiktok_audio.mp3",
            provider: "TiklyDown (Direct Server)",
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
            provider: "TiklyDown (Direct Server)",
            source: "tiklydown-fallback"
          };
        }
      }
      attempted.push({
        provider: "api.tiklydown.eu.org",
        status: 404,
        code: "no_media_found",
        reason: "HTTP 404 (Media tidak tersedia)"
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

  if (preset === "thumb") {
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
            filename: "tiktok_cover.jpg",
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

async function tryXTwitterDirectFallback(cleanUrl, preset, fetchFn, timeoutMs, attempted) {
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
              provider: "FxTwitter API",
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
            provider: "FxTwitter API",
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
            provider: "FxTwitter API",
            source: "fxtwitter-fallback"
          };
        }
        if (allItems.length > 1) {
          return {
            status: "picker",
            picker: allItems,
            provider: "FxTwitter API",
            source: "fxtwitter-fallback"
          };
        }
      }
      attempted.push({
        provider: "api.fxtwitter.com",
        status: 404,
        code: "no_media_in_post",
        reason: "HTTP 404 (Postingan X tidak memiliki media video/foto)"
      });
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
        if (preset === "thumb" && items[0] && items[0].thumb) {
          return {
            status: "redirect",
            url: items[0].thumb,
            thumb: items[0].thumb,
            filename: `x_${statusId}_thumb.jpg`,
            provider: "VxTwitter API",
            source: "vxtwitter-fallback"
          };
        }
        if (items.length === 1) {
          return {
            status: "redirect",
            url: items[0].url,
            thumb: items[0].thumb,
            filename: `x_${statusId}.${items[0].type === "photo" ? "jpg" : "mp4"}`,
            provider: "VxTwitter API",
            source: "vxtwitter-fallback"
          };
        }
        if (items.length > 1) {
          return {
            status: "picker",
            picker: items,
            provider: "VxTwitter API",
            source: "vxtwitter-fallback"
          };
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

/* ---------- 4. YouTube Direct Resolvers (Piped + Invidious) ---------- */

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

async function tryYouTubeDirectFallback(cleanUrl, preset, downloadMode, fetchFn, timeoutMs, attempted) {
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
  const wantsAudio = preset === "audio" || downloadMode === "audio";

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
      const audioStreams = Array.isArray(data.audioStreams)
        ? data.audioStreams
          .filter((s) => s && sanitizeMediaUrl(s.url))
          .sort((a, b) => (Number(b.bitrate) || 0) - (Number(a.bitrate) || 0))
        : [];
      const bestAudioUrl = audioStreams[0] ? sanitizeMediaUrl(audioStreams[0].url) : "";

      if (wantsAudio && bestAudioUrl) {
        const ext = String(audioStreams[0].mimeType || "").includes("mp4") ? "m4a" : "webm";
        return {
          status: "redirect",
          url: bestAudioUrl,
          thumb,
          title: String(data.title || ""),
          filename: `${titleSlug}.${ext}`,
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

  /* Jalur 2: Invidious API publik aktif (statis + penemuan otomatis sehat) */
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

      const audioStreams = Array.isArray(data.adaptiveFormats)
        ? data.adaptiveFormats
          .filter((s) => s && String(s.type || "").startsWith("audio/") && sanitizeMediaUrl(s.url))
          .sort((a, b) => (Number(b.bitrate) || 0) - (Number(a.bitrate) || 0))
        : [];
      const bestMp4Audio = audioStreams.find((s) => String(s.type || "").includes("audio/mp4")) || audioStreams[0];
      const bestAudioUrl = bestMp4Audio ? sanitizeMediaUrl(bestMp4Audio.url) : "";

      if (wantsAudio && bestAudioUrl) {
        const ext = String(bestMp4Audio.type || "").includes("audio/mp4") ? "m4a" : "webm";
        return {
          status: "redirect",
          url: bestAudioUrl,
          thumb,
          title: String(data.title || ""),
          filename: `${titleSlug}.${ext}`,
          provider: `Invidious (${hostLabel})`,
          source: "invidious-fallback"
        };
      }

      const muxed = Array.isArray(data.formatStreams)
        ? data.formatStreams.filter((s) => s && sanitizeMediaUrl(s.url) && /mp4/i.test(String(s.container || s.type || "")))
        : [];
      const chosen = pickBestStreamByPreset(muxed, preset);
      if (chosen && sanitizeMediaUrl(chosen.url)) {
        return {
          status: "redirect",
          url: sanitizeMediaUrl(chosen.url),
          thumb,
          audio: bestAudioUrl,
          title: String(data.title || ""),
          filename: `${titleSlug}.mp4`,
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

/* ---------- 5. Pinterest, Instagram & Facebook Direct HTML/Embed Parsers ---------- */

async function tryPinterestDirectFallback(cleanUrl, preset, fetchFn, timeoutMs, attempted) {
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

    const mp4Matches = html.match(/https:\/\/v\d*\.pinimg\.com\/videos\/[^"'\\\s<>]+\.mp4/gi) || [];
    const ogVideo = extractMetaContent(html, "og:video") || extractMetaContent(html, "og:video:secure_url");
    const bestVideo = sanitizeMediaUrl(
      (mp4Matches[0] ? unescapeHtmlAndJsonUrl(mp4Matches[0]) : "") || ogVideo
    );

    if (preset === "thumb" && bestImg) {
      return {
        status: "redirect",
        url: bestImg,
        thumb: bestImg,
        filename: "pinterest_image.jpg",
        provider: "Pinterest Direct",
        source: "pinterest-direct"
      };
    }
    if (bestVideo) {
      return {
        status: "redirect",
        url: bestVideo,
        thumb: bestImg,
        filename: "pinterest_video.mp4",
        provider: "Pinterest Direct",
        source: "pinterest-direct"
      };
    }
    if (bestImg) {
      return {
        status: "redirect",
        url: bestImg,
        thumb: bestImg,
        filename: "pinterest_image.jpg",
        provider: "Pinterest Direct",
        source: "pinterest-direct"
      };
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

async function tryInstagramDirectFallback(cleanUrl, preset, fetchFn, timeoutMs, attempted) {
  const m = cleanUrl.match(/instagram\.com\/(?:[^/]+\/)?(p|reel|reels|tv)\/([A-Za-z0-9_-]+)/i);
  if (!m) {
    attempted.push({
      provider: "instagram-embed",
      status: 400,
      code: "invalid_instagram_url",
      reason: "HTTP 400 (Gunakan tautan post/reel Instagram publik)"
    });
    return null;
  }
  const kind = m[1].toLowerCase() === "reels" ? "reel" : m[1].toLowerCase();
  const shortcode = m[2];
  const embedUrl = `https://www.instagram.com/${kind}/${encodeURIComponent(shortcode)}/embed/captioned/`;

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
      return null;
    }
    const html = await res.text();
    const videoMatch = html.match(/"video_url"\s*:\s*"([^"]+)"/i) || html.match(/src="(https:\/\/[^"]*cdninstagram\.com[^"]*\.mp4[^"]*)"/i);
    const imgMatch =
      html.match(/"display_url"\s*:\s*"([^"]+)"/i) ||
      html.match(/class="EmbeddedMediaImage"[^>]+src="([^"]+)"/i);

    const videoUrl = sanitizeMediaUrl(videoMatch ? unescapeHtmlAndJsonUrl(videoMatch[1]) : "");
    const imageUrl = sanitizeMediaUrl(imgMatch ? unescapeHtmlAndJsonUrl(imgMatch[1]) : extractMetaContent(html, "og:image"));

    if (preset === "thumb" && imageUrl) {
      return {
        status: "redirect",
        url: imageUrl,
        thumb: imageUrl,
        filename: `instagram_${shortcode}_cover.jpg`,
        provider: "Instagram Direct Embed",
        source: "instagram-embed"
      };
    }
    if (videoUrl) {
      return {
        status: "redirect",
        url: videoUrl,
        thumb: imageUrl,
        filename: `instagram_${shortcode}.mp4`,
        provider: "Instagram Direct Embed",
        source: "instagram-embed"
      };
    }
    if (imageUrl) {
      return {
        status: "redirect",
        url: imageUrl,
        thumb: imageUrl,
        filename: `instagram_${shortcode}.jpg`,
        provider: "Instagram Direct Embed",
        source: "instagram-embed"
      };
    }

    const blockedHint = /login|checkpoint|challenge/i.test(html) ? 403 : 404;
    attempted.push({
      provider: "instagram.com/embed",
      status: blockedHint,
      code: blockedHint === 403 ? "login_required" : "no_media_found",
      reason: blockedHint === 403
        ? "HTTP 403 Blocked (Instagram meminta login / membatasi IP server)"
        : "HTTP 404 (Media tidak tersedia di embed publik)"
    });
  } catch (err) {
    attempted.push({ provider: "instagram.com/embed", ...formatFetchError(err, timeoutMs) });
  }
  return null;
}

async function tryFacebookDirectFallback(cleanUrl, preset, fetchFn, timeoutMs, attempted) {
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
    const ogVideo = extractMetaContent(html, "og:video") || extractMetaContent(html, "og:video:secure_url");
    const ogImage = extractMetaContent(html, "og:image");

    const hdUrl = sanitizeMediaUrl(hdMatch ? unescapeHtmlAndJsonUrl(hdMatch[1]) : "");
    const sdUrl = sanitizeMediaUrl(sdMatch ? unescapeHtmlAndJsonUrl(sdMatch[1]) : "");
    const chosenVideo = preset === "720" ? (sdUrl || hdUrl || sanitizeMediaUrl(ogVideo)) : (hdUrl || sdUrl || sanitizeMediaUrl(ogVideo));
    const thumbUrl = sanitizeMediaUrl(ogImage);

    if (preset === "thumb" && thumbUrl) {
      return {
        status: "redirect",
        url: thumbUrl,
        thumb: thumbUrl,
        filename: "facebook_cover.jpg",
        provider: "Facebook Direct",
        source: "facebook-direct"
      };
    }
    if (chosenVideo) {
      return {
        status: "redirect",
        url: chosenVideo,
        thumb: thumbUrl,
        filename: "facebook_video.mp4",
        provider: "Facebook Direct",
        source: "facebook-direct"
      };
    }

    const blocked = /login|checkpoint|must log in/i.test(html);
    attempted.push({
      provider: "facebook.com",
      status: blocked ? 403 : 404,
      code: blocked ? "login_required" : "no_media_found",
      reason: blocked
        ? "HTTP 403 Blocked (Facebook membatasi akses IP server / butuh login)"
        : "HTTP 404 (Stream video publik tidak ditemukan)"
    });
  } catch (err) {
    attempted.push({ provider: "facebook.com", ...formatFetchError(err, timeoutMs) });
  }
  return null;
}

/* ---------- 6. Ringkasan Error Diagnostik Asli ---------- */

function buildUpstreamErrorSummary(platform, attempted) {
  const statuses = attempted.map((a) => Number(a && a.status) || 0).filter(Boolean);
  const hasNoMediaInPost = attempted.some((a) => String(a && a.code || "") === "no_media_in_post");
  const has429 = statuses.includes(429);
  const has403 = statuses.includes(403);
  const has404 = statuses.includes(404);
  const hasJwtAuth = attempted.some((a) => /jwt|auth/i.test(String(a && a.code || "")));
  const hasTimeout = attempted.some((a) => String(a && a.code || "") === "timeout");

  let dominantStatus = 502;
  let code = "upstream_unavailable";
  let headline = "Semua provider gagal memproses tautan ini";

  if (hasNoMediaInPost) {
    dominantStatus = 404;
    code = "no_media_in_post";
    headline = "Postingan ditemukan tetapi tidak berisi media video atau foto (HTTP 404 Not Found)";
  } else if (has429) {
    dominantStatus = 429;
    code = "upstream_rate_limited";
    headline = "Provider resolver membatasi permintaan sementara (HTTP 429 Rate Limit)";
  } else if (has403) {
    dominantStatus = 403;
    code = "upstream_blocked";
    headline = "Provider memblokir akses dari IP server atau konten butuh login (HTTP 403 Blocked)";
  } else if (has404 && !hasJwtAuth) {
    dominantStatus = 404;
    code = "media_not_found";
    headline = "Media tidak ditemukan atau bersifat privat (HTTP 404 Not Found)";
  } else if (hasJwtAuth) {
    dominantStatus = 502;
    code = "upstream_auth_required";
    headline = "Instance Cobalt publik memerlukan autentikasi Turnstile/API Key dan jalur cadangan belum mengembalikan media";
  } else if (hasTimeout) {
    dominantStatus = 504;
    code = "upstream_timeout";
    headline = "Waktu tunggu provider habis (HTTP 504 Timeout)";
  }

  const detail = attempted
    .map((item) => `${item.provider}: ${item.reason || item.code || "error"}`)
    .join(" | ");

  return {
    httpStatus: dominantStatus,
    body: {
      status: "error",
      platform,
      httpStatus: dominantStatus,
      error: {
        code,
        httpStatus: dominantStatus,
        message: `${headline}. Cek detail provider di bawah atau gunakan endpoint custom di Pengaturan API.`,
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
          message: "HTTP 400: Tautan URL tidak valid atau tidak diizinkan. Gunakan tautan publik https:// dari media sosial."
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

  /* 1. Jalur resolver langsung sesuai platform (cepat & tahan terhadap pembatasan JWT Cobalt publik) */
  if (platform === "tiktok") {
    const ttResult = await tryTikTokDirectFallback(rawUrl, preset, cobaltBody.downloadMode, fetchFn, directTimeoutMs, fallbackAttempted);
    if (ttResult) return { httpStatus: 200, body: ttResult };
  } else if (platform === "x") {
    const xResult = await tryXTwitterDirectFallback(rawUrl, preset, fetchFn, directTimeoutMs, fallbackAttempted);
    if (xResult) return { httpStatus: 200, body: xResult };
  } else if (platform === "youtube") {
    const ytResult = await tryYouTubeDirectFallback(rawUrl, preset, cobaltBody.downloadMode, fetchFn, directTimeoutMs, fallbackAttempted);
    if (ytResult) return { httpStatus: 200, body: ytResult };
  } else if (platform === "pinterest") {
    const pinResult = await tryPinterestDirectFallback(rawUrl, preset, fetchFn, directTimeoutMs, fallbackAttempted);
    if (pinResult) return { httpStatus: 200, body: pinResult };
  } else if (platform === "instagram") {
    const igResult = await tryInstagramDirectFallback(rawUrl, preset, fetchFn, directTimeoutMs, fallbackAttempted);
    if (igResult) return { httpStatus: 200, body: igResult };
  } else if (platform === "facebook") {
    const fbResult = await tryFacebookDirectFallback(rawUrl, preset, fetchFn, directTimeoutMs, fallbackAttempted);
    if (fbResult) return { httpStatus: 200, body: fbResult };
  }

  /* 2. Rotasi paralel instance Cobalt (mendukung env COBALT_INSTANCES & COBALT_API_KEY di Vercel) */
  const instances = getCobaltInstances(deps.envInstances);
  const cobaltAttempt = await tryCobaltInstances(rawUrl, cobaltBody, instances, fetchFn, timeoutMs);
  if (cobaltAttempt.ok) {
    return { httpStatus: 200, body: cobaltAttempt.result };
  }

  const allAttempted = fallbackAttempted.concat(cobaltAttempt.attempted);
  return buildUpstreamErrorSummary(platform, allAttempted);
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
        message: "HTTP 405 Method Not Allowed: Gunakan metode POST untuk memproses unduhan."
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
        message: "HTTP 400 Bad Request: Format permintaan JSON tidak valid."
      }
    });
  }

  try {
    const resolved = await resolveUniversalMedia(body);
    return sendJson(res, resolved.httpStatus, resolved.body);
  } catch (err) {
    const detail = err && err.message ? String(err.message).slice(0, 200) : "Unknown server exception";
    return sendJson(res, 500, {
      status: "error",
      httpStatus: 500,
      error: {
        code: "server_error",
        httpStatus: 500,
        message: `HTTP 500 Internal Server Error: ${detail}`,
        detail
      }
    });
  }
}
