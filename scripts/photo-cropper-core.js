/* ============================================================
   photo-cropper-core.js - modul murni validasi foto (maks. 3MB)
   dan kalkulasi pemotongan/rotasi/zoom berbasis HTML5 Canvas.
   Tanpa ketergantungan library atau CDN eksternal.
   ============================================================ */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.AwanPhotoCropperCore = factory();
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var MAX_PHOTO_BYTES = 3 * 1024 * 1024; /* 3,145,728 bytes (3MB) */
  var MIN_ZOOM = 1;
  var MAX_ZOOM = 3;
  var FRAME_SHAPES = ["scallop", "arch", "squircle", "clover"];
  var IMAGE_EXT_RE = /\.(png|jpe?g|webp|gif|bmp|avif|heic|heif)$/i;

  function clampNumber(val, min, max) {
    var n = Number(val);
    if (!isFinite(n)) return min;
    if (n < min) return min;
    if (n > max) return max;
    return n;
  }

  function clampZoom(zoom) {
    return clampNumber(zoom, MIN_ZOOM, MAX_ZOOM);
  }

  function normalizeRotation(deg) {
    var n = Number(deg);
    if (!isFinite(n)) return 0;
    var snapped = Math.round(n / 90) * 90;
    var mod = ((snapped % 360) + 360) % 360;
    return mod;
  }

  function rotateClockwise90(deg) {
    return normalizeRotation(normalizeRotation(deg) + 90);
  }

  function getRotatedSize(imgW, imgH, rotationDeg) {
    var w = Math.max(1, Number(imgW) || 1);
    var h = Math.max(1, Number(imgH) || 1);
    var rot = normalizeRotation(rotationDeg);
    if (rot === 90 || rot === 270) {
      return { width: h, height: w };
    }
    return { width: w, height: h };
  }

  function computeCoverScale(imgW, imgH, boxW, boxH, rotationDeg) {
    var bw = Math.max(1, Number(boxW) || 1);
    var bh = Math.max(1, Number(boxH) || 1);
    var rotated = getRotatedSize(imgW, imgH, rotationDeg);
    return Math.max(bw / rotated.width, bh / rotated.height);
  }

  function clampPanOffset(panX, panY, imgW, imgH, boxW, boxH, zoom, rotationDeg) {
    var bw = Math.max(1, Number(boxW) || 1);
    var bh = Math.max(1, Number(boxH) || 1);
    var rot = normalizeRotation(rotationDeg);
    var z = clampZoom(zoom);
    var rotated = getRotatedSize(imgW, imgH, rot);
    var baseScale = computeCoverScale(imgW, imgH, bw, bh, rot);
    var totalScale = baseScale * z;
    var drawW = rotated.width * totalScale;
    var drawH = rotated.height * totalScale;
    var maxPanX = Math.max(0, (drawW - bw) / 2);
    var maxPanY = Math.max(0, (drawH - bh) / 2);
    var cx = clampNumber(panX, -maxPanX, maxPanX);
    var cy = clampNumber(panY, -maxPanY, maxPanY);
    return {
      panX: cx,
      panY: cy,
      zoom: z,
      rotation: rot,
      maxPanX: maxPanX,
      maxPanY: maxPanY,
      baseScale: baseScale,
      totalScale: totalScale
    };
  }

  function validatePhotoFile(file) {
    if (!file) {
      return {
        ok: false,
        reason: "missing",
        maxBytes: MAX_PHOTO_BYTES,
        sizeBytes: 0
      };
    }
    var sizeBytes = typeof file.size === "number" && isFinite(file.size) ? file.size : 0;
    var mime = typeof file.type === "string" ? file.type.trim().toLowerCase() : "";
    var name = typeof file.name === "string" ? file.name.trim() : "";
    var isImageMime = mime.indexOf("image/") === 0;
    var isImageExt = !mime && IMAGE_EXT_RE.test(name);

    if (!isImageMime && !isImageExt) {
      return {
        ok: false,
        reason: "invalid-type",
        maxBytes: MAX_PHOTO_BYTES,
        sizeBytes: sizeBytes
      };
    }
    if (sizeBytes > MAX_PHOTO_BYTES) {
      return {
        ok: false,
        reason: "too-large",
        maxBytes: MAX_PHOTO_BYTES,
        sizeBytes: sizeBytes
      };
    }
    return {
      ok: true,
      reason: "",
      maxBytes: MAX_PHOTO_BYTES,
      sizeBytes: sizeBytes
    };
  }

  function formatFileSizeMB(bytes) {
    var b = Math.max(0, Number(bytes) || 0);
    return (b / (1024 * 1024)).toFixed(2) + " MB";
  }

  function getCropPreset(mode, slotIndex) {
    if (mode === "avatar") {
      return {
        mode: "avatar",
        slotIndex: 0,
        aspectRatio: 1,
        maskShape: "circle",
        outputMaxSide: 512,
        quality: 0.85
      };
    }
    var idx = Math.max(0, Math.floor(Number(slotIndex) || 0));
    var shape = FRAME_SHAPES[idx % FRAME_SHAPES.length];
    return {
      mode: "gallery",
      slotIndex: idx,
      aspectRatio: 1,
      maskShape: shape,
      outputMaxSide: 512,
      quality: 0.82
    };
  }

  function computeOutputDimensions(aspectRatio, maxSide) {
    var ar = Number(aspectRatio);
    if (!isFinite(ar) || ar <= 0) ar = 1;
    var limit = Math.max(64, Math.round(Number(maxSide) || 512));
    if (ar >= 1) {
      return {
        width: limit,
        height: Math.max(1, Math.round(limit / ar))
      };
    }
    return {
      width: Math.max(1, Math.round(limit * ar)),
      height: limit
    };
  }

  function computeStageBox(canvasW, canvasH, aspectRatio, padding) {
    var cw = Math.max(1, Number(canvasW) || 320);
    var ch = Math.max(1, Number(canvasH) || 320);
    var pad = Math.max(0, Number(padding) || 0);
    var availW = Math.max(40, cw - pad * 2);
    var availH = Math.max(40, ch - pad * 2);
    var ar = Number(aspectRatio);
    if (!isFinite(ar) || ar <= 0) ar = 1;

    var boxW = availW;
    var boxH = boxW / ar;
    if (boxH > availH) {
      boxH = availH;
      boxW = boxH * ar;
    }
    return {
      x: (cw - boxW) / 2,
      y: (ch - boxH) / 2,
      width: boxW,
      height: boxH
    };
  }

  function drawCroppedImageToContext(ctx, img, state, targetW, targetH, viewportBoxW, viewportBoxH) {
    if (!ctx || !img) return null;
    var imgW = img.naturalWidth || img.width || 1;
    var imgH = img.naturalHeight || img.height || 1;
    var tw = Math.max(1, Number(targetW) || 512);
    var th = Math.max(1, Number(targetH) || 512);
    var vw = Math.max(1, Number(viewportBoxW) || tw);
    var vh = Math.max(1, Number(viewportBoxH) || th);

    var clamped = clampPanOffset(
      state && state.panX ? state.panX : 0,
      state && state.panY ? state.panY : 0,
      imgW,
      imgH,
      vw,
      vh,
      state && state.zoom ? state.zoom : 1,
      state && state.rotation ? state.rotation : 0
    );

    var ratioX = tw / vw;
    var ratioY = th / vh;
    var exportScale = computeCoverScale(imgW, imgH, tw, th, clamped.rotation) * clamped.zoom;

    ctx.save();
    ctx.clearRect(0, 0, tw, th);
    ctx.imageSmoothingEnabled = true;
    if (typeof ctx.imageSmoothingQuality === "string") {
      ctx.imageSmoothingQuality = "high";
    }
    ctx.translate(tw / 2 + clamped.panX * ratioX, th / 2 + clamped.panY * ratioY);
    ctx.rotate((clamped.rotation * Math.PI) / 180);
    ctx.scale(exportScale, exportScale);
    ctx.drawImage(img, -imgW / 2, -imgH / 2, imgW, imgH);
    ctx.restore();

    return clamped;
  }

  return {
    MAX_PHOTO_BYTES: MAX_PHOTO_BYTES,
    MIN_ZOOM: MIN_ZOOM,
    MAX_ZOOM: MAX_ZOOM,
    FRAME_SHAPES: FRAME_SHAPES,
    clampZoom: clampZoom,
    normalizeRotation: normalizeRotation,
    rotateClockwise90: rotateClockwise90,
    getRotatedSize: getRotatedSize,
    computeCoverScale: computeCoverScale,
    clampPanOffset: clampPanOffset,
    validatePhotoFile: validatePhotoFile,
    formatFileSizeMB: formatFileSizeMB,
    getCropPreset: getCropPreset,
    computeOutputDimensions: computeOutputDimensions,
    computeStageBox: computeStageBox,
    drawCroppedImageToContext: drawCroppedImageToContext
  };
});
