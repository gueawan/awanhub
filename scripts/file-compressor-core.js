/* ============================================================
   file-compressor-core.js - Mesin Kompresi Lokal AWAN Hub
   100% client-side tanpa CDN eksternal (aman COOP/COEP):
   1. Foto (JPG, PNG, WebP): smart downscaling, kuantisasi PNG-8
      (UPNG.js), deteksi transparansi, binary search akurat Target
      Ukuran agar hasil mendarat tepat di bawah target tanpa
      over-compress.
   2. Video (MP4, WebM, MOV): FFmpeg.wasm lokal per preset CRF /
      bitrate otomatis target MB, progres real-time, batal instan,
      dengan fallback aman encoder browser.
   3. PDF (Smart Hybrid aman 80-100+ MB):
      - Pemindaian rekursif XObject /Image (termasuk di dalam
        Form XObject), dukungan /DCTDecode, /FlateDecode +
        PNG Predictor (10-15) / TIFF Predictor (2), /ICCBased,
        /CalRGB, serta /SMask (transparansi tetap utuh).
      - Ringan:   XObject maks 1800px / q 0.82 (teks utuh).
      - Seimbang: XObject maks 1100px / q 0.58 + High-DPI Rasterize
                  Fallback (150 DPI, q 0.72) bila hemat < 30%.
      - Ekstrem:  Rasterize agresif 100 DPI / q 0.45 (hemat 70-85%).
      - Kustom:   Patuh penuh pada slider kualitas/resolusi &
                  kalibrasi sampel adaptif untuk Target Ukuran.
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
     - Kustom tanpa Target: patuh penuh slider kualitas & resolusi
     - Kustom dengan Target: binary search kualitas tertinggi <= target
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
        height: drawn.height,
        usedQuality: quality,
        usedColors: pngColors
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

    var isCustom = cfg.preset === "custom";
    var presetMeta = IMAGE_PRESETS[cfg.preset] || IMAGE_PRESETS.balanced;
    var quality = isCustom ? Math.max(0.10, Math.min(0.95, Number(cfg.quality) || 0.72)) : presetMeta.quality;
    var maxEdge = isCustom ? (Number(cfg.maxEdge) || 0) : presetMeta.maxEdge;
    var pngColors = isCustom
      ? Math.max(16, Math.min(256, Math.round(16 + quality * 240)))
      : presetMeta.pngColors;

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
      if (isPngInput) {
        if (!hasAlpha) {
          outMime = "image/webp";
          autoNote = "PNG tanpa transparansi otomatis dikonversi ke WebP agar lebih hemat.";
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
    var targetBytes = isCustom ? (Number(cfg.targetBytes) || 0) : 0;
    var best = null;
    var hitTarget = true;

    if (targetBytes > 0) {
      /* Mode Kustom + Target Ukuran: mulai dari kualitas tinggi (slider user sebagai batas atas)
         dan binary search kualitas tertinggi yang muat <= targetBytes agar tidak over-compress */
      var upperQ = Math.max(0.15, Math.min(0.96, quality));
      var upperC = Math.max(16, Math.min(256, pngColors));
      var baseMaxEdge = maxEdge > 0 ? maxEdge : Math.max(srcW, srcH);
      var scaleFactors = [1, 0.84, 0.68, 0.52];

      setProgress(35, "Menguji kualitas batas atas (" + Math.round(upperQ * 100) + "%)...");
      best = await encodeByFormat(img, maxEdge, outMime, upperQ, upperC);

      if (best.blob.size > targetBytes) {
        hitTarget = false;
        for (var sIdx = 0; sIdx < scaleFactors.length; sIdx++) {
          checkAbort(hooks);
          var tryEdge = sIdx === 0 ? maxEdge : Math.max(320, Math.round(baseMaxEdge * scaleFactors[sIdx]));
          var searchLabel = sIdx === 0
            ? "Mencari kualitas tertinggi <= " + fmtBytes(targetBytes) + "..."
            : "Menyesuaikan skala (" + tryEdge + "px) menuju " + fmtBytes(targetBytes) + "...";

          if (outMime === "image/png") {
            var lowC = 8;
            var highC = upperC;
            var drawnPng = drawScaledCanvas(img, tryEdge, false);
            try {
              var localPngBest = null;
              for (var itP = 0; itP < 6; itP++) {
                checkAbort(hooks);
                setProgress(45 + sIdx * 11 + itP * 2, searchLabel + " (" + (itP + 1) + "/6)");
                var midC = Math.round((lowC + highC) / 2);
                var candPngBlob = await encodePngQuantized(drawnPng.ctx, drawnPng.width, drawnPng.height, midC);
                var candPngObj = {
                  blob: candPngBlob,
                  mime: "image/png",
                  width: drawnPng.width,
                  height: drawnPng.height,
                  usedQuality: midC / 256,
                  usedColors: midC
                };
                if (candPngBlob.size <= targetBytes) {
                  localPngBest = candPngObj;
                  lowC = midC + 1;
                } else {
                  highC = midC - 1;
                  if (!localPngBest || candPngBlob.size < localPngBest.blob.size) localPngBest = candPngObj;
                }
                if (lowC > highC) break;
              }
              if (localPngBest && (localPngBest.blob.size <= targetBytes || localPngBest.blob.size < best.blob.size)) {
                best = localPngBest;
              }
            } finally {
              disposeCanvas(drawnPng.canvas);
            }
          } else {
            var lowQ = 0.08;
            var highQ = upperQ;
            var drawnLossy = drawScaledCanvas(img, tryEdge, outMime === "image/jpeg");
            try {
              var localBest = null;
              for (var itQ = 0; itQ < 6; itQ++) {
                checkAbort(hooks);
                setProgress(45 + sIdx * 11 + itQ * 1.8, searchLabel + " (" + (itQ + 1) + "/6)");
                var midQ = (lowQ + highQ) / 2;
                var candL = await canvasToBlobAsync(drawnLossy.canvas, outMime, midQ);
                var candLObj = {
                  blob: candL,
                  mime: outMime,
                  width: drawnLossy.width,
                  height: drawnLossy.height,
                  usedQuality: midQ,
                  usedColors: upperC
                };
                if (candL.size <= targetBytes) {
                  localBest = candLObj;
                  lowQ = midQ;
                } else {
                  highQ = midQ;
                  if (!localBest || candL.size < localBest.blob.size) localBest = candLObj;
                }
              }
              if (localBest && (localBest.blob.size <= targetBytes || localBest.blob.size < best.blob.size)) {
                best = localBest;
              }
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
    } else {
      /* Preset standar atau Kustom TANPA Target Ukuran: patuh penuh pada kualitas & resolusi terpilih */
      setProgress(46, outMime === "image/png"
        ? "Menguantisasi palet PNG-8 (" + pngColors + " warna)..."
        : "Mengompresi foto (q " + Math.round(quality * 100) + "%, " + (maxEdge > 0 ? "maks " + maxEdge + "px" : "resolusi asli") + ")...");
      best = await encodeByFormat(img, maxEdge, outMime, quality, pngColors);

      if (!isCustom && requestedFmt === "auto" && isPngInput && hasAlpha && best.blob.size >= file.size * 0.85) {
        setProgress(68, "Menguji konversi WebP bertransparansi...");
        var webpAlt = await encodeByFormat(img, maxEdge, "image/webp", quality, pngColors);
        if (webpAlt.blob.size < best.blob.size * 0.85) {
          best = webpAlt;
          outMime = webpAlt.mime;
          autoNote = "PNG bertransparansi dikonversi ke WebP (transparansi tetap utuh) demi penghematan lebih besar.";
        }
      }
    }

    setProgress(100, "Kompresi foto selesai.");
    var ext = best.mime === "image/webp" ? "webp" : (best.mime === "image/png" ? "png" : "jpg");
    var baseName = file.name.replace(/\.[^.]+$/, "");
    var savingsPct = file.size > 0 ? ((file.size - best.blob.size) / file.size) * 100 : 0;
    var notReduced = best.blob.size >= file.size || savingsPct < 1.5;

    if (best.blob.size >= file.size) {
      var suggestion = outMime !== "image/webp"
        ? "Foto ini sudah sangat padat pada parameter yang dipilih. Coba preset lebih agresif (Seimbang/Ekstrem) atau ubah Format Keluaran ke WebP di mode Kustom."
        : "Foto ini sudah terkompresi sangat padat pada parameter yang dipilih. Coba turunkan kualitas atau batas resolusi di mode Kustom.";
      return {
        blob: file,
        filename: file.name,
        previewKind: "image",
        keptOriginal: true,
        notReduced: true,
        note: suggestion
      };
    }

    var modeLabel = isCustom ? "Kustom" : (cfg.preset === "light" ? "Ringan" : (cfg.preset === "extreme" ? "Ekstrem" : "Seimbang"));
    var paramSummary = best.mime === "image/png"
      ? ("PNG-8 " + Math.round(best.usedColors || pngColors) + " warna, " + best.width + "x" + best.height + " px")
      : (ext.toUpperCase() + " q " + Math.round((best.usedQuality || quality) * 100) + "%, " + best.width + "x" + best.height + " px");

    var summaryParts = [];
    if (targetBytes > 0) {
      summaryParts.push(
        modeLabel + " · target <= " + fmtBytes(targetBytes) + " · hasil " + fmtBytes(best.blob.size) +
        " (" + paramSummary + ")" + (hitTarget ? "" : " - ukuran terkecil yang dapat dicapai")
      );
    } else {
      summaryParts.push(modeLabel + " · hasil " + fmtBytes(best.blob.size) + " (" + paramSummary + ").");
    }
    if (autoNote) summaryParts.push(autoNote);

    return {
      blob: best.blob,
      filename: baseName + "-kompres." + ext,
      previewKind: "image",
      keptOriginal: false,
      notReduced: notReduced,
      note: summaryParts.join(" ")
    };
  }

  /* ============================================================
     2. ENGINE VIDEO (MP4, WebM, MOV) via FFmpeg.wasm Lokal
     - Ringan:   -crf 24, resolusi asli, audio 128k, -preset veryfast
     - Seimbang: -crf 28, maks 1080p, audio 96k, -preset veryfast
     - Ekstrem:  -crf 33, maks 720p, audio 64k, -preset ultrafast
     - Kustom tanpa Target: patuh slider kualitas (CRF) & batas res
     - Kustom dengan Target (MB): hitung bitrate optimal mendekati
       target tanpa over-compress
     ============================================================ */

  var VIDEO_PRESETS = {
    light: { crf: 24, maxW: 0, maxH: 0, audioKbps: 128, speedPreset: "veryfast" },
    balanced: { crf: 28, maxW: 1920, maxH: 1080, audioKbps: 96, speedPreset: "veryfast" },
    extreme: { crf: 33, maxW: 1280, maxH: 720, audioKbps: 64, speedPreset: "ultrafast" }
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
      /* 95% -> CRF 19 (sangat tajam), 72% -> CRF 24, 50% -> CRF 29, 10% -> CRF 37 */
      crf = Math.round(39 - q * 21);
      audioKbps = q >= 0.80 ? 128 : (q >= 0.45 ? 96 : 64);
      speedPreset = q < 0.45 ? "ultrafast" : "veryfast";
      var edge = Number(cfg.maxEdge) || 0;
      if (edge > 0) {
        if (edge >= 2560) { maxW = 2560; maxH = 1440; }
        else if (edge >= 1920) { maxW = 1920; maxH = 1080; }
        else if (edge >= 1280) { maxW = 1280; maxH = 720; }
        else { maxW = 854; maxH = 480; }
      } else {
        maxW = 0;
        maxH = 0;
      }
    }

    var targetBytes = cfg.preset === "custom" ? (Number(cfg.targetBytes) || 0) : 0;
    var targetVideoKbps = 0;
    if (targetBytes > 0 && meta.duration > 0) {
      var targetMB = targetBytes / 1048576;
      var totalKbps = (targetMB * 8192) / meta.duration;
      if (totalKbps < 220) audioKbps = 48;
      else if (totalKbps < 520) audioKbps = 64;
      else if (totalKbps < 1400) audioKbps = 96;
      else audioKbps = 128;
      var rawVideoKbps = (targetMB * 8192 / meta.duration) - audioKbps;
      /* 4% margin overhead mux MP4 agar hasil mendarat dekat target (mis. 8.8-9.7 MB untuk target 10 MB) */
      targetVideoKbps = Math.max(120, Math.min(14000, Math.floor(rawVideoKbps * 0.96)));
      /* Hanya turunkan resolusi otomatis jika bitrate memang sangat sempit */
      if (targetVideoKbps < 550 && (!maxW || maxW > 1280)) {
        maxW = 1280;
        maxH = 720;
      }
      if (targetVideoKbps < 260 && (!maxW || maxW > 854)) {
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
        var maxrate = Math.round(profile.targetVideoKbps * 1.12);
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
        var noAudioArgs = ["-i", inName, "-vf", vf, "-c:v", "libx264", "-preset", profile.speedPreset, "-pix_fmt", "yuv420p"];
        if (profile.targetVideoKbps > 0) {
          noAudioArgs.push(
            "-b:v", profile.targetVideoKbps + "k",
            "-maxrate", Math.round(profile.targetVideoKbps * 1.12) + "k",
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
        note: "Video ini sudah terkompresi sangat padat (bitrate asli lebih kecil dari profil yang dipilih). Coba preset lebih agresif (Seimbang/Ekstrem) atau masukkan Target Ukuran (MB) lebih kecil di mode Kustom."
      };
    }

    var modeLabel = cfg.preset === "custom" ? "Kustom" : (cfg.preset === "light" ? "Ringan" : (cfg.preset === "extreme" ? "Ekstrem" : "Seimbang"));
    var scaleDesc = profile.maxH > 0 ? ("maks " + profile.maxH + "p") : "resolusi asli";
    var detailSpec = profile.targetVideoKbps > 0
      ? (profile.targetVideoKbps + " kbps, audio " + profile.audioKbps + "k, " + scaleDesc)
      : ("CRF " + profile.crf + ", " + profile.speedPreset + ", audio " + profile.audioKbps + "k, " + scaleDesc);
    var note = profile.targetBytes > 0
      ? (modeLabel + " · target <= " + fmtBytes(profile.targetBytes) + " · hasil " + fmtBytes(outBlob.size) + " (" + detailSpec + ") · " + usedEngine + ".")
      : (modeLabel + " · hasil " + fmtBytes(outBlob.size) + " (" + detailSpec + ") · " + usedEngine + ".");

    return {
      blob: outBlob,
      filename: baseName + "-kompres." + outExt,
      previewKind: "video",
      keptOriginal: false,
      notReduced: notReduced,
      note: note
    };
  }

  /* ============================================================
     3. ENGINE PDF SMART HYBRID (Aman 80-100+ MB + Tiering Nyata)
     - Ringan:   XObject rekursif (maks 1800px, q 0.82) -> teks utuh
     - Seimbang: XObject rekursif (maks 1100px, q 0.58) -> bila
                 penghematan < 30%, otomatis High-DPI Rasterize
                 Fallback (150 DPI, q 0.72) dengan info transparan
     - Ekstrem:  Rasterize agresif (100 DPI, q 0.45) -> hemat 70-85%
     - Kustom:
       * Tanpa Target: patuh slider kualitas & toggle pertahankan teks
       * Dengan Target: kalibrasi adaptif mulai dari kualitas/DPI tinggi
         agar mendarat tepat di bawah target (mis. 8.5-9.9 MB untuk 10 MB)
     ============================================================ */

  var PDF_PRESETS = {
    light: { mode: "xobject", maxEdge: 1800, quality: 0.82 },
    balanced: { mode: "xobject", maxEdge: 1100, quality: 0.58, fallbackDpi: 150, fallbackQuality: 0.72, minSavingsPct: 30 },
    extreme: { mode: "rasterize", dpi: 100, quality: 0.45 }
  };

  function getPdfNameString(val) {
    if (!val) return "";
    if (typeof val.asString === "function") return val.asString();
    if (typeof val.decodeText === "function") return val.decodeText();
    return String(val);
  }

  function getPdfNumberValue(val, context) {
    if (!val) return 0;
    var resolved = context && typeof context.lookup === "function" ? context.lookup(val) : val;
    if (!resolved) return 0;
    if (typeof resolved.asNumber === "function") return resolved.asNumber();
    return Number(resolved) || 0;
  }

  function lookupPdfObj(context, obj) {
    if (!obj) return null;
    return context && typeof context.lookup === "function" ? context.lookup(obj) : obj;
  }

  function extractFilterNames(dict, context, PDFName, PDFArray) {
    var filter = lookupPdfObj(context, dict.get(PDFName.of("Filter")));
    if (!filter) return [];
    if (filter instanceof PDFName) return [filter.asString()];
    if (filter instanceof PDFArray) {
      var arr = [];
      for (var i = 0; i < filter.size(); i++) {
        var item = lookupPdfObj(context, filter.get(i));
        if (item) arr.push(getPdfNameString(item));
      }
      return arr;
    }
    return [getPdfNameString(filter)];
  }

  /* Resolve jumlah channel & palet ColorSpace (DeviceRGB, DeviceGray, CalRGB, CalGray, ICCBased, Indexed) */
  function resolveColorInfo(dict, context, PDFName, PDFArray, PDFStream, PDFHexString, PDFString) {
    var csObj = lookupPdfObj(context, dict.get(PDFName.of("ColorSpace")));
    if (!csObj) return null;
    if (csObj instanceof PDFName) {
      var nm = csObj.asString();
      if (nm === "/DeviceRGB") return { channels: 3, palette: null };
      if (nm === "/DeviceGray") return { channels: 1, palette: null };
      return null;
    }
    if (csObj instanceof PDFArray && csObj.size() >= 1) {
      var kind = lookupPdfObj(context, csObj.get(0));
      var kindName = getPdfNameString(kind);
      if (kindName === "/DeviceRGB" || kindName === "/CalRGB") return { channels: 3, palette: null };
      if (kindName === "/DeviceGray" || kindName === "/CalGray") return { channels: 1, palette: null };
      if (kindName === "/ICCBased" && csObj.size() >= 2) {
        var profile = lookupPdfObj(context, csObj.get(1));
        if (profile && profile.dict) {
          var nComp = getPdfNumberValue(profile.dict.get(PDFName.of("N")), context);
          if (nComp === 3 || nComp === 1) return { channels: nComp, palette: null };
        }
      }
      if (kindName === "/Indexed" && csObj.size() >= 4) {
        var baseCs = lookupPdfObj(context, csObj.get(1));
        var baseName = getPdfNameString(baseCs);
        var baseChannels = 0;
        if (baseName === "/DeviceRGB" || baseName === "/CalRGB") baseChannels = 3;
        else if (baseName === "/DeviceGray" || baseName === "/CalGray") baseChannels = 1;
        else if (baseCs instanceof PDFArray && baseCs.size() >= 2 && getPdfNameString(lookupPdfObj(context, baseCs.get(0))) === "/ICCBased") {
          var baseProf = lookupPdfObj(context, baseCs.get(1));
          if (baseProf && baseProf.dict) {
            var bn = getPdfNumberValue(baseProf.dict.get(PDFName.of("N")), context);
            if (bn === 3 || bn === 1) baseChannels = bn;
          }
        }
        if (baseChannels > 0) {
          var lookupObj = lookupPdfObj(context, csObj.get(3));
          var palBytes = null;
          if (lookupObj && typeof lookupObj.asBytes === "function") {
            palBytes = lookupObj.asBytes();
          } else if (lookupObj && lookupObj.contents instanceof Uint8Array) {
            var lFilters = extractFilterNames(lookupObj.dict, context, PDFName, PDFArray);
            palBytes = (lFilters.length === 1 && lFilters[0] === "/FlateDecode" && window.pako)
              ? window.pako.inflate(lookupObj.contents)
              : lookupObj.contents;
          }
          if (palBytes && palBytes.length >= baseChannels) {
            return { channels: 1, palette: palBytes, paletteChannels: baseChannels };
          }
        }
      }
    }
    return null;
  }

  /* Paeth predictor standar PNG (ISO 32000-1 / RFC 2083) */
  function paethPredictor(a, b, c) {
    var p = a + b - c;
    var pa = Math.abs(p - a);
    var pb = Math.abs(p - b);
    var pc = Math.abs(p - c);
    if (pa <= pb && pa <= pc) return a;
    if (pb <= pc) return b;
    return c;
  }

  /* Dekode PNG Predictor (10-15) atau TIFF Predictor (2) untuk stream FlateDecode PDF */
  function applyPdfPredictorDecode(inflated, width, height, channels, bpc, decodeParms, context, PDFName) {
    if (!decodeParms || !decodeParms.get) return inflated;
    var predictor = getPdfNumberValue(decodeParms.get(PDFName.of("Predictor")), context) || 1;
    if (predictor <= 1) return inflated;

    var cols = getPdfNumberValue(decodeParms.get(PDFName.of("Columns")), context) || width;
    var colors = getPdfNumberValue(decodeParms.get(PDFName.of("Colors")), context) || channels;
    var bits = getPdfNumberValue(decodeParms.get(PDFName.of("BitsPerComponent")), context) || bpc || 8;
    var bpp = Math.max(1, Math.ceil((colors * bits) / 8));
    var rowBytes = Math.ceil((cols * colors * bits) / 8);

    if (predictor === 2) {
      /* TIFF Predictor 2 (horizontal differencing) */
      if (bits !== 8 || inflated.length < rowBytes * height) return null;
      var outTiff = new Uint8Array(rowBytes * height);
      for (var ry = 0; ry < height; ry++) {
        var rowOff = ry * rowBytes;
        for (var rx = 0; rx < rowBytes; rx++) {
          var leftT = rx >= bpp ? outTiff[rowOff + rx - bpp] : 0;
          outTiff[rowOff + rx] = (inflated[rowOff + rx] + leftT) & 0xff;
        }
      }
      return outTiff;
    }

    if (predictor >= 10 && predictor <= 15) {
      /* PNG Predictor (1 byte tipe filter di awal setiap baris) */
      var stride = rowBytes + 1;
      if (inflated.length < stride * height) return null;
      var outPng = new Uint8Array(rowBytes * height);
      for (var y = 0; y < height; y++) {
        var inOff = y * stride;
        var outOff = y * rowBytes;
        var filterType = inflated[inOff];
        for (var x = 0; x < rowBytes; x++) {
          var raw = inflated[inOff + 1 + x];
          var left = x >= bpp ? outPng[outOff + x - bpp] : 0;
          var up = y > 0 ? outPng[outOff - rowBytes + x] : 0;
          var upLeft = (y > 0 && x >= bpp) ? outPng[outOff - rowBytes + x - bpp] : 0;
          var val = raw;
          if (filterType === 1) val = (raw + left) & 0xff;
          else if (filterType === 2) val = (raw + up) & 0xff;
          else if (filterType === 3) val = (raw + ((left + up) >> 1)) & 0xff;
          else if (filterType === 4) val = (raw + paethPredictor(left, up, upLeft)) & 0xff;
          outPng[outOff + x] = val;
        }
      }
      return outPng;
    }

    return null;
  }

  /* Pemindaian rekursif XObject /Image: telusuri halaman, Resources, Form XObject bersarang, + indirect objects */
  function collectAllPdfImageObjects(pdfDoc, PDFLib) {
    var context = pdfDoc.context;
    var PDFName = PDFLib.PDFName;
    var PDFDict = PDFLib.PDFDict;
    var PDFRef = PDFLib.PDFRef;
    var PDFRawStream = PDFLib.PDFRawStream;

    var seenRefs = {};
    var smaskRefs = {};
    var visitedForms = {};
    var results = [];

    function markMaskRefs(dict) {
      if (!dict || typeof dict.get !== "function") return;
      var sm = dict.get(PDFName.of("SMask"));
      if (sm && sm instanceof PDFRef) smaskRefs[sm.toString()] = true;
      var mk = dict.get(PDFName.of("Mask"));
      if (mk && mk instanceof PDFRef) smaskRefs[mk.toString()] = true;
    }

    function registerIfImage(ref, obj) {
      var resolved = obj || (ref ? lookupPdfObj(context, ref) : null);
      if (!(resolved instanceof PDFRawStream) || !resolved.dict) return;
      var subtype = lookupPdfObj(context, resolved.dict.get(PDFName.of("Subtype")));
      if (!subtype || getPdfNameString(subtype) !== "/Image") return;
      markMaskRefs(resolved.dict);
      /* Lewati ImageMask 1-bit & Mask stencil agar tidak merusak teks/logo bertopeng */
      if (resolved.dict.get(PDFName.of("ImageMask")) || resolved.dict.get(PDFName.of("Mask"))) return;
      if (!resolved.contents || resolved.contents.length < 2048) return;
      var key = ref && typeof ref.toString === "function" ? ref.toString() : "";
      if (!key || seenRefs[key] || smaskRefs[key]) return;
      seenRefs[key] = true;
      results.push([ref, resolved]);
    }

    function walkResources(resObj) {
      var resDict = lookupPdfObj(context, resObj);
      if (!resDict || !(resDict instanceof PDFDict)) return;
      var xobjs = lookupPdfObj(context, resDict.get(PDFName.of("XObject")));
      if (!xobjs || !(xobjs instanceof PDFDict)) return;
      var entries = xobjs.entries();
      for (var i = 0; i < entries.length; i++) {
        var val = entries[i][1];
        var ref = val instanceof PDFRef ? val : null;
        var resolved = lookupPdfObj(context, val);
        if (!(resolved instanceof PDFRawStream) || !resolved.dict) continue;
        var st = lookupPdfObj(context, resolved.dict.get(PDFName.of("Subtype")));
        var stName = getPdfNameString(st);
        if (stName === "/Image" && ref) {
          registerIfImage(ref, resolved);
        } else if (stName === "/Form") {
          var formKey = ref && typeof ref.toString === "function" ? ref.toString() : ("form_" + i);
          if (!visitedForms[formKey]) {
            visitedForms[formKey] = true;
            var nestedRes = resolved.dict.get(PDFName.of("Resources"));
            if (nestedRes) walkResources(nestedRes);
          }
        }
      }
    }

    /* 1. Rekursi dari seluruh halaman + Form XObject bersarang */
    try {
      var pages = pdfDoc.getPages();
      for (var p = 0; p < pages.length; p++) {
        var pageNode = pages[p] && pages[p].node;
        if (pageNode && typeof pageNode.get === "function") {
          walkResources(pageNode.get(PDFName.of("Resources")));
        }
      }
    } catch (_) {}

    /* 2. Pastikan seluruh indirect stream gambar lainnya juga tertangkap */
    var allIndirect = context.enumerateIndirectObjects();
    for (var j = 0; j < allIndirect.length; j++) {
      var entry = allIndirect[j];
      registerIfImage(entry[0], entry[1]);
    }

    /* Saring ulang jika ada stream SMask yang sempat terdaftar sebelum induknya terbaca */
    var filtered = [];
    for (var f = 0; f < results.length; f++) {
      var rKey = results[f][0] && typeof results[f][0].toString === "function" ? results[f][0].toString() : "";
      if (!smaskRefs[rKey]) filtered.push(results[f]);
    }
    return filtered;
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

  async function recompressRawRgbGrayToJpeg(rawPixels, w, h, colorInfo, maxEdge, quality) {
    var channels = colorInfo.channels;
    var palette = colorInfo.palette;
    var palCh = colorInfo.paletteChannels || 3;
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
      if (palette) {
        for (var idxP = 0, outP = 0; idxP < expected; idxP += 1, outP += 4) {
          var ci = rawPixels[idxP] * palCh;
          if (palCh === 3) {
            dst[outP] = palette[ci] || 0;
            dst[outP + 1] = palette[ci + 1] || 0;
            dst[outP + 2] = palette[ci + 2] || 0;
          } else {
            var gv = palette[ci] || 0;
            dst[outP] = gv;
            dst[outP + 1] = gv;
            dst[outP + 2] = gv;
          }
          dst[outP + 3] = 255;
        }
      } else if (channels === 3) {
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

  async function compressPdfXObjectMode(rawBytes, maxEdge, quality, hooks, progressBase, progressSpan) {
    var setProgress = hooks.setProgress || function () {};
    var pBase = typeof progressBase === "number" ? progressBase : 10;
    var pSpan = typeof progressSpan === "number" ? progressSpan : 82;

    await ensurePdfLib();
    await ensurePako();
    checkAbort(hooks);

    var PDFLib = window.PDFLib;
    var PDFDocument = PDFLib.PDFDocument;
    var PDFName = PDFLib.PDFName;
    var PDFNumber = PDFLib.PDFNumber;
    var PDFArray = PDFLib.PDFArray;
    var PDFRawStream = PDFLib.PDFRawStream;
    var PDFStream = PDFLib.PDFStream;

    setProgress(pBase, "Memindai struktur objek & Form XObject PDF...");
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

    var context = pdfDoc.context;

    /* Bersihkan metadata berlebih & XMP stream */
    try {
      pdfDoc.setTitle("");
      pdfDoc.setAuthor("");
      pdfDoc.setSubject("");
      pdfDoc.setKeywords([]);
      pdfDoc.setCreator("");
      pdfDoc.setProducer("AWAN Hub");
      if (pdfDoc.catalog && typeof pdfDoc.catalog.delete === "function") {
        var metaRef = pdfDoc.catalog.get(PDFName.of("Metadata"));
        pdfDoc.catalog.delete(PDFName.of("Metadata"));
        if (metaRef && typeof context.delete === "function") {
          try { context.delete(metaRef); } catch (_) {}
        }
      }
    } catch (_) {}

    var imageEntries = collectAllPdfImageObjects(pdfDoc, PDFLib);
    var recompressedCount = 0;
    var savedImageBytes = 0;
    var totalImages = imageEntries.length;

    for (var idx = 0; idx < totalImages; idx++) {
      checkAbort(hooks);
      var pct = pBase + Math.round(((idx + 1) / Math.max(1, totalImages)) * (pSpan * 0.88));
      setProgress(pct, "Mengompres gambar internal " + (idx + 1) + " dari " + totalImages + "...");

      var ref = imageEntries[idx][0];
      var streamObj = imageEntries[idx][1];
      var dict = streamObj.dict;
      var origBytes = streamObj.contents;
      var filters = extractFilterNames(dict, context, PDFName, PDFArray);
      var w = getPdfNumberValue(dict.get(PDFName.of("Width")), context);
      var h = getPdfNumberValue(dict.get(PDFName.of("Height")), context);
      var bpc = getPdfNumberValue(dict.get(PDFName.of("BitsPerComponent")), context) || 8;

      if (w < 24 || h < 24) {
        await yieldToMain();
        continue;
      }

      try {
        var newImg = null;
        if (filters.length === 1 && filters[0] === "/DCTDecode") {
          /* JPEG langsung -> recompress (SMask jika ada tetap dipertahankan oleh PDF viewer) */
          newImg = await recompressJpegBuffer(origBytes, maxEdge, quality);
        } else if (
          bpc === 8 &&
          (filters.length === 0 || (filters.length === 1 && filters[0] === "/FlateDecode"))
        ) {
          var colorInfo = resolveColorInfo(dict, context, PDFName, PDFArray, PDFStream);
          if (colorInfo && w * h <= 24000000) {
            var inflated = filters.length === 1 ? window.pako.inflate(origBytes) : origBytes;
            var decodeParms = lookupPdfObj(context, dict.get(PDFName.of("DecodeParms")));
            if (decodeParms instanceof PDFArray && decodeParms.size() > 0) {
              decodeParms = lookupPdfObj(context, decodeParms.get(0));
            }
            var decodedPixels = decodeParms
              ? applyPdfPredictorDecode(inflated, w, h, colorInfo.channels, bpc, decodeParms, context, PDFName)
              : inflated;
            inflated = null;
            if (decodedPixels) {
              newImg = await recompressRawRgbGrayToJpeg(decodedPixels, w, h, colorInfo, maxEdge, quality);
              decodedPixels = null;
            }
          }
        }

        if (newImg && newImg.bytes.length < origBytes.length * 0.97) {
          var newDict = dict.clone(context);
          newDict.set(PDFName.of("Filter"), PDFName.of("DCTDecode"));
          newDict.set(PDFName.of("ColorSpace"), PDFName.of("DeviceRGB"));
          newDict.set(PDFName.of("BitsPerComponent"), PDFNumber.of(8));
          newDict.set(PDFName.of("Width"), PDFNumber.of(newImg.width));
          newDict.set(PDFName.of("Height"), PDFNumber.of(newImg.height));
          newDict.set(PDFName.of("Length"), PDFNumber.of(newImg.bytes.length));
          newDict.delete(PDFName.of("DecodeParms"));
          newDict.delete(PDFName.of("Decode"));
          /* Pertahankan /SMask jika ada agar transparansi tetap akurat pada viewer PDF */

          var replacedStream = PDFRawStream.of(newDict, newImg.bytes);
          context.assign(ref, replacedStream);
          savedImageBytes += (origBytes.length - newImg.bytes.length);
          recompressedCount += 1;
        }
      } catch (_) {
        /* Lewati gambar yang tidak kompatibel agar dokumen tetap aman */
      }

      await yieldToMain();
    }

    checkAbort(hooks);
    setProgress(pBase + Math.round(pSpan * 0.94), "Menyimpan PDF dengan object stream terkompresi...");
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
      savedImageBytes: savedImageBytes,
      usedMaxEdge: maxEdge,
      usedQuality: quality
    };
  }

  /* Render 1 halaman pdf.js ke JPEG dengan pembersihan memori wajib */
  async function renderSinglePdfPageJpeg(pdfJsDoc, pageNum, dpi, jpegQuality) {
    var page = await pdfJsDoc.getPage(pageNum);
    var origViewport = page.getViewport({ scale: 1.0 });
    var baseScale = Math.max(0.85, Math.min(3.2, dpi / 72));
    var maxDim = Math.max(origViewport.width, origViewport.height);
    var safeScale = baseScale;
    if (maxDim * safeScale > 2600) {
      safeScale = 2600 / maxDim;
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
      var blob = await canvasToBlobAsync(canvas, "image/jpeg", jpegQuality);
      var bytes = new Uint8Array(await blob.arrayBuffer());
      return {
        jpgBytes: bytes,
        widthPt: origViewport.width,
        heightPt: origViewport.height
      };
    } finally {
      disposeCanvas(canvas);
      try { page.cleanup(); } catch (_) {}
    }
  }

  /* Kalibrasi sampel (maks 3 halaman representatif) untuk mencari (DPI, quality) TERTINGGI yang masuk targetBytes */
  async function calibratePdfRasterParams(rawBytes, targetBytes, maxQuality, hooks) {
    var setProgress = hooks.setProgress || function () {};
    var pdfjsLib = await ensurePdfJs();
    checkAbort(hooks);

    var loadingTask = pdfjsLib.getDocument({
      data: rawBytes.slice(0),
      isEvalSupported: false,
      disableFontFace: false
    });
    var pdfJsDoc = await loadingTask.promise;
    var numPages = pdfJsDoc.numPages || 1;

    /* Pilih maksimal 3 halaman sampel (awal, tengah, akhir) */
    var samplePages = [1];
    if (numPages >= 3) samplePages.push(Math.ceil(numPages / 2));
    if (numPages >= 2) samplePages.push(numPages);

    var topQ = Math.max(0.30, Math.min(0.95, Number(maxQuality) || 0.85));
    /* Tangga kandidat dari tajam (tinggi) ke hemat (rendah), dibatasi batas atas slider user */
    var ladder = [
      { dpi: 220, q: Math.min(topQ, 0.92) },
      { dpi: 195, q: Math.min(topQ, 0.86) },
      { dpi: 175, q: Math.min(topQ, 0.82) },
      { dpi: 158, q: Math.min(topQ, 0.76) },
      { dpi: 142, q: Math.min(topQ, 0.70) },
      { dpi: 128, q: Math.min(topQ, 0.64) },
      { dpi: 115, q: Math.min(topQ, 0.56) },
      { dpi: 105, q: Math.min(topQ, 0.50) },
      { dpi: 96, q: Math.min(topQ, 0.44) },
      { dpi: 86, q: Math.min(topQ, 0.36) }
    ];

    /* Binary search pada tangga kandidat: cari indeks terkecil (kualitas tertinggi) yang estimasinya <= 94% target */
    var budgetBytes = targetBytes * 0.94;
    var chosen = ladder[ladder.length - 1];

    async function estimateTotalAt(cand) {
      var sum = 0;
      for (var i = 0; i < samplePages.length; i++) {
        checkAbort(hooks);
        var rendered = await renderSinglePdfPageJpeg(pdfJsDoc, samplePages[i], cand.dpi, cand.q);
        sum += rendered.jpgBytes.length;
      }
      var avgPerPage = sum / samplePages.length;
      /* Tambahan ~2.5 KB/halaman + 12 KB overhead struktur PDF */
      return Math.round(avgPerPage * numPages + numPages * 2500 + 12000);
    }

    try {
      var low = 0;
      var high = ladder.length - 1;
      var bestFit = null;
      var step = 0;
      while (low <= high) {
        step += 1;
        var mid = Math.floor((low + high) / 2);
        var cand = ladder[mid];
        setProgress(14 + step * 3, "Mengkalibrasi target " + fmtBytes(targetBytes) + " (uji " + cand.dpi + " DPI, q " + Math.round(cand.q * 100) + "%)...");
        var est = await estimateTotalAt(cand);
        if (est <= budgetBytes) {
          bestFit = cand;
          high = mid - 1; /* Masih muat target, coba kualitas/DPI lebih tinggi! */
        } else {
          low = mid + 1; /* Masih kebesaran, turunkan satu langkah */
        }
        await yieldToMain();
      }
      if (bestFit) chosen = bestFit;
    } finally {
      try { await pdfJsDoc.destroy(); } catch (_) {}
    }

    return chosen;
  }

  async function compressPdfRasterizeMode(rawBytes, dpi, quality, hooks, progressBase, progressSpan) {
    var setProgress = hooks.setProgress || function () {};
    var pBase = typeof progressBase === "number" ? progressBase : 10;
    var pSpan = typeof progressSpan === "number" ? progressSpan : 86;

    await ensurePdfLib();
    var pdfjsLib = await ensurePdfJs();
    checkAbort(hooks);

    setProgress(pBase, "Membuka halaman PDF dengan pdf.js lokal (" + dpi + " DPI, q " + Math.round(quality * 100) + "%)...");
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
    var clampedDpi = Math.max(72, Math.min(260, Math.round(Number(dpi) || 100)));
    var jpegQuality = Math.max(0.25, Math.min(0.95, Number(quality) || 0.45));

    try {
      for (var pageNum = 1; pageNum <= numPages; pageNum++) {
        checkAbort(hooks);
        var pct = pBase + Math.round(((pageNum - 1) / numPages) * (pSpan * 0.92));
        setProgress(pct, "Mengompres halaman " + pageNum + " dari " + numPages + " (" + clampedDpi + " DPI)...");

        var rendered = await renderSinglePdfPageJpeg(pdfJsDoc, pageNum, clampedDpi, jpegQuality);
        checkAbort(hooks);
        var embeddedImg = await outPdf.embedJpg(rendered.jpgBytes);
        var newPage = outPdf.addPage([rendered.widthPt, rendered.heightPt]);
        newPage.drawImage(embeddedImg, {
          x: 0,
          y: 0,
          width: rendered.widthPt,
          height: rendered.heightPt
        });
        rendered.jpgBytes = null;
        await yieldToMain();
      }
    } finally {
      try { await pdfJsDoc.destroy(); } catch (_) {}
    }

    checkAbort(hooks);
    setProgress(pBase + Math.round(pSpan * 0.96), "Merakit ulang berkas PDF akhir...");
    var savedBytes = await outPdf.save({
      useObjectStreams: true,
      addDefaultPage: false,
      objectsPerTick: 50
    });

    return {
      bytes: savedBytes,
      pageCount: numPages,
      dpi: clampedDpi,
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
    var targetBytes = preset === "custom" ? (Number(cfg.targetBytes) || 0) : 0;
    var keepText = cfg.pdfKeepText !== false;
    var finalBytes = null;
    var modeNote = "";
    var usedRasterize = false;

    if (preset === "light") {
      /* Tier 1 - Ringan: XObject maks 1800px, q 0.82 -> teks utuh, kualitas tinggi */
      var lightRes = await compressPdfXObjectMode(rawBytes, PDF_PRESETS.light.maxEdge, PDF_PRESETS.light.quality, hooks, 8, 88);
      finalBytes = lightRes.bytes;
      modeNote = "Ringan · teks tetap bisa diseleksi · hasil " + fmtBytes(finalBytes.length) +
        " (" + lightRes.recompressedCount + "/" + lightRes.totalImages + " gambar internal, maks 1800px, q 82%).";

    } else if (preset === "balanced") {
      /* Tier 2 - Seimbang: XObject maks 1100px, q 0.58; jika hemat < 30%, jalankan High-DPI Rasterize Fallback (150 DPI, q 0.72) */
      var balCfg = PDF_PRESETS.balanced;
      var balXo = await compressPdfXObjectMode(rawBytes, balCfg.maxEdge, balCfg.quality, hooks, 8, 46);
      finalBytes = balXo.bytes;
      var xoSavedPct = rawBytes.length > 0 ? ((rawBytes.length - finalBytes.length) / rawBytes.length) * 100 : 0;

      if (xoSavedPct < balCfg.minSavingsPct) {
        setProgress(56, "Kompresi gambar internal baru hemat " + Math.max(0, xoSavedPct).toFixed(0) + "%, menjalankan High-DPI Rasterize (150 DPI)...");
        var hiDpiRes = await compressPdfRasterizeMode(rawBytes, balCfg.fallbackDpi, balCfg.fallbackQuality, hooks, 56, 40);
        if (hiDpiRes.bytes.length < finalBytes.length) {
          finalBytes = hiDpiRes.bytes;
          usedRasterize = true;
          modeNote = "Seimbang · High-DPI Rasterize Fallback (DPI " + hiDpiRes.dpi + ", q " + Math.round(hiDpiRes.quality * 100) + "%, " +
            hiDpiRes.pageCount + " halaman) dijalankan karena kompresi gambar internal hanya menghemat " +
            Math.max(0, xoSavedPct).toFixed(1).replace(".", ",") + "%. Kualitas jauh lebih tajam dari Ekstrem.";
        } else {
          modeNote = "Seimbang · teks tetap bisa diseleksi · hasil " + fmtBytes(finalBytes.length) +
            " (" + balXo.recompressedCount + "/" + balXo.totalImages + " gambar internal, maks 1100px, q 58%).";
        }
      } else {
        modeNote = "Seimbang · teks tetap bisa diseleksi · hasil " + fmtBytes(finalBytes.length) +
          " (" + balXo.recompressedCount + "/" + balXo.totalImages + " gambar internal, maks 1100px, q 58%).";
      }

    } else if (preset === "extreme") {
      /* Tier 3 - Ekstrem: Rasterize agresif 100 DPI, q 0.45 -> hemat 70-85% */
      usedRasterize = true;
      var extRes = await compressPdfRasterizeMode(rawBytes, PDF_PRESETS.extreme.dpi, PDF_PRESETS.extreme.quality, hooks, 8, 88);
      finalBytes = extRes.bytes;
      modeNote = "Ekstrem · Rasterize agresif · hasil " + fmtBytes(finalBytes.length) +
        " (DPI " + extRes.dpi + ", q " + Math.round(extRes.quality * 100) + "%, " + extRes.pageCount + " halaman). Halaman diratakan jadi gambar demi ukuran terkecil.";

    } else {
      /* Mode Kustom: wajib patuh slider kualitas, resolusi, toggle pertahankan teks, dan Target Ukuran */
      var customQ = Math.max(0.10, Math.min(0.95, Number(cfg.quality) || 0.72));
      var customEdge = Number(cfg.maxEdge) || 0;

      if (targetBytes <= 0) {
        /* Kustom TANPA Target Ukuran: patuh penuh slider user! */
        if (keepText) {
          var customXo = await compressPdfXObjectMode(rawBytes, customEdge, customQ, hooks, 8, 88);
          finalBytes = customXo.bytes;
          modeNote = "Kustom · teks tetap bisa diseleksi · hasil " + fmtBytes(finalBytes.length) +
            " (" + customXo.recompressedCount + "/" + customXo.totalImages + " gambar internal, " +
            (customEdge > 0 ? ("maks " + customEdge + "px") : "resolusi asli") + ", q " + Math.round(customQ * 100) + "%).";
        } else {
          usedRasterize = true;
          /* Petakan slider 10-95% secara proporsional ke 96-240 DPI (95% -> 240 DPI sangat tajam!) */
          var mappedDpi = Math.round(96 + ((customQ - 0.10) / 0.85) * 144);
          var customR = await compressPdfRasterizeMode(rawBytes, mappedDpi, customQ, hooks, 8, 88);
          finalBytes = customR.bytes;
          modeNote = "Kustom · Rasterize · hasil " + fmtBytes(finalBytes.length) +
            " (DPI " + customR.dpi + ", q " + Math.round(customR.quality * 100) + "%, " + customR.pageCount + " halaman).";
        }
      } else {
        /* Kustom DENGAN Target Ukuran: cari kualitas/DPI TERTINGGI yang muat <= targetBytes! */
        var xoHit = false;
        var bestXo = null;

        if (keepText) {
          /* Mulai dari kualitas slider user, lalu turunkan bertahap bila masih > targetBytes */
          var xoSteps = [
            { q: customQ, edge: customEdge > 0 ? customEdge : 2200 },
            { q: Math.min(customQ, 0.74), edge: customEdge > 0 ? Math.min(customEdge, 1600) : 1600 },
            { q: Math.min(customQ, 0.56), edge: customEdge > 0 ? Math.min(customEdge, 1200) : 1200 }
          ];
          for (var xi = 0; xi < xoSteps.length; xi++) {
            checkAbort(hooks);
            if (xi > 0 && xoSteps[xi].q === xoSteps[xi - 1].q && xoSteps[xi].edge === xoSteps[xi - 1].edge) continue;
            var candXo = await compressPdfXObjectMode(rawBytes, xoSteps[xi].edge, xoSteps[xi].q, hooks, 8 + xi * 12, 12);
            if (!bestXo || candXo.bytes.length < bestXo.bytes.length) bestXo = candXo;
            if (candXo.bytes.length <= targetBytes) {
              xoHit = true;
              bestXo = candXo;
              break;
            }
          }
        }

        if (xoHit && bestXo) {
          finalBytes = bestXo.bytes;
          modeNote = "Kustom · target <= " + fmtBytes(targetBytes) + " · hasil " + fmtBytes(finalBytes.length) +
            " (teks utuh, " + bestXo.recompressedCount + "/" + bestXo.totalImages + " gambar, maks " + bestXo.usedMaxEdge + "px, q " + Math.round(bestXo.usedQuality * 100) + "%).";
        } else {
          /* Kalibrasi sampel untuk menemukan DPI & kualitas TERTINGGI yang mendarat tepat di bawah targetBytes */
          var calibrated = await calibratePdfRasterParams(rawBytes, targetBytes, customQ, hooks);
          var rastRes = await compressPdfRasterizeMode(rawBytes, calibrated.dpi, calibrated.q, hooks, 36, 54);

          /* Jika hasil penuh sedikit melampaui targetBytes, lakukan 1 pas penyempurnaan terukur */
          if (rastRes.bytes.length > targetBytes && (calibrated.dpi > 86 || calibrated.q > 0.36)) {
            var shrinkRatio = Math.sqrt(targetBytes / rastRes.bytes.length) * 0.95;
            var adjDpi = Math.max(82, Math.round(calibrated.dpi * Math.max(0.75, Math.min(0.95, shrinkRatio))));
            var adjQ = Math.max(0.32, Number((calibrated.q * Math.max(0.78, Math.min(0.95, shrinkRatio))).toFixed(2)));
            setProgress(90, "Menyempurnakan sedikit agar pas di bawah " + fmtBytes(targetBytes) + " (" + adjDpi + " DPI, q " + Math.round(adjQ * 100) + "%)...");
            var refined = await compressPdfRasterizeMode(rawBytes, adjDpi, adjQ, hooks, 58, 38);
            if (refined.bytes.length < rastRes.bytes.length) {
              rastRes = refined;
            }
          }

          if (!bestXo || rastRes.bytes.length < bestXo.bytes.length) {
            finalBytes = rastRes.bytes;
            usedRasterize = true;
            var hitNote = finalBytes.length <= targetBytes ? "" : " (ukuran terdekat yang dapat dicapai)";
            modeNote = "Kustom · target <= " + fmtBytes(targetBytes) + " · hasil " + fmtBytes(finalBytes.length) +
              " (DPI " + rastRes.dpi + ", q " + Math.round(rastRes.quality * 100) + "%, " + rastRes.pageCount + " halaman)" + hitNote +
              (keepText ? ". Beralih otomatis ke Rasterize DPI tertinggi agar masuk target ukuran." : ".");
          } else {
            finalBytes = bestXo.bytes;
            modeNote = "Kustom · target <= " + fmtBytes(targetBytes) + " · hasil " + fmtBytes(finalBytes.length) +
              " (teks utuh, q " + Math.round(bestXo.usedQuality * 100) + "%).";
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
        : "Dokumen PDF ini sudah padat atau tidak memiliki gambar besar yang bisa diperkecil pada parameter ini. Coba preset Seimbang/Ekstrem atau nonaktifkan 'Pertahankan teks bisa diseleksi' di mode Kustom.";
      return {
        blob: file,
        filename: file.name,
        previewKind: "pdf",
        keptOriginal: true,
        notReduced: true,
        note: pdfAdvice
      };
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
