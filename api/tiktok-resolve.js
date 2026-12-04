/* ============================================================
   Vercel Serverless Function: /api/tiktok-resolve
   Mengambil metadata video TikTok tanpa watermark secara server-side
   (bebas CORS browser, tanpa API key berbayar, timeout ketat 8 detik).
   ============================================================ */

const FETCH_TIMEOUT_MS = 8000;
const TIKWM_ORIGIN = "https://www.tikwm.com";
const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";

const ALLOWED_TIKTOK_SUFFIXES = ["tiktok.com"];

export function isAllowedTikTokUrl(raw) {
  if (typeof raw !== "string" || !raw.trim() || raw.length > 2048) return false;
  let parsed;
  try {
    parsed = new URL(raw.trim());
  } catch {
    return false;
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return false;
  if (parsed.username || parsed.password) return false;
  const host = parsed.hostname.toLowerCase();
  if (!host || host === "localhost" || /^\d+\.\d+\.\d+\.\d+$/.test(host) || host.includes(":")) {
    return false;
  }
  return ALLOWED_TIKTOK_SUFFIXES.some(
    (suffix) => host === suffix || host.endsWith("." + suffix)
  );
}

function normalizeMediaUrl(u, baseOrigin = TIKWM_ORIGIN) {
  const s = String(u || "").trim();
  if (!s) return "";
  if (/^https?:\/\//i.test(s)) return s;
  if (s.startsWith("//")) return "https:" + s;
  if (s.startsWith("/") && baseOrigin) return baseOrigin.replace(/\/+$/, "") + s;
  return s;
}

function parseEpochSeconds(val) {
  if (typeof val === "number" && Number.isFinite(val) && val > 0) {
    return val > 1e12 ? Math.floor(val / 1000) : Math.floor(val);
  }
  if (typeof val === "string" && val.trim()) {
    const num = Number(val.trim());
    if (Number.isFinite(num) && num > 0) {
      return num > 1e12 ? Math.floor(num / 1000) : Math.floor(num);
    }
    const parsed = Date.parse(val.trim());
    if (Number.isFinite(parsed) && parsed > 0) return Math.floor(parsed / 1000);
  }
  return 0;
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

function normalizeTikwmData(d) {
  return {
    id: String(d.id || ""),
    title: String(d.title || ""),
    cover: normalizeMediaUrl(d.cover || d.origin_cover || d.ai_dynamic_cover),
    play: normalizeMediaUrl(d.play),
    hdplay: normalizeMediaUrl(d.hdplay || d.play),
    wmplay: normalizeMediaUrl(d.wmplay),
    music: normalizeMediaUrl(d.music || (d.music_info && d.music_info.play)),
    music_title: String((d.music_info && d.music_info.title) || ""),
    duration: Number(d.duration) || 0,
    size: Number(d.size) || 0,
    hd_size: Number(d.hd_size) || 0,
    w: Number(d.w || d.width) || 0,
    h: Number(d.h || d.height) || 0,
    create_time: Number(d.create_time) || 0,
    region: String(d.region || ""),
    is_nff_or_nr: Boolean(d.is_ad || d.commercial_video_info),
    play_count: Number(d.play_count) || 0,
    digg_count: Number(d.digg_count) || 0,
    comment_count: Number(d.comment_count) || 0,
    share_count: Number(d.share_count) || 0,
    collect_count: Number(d.collect_count) || 0,
    author_nickname: String((d.author && d.author.nickname) || "Creator"),
    author_unique_id: String((d.author && d.author.unique_id) || "tiktok"),
    author_avatar: normalizeMediaUrl(d.author && d.author.avatar)
  };
}

function normalizeTiklyDownData(d) {
  const video = d && typeof d.video === "object" ? d.video : {};
  const stats = d && typeof d.stats === "object" ? d.stats : {};
  const music = d && typeof d.music === "object" ? d.music : {};
  const author = d && typeof d.author === "object" ? d.author : {};
  const noWm = normalizeMediaUrl(video.noWatermark || video.no_watermark || d.play || "", "");
  const hd = normalizeMediaUrl(video.noWatermarkHd || video.hd || noWm, "");
  const wm = normalizeMediaUrl(video.watermark || d.wmplay || "", "");
  return {
    id: String(d.id || ""),
    title: String(d.title || d.desc || ""),
    cover: normalizeMediaUrl(video.cover || video.origin_cover || d.cover || "", ""),
    play: noWm || wm,
    hdplay: hd || noWm || wm,
    wmplay: wm,
    music: normalizeMediaUrl(music.play_url || music.play || d.music || "", ""),
    music_title: String(music.title || ""),
    duration: Number(video.duration || d.duration) || 0,
    size: Number(video.size || d.size) || 0,
    hd_size: Number(video.hd_size || d.hd_size) || 0,
    w: Number(video.width || d.width || d.w) || 0,
    h: Number(video.height || d.height || d.h) || 0,
    create_time: parseEpochSeconds(d.created_at || d.create_time),
    region: String(d.region || ""),
    is_nff_or_nr: Boolean(d.is_ad),
    play_count: Number(stats.playCount || stats.play_count || d.play_count) || 0,
    digg_count: Number(stats.likeCount || stats.digg_count || d.digg_count) || 0,
    comment_count: Number(stats.commentCount || stats.comment_count || d.comment_count) || 0,
    share_count: Number(stats.shareCount || stats.share_count || d.share_count) || 0,
    collect_count: Number(stats.saveCount || stats.collect_count || d.collect_count) || 0,
    author_nickname: String(author.name || author.nickname || "Creator"),
    author_unique_id: String(author.unique_id || author.uniqueId || "tiktok"),
    author_avatar: normalizeMediaUrl(author.avatar || "", "")
  };
}

function sendJson(res, status, data, cacheHeader = "no-store") {
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", cacheHeader);
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.status(status).json(data);
}

export default async function handler(req, res) {
  if (req.method === "OPTIONS") {
    res.setHeader("Allow", "GET, OPTIONS");
    return res.status(204).end();
  }
  if (req.method !== "GET") {
    return sendJson(res, 405, { error: "Method tidak diizinkan." });
  }

  const rawUrl = typeof req.query?.url === "string" ? req.query.url.trim() : "";
  const coverOnly = req.query?.cover === "1";

  if (!isAllowedTikTokUrl(rawUrl)) {
    return sendJson(res, 400, {
      error: "Parameter URL tidak valid. Gunakan tautan domain tiktok.com yang sah."
    });
  }

  try {
    if (coverOnly) {
      try {
        const oembedRes = await fetchWithTimeout(
          `https://www.tiktok.com/oembed?url=${encodeURIComponent(rawUrl)}`,
          { headers: { "User-Agent": USER_AGENT, Accept: "application/json" } },
          FETCH_TIMEOUT_MS
        );
        if (oembedRes.ok) {
          const oe = await oembedRes.json();
          if (oe && oe.thumbnail_url) {
            return sendJson(
              res,
              200,
              {
                cover: oe.thumbnail_url,
                title: oe.title || "",
                author_nickname: oe.author_name || "Creator",
                author_unique_id: oe.author_unique_id || "tiktok"
              },
              "public, s-maxage=3600, stale-while-revalidate=600"
            );
          }
        }
      } catch {
        // Lanjut ke TikWM jika oEmbed gagal
      }
    }

    // Jalur 1: TikWM API (1x percobaan ulang bila kena batas rate limit 1 req/detik)
    let tikwmPayload = null;
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const apiUrl = `${TIKWM_ORIGIN}/api/?url=${encodeURIComponent(rawUrl)}&hd=1`;
        const upstream = await fetchWithTimeout(
          apiUrl,
          { headers: { "User-Agent": USER_AGENT, Accept: "application/json" } },
          FETCH_TIMEOUT_MS
        );
        if (!upstream.ok) throw new Error(`HTTP ${upstream.status}`);
        const json = await upstream.json();
        if (json && json.code === 0 && json.data) {
          tikwmPayload = json.data;
          break;
        }
        const msg = String((json && json.msg) || "");
        if (attempt === 0 && /1\s*request|limit|frequent/i.test(msg)) {
          await new Promise((r) => setTimeout(r, 1100));
          continue;
        }
        break;
      } catch {
        if (attempt === 0) {
          await new Promise((r) => setTimeout(r, 400));
        }
      }
    }

    if (tikwmPayload) {
      const meta = normalizeTikwmData(tikwmPayload);
      if (meta.play || meta.hdplay) {
        return sendJson(res, 200, meta, "public, s-maxage=300, stale-while-revalidate=120");
      }
    }

    // Jalur 2: Cadangan TiklyDown API (server-side)
    try {
      const fallbackUrl = `https://api.tiklydown.eu.org/api/download?url=${encodeURIComponent(rawUrl)}`;
      const fbRes = await fetchWithTimeout(
        fallbackUrl,
        { headers: { "User-Agent": USER_AGENT, Accept: "application/json" } },
        FETCH_TIMEOUT_MS
      );
      if (fbRes.ok) {
        const fbJson = await fbRes.json();
        const fbMeta = normalizeTiklyDownData(fbJson);
        if (fbMeta.play || fbMeta.hdplay) {
          return sendJson(res, 200, fbMeta, "public, s-maxage=300, stale-while-revalidate=120");
        }
      }
    } catch {
      // Lapor kegagalan terstruktur di bawah
    }

    return sendJson(res, 502, {
      error: "Video tidak ditemukan, bersifat privat, atau penyedia sedang sibuk."
    });
  } catch (err) {
    const isTimeout = err && (err.name === "AbortError" || err.name === "TimeoutError");
    return sendJson(res, isTimeout ? 504 : 502, {
      error: isTimeout
        ? "Waktu habis (8 detik) saat mengambil metadata TikTok."
        : "Gagal mengambil metadata video TikTok."
    });
  }
}
