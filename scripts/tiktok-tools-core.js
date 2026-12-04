/* ============================================================
   tiktok-tools-core.js - Modul murni client-side untuk alat TikTok
   dan SlowTime AWAN Hub (tanpa ketergantungan DOM & tanpa backend).
   - Ekstraksi & normalisasi tautan TikTok / URL video
   - Normalisasi metadata TikWM & pemformatan metrik (id-ID)
   - Parser ISO BMFF MP4 (FPS, resolusi, durasi, bitrate, udta/meta/ilst,
     deteksi metode patch & sentinel FISH) + probe HTTP Range client-side
   - Patcher MP4 slow-motion (0.25x, 0.5x, 0.75x) & blender piksel RGBA
   - Generator argumen FFmpeg slow-motion
   Diekspos ke window.AwanTikTokCore dan module.exports (node:test).
   ============================================================ */
(function (root) {
  "use strict";

  var COUNTRIES = {
    ID: "Indonesia",
    MY: "Malaysia",
    SG: "Singapura",
    US: "Amerika Serikat",
    TH: "Thailand",
    VN: "Vietnam",
    PH: "Filipina",
    JP: "Jepang",
    KR: "Korea Selatan",
    GB: "Inggris",
    AU: "Australia",
    BR: "Brasil",
    DE: "Jerman",
    FR: "Prancis",
    IN: "India",
    RU: "Rusia",
    CA: "Kanada",
    MX: "Meksiko",
    IT: "Italia",
    ES: "Spanyol",
    NL: "Belanda",
    TR: "Turki",
    SA: "Arab Saudi",
    AE: "UEA",
    CN: "Tiongkok",
    TW: "Taiwan",
    HK: "Hong Kong"
  };

  function extractTikTokUrl(raw) {
    if (!raw || typeof raw !== "string") return "";
    var match = raw.match(/https?:\/\/(?:[\w-]+\.)?tiktok\.com\/[^\s"'<>]+/i);
    if (match) return match[0].replace(/[),.;!?]+$/, "");
    var bare = raw.trim();
    if (/^(?:www\.|m\.|vm\.|vt\.)?tiktok\.com\/[^\s"'<>]+/i.test(bare)) {
      return "https://" + bare.replace(/[),.;!?]+$/, "");
    }
    return "";
  }

  function normalizeVideoUrl(raw) {
    var tok = String(raw || "").trim();
    if (!tok) return "";
    var tt = extractTikTokUrl(tok);
    if (tt) return tt;
    var candidate = /^https?:\/\//i.test(tok)
      ? tok
      : (/^[^\s]+\.[^\s]+/.test(tok) ? ("https://" + tok) : "");
    if (!candidate) return "";
    try {
      var parsed = new URL(candidate);
      return (parsed.protocol === "http:" || parsed.protocol === "https:") ? parsed.href : "";
    } catch (_) {
      return "";
    }
  }

  function normalizeTikTokCacheKey(rawUrl) {
    var u = String(rawUrl || "").trim();
    if (!/^https?:\/\//i.test(u)) u = "https://" + u;
    try {
      var parsed = new URL(u);
      var host = parsed.hostname.toLowerCase();
      var path = parsed.pathname.replace(/\/+$/, "");
      var vidMatch = path.match(/\/video\/(\d+)/i);
      if (vidMatch) return "vid:" + vidMatch[1];
      return "url:" + host + path;
    } catch (_) {
      return "raw:" + u;
    }
  }

  function formatNumber(n) {
    if (n === null || n === undefined || !isFinite(Number(n))) return "-";
    try {
      return new Intl.NumberFormat("id-ID").format(Number(n));
    } catch (_) {
      return String(n);
    }
  }

  function formatBytes(bytes) {
    var b = Number(bytes) || 0;
    if (b <= 0) return "-";
    if (b < 1024) return b + " B";
    if (b < 1048576) return (b / 1024).toFixed(1) + " KB";
    if (b < 1073741824) return (b / 1048576).toFixed(2) + " MB";
    return (b / 1073741824).toFixed(2) + " GB";
  }

  function formatDuration(sec) {
    var s = Math.max(0, Math.floor(Number(sec) || 0));
    var m = Math.floor(s / 60);
    var r = s % 60;
    return String(m).padStart(2, "0") + ":" + String(r).padStart(2, "0");
  }

  function formatRegion(code) {
    if (!code) return "-";
    var u = String(code).trim().toUpperCase();
    return COUNTRIES[u] || u;
  }

  function formatUploadDate(epoch) {
    var num = Number(epoch);
    if (!num || !isFinite(num) || num <= 0) return "-";
    try {
      return new Date(num * 1000).toLocaleDateString("id-ID", {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit"
      });
    } catch (_) {
      return "-";
    }
  }

  function formatBitrate(bytes, durationSec) {
    var size = Number(bytes) || 0;
    var dur = Number(durationSec) || 0;
    if (size <= 0 || dur <= 0) return "-";
    var kbps = (size * 8) / (dur * 1000);
    if (kbps >= 1000) return (kbps / 1000).toFixed(2) + " Mbps";
    return Math.round(kbps) + " kbps";
  }

  function computeEngagement(meta) {
    var m = meta || {};
    var plays = Number(m.play_count) || 0;
    if (plays <= 0) return "-";
    var likes = Number(m.digg_count) || 0;
    var comments = Number(m.comment_count) || 0;
    var shares = Number(m.share_count) || 0;
    var saves = Number(m.collect_count) || 0;
    return (((likes + comments + shares + saves) / plays) * 100).toFixed(2) + "%";
  }

  function cleanMethodTag(comment) {
    if (!comment || typeof comment !== "string") return "Undetected";
    var s = comment.trim().replace(/^["']|["']$/g, "").trim();
    if (!s || s === "-") return "Undetected";
    if (s.charAt(0) === "{") return "Undetected";
    if (/^(lavf|lavc|ffmpeg|handbrake|libav|x264|x265|vid:|v\d{4,}|isom|mp42|dash|iso2|qt|avc1|mp41)/i.test(s)) {
      return "Undetected";
    }
    if (/^\d+$/.test(s) || !/[a-zA-Z]/.test(s)) return "Undetected";
    return s;
  }

  function normalizeMediaUrl(u, baseOrigin) {
    var s = String(u || "").trim();
    if (!s) return "";
    if (/^https?:\/\//i.test(s)) return s;
    if (s.indexOf("//") === 0) return "https:" + s;
    if (s.charAt(0) === "/" && baseOrigin) return baseOrigin.replace(/\/+$/, "") + s;
    return s;
  }

  function normalizeTikTokMeta(d) {
    var data = d && typeof d === "object" ? d : {};
    var origin = "https://www.tikwm.com";
    var play = normalizeMediaUrl(data.play, origin);
    var hdplay = normalizeMediaUrl(data.hdplay || data.play, origin);
    var wmplay = normalizeMediaUrl(data.wmplay, origin);
    var cover = normalizeMediaUrl(data.cover || data.origin_cover || data.ai_dynamic_cover, origin);
    var music = normalizeMediaUrl(data.music || (data.music_info && data.music_info.play), origin);
    var avatar = normalizeMediaUrl(data.author && data.author.avatar, origin);
    return {
      id: String(data.id || ""),
      title: String(data.title || ""),
      cover: cover,
      play: play,
      hdplay: hdplay,
      wmplay: wmplay,
      music: music,
      music_title: String((data.music_info && data.music_info.title) || ""),
      duration: Number(data.duration) || 0,
      size: Number(data.size) || 0,
      hd_size: Number(data.hd_size) || 0,
      w: Number(data.w || data.width) || 0,
      h: Number(data.h || data.height) || 0,
      create_time: Number(data.create_time) || 0,
      region: String(data.region || ""),
      is_nff_or_nr: Boolean(data.is_ad || data.commercial_video_info),
      play_count: Number(data.play_count) || 0,
      digg_count: Number(data.digg_count) || 0,
      comment_count: Number(data.comment_count) || 0,
      share_count: Number(data.share_count) || 0,
      collect_count: Number(data.collect_count) || 0,
      author_nickname: String((data.author && data.author.nickname) || "Creator"),
      author_unique_id: String((data.author && data.author.unique_id) || "tiktok"),
      author_avatar: avatar
    };
  }

  function parseEpochSeconds(val) {
    if (typeof val === "number" && isFinite(val) && val > 0) {
      return val > 1e12 ? Math.floor(val / 1000) : Math.floor(val);
    }
    if (typeof val === "string" && val.trim()) {
      var num = Number(val.trim());
      if (isFinite(num) && num > 0) {
        return num > 1e12 ? Math.floor(num / 1000) : Math.floor(num);
      }
      var parsed = Date.parse(val.trim());
      if (isFinite(parsed) && parsed > 0) {
        return Math.floor(parsed / 1000);
      }
    }
    return 0;
  }

  function normalizeTiklyDownMeta(payload) {
    var d = payload && typeof payload === "object" ? payload : {};
    var video = d.video && typeof d.video === "object" ? d.video : {};
    var stats = d.stats && typeof d.stats === "object" ? d.stats : {};
    var music = d.music && typeof d.music === "object" ? d.music : {};
    var author = d.author && typeof d.author === "object" ? d.author : {};

    var noWm = normalizeMediaUrl(video.noWatermark || video.no_watermark || d.video_no_watermark || d.play || "");
    var hdUrl = normalizeMediaUrl(video.noWatermarkHd || video.hd || noWm);
    var wmUrl = normalizeMediaUrl(video.watermark || d.wmplay || "");
    var cover = normalizeMediaUrl(video.cover || video.origin_cover || video.dynamic_cover || d.cover || "");
    var musicUrl = normalizeMediaUrl(music.play_url || music.play || d.music || "");

    return {
      id: String(d.id || ""),
      title: String(d.title || d.desc || ""),
      cover: cover,
      play: noWm || wmUrl,
      hdplay: hdUrl || noWm || wmUrl,
      wmplay: wmUrl,
      music: musicUrl,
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
      author_avatar: normalizeMediaUrl(author.avatar || "")
    };
  }

  var DEFAULT_FETCH_TIMEOUT_MS = 8000;

  async function fetchWithTimeout(url, options, timeoutMs, fetchFn) {
    var f = fetchFn || fetch;
    var ms = Number(timeoutMs) > 0 ? Number(timeoutMs) : DEFAULT_FETCH_TIMEOUT_MS;
    var hasAbort = typeof AbortController !== "undefined";
    var controller = hasAbort ? new AbortController() : null;
    var reqOptions = Object.assign({}, options || {});
    if (controller) {
      reqOptions.signal = controller.signal;
    }

    var timerId = null;
    var timedOut = false;

    try {
      var fetchPromise = f(url, reqOptions);
      var timeoutPromise = new Promise(function (_resolve, reject) {
        timerId = setTimeout(function () {
          timedOut = true;
          if (controller) {
            try { controller.abort(); } catch (_) {}
          }
          var err = new Error("Waktu habis (" + Math.round(ms / 1000) + " detik) saat menghubungi server.");
          err.name = "TimeoutError";
          reject(err);
        }, ms);
      });
      var res = await Promise.race([fetchPromise, timeoutPromise]);
      return res;
    } catch (err) {
      if (timedOut || (err && err.name === "AbortError")) {
        var timeoutErr = new Error("Waktu habis (" + Math.round(ms / 1000) + " detik) saat menghubungi server.");
        timeoutErr.name = "TimeoutError";
        throw timeoutErr;
      }
      throw err;
    } finally {
      if (timerId !== null) clearTimeout(timerId);
    }
  }

  function parseJsonSafe(rawText) {
    var text = String(rawText || "").trim();
    if (!text) return null;
    try {
      var parsed = JSON.parse(text);
      if (parsed && typeof parsed === "object" && typeof parsed.contents === "string") {
        try {
          return JSON.parse(parsed.contents);
        } catch (_) {
          return parsed;
        }
      }
      return parsed;
    } catch (_) {
      return null;
    }
  }

  function extractMetaFromProvider(provider, payload) {
    if (!payload || typeof payload !== "object") {
      throw new Error("Respons server tidak berupa JSON yang valid.");
    }
    if (provider === "vercel-api") {
      if (payload.error) {
        throw new Error(String(payload.error));
      }
      if (!payload.play && !payload.hdplay) {
        throw new Error("Stream video tidak tersedia dari endpoint server.");
      }
      return payload;
    }
    if (provider === "tikwm") {
      if (payload.code !== 0 || !payload.data) {
        throw new Error(payload.msg || "Video tidak ditemukan, sudah dihapus, atau bersifat privat.");
      }
      var meta = normalizeTikTokMeta(payload.data);
      if (!meta.play && !meta.hdplay) {
        throw new Error("Stream video tidak tersedia dari TikWM.");
      }
      return meta;
    }
    if (provider === "tiklydown") {
      if (payload.status && Number(payload.status) >= 400) {
        throw new Error(payload.message || payload.error || "API cadangan menolak tautan ini.");
      }
      var tdMeta = normalizeTiklyDownMeta(payload);
      if (!tdMeta.play && !tdMeta.hdplay) {
        throw new Error(payload.message || "Stream video tidak tersedia dari API cadangan.");
      }
      return tdMeta;
    }
    throw new Error("Format penyedia metadata tidak dikenali.");
  }

  function isHttpOriginRuntime() {
    try {
      return typeof window !== "undefined" &&
        window.location &&
        (window.location.protocol === "http:" || window.location.protocol === "https:");
    } catch (_) {
      return false;
    }
  }

  var DEFAULT_API_ENDPOINTS = {
    tiktokResolve: "/api/tiktok-resolve",
    tiktokFps: "/api/tiktok-fps"
  };

  function sanitizeApiEndpoint(raw, fallback) {
    var fb = typeof fallback === "string" && fallback ? fallback : "/api/tiktok-resolve";
    if (typeof raw !== "string") return fb;
    var u = raw.trim();
    if (!u) return fb;
    if (/^\/api\/[a-z0-9/_-]+$/i.test(u)) return u.replace(/\/+$/, "");
    if (/^https?:\/\//i.test(u)) {
      try {
        var parsed = new URL(u);
        if (parsed.protocol === "http:" || parsed.protocol === "https:") {
          return (parsed.origin + parsed.pathname).replace(/\/+$/, "");
        }
      } catch (_) {}
    }
    return fb;
  }

  function getConfiguredApiEndpoints() {
    var out = {
      tiktokResolve: DEFAULT_API_ENDPOINTS.tiktokResolve,
      tiktokFps: DEFAULT_API_ENDPOINTS.tiktokFps
    };
    try {
      if (typeof localStorage !== "undefined") {
        var raw = localStorage.getItem("awan-site-v1");
        if (raw) {
          var parsed = JSON.parse(raw);
          var eps = parsed && parsed.apiEndpoints;
          if (eps && typeof eps === "object") {
            out.tiktokResolve = sanitizeApiEndpoint(eps.tiktokResolve, DEFAULT_API_ENDPOINTS.tiktokResolve);
            out.tiktokFps = sanitizeApiEndpoint(eps.tiktokFps, DEFAULT_API_ENDPOINTS.tiktokFps);
          }
        }
      }
    } catch (_) {}
    return out;
  }

  function buildTikTokFallbackRoutes(pageUrl, opts) {
    var options = opts && typeof opts === "object" ? opts : {};
    var configured = getConfiguredApiEndpoints();
    var resolveEndpoint = sanitizeApiEndpoint(
      typeof options.resolveEndpoint === "string" ? options.resolveEndpoint : configured.tiktokResolve,
      DEFAULT_API_ENDPOINTS.tiktokResolve
    );
    var isAbsoluteEndpoint = /^https?:\/\//i.test(resolveEndpoint);
    var includeSameOriginApi = typeof options.includeSameOriginApi === "boolean"
      ? options.includeSameOriginApi
      : (isAbsoluteEndpoint || isHttpOriginRuntime());
    var tikwmTarget = "https://www.tikwm.com/api/?url=" + encodeURIComponent(pageUrl) + "&hd=1";
    var routes = [];
    if (includeSameOriginApi) {
      var sep = resolveEndpoint.indexOf("?") === -1 ? "?" : "&";
      routes.push({
        id: "vercel-api",
        label: "endpoint server (" + resolveEndpoint + ")",
        provider: "vercel-api",
        url: resolveEndpoint + sep + "url=" + encodeURIComponent(pageUrl),
        progress: 18
      });
    }
    routes.push(
      {
        id: "tikwm-direct",
        label: "jalur utama (TikWM)",
        provider: "tikwm",
        url: tikwmTarget,
        progress: 26
      },
      {
        id: "tikwm-allorigins",
        label: "jalur cadangan 1 (AllOrigins Relay)",
        provider: "tikwm",
        url: "https://api.allorigins.win/raw?url=" + encodeURIComponent(tikwmTarget),
        progress: 36
      },
      {
        id: "tikwm-corsproxy",
        label: "jalur cadangan 2 (CORSProxy Relay)",
        provider: "tikwm",
        url: "https://corsproxy.io/?" + encodeURIComponent(tikwmTarget),
        progress: 46
      },
      {
        id: "tiklydown",
        label: "jalur cadangan 3 (TiklyDown API)",
        provider: "tiklydown",
        url: "https://api.tiklydown.eu.org/api/download?url=" + encodeURIComponent(pageUrl),
        progress: 56
      }
    );
    return routes;
  }

  function describeFetchError(err) {
    if (!err) return "Kesalahan jaringan";
    if (err.name === "TimeoutError" || err.name === "AbortError") {
      return err.message || "Timeout 8 detik";
    }
    var msg = String(err.message || "Gagal terhubung");
    if (/failed to fetch|networkerror|load failed|cors/i.test(msg)) {
      return "Terblokir CORS atau jaringan tidak merespons";
    }
    return msg;
  }

  async function resolveTikTokData(rawUrl, options) {
    var opts = options && typeof options === "object" ? options : {};
    var onLog = typeof opts.onLog === "function" ? opts.onLog : function () {};
    var onStage = typeof opts.onStage === "function" ? opts.onStage : function () {};
    var timeoutMs = Number(opts.timeoutMs) > 0 ? Number(opts.timeoutMs) : DEFAULT_FETCH_TIMEOUT_MS;
    var fetchFn = opts.fetchFn || fetch;

    var cleanUrl = extractTikTokUrl(rawUrl);
    if (!cleanUrl) {
      throw new Error("Tautan bukan URL TikTok yang valid. Gunakan tautan tiktok.com atau vt.tiktok.com.");
    }

    var routes = buildTikTokFallbackRoutes(cleanUrl, {
      includeSameOriginApi: opts.includeSameOriginApi,
      resolveEndpoint: opts.resolveEndpoint
    });
    var errors = [];

    for (var i = 0; i < routes.length; i++) {
      var route = routes[i];
      if (i === 0) {
        onLog("Mencoba " + route.label + "...");
      } else {
        onLog("Beralih ke " + route.label + "...");
      }
      onStage(route.progress, i === 0 ? "Mengambil metadata dari jalur utama..." : ("Mencoba " + route.label + "..."));

      try {
        var res = await fetchWithTimeout(route.url, {
          method: "GET",
          headers: { Accept: "application/json, text/plain, */*" }
        }, timeoutMs, fetchFn);

        if (!res || !res.ok) {
          throw new Error("HTTP " + (res ? res.status : "0"));
        }

        var bodyTimer = null;
        var bodyText = "";
        try {
          bodyText = await Promise.race([
            res.text(),
            new Promise(function (_resolve, reject) {
              bodyTimer = setTimeout(function () {
                var e = new Error("Waktu habis (8 detik) saat membaca respons server.");
                e.name = "TimeoutError";
                reject(e);
              }, timeoutMs);
            })
          ]);
        } finally {
          if (bodyTimer !== null) clearTimeout(bodyTimer);
        }

        var payload = parseJsonSafe(bodyText);
        var meta = extractMetaFromProvider(route.provider, payload);
        meta._source = route.id;
        meta._sourceLabel = route.label;
        onLog("Metadata berhasil diterima melalui " + route.label + ".");
        return meta;
      } catch (err) {
        var reason = describeFetchError(err);
        errors.push(route.label + ": " + reason);
        onLog("Gagal di " + route.label + " (" + reason + ").");
      }
    }

    var finalErr = new Error(
      "Semua jalur pengambilan data TikTok gagal atau melewati batas waktu 8 detik. " +
      "Periksa koneksi/tautan lalu coba ulang."
    );
    finalErr.attempts = errors;
    throw finalErr;
  }

  /* ============================================================
     ISO BMFF MP4 Deep Inspector (adaptasi tiktok-fps.js & fish.js)
     ============================================================ */

  function readFourCC(bytes, offset) {
    return String.fromCharCode(
      bytes[offset],
      bytes[offset + 1],
      bytes[offset + 2],
      bytes[offset + 3]
    );
  }

  function iterBoxes(bytes, view, start, end, callback) {
    var pos = start;
    while (pos + 8 <= end) {
      var size = view.getUint32(pos, false);
      var type = readFourCC(bytes, pos + 4);
      var headerSize = 8;

      if (size === 1) {
        if (pos + 16 > end) break;
        var hi = view.getUint32(pos + 8, false);
        var lo = view.getUint32(pos + 12, false);
        size = hi * 4294967296 + lo;
        headerSize = 16;
      } else if (size === 0) {
        size = end - pos;
      }

      if (!isFinite(size) || size < headerSize) break;
      var boxEnd = Math.min(end, pos + size);
      var stop = callback(type, pos + headerSize, boxEnd, pos, size);
      if (stop === true) break;
      pos += size;
    }
  }

  function findBox(bytes, view, start, end, targetType) {
    var found = null;
    iterBoxes(bytes, view, start, end, function (type, contentStart, contentEnd, boxStart, boxSize) {
      if (type === targetType) {
        found = { contentStart: contentStart, contentEnd: contentEnd, boxStart: boxStart, boxSize: boxSize };
        return true;
      }
      return false;
    });
    return found;
  }

  function parseMethodComment(bytes, view, moovStart, moovEnd) {
    var decoder = typeof TextDecoder !== "undefined" ? new TextDecoder("utf-8", { fatal: false }) : null;
    var cmtVal = "";
    var tooVal = "";

    function decodeSlice(slice) {
      if (decoder) return decoder.decode(slice);
      var out = "";
      for (var i = 0; i < slice.length; i++) out += String.fromCharCode(slice[i]);
      return out;
    }

    function scanIlst(start, end) {
      iterBoxes(bytes, view, start, end, function (type, cStart, cEnd) {
        var leadByte = bytes[cStart - 4];
        var tail = type.slice(1);
        var isCmt = (leadByte === 0xa9 && tail === "cmt") || type === "desc";
        var isToo = leadByte === 0xa9 && tail === "too";
        if (!isCmt && !isToo) return false;

        iterBoxes(bytes, view, cStart, cEnd, function (subType, dStart, dEnd) {
          if (subType === "data" && dStart + 8 <= dEnd) {
            var text = decodeSlice(bytes.subarray(dStart + 8, dEnd)).replace(/\0+$/, "").trim();
            if (text) {
              if (isCmt) cmtVal = text;
              else if (isToo && (!tooVal || !/^lavf/i.test(text))) tooVal = text;
            }
          }
          return false;
        });
        return false;
      });
    }

    iterBoxes(bytes, view, moovStart, moovEnd, function (uType, uStart, uEnd) {
      if (uType !== "udta") return false;
      iterBoxes(bytes, view, uStart, uEnd, function (mType, mStart, mEnd) {
        if (mType === "meta" && mStart + 4 <= mEnd) {
          var ilst = findBox(bytes, view, mStart + 4, mEnd, "ilst");
          if (ilst) scanIlst(ilst.contentStart, ilst.contentEnd);
        }
        return false;
      });
      return false;
    });

    return cmtVal || tooVal;
  }

  function parseMoovContent(bytes, view, moovStart, moovEnd) {
    var width = 0;
    var height = 0;
    var fps = 0;
    var duration = 0;
    var timescaleOut = 0;
    var videoSamples = 0;
    var sentinelDetected = false;
    var sttsDoubledDetected = false;

    var mvhd = findBox(bytes, view, moovStart, moovEnd, "mvhd");
    if (mvhd && mvhd.contentStart + 20 <= mvhd.contentEnd) {
      var mVer = bytes[mvhd.contentStart];
      var mTs = mVer === 1
        ? view.getUint32(mvhd.contentStart + 20, false)
        : view.getUint32(mvhd.contentStart + 12, false);
      if (mVer === 1 && mvhd.contentStart + 32 <= mvhd.contentEnd) {
        var hi = view.getUint32(mvhd.contentStart + 24, false);
        var lo = view.getUint32(mvhd.contentStart + 28, false);
        if (hi === 0xffffffff && lo === 0xffffffff) {
          sentinelDetected = true;
        } else if (mTs > 0) {
          var secs64 = Math.round((hi * 4294967296 + lo) / mTs);
          if (secs64 > 0 && secs64 < 86400) duration = secs64;
        }
      } else {
        var dur32 = view.getUint32(mvhd.contentStart + 16, false);
        if (dur32 === 0xffffffff) {
          sentinelDetected = true;
        } else if (mTs > 0 && dur32 > 0) {
          var secs32 = Math.round(dur32 / mTs);
          if (secs32 > 0 && secs32 < 86400) duration = secs32;
        }
      }
    }

    iterBoxes(bytes, view, moovStart, moovEnd, function (type, trakStart, trakEnd) {
      if (type !== "trak") return false;
      var mdia = findBox(bytes, view, trakStart, trakEnd, "mdia");
      if (!mdia) return false;
      var hdlr = findBox(bytes, view, mdia.contentStart, mdia.contentEnd, "hdlr");
      if (!hdlr || hdlr.contentStart + 12 > hdlr.contentEnd) return false;
      var handlerType = readFourCC(bytes, hdlr.contentStart + 8);
      if (handlerType !== "vide") return false;

      var tkhd = findBox(bytes, view, trakStart, trakEnd, "tkhd");
      if (tkhd) {
        var tVer = bytes[tkhd.contentStart];
        var wOff = tVer === 1 ? tkhd.contentStart + 88 : tkhd.contentStart + 76;
        var hOff = tVer === 1 ? tkhd.contentStart + 92 : tkhd.contentStart + 80;
        if (hOff + 4 <= tkhd.contentEnd) {
          var w = Math.round(view.getUint32(wOff, false) / 65536);
          var h = Math.round(view.getUint32(hOff, false) / 65536);
          var matOff = tVer === 1 ? tkhd.contentStart + 52 : tkhd.contentStart + 40;
          if (matOff + 36 <= tkhd.contentEnd && w > 0 && h > 0) {
            var m0 = view.getInt32(matOff, false) / 65536;
            var m4 = view.getInt32(matOff + 16, false) / 65536;
            if (Math.abs(m0) < 0.5 && Math.abs(m4) < 0.5) {
              var tmp = w;
              w = h;
              h = tmp;
            }
          }
          if (w > 0 && h > 0 && w < 16000 && h < 16000) {
            width = w;
            height = h;
          }
        }
      }

      var mdhd = findBox(bytes, view, mdia.contentStart, mdia.contentEnd, "mdhd");
      var vTimescale = 0;
      if (mdhd && mdhd.contentStart + 16 <= mdhd.contentEnd) {
        var mdVer = bytes[mdhd.contentStart];
        vTimescale = mdVer === 1 && mdhd.contentStart + 24 <= mdhd.contentEnd
          ? view.getUint32(mdhd.contentStart + 20, false)
          : view.getUint32(mdhd.contentStart + 12, false);
        timescaleOut = vTimescale;
        if (!duration && vTimescale > 0) {
          var mdDur = mdVer === 1 && mdhd.contentStart + 32 <= mdhd.contentEnd
            ? (view.getUint32(mdhd.contentStart + 24, false) * 4294967296 + view.getUint32(mdhd.contentStart + 28, false))
            : view.getUint32(mdhd.contentStart + 16, false);
          if (mdDur > 0 && mdDur < 0xffffffff) {
            var mdSecs = Math.round(mdDur / vTimescale);
            if (mdSecs > 0 && mdSecs < 86400) duration = mdSecs;
          }
        }
      }

      var minf = findBox(bytes, view, mdia.contentStart, mdia.contentEnd, "minf");
      var stbl = minf ? findBox(bytes, view, minf.contentStart, minf.contentEnd, "stbl") : null;

      if ((!width || !height) && stbl) {
        var stsd = findBox(bytes, view, stbl.contentStart, stbl.contentEnd, "stsd");
        if (stsd && stsd.contentStart + 16 <= stsd.contentEnd) {
          iterBoxes(bytes, view, stsd.contentStart + 8, stsd.contentEnd, function (_et, eStart, eEnd) {
            if (eStart + 32 <= eEnd) {
              var sw = view.getUint16(eStart + 24, false);
              var sh = view.getUint16(eStart + 26, false);
              if (sw > 0 && sh > 0 && sw < 16000 && sh < 16000) {
                width = sw;
                height = sh;
                return true;
              }
            }
            return false;
          });
        }
      }

      if (stbl && vTimescale > 0) {
        var stts = findBox(bytes, view, stbl.contentStart, stbl.contentEnd, "stts");
        if (stts && stts.contentStart + 8 <= stts.contentEnd) {
          var entryCount = view.getUint32(stts.contentStart + 4, false);
          var totalSamples = 0;
          var totalDelta = 0;
          var offset = stts.contentStart + 8;
          var entries = [];
          for (var i = 0; i < entryCount && offset + 8 <= stts.contentEnd; i++) {
            var count = view.getUint32(offset, false);
            var delta = view.getUint32(offset + 4, false);
            entries.push([count, delta]);
            if (count > 0 && delta > 0) {
              totalSamples += count;
              totalDelta += count * delta;
            }
            offset += 8;
          }
          videoSamples = totalSamples;
          if (entries.length === 2 && entries[1][0] === 1 && entries[1][1] > 0 && entries[0][1] === entries[1][1] * 2) {
            sttsDoubledDetected = true;
          }
          if (totalSamples > 0 && totalDelta > 0) {
            var avgFps = (totalSamples * vTimescale) / totalDelta;
            var rounded = Math.round(avgFps * 100) / 100;
            if (rounded > 0 && rounded < 300) {
              fps = Math.abs(rounded - Math.round(rounded)) < 0.05 ? Math.round(rounded) : rounded;
            }
            if (!duration) {
              var sttsDur = totalDelta / vTimescale;
              if (sttsDur > 0 && sttsDur < 86400) duration = Math.round(sttsDur);
            }
          }
        }
      }

      return true;
    });

    var comment = parseMethodComment(bytes, view, moovStart, moovEnd);
    var cleanedComment = cleanMethodTag(comment);
    var detectedMethod = cleanedComment;
    if (detectedMethod === "Undetected") {
      if (sentinelDetected) detectedMethod = "FISH Duration Sentinel";
      else if (sttsDoubledDetected) detectedMethod = "FPS Timescale Patch";
    }

    return {
      foundMoov: true,
      width: width,
      height: height,
      fps: fps,
      duration: duration,
      timescale: timescaleOut,
      videoSamples: videoSamples,
      comment: comment,
      detectedMethod: detectedMethod,
      sentinelDetected: sentinelDetected,
      sttsDoubledDetected: sttsDoubledDetected
    };
  }

  function inspectMp4Bytes(input) {
    var bytes = input instanceof Uint8Array ? input : new Uint8Array(input || 0);
    var view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    var moov = findBox(bytes, view, 0, bytes.length, "moov");
    if (!moov) {
      return {
        foundMoov: false,
        width: 0,
        height: 0,
        fps: 0,
        duration: 0,
        timescale: 0,
        videoSamples: 0,
        comment: "",
        detectedMethod: "Undetected",
        sentinelDetected: false,
        sttsDoubledDetected: false,
        size: bytes.byteLength
      };
    }
    var parsed = parseMoovContent(bytes, view, moov.contentStart, moov.contentEnd);
    parsed.size = bytes.byteLength;
    return parsed;
  }

  function parseTotalSizeFromContentRange(headerVal) {
    if (!headerVal) return 0;
    var match = String(headerVal).match(/\/(\d+)$/);
    return match ? Number(match[1]) : 0;
  }

  async function readLimitedBytes(res, maxBytes) {
    if (!res.body || typeof res.body.getReader !== "function") {
      return await res.arrayBuffer();
    }
    var reader = res.body.getReader();
    var chunks = [];
    var total = 0;
    try {
      while (total < maxBytes) {
        var step = await reader.read();
        if (step.done || !step.value) break;
        var remain = maxBytes - total;
        var slice = step.value.byteLength > remain ? step.value.subarray(0, remain) : step.value;
        chunks.push(slice);
        total += slice.byteLength;
      }
    } finally {
      try { await reader.cancel(); } catch (_) {}
    }
    var out = new Uint8Array(total);
    var offset = 0;
    for (var i = 0; i < chunks.length; i++) {
      out.set(chunks[i], offset);
      offset += chunks[i].byteLength;
    }
    return out.buffer;
  }

  async function fetchRangeClient(url, start, end, fetchFn, timeoutMs) {
    var res = await fetchWithTimeout(url, {
      headers: {
        Range: "bytes=" + start + "-" + end
      }
    }, timeoutMs || DEFAULT_FETCH_TIMEOUT_MS, fetchFn);
    if (!res.ok && res.status !== 206) {
      throw new Error("HTTP " + res.status + " saat membaca stream MP4.");
    }
    var maxBytes = Math.max(65536, (end - start) + 1);
    var totalSize = parseTotalSizeFromContentRange(res.headers.get("content-range")) ||
      Number(res.headers.get("content-length") || 0);
    var buf = res.status === 206
      ? await res.arrayBuffer()
      : await readLimitedBytes(res, maxBytes);
    return { buf: buf, totalSize: totalSize };
  }

  async function probeRemoteMp4Stream(streamUrl, fetchFn, timeoutMs) {
    if (!streamUrl || !/^https?:\/\//i.test(streamUrl)) {
      throw new Error("URL stream video tidak valid.");
    }
    var ms = Number(timeoutMs) > 0 ? Number(timeoutMs) : DEFAULT_FETCH_TIMEOUT_MS;
    var headChunk = await fetchRangeClient(streamUrl, 0, 262143, fetchFn, ms);
    var totalSize = headChunk.totalSize || headChunk.buf.byteLength;
    var headBytes = new Uint8Array(headChunk.buf);
    var headView = new DataView(headChunk.buf);

    var moovBox = null;
    var mdatEnd = 0;

    iterBoxes(headBytes, headView, 0, headBytes.length, function (type, cStart, cEnd, boxStart, boxSize) {
      if (type === "moov") {
        moovBox = {
          boxStart: boxStart,
          boxSize: boxSize,
          cStart: cStart,
          cEnd: cEnd,
          inHead: boxStart + boxSize <= headBytes.length
        };
        return true;
      }
      if (type === "mdat") {
        mdatEnd = boxStart + boxSize;
      }
      return false;
    });

    var moovBytes = headBytes;
    var moovView = headView;
    var moovContentStart = 0;
    var moovContentEnd = 0;

    if (moovBox && moovBox.inHead) {
      moovContentStart = moovBox.cStart;
      moovContentEnd = moovBox.cEnd;
    } else if (moovBox && !moovBox.inHead) {
      var exactMoov = await fetchRangeClient(streamUrl, moovBox.boxStart, moovBox.boxStart + moovBox.boxSize - 1, fetchFn, ms);
      moovBytes = new Uint8Array(exactMoov.buf);
      moovView = new DataView(exactMoov.buf);
      var foundExact = findBox(moovBytes, moovView, 0, moovBytes.length, "moov");
      if (foundExact) {
        moovContentStart = foundExact.contentStart;
        moovContentEnd = foundExact.contentEnd;
      }
    } else if (mdatEnd > 0 && mdatEnd < totalSize) {
      var tailStart = mdatEnd;
      var tailEnd = Math.min(totalSize - 1, tailStart + 524287);
      var tailChunk = await fetchRangeClient(streamUrl, tailStart, tailEnd, fetchFn, ms);
      moovBytes = new Uint8Array(tailChunk.buf);
      moovView = new DataView(tailChunk.buf);
      var foundTail = findBox(moovBytes, moovView, 0, moovBytes.length, "moov");
      if (foundTail) {
        moovContentStart = foundTail.contentStart;
        moovContentEnd = foundTail.contentEnd;
      }
    } else if (totalSize > 262144) {
      var backStart = Math.max(0, totalSize - 524288);
      var backChunk = await fetchRangeClient(streamUrl, backStart, totalSize - 1, fetchFn, ms);
      moovBytes = new Uint8Array(backChunk.buf);
      moovView = new DataView(backChunk.buf);
      var idx = -1;
      for (var i = 4; i + 4 <= moovBytes.length; i++) {
        if (moovBytes[i] === 0x6d && moovBytes[i + 1] === 0x6f && moovBytes[i + 2] === 0x6f && moovBytes[i + 3] === 0x76) {
          idx = i;
          break;
        }
      }
      if (idx >= 4) {
        moovContentStart = idx + 4;
        moovContentEnd = moovBytes.length;
      }
    }

    if (!moovContentEnd) {
      throw new Error("Atom moov MP4 tidak ditemukan pada stream.");
    }

    var parsed = parseMoovContent(moovBytes, moovView, moovContentStart, moovContentEnd);
    parsed.size = totalSize;
    return parsed;
  }

  /* ============================================================
     SlowTime MP4 Slow-Motion Timescale Patcher & Frame Blender
     ============================================================ */

  function patchMp4SlowMotion(inputBytes, speed) {
    var sp = Number(speed);
    if (!isFinite(sp) || sp <= 0 || sp >= 1) sp = 0.5;
    var factor = 1 / sp; // 0.5x -> 2, 0.25x -> 4, 0.75x -> 1.3333

    var src = inputBytes instanceof Uint8Array ? inputBytes : new Uint8Array(inputBytes || 0);
    var out = new Uint8Array(src.byteLength);
    out.set(src);
    var view = new DataView(out.buffer, out.byteOffset, out.byteLength);

    var moov = findBox(out, view, 0, out.length, "moov");
    if (!moov) {
      return {
        bytes: out,
        patched: false,
        speed: sp,
        originalFps: 0,
        targetFps: 0,
        originalDurationSec: 0,
        targetDurationSec: 0
      };
    }

    var before = parseMoovContent(out, view, moov.contentStart, moov.contentEnd);
    var mvhd = findBox(out, view, moov.contentStart, moov.contentEnd, "mvhd");
    var mvhdTimescale = 1000;
    var maxTrackDurMvhd = 0;

    if (mvhd && mvhd.contentStart + 20 <= mvhd.contentEnd) {
      var mVer = out[mvhd.contentStart];
      mvhdTimescale = mVer === 1
        ? view.getUint32(mvhd.contentStart + 20, false)
        : view.getUint32(mvhd.contentStart + 12, false);
    }

    var patchedAny = false;

    iterBoxes(out, view, moov.contentStart, moov.contentEnd, function (type, trakStart, trakEnd) {
      if (type !== "trak") return false;
      var mdia = findBox(out, view, trakStart, trakEnd, "mdia");
      if (!mdia) return false;
      var hdlr = findBox(out, view, mdia.contentStart, mdia.contentEnd, "hdlr");
      if (!hdlr || hdlr.contentStart + 12 > hdlr.contentEnd) return false;
      var hType = readFourCC(out, hdlr.contentStart + 8);
      if (hType !== "vide" && hType !== "soun") return false;

      var mdhd = findBox(out, view, mdia.contentStart, mdia.contentEnd, "mdhd");
      var mdTs = 0;
      var newMdDur = 0;

      if (mdhd && mdhd.contentStart + 20 <= mdhd.contentEnd) {
        var mdVer = out[mdhd.contentStart];
        mdTs = mdVer === 1
          ? view.getUint32(mdhd.contentStart + 20, false)
          : view.getUint32(mdhd.contentStart + 12, false);
      }

      var minf = findBox(out, view, mdia.contentStart, mdia.contentEnd, "minf");
      var stbl = minf ? findBox(out, view, minf.contentStart, minf.contentEnd, "stbl") : null;
      if (stbl) {
        var stts = findBox(out, view, stbl.contentStart, stbl.contentEnd, "stts");
        if (stts && stts.contentStart + 8 <= stts.contentEnd) {
          var countEntries = view.getUint32(stts.contentStart + 4, false);
          var off = stts.contentStart + 8;
          for (var i = 0; i < countEntries && off + 8 <= stts.contentEnd; i++) {
            var sampleCnt = view.getUint32(off, false);
            var sampleDelta = view.getUint32(off + 4, false);
            var scaledDelta = Math.max(1, Math.min(0x7fffffff, Math.round(sampleDelta * factor)));
            view.setUint32(off + 4, scaledDelta, false);
            newMdDur += sampleCnt * scaledDelta;
            patchedAny = true;
            off += 8;
          }
        }
      }

      if (mdhd && mdhd.contentStart + 20 <= mdhd.contentEnd) {
        var mdVer2 = out[mdhd.contentStart];
        if (newMdDur <= 0) {
          var prevMdDur = mdVer2 === 1
            ? view.getUint32(mdhd.contentStart + 28, false)
            : view.getUint32(mdhd.contentStart + 16, false);
          newMdDur = Math.max(1, Math.round(prevMdDur * factor));
        }
        var clampedMdDur = Math.min(0xfffffffe, Math.round(newMdDur));
        if (mdVer2 === 1 && mdhd.contentStart + 32 <= mdhd.contentEnd) {
          view.setUint32(mdhd.contentStart + 24, Math.floor(clampedMdDur / 4294967296), false);
          view.setUint32(mdhd.contentStart + 28, clampedMdDur >>> 0, false);
        } else {
          view.setUint32(mdhd.contentStart + 16, clampedMdDur >>> 0, false);
        }
        patchedAny = true;
      }

      var trackDurInMvhd = mdTs > 0 && newMdDur > 0
        ? Math.min(0xfffffffe, Math.round((newMdDur * mvhdTimescale) / mdTs))
        : 0;
      if (trackDurInMvhd > maxTrackDurMvhd) maxTrackDurMvhd = trackDurInMvhd;

      var tkhd = findBox(out, view, trakStart, trakEnd, "tkhd");
      if (tkhd && tkhd.contentStart + 24 <= tkhd.contentEnd) {
        var tVer = out[tkhd.contentStart];
        var tDurOff = tVer === 1 ? tkhd.contentStart + 28 : tkhd.contentStart + 20;
        if (tDurOff + 4 <= tkhd.contentEnd) {
          var prevT = view.getUint32(tDurOff, false);
          var nextT = trackDurInMvhd > 0 ? trackDurInMvhd : Math.min(0xfffffffe, Math.round(prevT * factor));
          view.setUint32(tDurOff, nextT >>> 0, false);
          if (nextT > maxTrackDurMvhd) maxTrackDurMvhd = nextT;
        }
      }

      var edts = findBox(out, view, trakStart, trakEnd, "edts");
      var elst = edts ? findBox(out, view, edts.contentStart, edts.contentEnd, "elst") : null;
      if (elst && elst.contentStart + 12 <= elst.contentEnd) {
        var eVer = out[elst.contentStart];
        var eCount = view.getUint32(elst.contentStart + 4, false);
        if (eCount >= 1) {
          var segOff = eVer === 1 ? elst.contentStart + 12 : elst.contentStart + 8;
          if (segOff + 4 <= elst.contentEnd) {
            var prevSeg = view.getUint32(segOff, false);
            var nextSeg = trackDurInMvhd > 0 ? trackDurInMvhd : Math.min(0xfffffffe, Math.round(prevSeg * factor));
            view.setUint32(segOff, nextSeg >>> 0, false);
          }
        }
      }

      return false;
    });

    if (mvhd && mvhd.contentStart + 20 <= mvhd.contentEnd && patchedAny) {
      var mVer2 = out[mvhd.contentStart];
      if (mVer2 === 1 && mvhd.contentStart + 32 <= mvhd.contentEnd) {
        var prev64 = view.getUint32(mvhd.contentStart + 28, false);
        var next64 = maxTrackDurMvhd > 0 ? maxTrackDurMvhd : Math.min(0xfffffffe, Math.round(prev64 * factor));
        view.setUint32(mvhd.contentStart + 24, 0, false);
        view.setUint32(mvhd.contentStart + 28, next64 >>> 0, false);
      } else {
        var prev32 = view.getUint32(mvhd.contentStart + 16, false);
        var next32 = maxTrackDurMvhd > 0 ? maxTrackDurMvhd : Math.min(0xfffffffe, Math.round(prev32 * factor));
        view.setUint32(mvhd.contentStart + 16, next32 >>> 0, false);
      }
    }

    var after = parseMoovContent(out, view, moov.contentStart, moov.contentEnd);
    return {
      bytes: out,
      patched: patchedAny,
      speed: sp,
      originalFps: before.fps,
      targetFps: after.fps,
      originalDurationSec: before.duration,
      targetDurationSec: after.duration
    };
  }

  function blendRgbaFrames(frameA, frameB, alpha) {
    var a = Math.max(0, Math.min(1, Number(alpha) || 0));
    var inv = 1 - a;
    var len = Math.min(frameA.length, frameB.length);
    var out = new Uint8ClampedArray(len);
    for (var i = 0; i < len; i += 4) {
      out[i] = Math.round(frameA[i] * inv + frameB[i] * a);
      out[i + 1] = Math.round(frameA[i + 1] * inv + frameB[i + 1] * a);
      out[i + 2] = Math.round(frameA[i + 2] * inv + frameB[i + 2] * a);
      out[i + 3] = 255;
    }
    return out;
  }

  function buildSlowMotionFFmpegArgs(inputName, outputName, speed, smoothBlend) {
    var sp = Number(speed);
    if (!isFinite(sp) || sp <= 0 || sp >= 1) sp = 0.5;
    var ptsFactor = (1 / sp).toFixed(4);
    var vfParts = ["setpts=" + ptsFactor + "*PTS"];
    if (smoothBlend) {
      vfParts.push("tblend=all_mode=average");
      vfParts.push("fps=60");
    }
    var af = sp <= 0.25 ? "atempo=0.5,atempo=0.5" : ("atempo=" + sp.toFixed(2));
    return [
      "-i", inputName,
      "-vf", vfParts.join(","),
      "-af", af,
      "-c:v", "libx264",
      "-preset", "veryfast",
      "-crf", "20",
      "-pix_fmt", "yuv420p",
      "-c:a", "aac",
      "-b:a", "160k",
      "-movflags", "+faststart",
      outputName
    ];
  }

  var api = {
    COUNTRIES: COUNTRIES,
    DEFAULT_FETCH_TIMEOUT_MS: DEFAULT_FETCH_TIMEOUT_MS,
    DEFAULT_API_ENDPOINTS: DEFAULT_API_ENDPOINTS,
    sanitizeApiEndpoint: sanitizeApiEndpoint,
    getConfiguredApiEndpoints: getConfiguredApiEndpoints,
    extractTikTokUrl: extractTikTokUrl,
    normalizeVideoUrl: normalizeVideoUrl,
    normalizeTikTokCacheKey: normalizeTikTokCacheKey,
    formatNumber: formatNumber,
    formatBytes: formatBytes,
    formatDuration: formatDuration,
    formatRegion: formatRegion,
    formatUploadDate: formatUploadDate,
    formatBitrate: formatBitrate,
    computeEngagement: computeEngagement,
    cleanMethodTag: cleanMethodTag,
    normalizeTikTokMeta: normalizeTikTokMeta,
    normalizeTiklyDownMeta: normalizeTiklyDownMeta,
    buildTikTokFallbackRoutes: buildTikTokFallbackRoutes,
    fetchWithTimeout: fetchWithTimeout,
    resolveTikTokData: resolveTikTokData,
    inspectMp4Bytes: inspectMp4Bytes,
    probeRemoteMp4Stream: probeRemoteMp4Stream,
    patchMp4SlowMotion: patchMp4SlowMotion,
    blendRgbaFrames: blendRgbaFrames,
    buildSlowMotionFFmpegArgs: buildSlowMotionFFmpegArgs
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.AwanTikTokCore = api;
  }
})(typeof window !== "undefined" ? window : globalThis);
