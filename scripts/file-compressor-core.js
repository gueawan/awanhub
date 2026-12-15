/* ============================================================
   file-compressor-core.js - Mesin Kompresi Lokal AWAN Hub
   100% client-side tanpa CDN eksternal (aman COOP/COEP):
   1. Foto (JPG, PNG, WebP): smart downscaling, kuantisasi PNG-8
      (UPNG.js), deteksi transparansi, binary search Target Ukuran.
   2. Video (MP4, WebM, MOV): FFmpeg.wasm lokal per preset CRF /
      bitrate otomatis target MB, progres real-time, batal instan,
      dengan fallback aman WebCodecs/MediaRecorder.
   3. PDF (Smart Hybrid aman 80-100+ MB):
      - Ringan & Seimbang: kompresi ulang XObject /Image internal
        + useObjectStreams (teks tetap bisa diseleksi).
      - Ekstrem: rasterize sekuensial 100 DPI via pdf.js + pdf-lib
        dengan pembersihan memori canvas tiap halaman.
   ============================================================ */
(function (root) {
  "use strict";

  var scriptPromises = {};

  function loadLocalScript(src, checkReady) {
    if (typeof checkReady === "function" && checkReady()) {
      return Promise.resolve(true);
    }
    if (scriptPromises[src]) return scriptPromises[src];
    scriptPromises[src] = new Promise(function (resolve, reject) {
      var s = document.createElement("script");
      s.src = src;
      s.async = true;
      s.onload = function () {
        if (typeof checkReady !== "function" || checkReady()) {
          resolve(true);
        } else {
          delete scriptPromises[src];
          reject(new Error("Modul lokal gagal diinisialisasi: " + src));
        }
      };
      s.onerror = function () {
        delete scriptPromises[src];
        reject(new Error("Gagal memuat aset lokal: " + src));
      };
      document.head.appendChild(s);
    });
    return scriptPromises[src];
  }

  function ensurePako() {
    return loadLocalScript("../assets/vendor/upng/pako.min.js", function () {
      return Boolean(window.pako && typeof window.pako.inflate === "function");
    });
  }

  function ensureUpng() {
    return ensurePako().then(function () {
      return loadLocalScript("../assets/vendor/upng/UPNG.js", function () {
        return Boolean(window.UPNG && typeof window.UPNG.encode === "function");
      });
    });
  }

  function ensurePdfLib() {
    return loadLocalScript("../assets/vendor/pdf/pdf-lib.min.js", function () {
      return Boolean(window.PDFLib && window.PDFLib.PDFDocument);
    });
  }

  function ensurePdfJs() {
    return loadLocalScript("../assets/vendor/pdf/pdf.min.js", function () {
      return Boolean(window.pdfjsLib && typeof window.pdfjsLib.getDocument === "function");
    }).then(function () {
      if (window.pdfjsLib && window.pdfjsLib.GlobalWorkerOptions) {
        window.pdfjsLib.GlobalWorkerOptions.workerSrc = "../assets/vendor/pdf/pdf.worker.min.js";
      }
      return window.pdfjsLib;
    });
  }

  function yieldToMain() {
    return new Promise(function (resolve) {
      window.setTimeout(resolve, 0);
    });
  }

  function disposeCanvas(canvas) {
    if (!canvas) return;
    try {
      canvas.width = 0;
      canvas.height = 0;
    } catch (_) {}
  }

  function fmtBytes(bytes) {
    if (!bytes || bytes < 0) return "0 B";
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1048576) return (bytes / 1024).toFixed(1).replace(".", ",") + " KB";
    return (bytes / 1048576).toFixed(2).replace(".", ",") + " MB";
  }

  function checkAbort(ctx) {
    if (ctx && typeof ctx.isCancelled === "function" && ctx.isCancelled()) {
      var err = new Error("Proses kompresi dibatalkan oleh pengguna.");
      err.isCancelled = true;
      throw err;
    }
  }

  /* ============================================================
     1. ENGINE FOTO (JPG, PNG, WebP)
     - Ringan:   q 0.85, maks 2560px (PNG-8 256 warna)
     - Seimbang: q 0.72, maks 1920px (PNG-8 128 warna)
     - Ekstrem:  q 0.50, maks 1280px (PNG-8 48 warna)
     - Target Ukuran: binary search 6 iterasi + downscale adaptif
     ============================================================ */

  var IMAGE_PRESETS = {
    light: { quality: 0.85, maxEdge: 2560, pngColors: 256 },
    balanced: { quality: 0.72, maxEdge: 1920, pngColors: 128 },
    extreme: { quality: 0.50, maxEdge: 1280, pngColors: 48 }
  };

  function loadImageFromBlob(blob) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(blob);
      var img = new Image();
      img.onload = function () {
        URL.revokeObjectURL(url);
        resolve(img);
      };
      img.onerror = function () {
        URL.revokeObjectURL(url);
        reject(new Error("Gagal membaca piksel gambar."));
      };
      img.src = url;
    });
  }

  function drawScaledCanvas(img, maxEdge, fillWhite) {
    var srcW = img.naturalWidth || img.width || 1;
    var srcH = img.naturalHeight || img.height || 1;
    var w = srcW;
    var h = srcH;
    if (maxEdge > 0 && (w > maxEdge || h > maxEdge)) {
      var ratio = Math.min(maxEdge / w, maxEdge / h);
      w = Math.max(1, Math.round(w * ratio));
      h = Math.max(1, Math.round(h * ratio));
    }
    var canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    var ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (fillWhite) {
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(0, 0, w, h);
    }
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, w, h);
    return { canvas: canvas, ctx: ctx, width: w, height: h };
  }

  function hasCanvasTransparency(ctx, w, h) {
    try {
      var data = ctx.getImageData(0, 0, w, h).data;
      var step = data.length > 4000000 ? 16 : 4;
      for (var i = 3; i < data.length; i += step) {
        if (data[i] < 252) return true;
      }
    } catch (_) {}
    return false;
  }

  function canvasToBlobAsync(canvas, mime, quality) {
    return new Promise(function (resolve, reject) {
      canvas.toBlob(function (blob) {
        if (blob) resolve(blob);
        else reject(new Error("Browser gagal mengkodekan gambar (" + mime + ")."));
      }, mime, quality);
    });
  }

  async function encodePngQuantized(ctx, w, h, colorCount) {
    await ensureUpng();
    var rgba = ctx.getImageData(0, 0, w, h).data;
    var bufCopy = rgba.buffer.slice(rgba.byteOffset, rgba.byteOffset + rgba.byteLength);
    var cnum = Math.max(8, Math.min(256, Math.round(colorCount || 128)));
    var encoded = window.UPNG.encode([bufCopy], w, h, cnum);
    return new Blob([encoded], { type: "image/png" });
  }

  async function encodeByFormat(img, maxEdge, outMime, quality, pngColors) {
    var fillWhite = outMime === "image/jpeg";
    var drawn = drawScaledCanvas(img, maxEdge, fillWhite);
    try {
      var blob;
      var actualMime = outMime;
      if (outMime === "image/png") {
        blob = await encodePngQuantized(drawn.ctx, drawn.width, drawn.height, pngColors);
      } else {
        blob = await canvasToBlobAsync(drawn.canvas, outMime, quality);
        if (outMime === "image/webp" && blob.type !== "image/webp") {
          disposeCanvas(drawn.canvas);
          drawn = drawScaledCanvas(img, maxEdge, true);
          actualMime = "image/jpeg";
          blob = await canvasToBlobAsync(drawn.canvas, "image/jpeg", quality);
        }
      }
      return {
        blob: blob,
        mime: actualMime,
        width: drawn.width,
        height: drawn.height
      };
    } finally {
      disposeCanvas(drawn.canvas);
    }
  }

  async function compressImage(file, cfg, hooks) {
    var setProgress = hooks.setProgress || function () {};
    checkAbort(hooks);
    setProgress(12, "Memuat dan menganalisis foto...");

    var img = await loadImageFromBlob(file);
    var srcW = img.naturalWidth || img.width || 1;
    var srcH = img.naturalHeight || img.height || 1;
    var srcType = (file.type || "").toLowerCase();
    var srcName = (file.name || "").toLowerCase();
    var isPngInput = srcType === "image/png" || /\.png$/.test(srcName);
    var isWebpInput = srcType === "image/webp" || /\.webp$/.test(srcName);

    var presetMeta = IMAGE_PRESETS[cfg.preset] || IMAGE_PRESETS.balanced;
    var quality = cfg.preset === "custom" ? cfg.quality : presetMeta.quality;
    var maxEdge = cfg.preset === "custom" ? cfg.maxEdge : presetMeta.maxEdge;
    var pngColors = cfg.preset === "custom"
      ? Math.max(16, Math.min(256, Math.round(16 + quality * 240)))
      : presetMeta.pngColors;

    /* Tentukan format keluaran cerdas (khusus PNG cek transparansi) */
    var requestedFmt = cfg.imgFormat || "auto";
    var outMime = "image/jpeg";
    var hasAlpha = false;
    var autoNote = "";

    if (isPngInput) {
      setProgress(24, "Memeriksa transparansi PNG...");
      var probe = drawScaledCanvas(img, Math.min(1024, Math.max(srcW, srcH)), false);
      hasAlpha = hasCanvasTransparency(probe.ctx, probe.width, probe.height);
      disposeCanvas(probe.canvas);
    }

    if (requestedFmt === "image/webp") {
      outMime = "image/webp";
    } else if (requestedFmt === "image/jpeg") {
      outMime = "image/jpeg";
    } else if (requestedFmt === "image/png") {
      outMime = "image/png";
    } else {
      /* Mode Otomatis:
         - PNG tanpa transparansi -> auto-convert ke WebP/JPG agar hemat 70-85%
         - PNG bertransparansi -> kuantisasi PNG-8 (UPNG.js)
         - WebP -> WebP; JPG -> JPEG */
      if (isPngInput) {
        if (!hasAlpha) {
          outMime = "image/webp";
          autoNote = "PNG tanpa transparansi otomatis dikonversi ke WebP agar jauh lebih hemat.";
        } else {
          outMime = "image/png";
          autoNote = "PNG bertransparansi dikompresi dengan kuantisasi palet PNG-8 (UPNG.js).";
        }
      } else if (isWebpInput) {
        outMime = "image/webp";
      } else {
        outMime = "image/jpeg";
      }
    }

    checkAbort(hooks);
    setProgress(44, outMime === "image/png"
      ? "Menguantisasi palet PNG-8 (" + pngColors + " warna)..."
      : "Mengompresi foto (" + (maxEdge > 0 ? "maks " + maxEdge + "px" : "resolusi asli") + ")...");

    var best = await encodeByFormat(img, maxEdge, outMime, quality, pngColors);

    /* Jika PNG bertransparansi di mode Auto ternyata masih kalah jauh dibanding WebP, pilih PNG-8 hanya jika hemat >= 20%, atau tetap hormati PNG-8 */
    if (requestedFmt === "auto" && isPngInput && hasAlpha && best.blob.size >= file.size * 0.85) {
      setProgress(60, "Menguji konversi WebP bertransparansi...");
      var webpAlt = await encodeByFormat(img, maxEdge, "image/webp", quality, pngColors);
      if (webpAlt.blob.size < best.blob.size * 0.85) {
        best = webpAlt;
        outMime = webpAlt.mime;
        autoNote = "PNG bertransparansi dikonversi ke WebP (transparansi tetap utuh) demi penghematan lebih besar.";
      }
    }

    /* Binary Search Target Ukuran (5-6 iterasi akurat + skala adaptif bila perlu) */
    var targetBytes = Number(cfg.targetBytes) || 0;
    var hitTarget = true;
    if (targetBytes > 0 && best.blob.size > targetBytes) {
      hitTarget = false;
      var curMaxEdge = maxEdge > 0 ? maxEdge : Math.max(srcW, srcH);
      var scaleFactors = [1, 0.78, 0.60, 0.45];

      for (var sIdx = 0; sIdx < scaleFactors.length; sIdx++) {
        checkAbort(hooks);
        var tryEdge = sIdx === 0 ? maxEdge : Math.max(320, Math.round(curMaxEdge * scaleFactors[sIdx]));
        var searchLabel = sIdx === 0
          ? "Mencari kualitas optimal menuju target " + fmtBytes(targetBytes) + "..."
          : "Menyesuaikan skala (" + tryEdge + "px) menuju target " + fmtBytes(targetBytes) + "...";

        if (outMime === "image/png") {
          var lowC = 8;
          var highC = pngColors;
          var drawnPng = drawScaledCanvas(img, tryEdge, false);
          try {
            var localBest = null;
            for (var itP = 0; itP < 5; itP++) {
              checkAbort(hooks);
              setProgress(58 + sIdx * 9 + itP * 2, searchLabel + " (" + (itP + 1) + "/5)");
              var midC = Math.round((lowC + highC) / 2);
              var candBlob = await encodePngQuantized(drawnPng.ctx, drawnPng.width, drawnPng.height, midC);
              var candObj = { blob: candBlob, mime: "image/png", width: drawnPng.width, height: drawnPng.height };
              if (candBlob.size <= targetBytes) {
                localBest = candObj;
                lowC = midC + 1;
              } else {
                highC = midC - 1;
                if (!localBest || candBlob.size < localBest.blob.size) localBest = candObj;
              }
              if (lowC > highC) break;
            }
            if (localBest && localBest.blob.size < best.blob.size) best = localBest;
          } finally {
            disposeCanvas(drawnPng.canvas);
          }
        } else {
          var lowQ = 0.08;
          var highQ = Math.min(0.95, Math.max(0.20, quality));
          var drawnLossy = drawScaledCanvas(img, tryEdge, outMime === "image/jpeg");
          try {
            var localLossyBest = null;
            for (var itQ = 0; itQ < 6; itQ++) {
              checkAbort(hooks);
              setProgress(58 + sIdx * 9 + itQ * 1.5, searchLabel + " (" + (itQ + 1) + "/6)");
              var midQ = (lowQ + highQ) / 2;
              var candL = await canvasToBlobAsync(drawnLossy.canvas, outMime, midQ);
              var candLObj = { blob: candL, mime: outMime, width: drawnLossy.width, height: drawnLossy.height };
              if (candL.size <= targetBytes) {
                localLossyBest = candLObj;
                lowQ = midQ;
              } else {
                highQ = midQ;
                if (!localLossyBest || candL.size < localLossyBest.blob.size) localLossyBest = candLObj;
              }
            }
            if (localLossyBest && localLossyBest.blob.size < best.blob.size) best = localLossyBest;
          } finally {
            disposeCanvas(drawnLossy.canvas);
          }
        }

        if (best.blob.size <= targetBytes) {
          hitTarget = true;
          break;
        }
      }
    }

    setProgress(100, "Kompresi foto selesai.");
    var ext = best.mime === "image/webp" ? "webp" : (best.mime === "image/png" ? "png" : "jpg");
    var baseName = file.name.replace(/\.[^.]+$/, "");

    /* Pengaman hasil: jangan paksa output membengkak */
    var savingsPct = file.size > 0 ? ((file.size - best.blob.size) / file.size) * 100 : 0;
    var notReduced = best.blob.size >= file.size || savingsPct < 1.5;

    if (best.blob.size >= file.size) {
      var suggestion = outMime !== "image/webp"
        ? "File foto ini sudah sangat padat. Coba pilih preset lebih agresif (Seimbang/Ekstrem) atau ubah Format Keluaran ke WebP di mode Kustom."
        : "File foto ini sudah terkompresi sangat padat. Coba pilih preset Ekstrem atau turunkan batas resolusi di mode Kustom.";
      return {
        blob: file,
        filename: file.name,
        previewKind: "image",
        keptOriginal: true,
        notReduced: true,
        note: suggestion
      };
    }

    var notes = [];
    notes.push("Resolusi hasil: " + best.width + " x " + best.height + " px (" + ext.toUpperCase() + ").");
    if (autoNote) notes.push(autoNote);
    if (targetBytes > 0) {
      notes.push(hitTarget
        ? "Target ukuran " + fmtBytes(targetBytes) + " tercapai (" + fmtBytes(best.blob.size) + ")."
        : "Hasil terkecil yang dapat dicapai adalah " + fmtBytes(best.blob.size) + " (target: " + fmtBytes(targetBytes) + ").");
    }
    if (notReduced) {
      notes.push("Penghematan sangat tipis (< 1,5%). Coba preset lebih agresif atau konversi ke WebP.");
    }

    return {
      blob: best.blob,
      filename: baseName + "-kompres." + ext,
      previewKind: "image",
      keptOriginal: false,
      notReduced: notReduced,
      note: notes.join(" ")
    };
  }

  /* ============================================================
     2. ENGINE VIDEO (MP4, WebM, MOV) via FFmpeg.wasm Lokal
     - Ringan:   -crf 24, resolusi asli, audio 128k, -preset veryfast
     - Seimbang: -crf 28, maks 1080p, audio 96k, -preset veryfast
     - Ekstrem:  -crf 33, maks 720p, audio 64k, -preset ultrafast
     - Target Ukuran (MB): bitrate video otomatis dari durasi
       ((targetMB * 8192 / durasiDetik) - audioBitrateKbps)
       dengan -b:v, -maxrate, -bufsize
     ============================================================ */

  var VIDEO_PRESETS = {
    light: { crf: 24, maxW: 0, maxH: 0, audioKbps: 128, speedPreset: "veryfast", label: "Ringan (CRF 24, resolusi asli, 128k)" },
    balanced: { crf: 28, maxW: 1920, maxH: 1080, audioKbps: 96, speedPreset: "veryfast", label: "Seimbang (CRF 28, maks 1080p, 96k)" },
    extreme: { crf: 33, maxW: 1280, maxH: 720, audioKbps: 64, speedPreset: "ultrafast", label: "Ekstrem (CRF 33, maks 720p, 64k)" }
  };

  var sharedFfmpeg = null;
  var activeFfmpegRun = null;

  function terminateActiveVideoJob() {
    if (activeFfmpegRun) {
      try { activeFfmpegRun.terminate(); } catch (_) {}
      if (sharedFfmpeg === activeFfmpegRun) sharedFfmpeg = null;
      activeFfmpegRun = null;
    }
  }

  function probeVideoMetadata(file) {
    return new Promise(function (resolve) {
      var url = URL.createObjectURL(file);
      var v = document.createElement("video");
      v.preload = "metadata";
      v.muted = true;
      v.playsInline = true;
      var done = false;
      function finish(meta) {
        if (done) return;
        done = true;
        URL.revokeObjectURL(url);
        resolve(meta);
      }
      var timer = window.setTimeout(function () {
        finish({ width: 1280, height: 720, duration: 0 });
      }, 4000);
      v.onloadedmetadata = function () {
        window.clearTimeout(timer);
        finish({
          width: v.videoWidth || 1280,
          height: v.videoHeight || 720,
          duration: isFinite(v.duration) && v.duration > 0 ? v.duration : 0
        });
      };
      v.onerror = function () {
        window.clearTimeout(timer);
        finish({ width: 1280, height: 720, duration: 0 });
      };
      v.src = url;
    });
  }

  function parseFfmpegTimeSeconds(msg) {
    var m = String(msg || "").match(/time=(\d+):(\d+):(\d+(?:\.\d+)?)/);
    if (!m) return -1;
    return Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]);
  }

  function buildVideoScaleFilter(maxW, maxH) {
    if (maxW > 0 && maxH > 0) {
      return "scale='min(" + maxW + ",iw)':'min(" + maxH + ",ih)':force_original_aspect_ratio=decrease,scale=trunc(iw/2)*2:trunc(ih/2)*2";
    }
    return "scale=trunc(iw/2)*2:trunc(ih/2)*2";
  }

  function resolveVideoProfile(cfg, meta) {
    var base = VIDEO_PRESETS[cfg.preset] || VIDEO_PRESETS.balanced;
    var crf = base.crf;
    var maxW = base.maxW;
    var maxH = base.maxH;
    var audioKbps = base.audioKbps;
    var speedPreset = base.speedPreset;

    if (cfg.preset === "custom") {
      var q = Math.max(0.10, Math.min(0.95, Number(cfg.quality) || 0.65));
      crf = Math.round(37 - q * 19);
      audioKbps = q < 0.45 ? 64 : (q >= 0.80 ? 128 : 96);
      speedPreset = q < 0.45 ? "ultrafast" : "veryfast";
      var edge = Number(cfg.maxEdge) || 0;
      if (edge > 0) {
        if (edge >= 1920) { maxW = 1920; maxH = 1080; }
        else if (edge >= 1280) { maxW = 1280; maxH = 720; }
        else { maxW = 854; maxH = 480; }
      } else {
        maxW = 0;
        maxH = 0;
      }
    }

    var targetBytes = Number(cfg.targetBytes) || 0;
    var targetVideoKbps = 0;
    if (targetBytes > 0 && meta.duration > 0) {
      var targetMB = targetBytes / 1048576;
      var totalKbps = (targetMB * 8192) / meta.duration;
      if (totalKbps < 220) audioKbps = 48;
      else if (totalKbps < 520) audioKbps = 64;
      else if (totalKbps < 1200) audioKbps = 96;
      else audioKbps = 128;
      var rawVideoKbps = (targetMB * 8192 / meta.duration) - audioKbps;
      targetVideoKbps = Math.max(100, Math.min(12000, Math.floor(rawVideoKbps * 0.94)));
      if (targetVideoKbps < 700 && (!maxW || maxW > 1280)) {
        maxW = 1280;
        maxH = 720;
      }
      if (targetVideoKbps < 320 && (!maxW || maxW > 854)) {
        maxW = 854;
        maxH = 480;
      }
    }

    return {
      crf: crf,
      maxW: maxW,
      maxH: maxH,
      audioKbps: audioKbps,
      speedPreset: speedPreset,
      targetVideoKbps: targetVideoKbps,
      targetBytes: targetBytes
    };
  }

  async function compressVideoWithFfmpeg(file, profile, meta, hooks) {
    var setProgress = hooks.setProgress || function () {};
    checkAbort(hooks);

    if (!window.AwanFFmpeg || typeof window.AwanFFmpeg.createInstance !== "function") {
      throw new Error("Loader FFmpeg lokal belum termuat.");
    }

    if (!sharedFfmpeg) {
      setProgress(6, "Memuat engine FFmpeg.wasm lokal...");
      sharedFfmpeg = await window.AwanFFmpeg.createInstance({
        basePath: "../assets/vendor/ffmpeg/",
        preferMultiThread: false,
        log: function (m) {
          setProgress(10, m);
        }
      });
    }

    checkAbort(hooks);
    var ffmpeg = sharedFfmpeg;
    activeFfmpegRun = ffmpeg;

    var extMatch = (file.name || "").match(/\.([a-z0-9]+)$/i);
    var inExt = extMatch ? extMatch[1].toLowerCase() : "mp4";
    if (!/^(mp4|webm|mov|mkv|m4v)$/.test(inExt)) inExt = "mp4";
    var jobId = Date.now().toString(36);
    var inName = "in_" + jobId + "." + inExt;
    var outName = "out_" + jobId + ".mp4";

    var lastPct = 14;
    var onProgress = function (ev) {
      if (hooks.isCancelled && hooks.isCancelled()) return;
      var p = ev && typeof ev.progress === "number" ? ev.progress : -1;
      if (p >= 0 && p <= 1) {
        var scaled = Math.min(97, Math.max(lastPct, Math.round(14 + p * 82)));
        lastPct = scaled;
        var modeTag = profile.targetVideoKbps > 0
          ? ("target ~" + profile.targetVideoKbps + " kbps")
          : ("CRF " + profile.crf);
        setProgress(scaled, "Encoding FFmpeg (" + modeTag + ") " + Math.round(p * 100) + "%...");
      }
    };
    var onLog = function (ev) {
      if (hooks.isCancelled && hooks.isCancelled()) return;
      if (meta.duration > 0 && ev && ev.message) {
        var sec = parseFfmpegTimeSeconds(ev.message);
        if (sec >= 0) {
          var ratio = Math.min(1, sec / meta.duration);
          var scaled = Math.min(97, Math.max(lastPct, Math.round(14 + ratio * 82)));
          lastPct = scaled;
          setProgress(scaled, "Encoding FFmpeg (" + Math.round(ratio * 100) + "%)...");
        }
      }
    };

    try {
      if (typeof ffmpeg.on === "function") {
        ffmpeg.on("progress", onProgress);
        ffmpeg.on("log", onLog);
      }

      setProgress(12, "Menyalin video ke memori FFmpeg.wasm...");
      var inputBytes = new Uint8Array(await file.arrayBuffer());
      checkAbort(hooks);
      await ffmpeg.writeFile(inName, inputBytes);
      inputBytes = null;

      var vf = buildVideoScaleFilter(profile.maxW, profile.maxH);
      var args = ["-i", inName, "-vf", vf, "-c:v", "libx264", "-preset", profile.speedPreset, "-pix_fmt", "yuv420p"];
      if (profile.targetVideoKbps > 0) {
        var maxrate = Math.round(profile.targetVideoKbps * 1.15);
        var bufsize = Math.round(profile.targetVideoKbps * 2);
        args.push(
          "-b:v", profile.targetVideoKbps + "k",
          "-maxrate", maxrate + "k",
          "-bufsize", bufsize + "k"
        );
      } else {
        args.push("-crf", String(profile.crf));
      }
      args.push(
        "-movflags", "+faststart",
        "-c:a", "aac",
        "-b:a", profile.audioKbps + "k",
        "-ac", "2",
        outName
      );

      setProgress(15, "Memulai kompresi video dengan FFmpeg.wasm...");
      var exitCode = await ffmpeg.exec(args);
      checkAbort(hooks);

      if (typeof exitCode === "number" && exitCode !== 0) {
        /* Coba ulang tanpa track audio bila video sumber tidak memiliki audio atau codec audio tak dikenal */
        var noAudioArgs = ["-i", inName, "-vf", vf, "-c:v", "libx264", "-preset", profile.speedPreset, "-pix_fmt", "yuv420p"];
        if (profile.targetVideoKbps > 0) {
          noAudioArgs.push(
            "-b:v", profile.targetVideoKbps + "k",
            "-maxrate", Math.round(profile.targetVideoKbps * 1.15) + "k",
            "-bufsize", Math.round(profile.targetVideoKbps * 2) + "k"
          );
        } else {
          noAudioArgs.push("-crf", String(profile.crf));
        }
        noAudioArgs.push("-movflags", "+faststart", "-an", outName);
        exitCode = await ffmpeg.exec(noAudioArgs);
        checkAbort(hooks);
        if (typeof exitCode === "number" && exitCode !== 0) {
          throw new Error("FFmpeg gagal mengeksekusi kompresi video (kode " + exitCode + ").");
        }
      }

      setProgress(98, "Membaca berkas MP4 hasil kompresi...");
      var outData = await ffmpeg.readFile(outName);
      var outBytes = outData instanceof Uint8Array ? outData : new Uint8Array(outData);
      if (!outBytes || outBytes.byteLength < 256) {
        throw new Error("Hasil video FFmpeg kosong.");
      }
      return new Blob([outBytes], { type: "video/mp4" });
    } catch (err) {
      if (hooks.isCancelled && hooks.isCancelled()) {
        var cancelErr = new Error("Kompresi video dibatalkan.");
        cancelErr.isCancelled = true;
        throw cancelErr;
      }
      throw err;
    } finally {
      if (ffmpeg && typeof ffmpeg.off === "function") {
        try { ffmpeg.off("progress", onProgress); } catch (_) {}
        try { ffmpeg.off("log", onLog); } catch (_) {}
      }
      if (ffmpeg && sharedFfmpeg === ffmpeg) {
        try { await ffmpeg.deleteFile(inName); } catch (_) {}
        try { await ffmpeg.deleteFile(outName); } catch (_) {}
      }
      activeFfmpegRun = null;
    }
  }

  async function compressVideoFallbackNative(file, profile, meta, hooks) {
    var setProgress = hooks.setProgress || function () {};
    if (typeof MediaRecorder === "undefined") {
      throw new Error("Browser ini belum mendukung FFmpeg.wasm maupun MediaRecorder.");
    }
    var vUrl = URL.createObjectURL(file);
    var video = document.createElement("video");
    video.src = vUrl;
    video.muted = true;
    video.playsInline = true;
    video.crossOrigin = "anonymous";

    await new Promise(function (resolve, reject) {
      video.onloadedmetadata = resolve;
      video.onerror = function () { reject(new Error("Format video tidak dapat diputar di browser ini.")); };
    });

    var w = video.videoWidth || meta.width || 1280;
    var h = video.videoHeight || meta.height || 720;
    if (profile.maxW > 0 && profile.maxH > 0 && (w > profile.maxW || h > profile.maxH)) {
      var r = Math.min(profile.maxW / w, profile.maxH / h);
      w = Math.max(2, Math.round((w * r) / 2) * 2);
      h = Math.max(2, Math.round((h * r) / 2) * 2);
    }

    var bps = profile.targetVideoKbps > 0
      ? profile.targetVideoKbps * 1000
      : (profile.crf >= 32 ? 700000 : (profile.crf >= 27 ? 1500000 : 2800000));

    var canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    var ctx = canvas.getContext("2d");
    var stream = canvas.captureStream(30);
    var mime = ["video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"].find(function (m) {
      return MediaRecorder.isTypeSupported(m);
    }) || "video/webm";

    var chunks = [];
    var recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: bps });
    if (hooks.onRecorderCreated) hooks.onRecorderCreated(recorder);
    recorder.ondataavailable = function (ev) {
      if (ev.data && ev.data.size > 0) chunks.push(ev.data);
    };

    var donePromise = new Promise(function (resolve, reject) {
      recorder.onstop = function () {
        URL.revokeObjectURL(vUrl);
        disposeCanvas(canvas);
        if (hooks.isCancelled && hooks.isCancelled()) {
          var ce = new Error("Kompresi video dibatalkan.");
          ce.isCancelled = true;
          reject(ce);
          return;
        }
        resolve(new Blob(chunks, { type: mime }));
      };
      recorder.onerror = function () {
        URL.revokeObjectURL(vUrl);
        disposeCanvas(canvas);
        reject(new Error("Gagal merekam ulang video di jalur cadangan browser."));
      };
    });

    recorder.start(250);
    await video.play();
    var rafId = 0;
    function tick() {
      if ((hooks.isCancelled && hooks.isCancelled()) || video.paused || video.ended) return;
      ctx.drawImage(video, 0, 0, w, h);
      if (isFinite(video.duration) && video.duration > 0) {
        var p = 15 + (video.currentTime / video.duration) * 82;
        setProgress(p, "Mengompresi video (cadangan browser " + Math.round((video.currentTime / video.duration) * 100) + "%)...");
      }
      rafId = requestAnimationFrame(tick);
    }
    rafId = requestAnimationFrame(tick);

    await new Promise(function (resolve) {
      video.onended = resolve;
      var poll = window.setInterval(function () {
        if (hooks.isCancelled && hooks.isCancelled()) {
          window.clearInterval(poll);
          try { video.pause(); } catch (_) {}
          resolve();
        }
      }, 150);
      video.addEventListener("ended", function () { window.clearInterval(poll); }, { once: true });
    });
    cancelAnimationFrame(rafId);
    if (recorder.state === "recording") recorder.stop();
    return donePromise;
  }

  async function compressVideo(file, cfg, hooks) {
    var setProgress = hooks.setProgress || function () {};
    checkAbort(hooks);
    setProgress(5, "Membaca metadata resolusi & durasi video...");
    var meta = await probeVideoMetadata(file);
    var profile = resolveVideoProfile(cfg, meta);

    var outBlob = null;
    var usedEngine = "FFmpeg.wasm (H.264 MP4)";
    var outExt = "mp4";

    try {
      outBlob = await compressVideoWithFfmpeg(file, profile, meta, hooks);
    } catch (ffErr) {
      if (ffErr && ffErr.isCancelled) throw ffErr;
      setProgress(12, "FFmpeg.wasm tidak tersedia di perangkat ini, beralih ke encoder browser...");
      outBlob = await compressVideoFallbackNative(file, profile, meta, hooks);
      usedEngine = "Encoder Browser Cadangan (WebM)";
      outExt = "webm";
    }

    setProgress(100, "Kompresi video selesai.");
    var baseName = file.name.replace(/\.[^.]+$/, "");
    var savingsPct = file.size > 0 ? ((file.size - outBlob.size) / file.size) * 100 : 0;
    var notReduced = outBlob.size >= file.size || savingsPct < 1.5;

    if (outBlob.size >= file.size) {
      return {
        blob: file,
        filename: file.name,
        previewKind: "video",
        keptOriginal: true,
        notReduced: true,
        note: "Video ini sudah terkompresi sangat padat (bitrate asli lebih kecil dari profil yang dipilih). Coba pilih preset lebih agresif (Seimbang/Ekstrem) atau masukkan Target Ukuran (MB) lebih kecil di mode Kustom."
      };
    }

    var specDesc = profile.targetVideoKbps > 0
      ? ("Bitrate target " + profile.targetVideoKbps + " kbps, audio " + profile.audioKbps + " kbps")
      : ("CRF " + profile.crf + ", preset " + profile.speedPreset + ", audio " + profile.audioKbps + " kbps");
    var scaleDesc = profile.maxH > 0 ? ("maks " + profile.maxH + "p") : "resolusi asli";

    return {
      blob: outBlob,
      filename: baseName + "-kompres." + outExt,
      previewKind: "video",
      keptOriginal: false,
      notReduced: notReduced,
      note: usedEngine + " | " + specDesc + ", " + scaleDesc + "." +
        (notReduced ? " Penghematan tipis; coba preset lebih agresif untuk ukuran lebih kecil." : "")
    };
  }

  /* ============================================================
     3. ENGINE PDF SMART HYBRID (Aman untuk File 80-100+ MB)
     - Ringan:   XObject /Image maks 1600px / q 0.78 + useObjectStreams
                 (teks tetap bisa diseleksi)
     - Seimbang: XObject /Image maks 1200px / q 0.60 + useObjectStreams
                 (teks tetap bisa diseleksi)
     - Ekstrem:  Rasterize sekuensial 100 DPI via pdf.js -> JPEG q 0.48
                 -> rakit ulang pdf-lib (hemat 70-85%)
     ============================================================ */

  var PDF_PRESETS = {
    light: { mode: "xobject", maxEdge: 1600, quality: 0.78 },
    balanced: { mode: "xobject", maxEdge: 1200, quality: 0.60 },
    extreme: { mode: "rasterize", dpi: 100, quality: 0.48 }
  };

  function getPdfNameString(val) {
    if (!val) return "";
    if (typeof val.asString === "function") return val.asString();
    if (typeof val.decodeText === "function") return val.decodeText();
    return String(val);
  }

  function getPdfNumberValue(val) {
    if (!val) return 0;
    if (typeof val.asNumber === "function") return val.asNumber();
    return Number(val) || 0;
  }

  function extractFilterNames(dict, PDFName, PDFArray) {
    var filter = dict.get(PDFName.of("Filter"));
    if (!filter) return [];
    if (filter instanceof PDFName) return [filter.asString()];
    if (filter instanceof PDFArray) {
      var arr = [];
      for (var i = 0; i < filter.size(); i++) {
        var item = filter.get(i);
        if (item) arr.push(getPdfNameString(item));
      }
      return arr;
    }
    return [getPdfNameString(filter)];
  }

  async function recompressJpegBuffer(jpegBytes, maxEdge, quality) {
    var blob = new Blob([jpegBytes], { type: "image/jpeg" });
    var img = await loadImageFromBlob(blob);
    var drawn = drawScaledCanvas(img, maxEdge, true);
    try {
      var outBlob = await canvasToBlobAsync(drawn.canvas, "image/jpeg", quality);
      var outBuf = new Uint8Array(await outBlob.arrayBuffer());
      return { bytes: outBuf, width: drawn.width, height: drawn.height };
    } finally {
      disposeCanvas(drawn.canvas);
    }
  }

  async function recompressRawRgbGrayToJpeg(rawPixels, w, h, channels, maxEdge, quality) {
    var expected = w * h * channels;
    if (!rawPixels || rawPixels.length < expected) return null;

    var srcCanvas = document.createElement("canvas");
    srcCanvas.width = w;
    srcCanvas.height = h;
    var dstCanvas = null;
    try {
      var srcCtx = srcCanvas.getContext("2d");
      var imgData = srcCtx.createImageData(w, h);
      var dst = imgData.data;
      if (channels === 3) {
        for (var p = 0, q = 0; p < expected; p += 3, q += 4) {
          dst[q] = rawPixels[p];
          dst[q + 1] = rawPixels[p + 1];
          dst[q + 2] = rawPixels[p + 2];
          dst[q + 3] = 255;
        }
      } else if (channels === 1) {
        for (var g = 0, o = 0; g < expected; g += 1, o += 4) {
          var v = rawPixels[g];
          dst[o] = v;
          dst[o + 1] = v;
          dst[o + 2] = v;
          dst[o + 3] = 255;
        }
      } else {
        return null;
      }
      srcCtx.putImageData(imgData, 0, 0);

      var outW = w;
      var outH = h;
      if (maxEdge > 0 && (w > maxEdge || h > maxEdge)) {
        var r = Math.min(maxEdge / w, maxEdge / h);
        outW = Math.max(1, Math.round(w * r));
        outH = Math.max(1, Math.round(h * r));
      }

      var targetCanvas = srcCanvas;
      if (outW !== w || outH !== h) {
        dstCanvas = document.createElement("canvas");
        dstCanvas.width = outW;
        dstCanvas.height = outH;
        var dCtx = dstCanvas.getContext("2d");
        dCtx.fillStyle = "#FFFFFF";
        dCtx.fillRect(0, 0, outW, outH);
        dCtx.imageSmoothingEnabled = true;
        dCtx.imageSmoothingQuality = "high";
        dCtx.drawImage(srcCanvas, 0, 0, outW, outH);
        targetCanvas = dstCanvas;
      }

      var outBlob = await canvasToBlobAsync(targetCanvas, "image/jpeg", quality);
      var outBytes = new Uint8Array(await outBlob.arrayBuffer());
      return { bytes: outBytes, width: outW, height: outH };
    } finally {
      disposeCanvas(srcCanvas);
      disposeCanvas(dstCanvas);
    }
  }

  async function compressPdfXObjectMode(rawBytes, maxEdge, quality, hooks) {
    var setProgress = hooks.setProgress || function () {};
    await ensurePdfLib();
    await ensurePako();
    checkAbort(hooks);

    var PDFLib = window.PDFLib;
    var PDFDocument = PDFLib.PDFDocument;
    var PDFName = PDFLib.PDFName;
    var PDFNumber = PDFLib.PDFNumber;
    var PDFArray = PDFLib.PDFArray;
    var PDFRawStream = PDFLib.PDFRawStream;

    setProgress(10, "Membaca struktur objek PDF (teks tetap bisa diseleksi)...");
    var pdfDoc;
    try {
      pdfDoc = await PDFDocument.load(rawBytes, { updateMetadata: false });
    } catch (loadErr) {
      var msg = String((loadErr && loadErr.message) || "");
      if (/encrypt/i.test(msg)) {
        throw new Error("PDF terkunci/terenkripsi. Buka proteksi PDF terlebih dahulu sebelum dikompresi.");
      }
      throw new Error("Gagal membaca struktur PDF: " + (msg || "berkas rusak atau tidak didukung."));
    }

    /* Hapus metadata berlebih & XMP stream */
    try {
      pdfDoc.setTitle("");
      pdfDoc.setAuthor("");
      pdfDoc.setSubject("");
      pdfDoc.setKeywords([]);
      pdfDoc.setCreator("");
      pdfDoc.setProducer("AWAN Hub");
      if (pdfDoc.catalog && typeof pdfDoc.catalog.delete === "function") {
        pdfDoc.catalog.delete(PDFName.of("Metadata"));
      }
    } catch (_) {}

    var allIndirect = pdfDoc.context.enumerateIndirectObjects();
    var imageEntries = [];
    for (var i = 0; i < allIndirect.length; i++) {
      var entry = allIndirect[i];
      var obj = entry[1];
      if (!(obj instanceof PDFRawStream) || !obj.dict) continue;
      var subtype = obj.dict.get(PDFName.of("Subtype"));
      if (!subtype || getPdfNameString(subtype) !== "/Image") continue;
      /* Lewati gambar mask/transparansi agar tidak merusak alpha */
      if (obj.dict.get(PDFName.of("ImageMask")) || obj.dict.get(PDFName.of("SMask")) || obj.dict.get(PDFName.of("Mask"))) {
        continue;
      }
      if (obj.contents && obj.contents.length >= 3072) {
        imageEntries.push(entry);
      }
    }

    var recompressedCount = 0;
    var savedImageBytes = 0;
    var totalImages = imageEntries.length;

    for (var idx = 0; idx < totalImages; idx++) {
      checkAbort(hooks);
      var pct = 15 + Math.round(((idx + 1) / Math.max(1, totalImages)) * 72);
      setProgress(pct, "Mengompres gambar internal " + (idx + 1) + " dari " + totalImages + "...");

      var ref = imageEntries[idx][0];
      var streamObj = imageEntries[idx][1];
      var dict = streamObj.dict;
      var origBytes = streamObj.contents;
      var filters = extractFilterNames(dict, PDFName, PDFArray);
      var w = getPdfNumberValue(dict.get(PDFName.of("Width")));
      var h = getPdfNumberValue(dict.get(PDFName.of("Height")));
      var bpc = getPdfNumberValue(dict.get(PDFName.of("BitsPerComponent"))) || 8;

      if (w < 32 || h < 32) {
        await yieldToMain();
        continue;
      }

      try {
        var newImg = null;
        if (filters.length === 1 && filters[0] === "/DCTDecode") {
          newImg = await recompressJpegBuffer(origBytes, maxEdge, quality);
        } else if (
          bpc === 8 &&
          !dict.get(PDFName.of("DecodeParms")) &&
          (filters.length === 0 || (filters.length === 1 && filters[0] === "/FlateDecode"))
        ) {
          var csObj = dict.get(PDFName.of("ColorSpace"));
          var csName = getPdfNameString(csObj);
          var channels = csName === "/DeviceRGB" ? 3 : (csName === "/DeviceGray" ? 1 : 0);
          if (channels > 0 && w * h <= 20000000) {
            var rawPixels = filters.length === 1 ? window.pako.inflate(origBytes) : origBytes;
            newImg = await recompressRawRgbGrayToJpeg(rawPixels, w, h, channels, maxEdge, quality);
            rawPixels = null;
          }
        }

        if (newImg && newImg.bytes.length < origBytes.length * 0.96) {
          var newDict = dict.clone(pdfDoc.context);
          newDict.set(PDFName.of("Filter"), PDFName.of("DCTDecode"));
          newDict.set(PDFName.of("ColorSpace"), PDFName.of("DeviceRGB"));
          newDict.set(PDFName.of("BitsPerComponent"), PDFNumber.of(8));
          newDict.set(PDFName.of("Width"), PDFNumber.of(newImg.width));
          newDict.set(PDFName.of("Height"), PDFNumber.of(newImg.height));
          newDict.set(PDFName.of("Length"), PDFNumber.of(newImg.bytes.length));
          newDict.delete(PDFName.of("DecodeParms"));

          var replacedStream = PDFRawStream.of(newDict, newImg.bytes);
          pdfDoc.context.assign(ref, replacedStream);
          savedImageBytes += (origBytes.length - newImg.bytes.length);
          recompressedCount += 1;
        }
      } catch (_) {
        /* Lewati gambar yang tidak kompatibel agar dokumen tetap utuh */
      }

      await yieldToMain();
    }

    checkAbort(hooks);
    setProgress(91, "Menyimpan PDF dengan kompresi object stream...");
    var savedBytes = await pdfDoc.save({
      useObjectStreams: true,
      addDefaultPage: false,
      objectsPerTick: 50
    });

    return {
      bytes: savedBytes,
      pageCount: pdfDoc.getPageCount(),
      recompressedCount: recompressedCount,
      totalImages: totalImages,
      savedImageBytes: savedImageBytes
    };
  }

  async function compressPdfRasterizeMode(rawBytes, dpi, quality, hooks) {
    var setProgress = hooks.setProgress || function () {};
    await ensurePdfLib();
    var pdfjsLib = await ensurePdfJs();
    checkAbort(hooks);

    setProgress(8, "Membuka halaman PDF dengan pdf.js lokal...");
    var loadingTask = pdfjsLib.getDocument({
      data: rawBytes.slice(0),
      isEvalSupported: false,
      disableFontFace: false
    });

    var pdfJsDoc;
    try {
      pdfJsDoc = await loadingTask.promise;
    } catch (err) {
      var msg = String((err && err.message) || "");
      if (/password|encrypt/i.test(msg)) {
        throw new Error("PDF terkunci kata sandi. Buka proteksi PDF terlebih dahulu.");
      }
      throw new Error("pdf.js gagal membuka dokumen PDF: " + (msg || "format tidak valid."));
    }

    var numPages = pdfJsDoc.numPages || 0;
    if (numPages <= 0) {
      try { await pdfJsDoc.destroy(); } catch (_) {}
      throw new Error("Dokumen PDF tidak memiliki halaman.");
    }

    var outPdf = await window.PDFLib.PDFDocument.create();
    outPdf.setProducer("AWAN Hub");
    var baseScale = Math.max(0.9, Math.min(2.0, (Number(dpi) || 100) / 72));
    var jpegQuality = Math.max(0.25, Math.min(0.85, Number(quality) || 0.48));

    try {
      for (var pageNum = 1; pageNum <= numPages; pageNum++) {
        checkAbort(hooks);
        var pct = 10 + Math.round(((pageNum - 1) / numPages) * 82);
        setProgress(pct, "Mengompres halaman " + pageNum + " dari " + numPages + "...");

        var page = await pdfJsDoc.getPage(pageNum);
        var origViewport = page.getViewport({ scale: 1.0 });

        /* Batasi dimensi kanvas maks 2200px agar aman terhadap OOM di HP & file 100+ MB */
        var maxDim = Math.max(origViewport.width, origViewport.height);
        var safeScale = baseScale;
        if (maxDim * safeScale > 2200) {
          safeScale = 2200 / maxDim;
        }
        var renderViewport = page.getViewport({ scale: safeScale });
        var canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(renderViewport.width));
        canvas.height = Math.max(1, Math.round(renderViewport.height));

        try {
          var ctx = canvas.getContext("2d", { alpha: false });
          ctx.fillStyle = "#FFFFFF";
          ctx.fillRect(0, 0, canvas.width, canvas.height);

          await page.render({
            canvasContext: ctx,
            viewport: renderViewport,
            intent: "print"
          }).promise;

          checkAbort(hooks);
          var pageBlob = await canvasToBlobAsync(canvas, "image/jpeg", jpegQuality);
          var pageJpgBytes = new Uint8Array(await pageBlob.arrayBuffer());
          var embeddedImg = await outPdf.embedJpg(pageJpgBytes);
          var newPage = outPdf.addPage([origViewport.width, origViewport.height]);
          newPage.drawImage(embeddedImg, {
            x: 0,
            y: 0,
            width: origViewport.width,
            height: origViewport.height
          });
          pageJpgBytes = null;
        } finally {
          /* Pembersihan memori wajib per halaman */
          disposeCanvas(canvas);
          try { page.cleanup(); } catch (_) {}
        }

        await yieldToMain();
      }
    } finally {
      try { await pdfJsDoc.destroy(); } catch (_) {}
    }

    checkAbort(hooks);
    setProgress(95, "Merakit ulang berkas PDF akhir...");
    var savedBytes = await outPdf.save({
      useObjectStreams: true,
      addDefaultPage: false,
      objectsPerTick: 50
    });

    return {
      bytes: savedBytes,
      pageCount: numPages,
      dpi: Math.round(baseScale * 72),
      quality: jpegQuality
    };
  }

  async function compressPdf(file, cfg, hooks) {
    var setProgress = hooks.setProgress || function () {};
    checkAbort(hooks);
    setProgress(4, "Membaca berkas PDF (" + fmtBytes(file.size) + ")...");

    var rawBuf = await file.arrayBuffer();
    var rawBytes = new Uint8Array(rawBuf);
    var headStr = "";
    for (var h = 0; h < Math.min(16, rawBytes.length); h++) {
      headStr += String.fromCharCode(rawBytes[h]);
    }
    if (headStr.indexOf("%PDF-") === -1) {
      throw new Error("Berkas tidak dikenali sebagai dokumen PDF yang valid.");
    }

    var preset = cfg.preset || "balanced";
    var targetBytes = Number(cfg.targetBytes) || 0;
    var finalBytes = null;
    var modeNote = "";
    var usedRasterize = false;

    if (preset === "extreme") {
      usedRasterize = true;
      var extRes = await compressPdfRasterizeMode(rawBytes, PDF_PRESETS.extreme.dpi, PDF_PRESETS.extreme.quality, hooks);
      finalBytes = extRes.bytes;
      modeNote = "Mode Ekstrem (Rasterize " + extRes.dpi + " DPI, JPEG " + Math.round(extRes.quality * 100) + "%, " + extRes.pageCount + " halaman). Halaman diratakan jadi gambar demi ukuran terkecil.";
    } else if (preset === "light" || preset === "balanced") {
      var pCfg = PDF_PRESETS[preset];
      var xoRes = await compressPdfXObjectMode(rawBytes, pCfg.maxEdge, pCfg.quality, hooks);
      finalBytes = xoRes.bytes;
      modeNote = "Mode " + (preset === "light" ? "Ringan" : "Seimbang") + " (teks tetap bisa diseleksi): " +
        xoRes.recompressedCount + " dari " + xoRes.totalImages + " gambar internal dikompresi ulang (maks " + pCfg.maxEdge + "px, q " + Math.round(pCfg.quality * 100) + "%) + object streams.";
    } else {
      /* Kustom: mulai dari XObject bila kualitas > 45%; bila target ukuran belum tercapai atau kualitas <= 45%, gunakan Rasterize */
      var customQ = Math.max(0.15, Math.min(0.95, Number(cfg.quality) || 0.65));
      var customEdge = Number(cfg.maxEdge) > 0 ? Number(cfg.maxEdge) : 1400;

      if (customQ <= 0.45 && targetBytes === 0) {
        usedRasterize = true;
        var rDpi = customQ <= 0.30 ? 96 : 108;
        var custR = await compressPdfRasterizeMode(rawBytes, rDpi, Math.max(0.35, customQ), hooks);
        finalBytes = custR.bytes;
        modeNote = "Mode Kustom Rasterize (" + custR.dpi + " DPI, " + custR.pageCount + " halaman).";
      } else {
        var custXo = await compressPdfXObjectMode(rawBytes, customEdge, customQ, hooks);
        finalBytes = custXo.bytes;
        modeNote = "Mode Kustom (teks tetap bisa diseleksi): " + custXo.recompressedCount + " gambar internal dikompresi + object streams.";

        if (targetBytes > 0 && finalBytes.length > targetBytes) {
          setProgress(12, "Target ukuran belum tercapai, beralih ke mode Rasterize...");
          var estPerPageBytes = targetBytes / Math.max(1, custXo.pageCount);
          var dynDpi = estPerPageBytes < 45000 ? 96 : (estPerPageBytes < 90000 ? 102 : 110);
          var dynQ = estPerPageBytes < 35000 ? 0.38 : (estPerPageBytes < 70000 ? 0.46 : 0.52);
          var fallbackR = await compressPdfRasterizeMode(rawBytes, dynDpi, dynQ, hooks);
          if (fallbackR.bytes.length < finalBytes.length) {
            finalBytes = fallbackR.bytes;
            usedRasterize = true;
            modeNote = "Beralih ke Rasterize (" + fallbackR.dpi + " DPI, " + fallbackR.pageCount + " halaman) untuk mendekati target " + fmtBytes(targetBytes) + ".";
          }
        }
      }
    }

    setProgress(100, "Kompresi PDF selesai.");
    var baseName = file.name.replace(/\.[^.]+$/, "");
    var savingsPct = rawBytes.length > 0 ? ((rawBytes.length - finalBytes.length) / rawBytes.length) * 100 : 0;
    var notReduced = finalBytes.length >= rawBytes.length || savingsPct < 1.5;

    if (finalBytes.length >= rawBytes.length) {
      var pdfAdvice = usedRasterize
        ? "Dokumen PDF ini sudah sangat kecil/padat (umumnya berisi teks vektor murni). Berkas asli dipertahankan agar ukuran tidak membengkak."
        : "Dokumen PDF ini sudah padat atau tidak memiliki gambar besar yang bisa diperkecil di mode ini. Coba preset Ekstrem (Rasterize) bila ingin penghematan lebih agresif, atau pertahankan berkas asli.";
      return {
        blob: file,
        filename: file.name,
        previewKind: "pdf",
        keptOriginal: true,
        notReduced: true,
        note: pdfAdvice
      };
    }

    if (notReduced && !usedRasterize) {
      modeNote += " Penghematan tipis (< 1,5%); coba preset Ekstrem (Rasterize) untuk memperkecil dokumen scan/berisi gambar lebih jauh.";
    }

    return {
      blob: new Blob([finalBytes], { type: "application/pdf" }),
      filename: baseName + "-kompres.pdf",
      previewKind: "pdf",
      keptOriginal: false,
      notReduced: notReduced,
      note: modeNote
    };
  }

  root.AwanFileCompressor = {
    IMAGE_PRESETS: IMAGE_PRESETS,
    VIDEO_PRESETS: VIDEO_PRESETS,
    PDF_PRESETS: PDF_PRESETS,
    fmtBytes: fmtBytes,
    compressImage: compressImage,
    compressVideo: compressVideo,
    compressPdf: compressPdf,
    terminateActiveVideoJob: terminateActiveVideoJob
  };
})(window);
