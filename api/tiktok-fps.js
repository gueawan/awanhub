/* ============================================================
   Vercel Serverless Function: /api/tiktok-fps
   Membaca atom ISO BMFF MP4 (mvhd, tkhd, mdhd, stsd, stts, udta)
   via HTTP Range untuk mendeteksi FPS, resolusi, durasi, ukuran,
   dan komentar metode patch tanpa mengunduh seluruh file video.
   ============================================================ */

const FETCH_TIMEOUT_MS = 8000;
const MAX_RANGE_BYTES = 786432; // Batas aman 768 KB per permintaan Range
const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";

const ALLOWED_MEDIA_HOST_SUFFIXES = [
  "tiktokcdn.com",
  "tiktokcdn-us.com",
  "tiktokcdn-eu.com",
  "tiktokcdn-in.com",
  "tiktokv.com",
  "tiktokv.us",
  "tiktok.com",
  "byteoversea.com",
  "ibytedtos.com",
  "muscdn.com",
  "tikwm.com",
  "akamaized.net"
];

export function isAllowedMediaStreamUrl(raw) {
  if (typeof raw !== "string" || !raw.trim() || raw.length > 4096) return false;
  let parsed;
  try {
    parsed = new URL(raw.trim());
  } catch {
    return false;
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return false;
  if (parsed.username || parsed.password) return false;
  const host = parsed.hostname.toLowerCase();
  if (!host || host === "localhost" || host.endsWith(".local") || host.endsWith(".internal")) {
    return false;
  }
  // Tolak IPv4 / IPv6 literal (termasuk 127.x, 10.x, 169.254.x, 192.168.x, ::1)
  if (/^\d+\.\d+\.\d+\.\d+$/.test(host) || host.includes(":")) return false;
  return ALLOWED_MEDIA_HOST_SUFFIXES.some(
    (suffix) => host === suffix || host.endsWith("." + suffix)
  );
}

function readFourCC(bytes, offset) {
  return String.fromCharCode(
    bytes[offset],
    bytes[offset + 1],
    bytes[offset + 2],
    bytes[offset + 3]
  );
}

function iterBoxes(bytes, view, start, end, callback) {
  let pos = start;
  while (pos + 8 <= end) {
    let size = view.getUint32(pos, false);
    const type = readFourCC(bytes, pos + 4);
    let headerSize = 8;
    if (size === 1) {
      if (pos + 16 > end) break;
      const hi = view.getUint32(pos + 8, false);
      const lo = view.getUint32(pos + 12, false);
      size = hi * 4294967296 + lo;
      headerSize = 16;
    } else if (size === 0) {
      size = end - pos;
    }
    if (!Number.isFinite(size) || size < headerSize) break;
    const boxEnd = Math.min(end, pos + size);
    const stop = callback(type, pos + headerSize, boxEnd, pos, size);
    if (stop === true) break;
    pos += size;
  }
}

function findBox(bytes, view, start, end, targetType) {
  let found = null;
  iterBoxes(bytes, view, start, end, (type, contentStart, contentEnd, boxStart, boxSize) => {
    if (type === targetType) {
      found = { contentStart, contentEnd, boxStart, boxSize };
      return true;
    }
    return false;
  });
  return found;
}

function parseMethodComment(bytes, view, moovStart, moovEnd) {
  const decoder = new TextDecoder("utf-8", { fatal: false });
  let cmtVal = "";
  let tooVal = "";

  const scanIlst = (start, end) => {
    iterBoxes(bytes, view, start, end, (type, cStart, cEnd) => {
      const leadByte = bytes[cStart - 4];
      const tail = type.slice(1);
      const isCmt = (leadByte === 0xa9 && tail === "cmt") || type === "desc";
      const isToo = leadByte === 0xa9 && tail === "too";
      if (!isCmt && !isToo) return false;

      iterBoxes(bytes, view, cStart, cEnd, (subType, dStart, dEnd) => {
        if (subType === "data" && dStart + 8 <= dEnd) {
          const text = decoder.decode(bytes.subarray(dStart + 8, dEnd)).replace(/\0+$/, "").trim();
          if (text) {
            if (isCmt) cmtVal = text;
            else if (isToo && (!tooVal || !/^lavf/i.test(text))) tooVal = text;
          }
        }
        return false;
      });
      return false;
    });
  };

  iterBoxes(bytes, view, moovStart, moovEnd, (uType, uStart, uEnd) => {
    if (uType !== "udta") return false;
    iterBoxes(bytes, view, uStart, uEnd, (mType, mStart, mEnd) => {
      if (mType === "meta" && mStart + 4 <= mEnd) {
        const ilst = findBox(bytes, view, mStart + 4, mEnd, "ilst");
        if (ilst) scanIlst(ilst.contentStart, ilst.contentEnd);
      }
      return false;
    });
    return false;
  });

  return cmtVal || tooVal;
}

export function parseMp4MoovContent(bytes, view, moovStart, moovEnd) {
  let width = 0;
  let height = 0;
  let fps = 0;
  let duration = 0;

  const mvhd = findBox(bytes, view, moovStart, moovEnd, "mvhd");
  if (mvhd && mvhd.contentStart + 20 <= mvhd.contentEnd) {
    const mVer = bytes[mvhd.contentStart];
    const mTs = mVer === 1
      ? view.getUint32(mvhd.contentStart + 20, false)
      : view.getUint32(mvhd.contentStart + 12, false);
    const mDur = mVer === 1 && mvhd.contentStart + 32 <= mvhd.contentEnd
      ? view.getUint32(mvhd.contentStart + 24, false) * 4294967296 + view.getUint32(mvhd.contentStart + 28, false)
      : view.getUint32(mvhd.contentStart + 16, false);
    if (mTs > 0 && mDur > 0 && mDur < 0xffffffff) {
      const secs = Math.round(mDur / mTs);
      if (secs > 0 && secs < 86400) duration = secs;
    }
  }

  iterBoxes(bytes, view, moovStart, moovEnd, (type, trakStart, trakEnd) => {
    if (type !== "trak") return false;
    const mdia = findBox(bytes, view, trakStart, trakEnd, "mdia");
    if (!mdia) return false;
    const hdlr = findBox(bytes, view, mdia.contentStart, mdia.contentEnd, "hdlr");
    if (!hdlr || hdlr.contentStart + 12 > hdlr.contentEnd) return false;
    if (readFourCC(bytes, hdlr.contentStart + 8) !== "vide") return false;

    const tkhd = findBox(bytes, view, trakStart, trakEnd, "tkhd");
    if (tkhd) {
      const tVer = bytes[tkhd.contentStart];
      const wOff = tVer === 1 ? tkhd.contentStart + 88 : tkhd.contentStart + 76;
      const hOff = tVer === 1 ? tkhd.contentStart + 92 : tkhd.contentStart + 80;
      if (hOff + 4 <= tkhd.contentEnd) {
        let w = Math.round(view.getUint32(wOff, false) / 65536);
        let h = Math.round(view.getUint32(hOff, false) / 65536);
        const matOff = tVer === 1 ? tkhd.contentStart + 52 : tkhd.contentStart + 40;
        if (matOff + 36 <= tkhd.contentEnd && w > 0 && h > 0) {
          const m0 = view.getInt32(matOff, false) / 65536;
          const m4 = view.getInt32(matOff + 16, false) / 65536;
          if (Math.abs(m0) < 0.5 && Math.abs(m4) < 0.5) [w, h] = [h, w];
        }
        if (w > 0 && h > 0 && w < 16000 && h < 16000) {
          width = w;
          height = h;
        }
      }
    }

    const mdhd = findBox(bytes, view, mdia.contentStart, mdia.contentEnd, "mdhd");
    let vTimescale = 0;
    if (mdhd && mdhd.contentStart + 16 <= mdhd.contentEnd) {
      const mdVer = bytes[mdhd.contentStart];
      vTimescale = mdVer === 1 && mdhd.contentStart + 24 <= mdhd.contentEnd
        ? view.getUint32(mdhd.contentStart + 20, false)
        : view.getUint32(mdhd.contentStart + 12, false);
    }

    const minf = findBox(bytes, view, mdia.contentStart, mdia.contentEnd, "minf");
    const stbl = minf ? findBox(bytes, view, minf.contentStart, minf.contentEnd, "stbl") : null;

    if ((!width || !height) && stbl) {
      const stsd = findBox(bytes, view, stbl.contentStart, stbl.contentEnd, "stsd");
      if (stsd && stsd.contentStart + 16 <= stsd.contentEnd) {
        iterBoxes(bytes, view, stsd.contentStart + 8, stsd.contentEnd, (_t, eStart, eEnd) => {
          if (eStart + 32 <= eEnd) {
            const sw = view.getUint16(eStart + 24, false);
            const sh = view.getUint16(eStart + 26, false);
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
      const stts = findBox(bytes, view, stbl.contentStart, stbl.contentEnd, "stts");
      if (stts && stts.contentStart + 8 <= stts.contentEnd) {
        const entryCount = view.getUint32(stts.contentStart + 4, false);
        let totalSamples = 0;
        let totalDelta = 0;
        let offset = stts.contentStart + 8;
        for (let i = 0; i < entryCount && offset + 8 <= stts.contentEnd; i++) {
          const count = view.getUint32(offset, false);
          const delta = view.getUint32(offset + 4, false);
          if (count > 0 && delta > 0) {
            totalSamples += count;
            totalDelta += count * delta;
          }
          offset += 8;
        }
        if (totalSamples > 0 && totalDelta > 0) {
          const avg = (totalSamples * vTimescale) / totalDelta;
          const rounded = Math.round(avg * 100) / 100;
          if (rounded > 0 && rounded < 300) {
            fps = Math.abs(rounded - Math.round(rounded)) < 0.05 ? Math.round(rounded) : rounded;
          }
          if (!duration) {
            const sttsDur = totalDelta / vTimescale;
            if (sttsDur > 0 && sttsDur < 86400) duration = Math.round(sttsDur);
          }
        }
      }
    }
    return true;
  });

  const comment = parseMethodComment(bytes, view, moovStart, moovEnd);
  return { fps, width, height, duration, comment };
}

async function fetchRange(url, start, end) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const clampedEnd = Math.min(end, start + MAX_RANGE_BYTES - 1);
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        Range: `bytes=${start}-${clampedEnd}`,
        "User-Agent": USER_AGENT,
        Referer: "https://www.tiktok.com/"
      }
    });
    if (!res.ok && res.status !== 206) {
      throw new Error(`HTTP ${res.status}`);
    }
    const contentRange = res.headers.get("content-range") || "";
    const match = contentRange.match(/\/(\d+)$/);
    const totalSize = match ? Number(match[1]) : Number(res.headers.get("content-length") || 0);
    const buf = await res.arrayBuffer();
    return { buf, totalSize };
  } finally {
    clearTimeout(timer);
  }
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

  const streamUrl = typeof req.query?.url === "string" ? req.query.url.trim() : "";
  if (!isAllowedMediaStreamUrl(streamUrl)) {
    return sendJson(res, 400, {
      error: "URL stream tidak diizinkan. Hanya host CDN video TikTok / TikWM yang didukung."
    });
  }

  try {
    const head = await fetchRange(streamUrl, 0, 262143);
    const totalSize = head.totalSize || head.buf.byteLength;
    const headBytes = new Uint8Array(head.buf);
    const headView = new DataView(head.buf);

    let moovBox = null;
    let mdatEnd = 0;

    iterBoxes(headBytes, headView, 0, headBytes.length, (type, cStart, cEnd, boxStart, boxSize) => {
      if (type === "moov") {
        moovBox = {
          boxStart,
          boxSize,
          cStart,
          cEnd,
          inHead: boxStart + boxSize <= headBytes.length
        };
        return true;
      }
      if (type === "mdat") {
        mdatEnd = boxStart + boxSize;
      }
      return false;
    });

    let moovBytes = headBytes;
    let moovView = headView;
    let moovStart = 0;
    let moovEnd = 0;

    if (moovBox && moovBox.inHead) {
      moovStart = moovBox.cStart;
      moovEnd = moovBox.cEnd;
    } else if (moovBox && !moovBox.inHead) {
      const fullMoov = await fetchRange(streamUrl, moovBox.boxStart, moovBox.boxStart + moovBox.boxSize - 1);
      moovBytes = new Uint8Array(fullMoov.buf);
      moovView = new DataView(fullMoov.buf);
      const box = findBox(moovBytes, moovView, 0, moovBytes.length, "moov");
      if (box) {
        moovStart = box.contentStart;
        moovEnd = box.contentEnd;
      }
    } else if (mdatEnd > 0 && mdatEnd < totalSize) {
      const tail = await fetchRange(streamUrl, mdatEnd, Math.min(totalSize - 1, mdatEnd + 524287));
      moovBytes = new Uint8Array(tail.buf);
      moovView = new DataView(tail.buf);
      const box = findBox(moovBytes, moovView, 0, moovBytes.length, "moov");
      if (box) {
        moovStart = box.contentStart;
        moovEnd = box.contentEnd;
      }
    } else if (totalSize > 262144) {
      const backStart = Math.max(0, totalSize - 524288);
      const back = await fetchRange(streamUrl, backStart, totalSize - 1);
      moovBytes = new Uint8Array(back.buf);
      moovView = new DataView(back.buf);
      for (let i = 4; i + 4 <= moovBytes.length; i++) {
        if (
          moovBytes[i] === 0x6d &&
          moovBytes[i + 1] === 0x6f &&
          moovBytes[i + 2] === 0x6f &&
          moovBytes[i + 3] === 0x76
        ) {
          moovStart = i + 4;
          moovEnd = moovBytes.length;
          break;
        }
      }
    }

    if (!moovEnd) {
      return sendJson(res, 200, { fps: 0, width: 0, height: 0, duration: 0, size: totalSize, comment: "" });
    }

    const parsed = parseMp4MoovContent(moovBytes, moovView, moovStart, moovEnd);
    return sendJson(
      res,
      200,
      { ...parsed, size: totalSize },
      "public, s-maxage=1800, stale-while-revalidate=600"
    );
  } catch (err) {
    const isTimeout = err && (err.name === "AbortError" || err.name === "TimeoutError");
    return sendJson(res, isTimeout ? 504 : 502, {
      error: isTimeout
        ? "Waktu habis (8 detik) saat membaca atom MP4."
        : "Gagal membaca metadata stream MP4."
    });
  }
}
