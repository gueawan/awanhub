/* ============================================================
   media-tools-core.js - Algoritma inti bersama untuk 5 alat
   Video/Foto Tools AWAN Hub (murni, tanpa ketergantungan DOM
   sehingga bisa diuji langsung oleh Node test runner & browser).
   ============================================================ */
(function (root) {
  "use strict";

  /* ==========================================================
     1. MEDIA UPSCALER: 3 Preset Kualitas WebGL2 GPU Langsung Aktif
     ========================================================== */
  var UPSCALER_MODELS = {
    ringan: {
      id: "ringan",
      name: "Ringan 2x",
      tag: "Cepat",
      desc: "Detail halus, proses cepat langsung di WebGL2 GPU. Cocok untuk foto harian dan perangkat HP.",
      scale: 2,
      requiresGpuWarning: false,
      params: { sharpen: 26, unsharpAmount: 48, unsharpRadius: 1.5, denoise: 1.6, contrast: 7, saturation: 4 }
    },
    sedang: {
      id: "sedang",
      name: "Sedang 2x",
      tag: "Rekomendasi",
      desc: "Keseimbangan terbaik antara ketajaman tepi, kebersihan noise, dan kecepatan WebGL2 GPU.",
      scale: 2,
      requiresGpuWarning: false,
      params: { sharpen: 48, unsharpAmount: 84, unsharpRadius: 2.1, denoise: 2.4, contrast: 11, saturation: 6 }
    },
    tinggi: {
      id: "tinggi",
      name: "Tinggi 4x",
      tag: "Tajam Maksimal",
      desc: "Detail maksimal hingga 4x dengan pemulihan tepi agresif dan reduksi noise bertingkat.",
      scale: 4,
      requiresGpuWarning: true,
      warningText: "Perhatian: Preset Tinggi 4x diproses langsung memakai GPU perangkatmu. Kecepatan dan kelancaran sangat bergantung pada spesifikasi kartu grafis atau chipset HP/laptop yang dipakai.",
      params: { sharpen: 76, unsharpAmount: 118, unsharpRadius: 2.8, denoise: 3.0, contrast: 14, saturation: 8 }
    }
  };

  function getUpscalerPreset(presetId) {
    return UPSCALER_MODELS[presetId] || UPSCALER_MODELS.sedang;
  }

  /* 6 Preset Filter GPU untuk Media Upscaler (sesuai window.UpscaleGpuEnhancer) */
  var UPSCALER_FILTER_PRESETS = {
    cartoonist: {
      id: "cartoonist",
      name: "Cartoonist",
      badge: "Garis Tegas",
      desc: "Haluskan tekstur permukaan, pertegas garis tepi dengan unsharp mask, dan jaga saturasi cerah.",
      params: { sharpen: 14, unsharpAmount: 107, unsharpRadius: 5.1, denoise: 2.9, brightness: 0, contrast: 1, shadows: 2, hue: 0, saturation: 1 }
    },
    cartoonist2: {
      id: "cartoonist2",
      name: "Cartoonist 2",
      badge: "Kontras Tinggi",
      desc: "Unsharp radius lebih lebar, penajaman tepi kuat, angkat shadow, dan warna lebih hidup.",
      params: { sharpen: 20, unsharpAmount: 120, unsharpRadius: 10, denoise: 2, brightness: 0, contrast: 1, shadows: 4, hue: 0, saturation: 1.3 }
    },
    humanDetail: {
      id: "humanDetail",
      name: "Human Detail",
      badge: "Mikro-Detail",
      desc: "Pertajam mikro-detail wajah, mata, dan rambut dengan denoise ringan agar tetap bersih.",
      params: { sharpen: 100, unsharpAmount: 0, unsharpRadius: 0, denoise: 1.2, brightness: 0, contrast: 1, shadows: 0, hue: 0, saturation: 1 }
    },
    smoothFace: {
      id: "smoothFace",
      name: "Smooth Face",
      badge: "Kulit Natural",
      desc: "Penajaman lembut dengan radius halus agar tekstur kulit terlihat natural dan bersih.",
      params: { sharpen: 26, unsharpAmount: 0, unsharpRadius: 4.5, denoise: 0, brightness: 0, contrast: 1, shadows: 0, hue: 0, saturation: 1 }
    },
    idgaf: {
      id: "idgaf",
      name: "IDGAF",
      badge: "Agresif",
      desc: "Ketajaman Laplacian maksimal 100 tanpa denoise untuk gaya edit super tajam.",
      params: { sharpen: 100, unsharpAmount: 0, unsharpRadius: 0, denoise: 0, brightness: 0, contrast: 1, shadows: 0, hue: 0, saturation: 1 }
    },
    none: {
      id: "none",
      name: "No Filter",
      badge: "Murni SPAN 4x",
      desc: "Murni AI Super-Resolution SPAN 4x tanpa tambahan shader filter warna maupun penajaman.",
      params: { sharpen: 0, unsharpAmount: 0, unsharpRadius: 0, denoise: 0, brightness: 0, contrast: 1, shadows: 0, hue: 0, saturation: 1 }
    }
  };

  var PRESET_ALIASES = {
    human_detail: "humanDetail",
    smooth_face: "smoothFace",
    no_filter: "none"
  };

  function getUpscalerFilterPreset(presetId) {
    var key = PRESET_ALIASES[presetId] || presetId;
    return UPSCALER_FILTER_PRESETS[key] || UPSCALER_FILTER_PRESETS.cartoonist;
  }

  function computeSpanInputDimensions(srcW, srcH, maxDim) {
    var w = Math.max(1, Math.round(Number(srcW) || 1));
    var h = Math.max(1, Math.round(Number(srcH) || 1));
    var limit = Math.max(64, Math.round(Number(maxDim) || 1280));
    var procW = w;
    var procH = h;
    if (Math.max(w, h) > limit) {
      var s = limit / Math.max(w, h);
      procW = Math.max(1, Math.round(w * s));
      procH = Math.max(1, Math.round(h * s));
    }
    return {
      procW: procW,
      procH: procH,
      outW: procW * 4,
      outH: procH * 4
    };
  }

  function computeUpscalerOutputDimensions(srcW, srcH, scaleFactor, normalize916) {
    if (normalize916) {
      return { width: 1080, height: 1920 };
    }
    var w = Math.max(1, Number(srcW) || 1);
    var h = Math.max(1, Number(srcH) || 1);
    var scale = Number(scaleFactor) === 2 ? 2 : 4;
    if (scale === 4) {
      var spanDims = computeSpanInputDimensions(w, h, 1280);
      return { width: spanDims.outW, height: spanDims.outH };
    }
    var maxSide = 3840;
    var dw = Math.round(w * scale);
    var dh = Math.round(h * scale);
    if (Math.max(dw, dh) > maxSide) {
      var cap = maxSide / Math.max(dw, dh);
      dw = Math.max(2, Math.round(dw * cap));
      dh = Math.max(2, Math.round(dh * cap));
    }
    return {
      width: Math.max(2, Math.round(dw / 2) * 2),
      height: Math.max(2, Math.round(dh / 2) * 2)
    };
  }

  /* ==========================================================
     2. VIDEO COMPRESSOR: 4 Preset Gaya HandBrake & Estimator
     ========================================================== */
  var COMPRESSOR_PRESETS = {
    recommended: {
      id: "recommended",
      name: "Rekomendasi (Kecil & Tajam - Gaya HandBrake)",
      badge: "Rekomendasi",
      desc: "CRF 22 dengan profil High x264, aq-mode=2, audio AAC 160 kbps, dan resolusi asli dipertahankan.",
      crf: 22,
      preset: "medium",
      maxHeight: 0, /* Pertahankan resolusi asli */
      audioKbps: 160,
      ratio: 0.46,
      ceilingKbps: 4400
    },
    light: {
      id: "light",
      name: "Kompresi Ringan (Kualitas Maksimal)",
      badge: "Hemat 25%-40%",
      desc: "CRF 19 dengan penurunan ukuran halus 25% sampai 40%, cocok untuk arsip master berkualitas tinggi.",
      crf: 19,
      preset: "slow",
      maxHeight: 0,
      audioKbps: 192,
      ratio: 0.68,
      ceilingKbps: 6800
    },
    extreme: {
      id: "extreme",
      name: "Kompresi Ekstrem (Hemat Kuota)",
      badge: "Hemat 70%+",
      desc: "CRF 28 dengan downscale otomatis ke 720p dan audio 96 kbps untuk kirim cepat lewat WhatsApp atau chat.",
      crf: 28,
      preset: "veryfast",
      maxHeight: 720,
      audioKbps: 96,
      ratio: 0.25,
      ceilingKbps: 1650
    },
    custom: {
      id: "custom",
      name: "Kustom (Atur Sendiri)",
      badge: "Manual",
      desc: "Atur sendiri nilai CRF (18 sampai 34), target resolusi, dan bitrate audio sesuai kebutuhan.",
      crf: 23,
      preset: "medium",
      maxHeight: 0,
      audioKbps: 128,
      ratio: 0.48,
      ceilingKbps: 5000
    }
  };

  function resolveTargetDimensions(origW, origH, maxHeight) {
    var w = Math.max(2, Math.round((origW || 1280) / 2) * 2);
    var h = Math.max(2, Math.round((origH || 720) / 2) * 2);
    if (!maxHeight || maxHeight <= 0) {
      return { width: w, height: h, scaled: false };
    }
    var shortSide = Math.min(w, h);
    if (shortSide <= maxHeight) {
      return { width: w, height: h, scaled: false };
    }
    var scale = maxHeight / shortSide;
    return {
      width: Math.max(2, Math.round((w * scale) / 2) * 2),
      height: Math.max(2, Math.round((h * scale) / 2) * 2),
      scaled: true
    };
  }

  function estimateCompressedVideo(meta, fileSize, presetId, customOpts) {
    var base = COMPRESSOR_PRESETS[presetId] || COMPRESSOR_PRESETS.recommended;
    var opts = customOpts || {};
    var crf = presetId === "custom" ? Math.min(34, Math.max(18, Number(opts.crf) || 23)) : base.crf;
    var maxHeight = presetId === "custom" ? (Number(opts.maxHeight) || 0) : base.maxHeight;
    var audioKbps = presetId === "custom" ? (Number(opts.audioKbps) || 128) : base.audioKbps;
    var keepAudio = opts.keepAudio !== false;
    var effAudioKbps = keepAudio ? audioKbps : 0;

    var origW = (meta && meta.width) || 1280;
    var origH = (meta && meta.height) || 720;
    var durationSec = Math.max(1, (meta && meta.duration) || 10);
    var dims = resolveTargetDimensions(origW, origH, maxHeight);
    var pixelFactor = Math.min(1, (dims.width * dims.height) / Math.max(1, origW * origH));

    /* Semakin tinggi CRF, semakin kecil ukuran (setiap +6 CRF sekitar separuh bitrate) */
    var crfRatio = Math.pow(0.895, crf - 18) * 0.82;
    var targetRatio = presetId === "custom"
      ? Math.max(0.14, Math.min(0.88, crfRatio * (0.45 + 0.55 * pixelFactor)))
      : Math.max(0.16, Math.min(0.85, base.ratio * (0.65 + 0.35 * pixelFactor)));

    var origTotalKbps = (Math.max(1024, fileSize) * 8) / durationSec / 1000;
    var origVideoKbps = Math.max(260, origTotalKbps - effAudioKbps);
    var ceiling = presetId === "custom" ? Math.round(5800 * Math.pow(0.92, crf - 18)) : base.ceilingKbps;
    var targetVideoKbps = Math.max(180, Math.min(ceiling, Math.round(origVideoKbps * targetRatio)));
    var totalKbps = targetVideoKbps + effAudioKbps;
    var minFloor = fileSize > 0 ? Math.min(8192, Math.max(256, Math.round(fileSize * 0.15))) : 8192;
    var estimatedBytes = Math.max(minFloor, Math.round((totalKbps * 1000 * durationSec) / 8));
    if (fileSize > 0 && estimatedBytes >= fileSize) {
      estimatedBytes = Math.max(minFloor, Math.round(fileSize * targetRatio));
    }
    var savingsPct = fileSize > 0 ? Math.max(1, Math.min(92, Math.round(((fileSize - estimatedBytes) / fileSize) * 100))) : 0;

    return {
      presetId: base.id,
      crf: crf,
      ffmpegPreset: base.preset,
      targetW: dims.width,
      targetH: dims.height,
      scaled: dims.scaled,
      audioKbps: effAudioKbps,
      targetVideoKbps: targetVideoKbps,
      bufSizeKbps: Math.round(targetVideoKbps * 1.6),
      estimatedBytes: estimatedBytes,
      savingsPct: savingsPct
    };
  }

  function buildHandbrakeFFmpegArgs(inputName, outputName, meta, fileSize, presetId, customOpts) {
    var est = estimateCompressedVideo(meta, fileSize, presetId, customOpts);
    var args = ["-i", inputName];
    if (est.scaled) {
      args.push("-vf", "scale=" + est.targetW + ":" + est.targetH + ":flags=lanczos");
    } else {
      args.push("-vf", "scale=trunc(iw/2)*2:trunc(ih/2)*2");
    }
    args.push(
      "-c:v", "libx264",
      "-profile:v", "high",
      "-preset", est.ffmpegPreset,
      "-crf", String(est.crf),
      "-maxrate", est.targetVideoKbps + "k",
      "-bufsize", est.bufSizeKbps + "k",
      "-pix_fmt", "yuv420p",
      "-x264-params", "aq-mode=2:aq-strength=1.05:deblock=-1,-1"
    );
    if (est.audioKbps > 0) {
      args.push("-c:a", "aac", "-b:a", est.audioKbps + "k");
    } else {
      args.push("-an");
    }
    args.push("-movflags", "+faststart", "-y", outputName);
    return args;
  }

  /* Hitung bitrate encoder video (bps) presisi dari target estimasi ukuran (byte) / durasi - bitrate audio */
  function computeCompressorTargetBitrate(opts) {
    var cfg = opts && typeof opts === "object" ? opts : {};
    var targetBytes = Math.max(1024, Number(cfg.estimatedBytes || cfg.targetBytes) || 0);
    var durationSec = Math.max(0.25, Number(cfg.durationSec) || 1);
    var keepAudio = cfg.keepAudio !== false;
    var audioKbps = keepAudio ? Math.max(0, Number(cfg.audioKbps) || 0) : 0;
    var includeAudioInMux = cfg.includeAudioInMux !== false;
    var audioBps = includeAudioInMux ? Math.round(audioKbps * 1000) : 0;

    var totalBps = (targetBytes * 8) / durationSec;
    var overheadRatio = typeof cfg.overheadRatio === "number" && cfg.overheadRatio > 0.8 && cfg.overheadRatio <= 1
      ? cfg.overheadRatio
      : 0.985;
    var rawVideoBps = Math.round(totalBps * overheadRatio) - audioBps;
    var videoBps = Math.max(200000, rawVideoBps);

    return {
      targetBytes: targetBytes,
      durationSec: durationSec,
      totalBps: Math.round(totalBps),
      audioBps: audioBps,
      videoBps: videoBps,
      videoKbps: Math.round(videoBps / 1000)
    };
  }

  /* Hitung bitrate encoder tinggi untuk Interpolation (min 12-18 Mbps atau >= 1.5x bitrate asli) */
  function computeInterpolationBitrate(opts) {
    var cfg = opts && typeof opts === "object" ? opts : {};
    var fileSize = Math.max(0, Number(cfg.fileSize) || 0);
    var durationSec = Math.max(0.25, Number(cfg.durationSec) || 1);
    var mult = Math.max(1, Number(cfg.multiplier) || 2);
    var targetFps = Math.max(24, Number(cfg.targetFps) || 60);

    var origBps = fileSize > 0 ? Math.round((fileSize * 8) / durationSec) : 0;

    var floorBps = 12000000;
    var boostFactor = 1.5;
    if (mult >= 8 || targetFps >= 180) {
      floorBps = 18000000;
      boostFactor = 2.0;
    } else if (mult >= 4 || targetFps >= 100) {
      floorBps = 15000000;
      boostFactor = 1.75;
    } else {
      floorBps = 12000000;
      boostFactor = 1.5;
    }

    var scaledOrigBps = origBps > 0 ? Math.round(origBps * boostFactor) : 0;
    var targetBps = Math.min(45000000, Math.max(floorBps, scaledOrigBps));

    return {
      origBps: origBps,
      floorBps: floorBps,
      boostFactor: boostFactor,
      targetBps: targetBps,
      targetKbps: Math.round(targetBps / 1000),
      targetMbps: Number((targetBps / 1000000).toFixed(2))
    };
  }

  /* ==========================================================
     3. INTERPOLATION: MP4 Timescale / Metadata Binary Patcher
     Mengubah mvhd / tkhd / mdhd timescale & duration di container
     MP4 agar durasi galeri memanjang sesuai pengali (2x/4x/8x)
     sambil mempertahankan struktur ISO BMFF yang valid.
     ========================================================== */
  function readU32(bytes, offset) {
    return (
      ((bytes[offset] << 24) |
      (bytes[offset + 1] << 16) |
      (bytes[offset + 2] << 8) |
      bytes[offset + 3]) >>> 0
    );
  }

  function writeU32(bytes, offset, value) {
    var v = Math.max(0, Math.min(0xffffffff, Math.round(value))) >>> 0;
    bytes[offset] = (v >>> 24) & 0xff;
    bytes[offset + 1] = (v >>> 16) & 0xff;
    bytes[offset + 2] = (v >>> 8) & 0xff;
    bytes[offset + 3] = v & 0xff;
  }

  function readBoxType(bytes, offset) {
    return String.fromCharCode(bytes[offset], bytes[offset + 1], bytes[offset + 2], bytes[offset + 3]);
  }

  function iterateBoxes(bytes, start, end, cb) {
    var pos = start;
    while (pos + 8 <= end) {
      var size = readU32(bytes, pos);
      var type = readBoxType(bytes, pos + 4);
      var headerSize = 8;
      if (size === 0) {
        size = end - pos;
      } else if (size === 1 && pos + 16 <= end) {
        var hi = readU32(bytes, pos + 8);
        var lo = readU32(bytes, pos + 12);
        size = hi * 4294967296 + lo;
        headerSize = 16;
      }
      if (size < headerSize || pos + size > end) break;
      cb({ type: type, start: pos, dataStart: pos + headerSize, end: pos + size, size: size });
      pos += size;
    }
  }

  function patchMp4Timescale(inputBytes, multiplier) {
    var mult = Math.max(1, Math.min(8, Math.round(Number(multiplier) || 2)));
    var bytes = new Uint8Array(inputBytes);
    var mvhdPatched = false;
    var mdhdPatched = false;
    var tkhdPatched = false;
    var videoTrackFound = false;
    var origDurationSec = 0;
    var patchedDurationSec = 0;

    iterateBoxes(bytes, 0, bytes.length, function (topBox) {
      if (topBox.type !== "moov") return;

      iterateBoxes(bytes, topBox.dataStart, topBox.end, function (moovChild) {
        if (moovChild.type === "mvhd" && moovChild.dataStart + 20 <= moovChild.end) {
          var ver = bytes[moovChild.dataStart];
          if (ver === 0 && moovChild.dataStart + 20 <= moovChild.end) {
            var ts = readU32(bytes, moovChild.dataStart + 12);
            var dur = readU32(bytes, moovChild.dataStart + 16);
            if (ts > 0 && dur > 0) {
              origDurationSec = dur / ts;
              var newDur = Math.min(0xfffffffe, Math.round(dur * mult));
              writeU32(bytes, moovChild.dataStart + 16, newDur);
              patchedDurationSec = newDur / ts;
              mvhdPatched = true;
            }
          } else if (ver === 1 && moovChild.dataStart + 32 <= moovChild.end) {
            var ts1 = readU32(bytes, moovChild.dataStart + 20);
            var durLo = readU32(bytes, moovChild.dataStart + 28);
            if (ts1 > 0 && durLo > 0) {
              origDurationSec = durLo / ts1;
              var newDurLo = Math.min(0xfffffffe, Math.round(durLo * mult));
              writeU32(bytes, moovChild.dataStart + 28, newDurLo);
              patchedDurationSec = newDurLo / ts1;
              mvhdPatched = true;
            }
          }
        }

        if (moovChild.type === "trak") {
          var isVideo = false;
          var tkhdBox = null;
          var mdhdBox = null;

          iterateBoxes(bytes, moovChild.dataStart, moovChild.end, function (trakChild) {
            if (trakChild.type === "tkhd") tkhdBox = trakChild;
            if (trakChild.type === "mdia") {
              iterateBoxes(bytes, trakChild.dataStart, trakChild.end, function (mdiaChild) {
                if (mdiaChild.type === "mdhd") mdhdBox = mdiaChild;
                if (mdiaChild.type === "hdlr" && mdiaChild.dataStart + 12 <= mdiaChild.end) {
                  var hType = readBoxType(bytes, mdiaChild.dataStart + 8);
                  if (hType === "vide") isVideo = true;
                }
              });
            }
          });

          if (isVideo) {
            videoTrackFound = true;
            if (tkhdBox && tkhdBox.dataStart + 24 <= tkhdBox.end) {
              var tVer = bytes[tkhdBox.dataStart];
              if (tVer === 0) {
                var tDur = readU32(bytes, tkhdBox.dataStart + 20);
                if (tDur > 0) {
                  writeU32(bytes, tkhdBox.dataStart + 20, Math.min(0xfffffffe, Math.round(tDur * mult)));
                  tkhdPatched = true;
                }
              }
            }
            if (mdhdBox && mdhdBox.dataStart + 20 <= mdhdBox.end) {
              var mVer = bytes[mdhdBox.dataStart];
              if (mVer === 0) {
                var mTs = readU32(bytes, mdhdBox.dataStart + 12);
                if (mTs >= mult) {
                  var newTs = Math.max(1, Math.round(mTs / mult));
                  writeU32(bytes, mdhdBox.dataStart + 12, newTs);
                  mdhdPatched = true;
                }
              }
            }
          }
        }
      });
    });

    return {
      bytes: bytes,
      patched: mvhdPatched || mdhdPatched || tkhdPatched,
      mvhdPatched: mvhdPatched,
      mdhdPatched: mdhdPatched,
      tkhdPatched: tkhdPatched,
      videoTrackFound: videoTrackFound,
      originalDurationSec: origDurationSec,
      patchedDurationSec: patchedDurationSec || (origDurationSec * mult)
    };
  }

  /* ==========================================================
     4. REMOVE BG: 3 Profil Model AI (MediaPipe, RVM, MODNet),
        Segmentasi Latar Adaptif, Alpha Matting & Zoom/Pan Math
     ========================================================== */
  var REMBG_MODELS = {
    selfie_segmenter: {
      id: "selfie_segmenter",
      label: "MediaPipe",
      tag: "Cepat & Ringan",
      tagline: "Cepat & Ringan",
      desc: "Model AI MediaPipe Selfie Segmenter (ONNX 256x256) yang cepat untuk potret, foto profil, dan objek harian.",
      file: "selfie_segmenter.onnx",
      onnxType: "selfie",
      w: 256,
      h: 256,
      sensitivity: 32,
      feather: 14,
      edgePasses: 1,
      defringe: 0.25,
      centerProtect: 0.14
    },
    rvm_mobilenetv3: {
      id: "rvm_mobilenetv3",
      label: "RVM",
      tag: "Video & Rambut Halus",
      tagline: "Video & Rambut Halus",
      desc: "Model AI Robust Video Matting MobileNetV3 (ONNX 512x512) dengan temporal state untuk detail rambut dan video.",
      file: "rvm_mobilenetv3_fp32.onnx",
      onnxType: "rvm",
      w: 512,
      h: 512,
      sensitivity: 36,
      feather: 20,
      edgePasses: 2,
      defringe: 0.42,
      centerProtect: 0.18
    },
    modnet: {
      id: "modnet",
      label: "MODNet",
      tag: "Presisi Tinggi",
      tagline: "Presisi Tinggi",
      desc: "Model AI MODNet (ONNX 512x512) untuk pemisahan subjek dan latar belakang potret berpresisi tinggi.",
      file: "modnet.onnx",
      onnxType: "modnet",
      w: 512,
      h: 512,
      sensitivity: 39,
      feather: 24,
      edgePasses: 3,
      defringe: 0.55,
      centerProtect: 0.22
    }
  };

  var AI_MODELS_GITHUB_BASE = "https://raw.githubusercontent.com/gueawan/ai-models/main/";

  var RIFE_MODEL_META = {
    id: "rife47",
    label: "AI RIFE 4.7",
    file: "rife47_ensemble_True_scale_1_sim.onnx",
    url: AI_MODELS_GITHUB_BASE + "rife47_ensemble_True_scale_1_sim.onnx",
    localFallback: "../assets/models/rife47_ensemble_True_scale_1_sim.onnx",
    padMultiple: 64,
    maxInferSideCpu: 512,
    maxInferSideGpu: 768
  };

  var UPSCALER_AI_MODELS = {
    span4x: {
      id: "span4x",
      label: "Cepat - SPAN 4x (Default)",
      shortLabel: "SPAN 4x",
      workerModelType: "span",
      workerModel: "span4x_128",
      tileSize: 128,
      minLap: 8,
      factor: 4,
      supportsVideo: true,
      url: AI_MODELS_GITHUB_BASE + "span4x_128/model.json",
      localFallback: "../assets/models/span4x_128/model.json"
    },
    esrgan_medium_4x: {
      id: "esrgan_medium_4x",
      label: "Detail Tinggi - ESRGAN Medium 4x (Khusus Foto)",
      shortLabel: "ESRGAN Medium 4x",
      workerModelType: "esrgan",
      workerModel: "esrgan_medium_4x",
      tileSize: 64,
      minLap: 8,
      factor: 4,
      supportsVideo: false,
      url: AI_MODELS_GITHUB_BASE + "esrgan_medium_4x/model.json",
      localFallback: "../assets/models/esrgan_medium_4x/model.json"
    }
  };

  function resolveUpscalerAiModel(modelId, isVideo) {
    var requested = String(modelId || "span4x").toLowerCase();
    var wantEsrgan = requested === "esrgan_medium_4x" || requested === "esrgan";
    if (isVideo) {
      return {
        id: UPSCALER_AI_MODELS.span4x.id,
        label: UPSCALER_AI_MODELS.span4x.label,
        shortLabel: UPSCALER_AI_MODELS.span4x.shortLabel,
        workerModelType: UPSCALER_AI_MODELS.span4x.workerModelType,
        workerModel: UPSCALER_AI_MODELS.span4x.workerModel,
        tileSize: UPSCALER_AI_MODELS.span4x.tileSize,
        minLap: UPSCALER_AI_MODELS.span4x.minLap,
        factor: UPSCALER_AI_MODELS.span4x.factor,
        supportsVideo: true,
        url: UPSCALER_AI_MODELS.span4x.url,
        localFallback: UPSCALER_AI_MODELS.span4x.localFallback,
        forcedForVideo: wantEsrgan
      };
    }
    var base = wantEsrgan ? UPSCALER_AI_MODELS.esrgan_medium_4x : UPSCALER_AI_MODELS.span4x;
    return {
      id: base.id,
      label: base.label,
      shortLabel: base.shortLabel,
      workerModelType: base.workerModelType,
      workerModel: base.workerModel,
      tileSize: base.tileSize,
      minLap: base.minLap,
      factor: base.factor,
      supportsVideo: base.supportsVideo,
      url: base.url,
      localFallback: base.localFallback,
      forcedForVideo: false
    };
  }

  function getRembgModelUrls(fileName) {
    var clean = String(fileName || "").replace(/^\/+/, "");
    return [
      AI_MODELS_GITHUB_BASE + clean,
      "../assets/models/" + clean
    ];
  }

  function getUpscalerModelUrls(modelIdOrTileSize, tileSize) {
    if (typeof modelIdOrTileSize === "string") {
      var id = modelIdOrTileSize.toLowerCase().trim();
      if (id === "esrgan_medium_4x" || id === "esrgan") {
        return [
          AI_MODELS_GITHUB_BASE + "esrgan_medium_4x/model.json",
          "../assets/models/esrgan_medium_4x/model.json"
        ];
      }
      var szStr = Math.max(64, Math.round(Number(tileSize) || 128));
      var relStr = "span4x_" + szStr + "/model.json";
      return [
        AI_MODELS_GITHUB_BASE + relStr,
        "../assets/models/" + relStr
      ];
    }
    var sz = Math.max(64, Math.round(Number(modelIdOrTileSize) || 128));
    var rel = "span4x_" + sz + "/model.json";
    return [
      AI_MODELS_GITHUB_BASE + rel,
      "../assets/models/" + rel
    ];
  }

  function getRifeModelUrls(fileName) {
    var clean = String(fileName || RIFE_MODEL_META.file).replace(/^\/+/, "");
    return [
      AI_MODELS_GITHUB_BASE + clean,
      "../assets/models/" + clean
    ];
  }

  function computeRifeDimensions(srcW, srcH, maxSide, padMultiple) {
    var w = Math.max(16, Math.round(Number(srcW) || 640));
    var h = Math.max(16, Math.round(Number(srcH) || 360));
    var limit = Math.max(64, Math.round(Number(maxSide) || 512));
    var mult = Math.max(8, Math.round(Number(padMultiple) || 64));
    var inferW = w;
    var inferH = h;
    if (Math.max(w, h) > limit) {
      var s = limit / Math.max(w, h);
      inferW = Math.max(16, Math.round((w * s) / 2) * 2);
      inferH = Math.max(16, Math.round((h * s) / 2) * 2);
    } else {
      inferW = Math.max(16, Math.round(w / 2) * 2);
      inferH = Math.max(16, Math.round(h / 2) * 2);
    }
    var padW = Math.ceil(inferW / mult) * mult;
    var padH = Math.ceil(inferH / mult) * mult;
    return {
      inferW: inferW,
      inferH: inferH,
      padW: padW,
      padH: padH
    };
  }

  var _f32ViewBuf = new ArrayBuffer(4);
  var _f32View = new Float32Array(_f32ViewBuf);
  var _u32View = new Uint32Array(_f32ViewBuf);

  function float32ToFloat16Bits(val) {
    _f32View[0] = Number(val) || 0;
    var x = _u32View[0];
    var sign = (x >>> 16) & 0x8000;
    var mantissa = x & 0x007fffff;
    var exp = (x >>> 23) & 0xff;
    if (exp === 0xff) {
      return sign | 0x7c00 | (mantissa ? 0x0200 : 0);
    }
    var halfExp = exp - 127 + 15;
    if (halfExp >= 0x1f) return sign | 0x7c00;
    if (halfExp <= 0) {
      if (halfExp < -10) return sign;
      var m = (mantissa | 0x00800000) >>> (1 - halfExp);
      return sign | ((m + 0x00001000) >>> 13);
    }
    return sign | (halfExp << 10) | ((mantissa + 0x00001000) >>> 13);
  }

  function float16BitsToFloat32(bits) {
    var h = bits & 0xffff;
    var sign = (h & 0x8000) >>> 15;
    var exp = (h & 0x7c00) >>> 10;
    var frac = h & 0x03ff;
    if (exp === 0) {
      if (frac === 0) return sign ? -0 : 0;
      return (sign ? -1 : 1) * Math.pow(2, -14) * (frac / 1024);
    }
    if (exp === 0x1f) {
      return frac === 0 ? (sign ? -Infinity : Infinity) : NaN;
    }
    return (sign ? -1 : 1) * Math.pow(2, exp - 15) * (1 + frac / 1024);
  }

  function packRgbNchwPadded(rgba, width, height, padW, padH) {
    var plane = padW * padH;
    var out = new Float32Array(3 * plane);
    var inv255 = 1 / 255;
    for (var y = 0; y < padH; y++) {
      var sy = y < height ? y : height - 1;
      var rowSrc = sy * width * 4;
      var rowDst = y * padW;
      for (var x = 0; x < padW; x++) {
        var sx = x < width ? x : width - 1;
        var p = rowSrc + sx * 4;
        var idx = rowDst + x;
        out[idx] = rgba[p] * inv255;
        out[plane + idx] = rgba[p + 1] * inv255;
        out[2 * plane + idx] = rgba[p + 2] * inv255;
      }
    }
    return out;
  }

  function packRifeInputChannels(rgbaA, rgbaB, width, height, padW, padH, timestep, channelCount) {
    var channels = Math.max(6, Math.round(Number(channelCount) || 7));
    var plane = padW * padH;
    var out = new Float32Array(channels * plane);
    var inv255 = 1 / 255;
    var tVal = Math.max(0, Math.min(1, Number(timestep)));
    if (!isFinite(tVal)) tVal = 0.5;

    for (var y = 0; y < padH; y++) {
      var sy = y < height ? y : height - 1;
      var rowSrc = sy * width * 4;
      var rowDst = y * padW;
      for (var x = 0; x < padW; x++) {
        var sx = x < width ? x : width - 1;
        var p = rowSrc + sx * 4;
        var idx = rowDst + x;
        out[idx] = rgbaA[p] * inv255;
        out[plane + idx] = rgbaA[p + 1] * inv255;
        out[2 * plane + idx] = rgbaA[p + 2] * inv255;
        out[3 * plane + idx] = rgbaB[p] * inv255;
        out[4 * plane + idx] = rgbaB[p + 1] * inv255;
        out[5 * plane + idx] = rgbaB[p + 2] * inv255;
      }
    }
    if (channels >= 7) {
      out.fill(tVal, 6 * plane, 7 * plane);
    }
    if (channels >= 8) {
      out.fill(1.0, 7 * plane, 8 * plane);
    }
    return out;
  }

  function unpackRifeOutputToRgba(outputData, dims, targetW, targetH, isFloat16) {
    var d = Array.isArray(dims) ? dims : [1, 3, targetH, targetW];
    var isNhwc = d.length === 4 && d[3] === 3 && d[1] !== 3;
    var outH = isNhwc ? (d[1] || targetH) : (d[2] || targetH);
    var outW = isNhwc ? (d[2] || targetW) : (d[3] || targetW);
    var plane = outW * outH;
    var rgba = new Uint8ClampedArray(targetW * targetH * 4);
    var readVal = isFloat16
      ? function (i) { return float16BitsToFloat32(outputData[i]); }
      : function (i) { return outputData[i]; };

    for (var y = 0; y < targetH; y++) {
      var sy = Math.min(outH - 1, y);
      for (var x = 0; x < targetW; x++) {
        var sx = Math.min(outW - 1, x);
        var r, g, b;
        if (isNhwc) {
          var base = (sy * outW + sx) * 3;
          r = readVal(base);
          g = readVal(base + 1);
          b = readVal(base + 2);
        } else {
          var idx = sy * outW + sx;
          r = readVal(idx);
          g = readVal(plane + idx);
          b = readVal(2 * plane + idx);
        }
        var dp = (y * targetW + x) * 4;
        rgba[dp] = Math.max(0, Math.min(255, Math.round(r * 255)));
        rgba[dp + 1] = Math.max(0, Math.min(255, Math.round(g * 255)));
        rgba[dp + 2] = Math.max(0, Math.min(255, Math.round(b * 255)));
        rgba[dp + 3] = 255;
      }
    }
    return rgba;
  }

  function smoothstepAlpha(raw) {
    var v = Number(raw);
    if (!isFinite(v) || v <= 0.15) return 0;
    if (v >= 0.70) return 1;
    var t = (v - 0.15) / 0.55;
    return t * t * (3 - 2 * t);
  }

  function clampZoomPan(zoom, panX, panY, stageW, stageH, minZoom, maxZoom) {
    var lo = typeof minZoom === "number" && isFinite(minZoom) ? minZoom : 1;
    var hi = typeof maxZoom === "number" && isFinite(maxZoom) ? maxZoom : 5;
    var z = Number(zoom);
    if (!isFinite(z)) z = lo;
    z = Math.max(lo, Math.min(hi, Math.round(z * 100) / 100));
    if (z <= lo + 0.001) {
      return { zoom: lo, panX: 0, panY: 0 };
    }
    var w = Math.max(0, Number(stageW) || 0);
    var h = Math.max(0, Number(stageH) || 0);
    var maxX = (w * (z - 1)) / 2;
    var maxY = (h * (z - 1)) / 2;
    var x = Number(panX);
    var y = Number(panY);
    if (!isFinite(x)) x = 0;
    if (!isFinite(y)) y = 0;
    return {
      zoom: z,
      panX: Math.max(-maxX, Math.min(maxX, x)),
      panY: Math.max(-maxY, Math.min(maxY, y))
    };
  }

  function parseHexColor(hex) {
    var clean = String(hex || "#00FF00").replace("#", "").trim();
    if (clean.length === 3) {
      clean = clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2];
    }
    var n = parseInt(clean, 16);
    if (isNaN(n)) return [0, 255, 0];
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function segmentForegroundRgba(srcRgba, width, height, opts) {
    opts = opts || {};
    var modelProfile = (opts.modelId && REMBG_MODELS[opts.modelId]) ? REMBG_MODELS[opts.modelId] : REMBG_MODELS.selfie_segmenter;
    var sensitivity = typeof opts.sensitivity === "number" ? opts.sensitivity : modelProfile.sensitivity; /* 10..80 */
    var feather = typeof opts.feather === "number" ? opts.feather : modelProfile.feather; /* 0..40 */
    var bgMode = opts.bgMode || "transparent";
    var customHex = opts.customColor || "#22C55E";
    var total = width * height;
    var out = new Uint8ClampedArray(srcRgba.length);

    /* 1. Ambil sampel warna latar dari 4 tepi gambar lalu bentuk palet latar utama */
    var samples = [];
    var stepX = Math.max(1, Math.floor(width / 28));
    var stepY = Math.max(1, Math.floor(height / 28));
    function pushSample(x, y) {
      var idx = (y * width + x) * 4;
      if (srcRgba[idx + 3] < 20) return;
      samples.push([srcRgba[idx], srcRgba[idx + 1], srcRgba[idx + 2]]);
    }
    for (var sx = 0; sx < width; sx += stepX) {
      pushSample(sx, 0);
      pushSample(sx, Math.max(0, height - 1));
    }
    for (var sy = 0; sy < height; sy += stepY) {
      pushSample(0, sy);
      pushSample(Math.max(0, width - 1), sy);
    }

    /* Kelompokkan menjadi hingga 5 warna latar dominan (quantized clustering ringan) */
    var clusters = [];
    for (var s = 0; s < samples.length; s++) {
      var pt = samples[s];
      var merged = false;
      for (var c = 0; c < clusters.length; c++) {
        var cl = clusters[c];
        var dr = pt[0] - cl.r;
        var dg = pt[1] - cl.g;
        var db = pt[2] - cl.b;
        if (dr * dr + dg * dg + db * db < 900) {
          cl.count++;
          cl.r += (pt[0] - cl.r) / cl.count;
          cl.g += (pt[1] - cl.g) / cl.count;
          cl.b += (pt[2] - cl.b) / cl.count;
          merged = true;
          break;
        }
      }
      if (!merged && clusters.length < 7) {
        clusters.push({ r: pt[0], g: pt[1], b: pt[2], count: 1 });
      }
    }
    clusters.sort(function (a, b) { return b.count - a.count; });
    var bgPalette = clusters.slice(0, 5);
    if (!bgPalette.length) bgPalette = [{ r: 255, g: 255, b: 255, count: 1 }];

    function minBgDist(r, g, b) {
      var best = 999999;
      for (var i = 0; i < bgPalette.length; i++) {
        var cl = bgPalette[i];
        var dr = r - cl.r;
        var dg = g - cl.g;
        var db = b - cl.b;
        var d = Math.sqrt(0.30 * dr * dr + 0.59 * dg * dg + 0.11 * db * db);
        if (d < best) best = d;
      }
      return best;
    }

    /* 2. Flood-fill (BFS) dari pinggir gambar untuk menandai piksel latar terhubung */
    var bgMask = new Uint8Array(total);
    var distMap = new Float32Array(total);
    var queue = new Int32Array(total);
    var qHead = 0;
    var qTail = 0;
    var softLimit = sensitivity + Math.max(8, feather * 1.4);

    for (var i = 0; i < total; i++) {
      var pi = i * 4;
      distMap[i] = minBgDist(srcRgba[pi], srcRgba[pi + 1], srcRgba[pi + 2]);
    }

    function trySeed(x, y) {
      var idx = y * width + x;
      if (bgMask[idx]) return;
      if (distMap[idx] <= softLimit || srcRgba[idx * 4 + 3] < 20) {
        bgMask[idx] = 1;
        queue[qTail++] = idx;
      }
    }

    for (var bx = 0; bx < width; bx++) {
      trySeed(bx, 0);
      trySeed(bx, height - 1);
    }
    for (var by = 0; by < height; by++) {
      trySeed(0, by);
      trySeed(width - 1, by);
    }

    while (qHead < qTail) {
      var cur = queue[qHead++];
      var cx = cur % width;
      var cy = (cur - cx) / width;
      var ni;
      if (cx > 0) {
        ni = cur - 1;
        if (!bgMask[ni] && (distMap[ni] <= softLimit || srcRgba[ni * 4 + 3] < 20)) {
          bgMask[ni] = 1;
          queue[qTail++] = ni;
        }
      }
      if (cx < width - 1) {
        ni = cur + 1;
        if (!bgMask[ni] && (distMap[ni] <= softLimit || srcRgba[ni * 4 + 3] < 20)) {
          bgMask[ni] = 1;
          queue[qTail++] = ni;
        }
      }
      if (cy > 0) {
        ni = cur - width;
        if (!bgMask[ni] && (distMap[ni] <= softLimit || srcRgba[ni * 4 + 3] < 20)) {
          bgMask[ni] = 1;
          queue[qTail++] = ni;
        }
      }
      if (cy < height - 1) {
        ni = cur + width;
        if (!bgMask[ni] && (distMap[ni] <= softLimit || srcRgba[ni * 4 + 3] < 20)) {
          bgMask[ni] = 1;
          queue[qTail++] = ni;
        }
      }
    }

    /* 3. Hitung alpha halus (edge-aware feathering) */
    var alphaArr = new Float32Array(total);
    var lowT = Math.max(4, sensitivity * 0.72);
    var highT = Math.max(lowT + 4, sensitivity + Math.max(6, feather * 1.15));

    for (var j = 0; j < total; j++) {
      var origA = srcRgba[j * 4 + 3] / 255;
      if (!bgMask[j]) {
        alphaArr[j] = origA;
      } else {
        var d = distMap[j];
        if (d <= lowT) {
          alphaArr[j] = 0;
        } else if (d >= highT) {
          alphaArr[j] = origA;
        } else {
          var t = (d - lowT) / (highT - lowT);
          alphaArr[j] = origA * (t * t * (3 - 2 * t));
        }
      }
    }

    /* 3b. Penghalusan tepi khusus model (RVM / MODNet) hanya pada piksel transisi */
    var passes = opts.modelId ? (modelProfile.edgePasses || 0) : 0;
    if (passes > 0 && width >= 4 && height >= 4) {
      var tmpAlpha = new Float32Array(total);
      for (var pass = 0; pass < passes; pass++) {
        tmpAlpha.set(alphaArr);
        for (var y = 1; y < height - 1; y++) {
          var rowOff = y * width;
          for (var x = 1; x < width - 1; x++) {
            var idx2 = rowOff + x;
            var aCenter = alphaArr[idx2];
            var aL = alphaArr[idx2 - 1];
            var aR = alphaArr[idx2 + 1];
            var aU = alphaArr[idx2 - width];
            var aD = alphaArr[idx2 + width];
            var diff = Math.abs(aCenter - aL) + Math.abs(aCenter - aR) + Math.abs(aCenter - aU) + Math.abs(aCenter - aD);
            if (diff > 0.15) {
              tmpAlpha[idx2] = aCenter * 0.48 + (aL + aR + aU + aD) * 0.13;
            }
          }
        }
        alphaArr.set(tmpAlpha);
      }
    }

    /* 4. Komposisi latar sesuai pilihan pengguna + reduksi halo warna latar di tepi */
    var bgRgb = null;
    if (bgMode === "white") bgRgb = [255, 255, 255];
    else if (bgMode === "black") bgRgb = [16, 16, 20];
    else if (bgMode === "green") bgRgb = [0, 214, 79];
    else if (bgMode === "custom") bgRgb = parseHexColor(customHex);

    var primaryBg = bgPalette[0];
    var defringeAmt = opts.modelId ? (modelProfile.defringe || 0) : 0;
    var transparentCount = 0;

    for (var k = 0; k < total; k++) {
      var p = k * 4;
      var a = alphaArr[k];
      if (a < 0.05) transparentCount++;
      var r = srcRgba[p];
      var g = srcRgba[p + 1];
      var b = srcRgba[p + 2];

      /* De-fringe halus untuk piksel tepi semi-transparan agar rambut/objek tidak berhalo */
      if (defringeAmt > 0 && a > 0.06 && a < 0.88) {
        var spill = (1 - a) * defringeAmt * 0.35;
        r = Math.max(0, Math.min(255, Math.round(r + (r - primaryBg.r) * spill)));
        g = Math.max(0, Math.min(255, Math.round(g + (g - primaryBg.g) * spill)));
        b = Math.max(0, Math.min(255, Math.round(b + (b - primaryBg.b) * spill)));
      }

      if (!bgRgb) {
        out[p] = r;
        out[p + 1] = g;
        out[p + 2] = b;
        out[p + 3] = Math.round(a * 255);
      } else {
        out[p] = Math.round(r * a + bgRgb[0] * (1 - a));
        out[p + 1] = Math.round(g * a + bgRgb[1] * (1 - a));
        out[p + 2] = Math.round(b * a + bgRgb[2] * (1 - a));
        out[p + 3] = 255;
      }
    }

    return {
      rgba: out,
      alpha: alphaArr,
      modelId: modelProfile.id,
      removedRatio: total > 0 ? transparentCount / total : 0,
      bgClusters: bgPalette.length
    };
  }

  /* ==========================================================
     5. MP4 TO MP3: Encoder WAV PCM 16-bit Murni (Fallback Audio)
     Menghasilkan file WAV 100% valid dari AudioBuffer jika biner
     ffmpeg-core.wasm belum tersedia di server.
     ========================================================== */
  function encodePcmWav(channels, sampleRate) {
    var numCh = Math.max(1, Math.min(2, channels.length));
    var numFrames = channels[0] ? channels[0].length : 0;
    var bytesPerSample = 2;
    var blockAlign = numCh * bytesPerSample;
    var dataSize = numFrames * blockAlign;
    var buffer = new ArrayBuffer(44 + dataSize);
    var view = new DataView(buffer);

    function writeStr(off, s) {
      for (var i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i));
    }

    writeStr(0, "RIFF");
    view.setUint32(4, 36 + dataSize, true);
    writeStr(8, "WAVE");
    writeStr(12, "fmt ");
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true); /* PCM */
    view.setUint16(22, numCh, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * blockAlign, true);
    view.setUint16(32, blockAlign, true);
    view.setUint16(34, 16, true);
    writeStr(36, "data");
    view.setUint32(40, dataSize, true);

    var offset = 44;
    for (var i = 0; i < numFrames; i++) {
      for (var ch = 0; ch < numCh; ch++) {
        var sample = channels[ch][i] || 0;
        if (sample > 1) sample = 1;
        else if (sample < -1) sample = -1;
        view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
        offset += 2;
      }
    }
    return new Uint8Array(buffer);
  }

  function formatBytes(bytes) {
    if (!bytes || bytes <= 0) return "0 B";
    var k = 1024;
    var units = ["B", "KB", "MB", "GB"];
    var idx = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(k)));
    return (bytes / Math.pow(k, idx)).toFixed(idx === 0 ? 0 : 2) + " " + units[idx];
  }

  function formatDuration(sec) {
    if (!sec || !isFinite(sec) || sec < 0) return "00:00";
    var total = Math.floor(sec);
    var m = Math.floor(total / 60);
    var s = total % 60;
    return (m < 10 ? "0" : "") + m + ":" + (s < 10 ? "0" : "") + s;
  }

  /* ==========================================================
     6. SEQUENCE TO VID: Parser ZIP Murni & Argumen FFmpeg
     Mendukung entri Store (0) dan Deflate (8) tanpa CDN eksternal.
     ========================================================== */
  var SEQUENCE_IMAGE_EXTS = [".png", ".jpg", ".jpeg", ".webp", ".bmp"];

  function isSequenceImagePath(relPath) {
    var raw = String(relPath || "").replace(/\\/g, "/");
    if (!raw || raw.charAt(raw.length - 1) === "/") return false;
    var lower = raw.toLowerCase();
    if (lower.indexOf("__macosx/") === 0) return false;
    var parts = lower.split("/");
    for (var i = 0; i < parts.length; i++) {
      if (parts[i] && parts[i].charAt(0) === ".") return false;
    }
    for (var e = 0; e < SEQUENCE_IMAGE_EXTS.length; e++) {
      var ext = SEQUENCE_IMAGE_EXTS[e];
      if (lower.length >= ext.length && lower.slice(-ext.length) === ext) {
        return true;
      }
    }
    return false;
  }

  function naturalSortNames(list) {
    var copy = Array.isArray(list) ? list.slice() : [];
    copy.sort(function (a, b) {
      var na = typeof a === "string" ? a : String((a && a.name) || "");
      var nb = typeof b === "string" ? b : String((b && b.name) || "");
      return na.localeCompare(nb, undefined, { numeric: true, sensitivity: "base" });
    });
    return copy;
  }

  function parseZipEntries(input) {
    var bytes = input instanceof Uint8Array ? input : new Uint8Array(input || 0);
    var dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    var len = bytes.byteLength;
    if (len < 22) throw new Error("Berkas ZIP terlalu kecil atau rusak.");

    var eocdOffset = -1;
    var minSearch = Math.max(0, len - 65557);
    for (var i = len - 22; i >= minSearch; i--) {
      if (dv.getUint32(i, true) === 0x06054b50) {
        eocdOffset = i;
        break;
      }
    }
    if (eocdOffset === -1) {
      throw new Error("Tanda tangan arsip ZIP (EOCD) tidak ditemukan.");
    }

    var totalEntries = dv.getUint16(eocdOffset + 10, true);
    var cdOffset = dv.getUint32(eocdOffset + 16, true);
    var decoder = typeof TextDecoder !== "undefined" ? new TextDecoder("utf-8") : null;
    var entries = [];
    var pos = cdOffset;

    for (var idx = 0; idx < totalEntries && pos + 46 <= len; idx++) {
      if (dv.getUint32(pos, true) !== 0x02014b50) break;
      var method = dv.getUint16(pos + 10, true);
      var compSize = dv.getUint32(pos + 20, true);
      var uncompSize = dv.getUint32(pos + 24, true);
      var nameLen = dv.getUint16(pos + 28, true);
      var extraLen = dv.getUint16(pos + 30, true);
      var commentLen = dv.getUint16(pos + 32, true);
      var localHeaderOffset = dv.getUint32(pos + 42, true);

      var nameBytes = bytes.subarray(pos + 46, pos + 46 + nameLen);
      var name = decoder
        ? decoder.decode(nameBytes)
        : String.fromCharCode.apply(null, Array.prototype.slice.call(nameBytes));

      var isDir = name.charAt(name.length - 1) === "/";
      var dataStart = 0;
      var dataEnd = 0;
      if (!isDir && localHeaderOffset + 30 <= len && dv.getUint32(localHeaderOffset, true) === 0x04034b50) {
        var lhNameLen = dv.getUint16(localHeaderOffset + 26, true);
        var lhExtraLen = dv.getUint16(localHeaderOffset + 28, true);
        dataStart = localHeaderOffset + 30 + lhNameLen + lhExtraLen;
        dataEnd = Math.min(len, dataStart + compSize);
      }

      entries.push({
        name: name,
        dir: isDir,
        compressionMethod: method,
        compressedSize: compSize,
        uncompressedSize: uncompSize,
        dataStart: dataStart,
        dataEnd: dataEnd,
        compressedBytes: (!isDir && dataEnd >= dataStart) ? bytes.subarray(dataStart, dataEnd) : new Uint8Array(0)
      });

      pos += 46 + nameLen + extraLen + commentLen;
    }

    return entries;
  }

  async function decompressZipEntry(entry) {
    if (!entry || entry.dir) return new Uint8Array(0);
    if (entry.compressionMethod === 0) {
      return new Uint8Array(entry.compressedBytes);
    }
    if (entry.compressionMethod === 8) {
      if (typeof DecompressionStream === "undefined") {
        throw new Error("Browser ini belum mendukung dekompresi deflate-raw untuk arsip ZIP.");
      }
      var ds = new DecompressionStream("deflate-raw");
      var writer = ds.writable.getWriter();
      writer.write(entry.compressedBytes);
      writer.close();
      var res = new Response(ds.readable);
      var buf = await res.arrayBuffer();
      return new Uint8Array(buf);
    }
    throw new Error("Metode kompresi ZIP (" + entry.compressionMethod + ") belum didukung. Gunakan ZIP standar (Store/Deflate).");
  }

  function buildSequenceFFmpegArgs(opts) {
    var cfg = opts && typeof opts === "object" ? opts : {};
    var fps = Math.max(1, Math.min(240, parseInt(cfg.fps, 10) || 30));
    var bitrate = Math.max(1, Math.min(50, parseInt(cfg.bitrate, 10) || 12));
    var ext = String(cfg.ext || "png").toLowerCase().replace(/^\./, "");
    if (ext === "jpeg") ext = "jpg";
    var threads = String(Math.max(1, Math.min(4, parseInt(cfg.threads, 10) || 2)));
    var outputName = cfg.outputName || "output.mp4";

    var args = ["-y", "-framerate", String(fps), "-i", "frame_%06d." + ext];
    if (cfg.audioFileName) {
      args.push("-i", String(cfg.audioFileName), "-c:a", "aac", "-b:a", "192k", "-shortest");
    }
    args.push(
      "-threads", threads,
      "-vf", "scale=trunc(iw/2)*2:trunc(ih/2)*2",
      "-c:v", "libx264",
      "-b:v", bitrate + "M",
      "-pix_fmt", "yuv420p",
      "-movflags", "+faststart",
      outputName
    );
    return args;
  }

  /* ==========================================================
     7. HELPER ENCODING VIDEO BEBAS B-FRAME & TIMING SERAGAM
     Memilih profil H.264 Baseline/Constrained sesuai resolusi
     dan menghitung timestamp mikrodetik bulat serta keyframe 1 detik.
     ========================================================== */
  function selectBaselineH264Codecs(width, height, fps) {
    var w = Math.max(2, Math.round((Number(width) || 640) / 2) * 2);
    var h = Math.max(2, Math.round((Number(height) || 360) / 2) * 2);
    var rate = Math.max(1, Math.min(240, Math.round(Number(fps) || 30)));
    var mbFrame = Math.ceil(w / 16) * Math.ceil(h / 16);
    var mbPerSec = mbFrame * rate;

    if (mbFrame <= 1620 && mbPerSec <= 40500) {
      return ["avc1.42001E", "avc1.42E01E", "avc1.42E01F", "avc1.42001F", "avc1.42E028"];
    }
    if (mbFrame <= 3600 && mbPerSec <= 108000) {
      return ["avc1.42E01F", "avc1.42001F", "avc1.42E028", "avc1.420028", "avc1.42001E"];
    }
    if (mbFrame <= 8192 && mbPerSec <= 245760) {
      return ["avc1.42E028", "avc1.420028", "avc1.42E02A", "avc1.42E01F", "avc1.42001E"];
    }
    if (mbFrame <= 8704 && mbPerSec <= 522240) {
      return ["avc1.42E02A", "avc1.42002A", "avc1.42E032", "avc1.42E028", "avc1.42E01F"];
    }
    return ["avc1.42E033", "avc1.42E032", "avc1.42E02A", "avc1.42E028", "avc1.42E01F"];
  }

  function computeUniformFrameTiming(frameIndex, targetFps) {
    var fps = Math.max(1, Math.min(240, Number(targetFps) || 30));
    var idx = Math.max(0, Math.round(Number(frameIndex) || 0));
    var stepUs = 1000000 / fps;
    var keyInterval = Math.max(1, Math.round(fps));
    return {
      index: idx,
      timestamp: Math.round(idx * stepUs),
      duration: Math.round(stepUs),
      keyFrame: (idx % keyInterval) === 0,
      keyFrameInterval: keyInterval
    };
  }

  var UPSCALER_PHOTO_FORMATS = {
    png: { id: "png", label: "PNG", mime: "image/png", ext: ".png", quality: undefined },
    jpg: { id: "jpg", label: "JPG", mime: "image/jpeg", ext: ".jpg", quality: 0.92 },
    webp: { id: "webp", label: "WebP", mime: "image/webp", ext: ".webp", quality: 0.92 }
  };

  function resolveUpscalerPhotoFormat(formatId) {
    var key = String(formatId || "png").toLowerCase();
    if (key === "jpeg") key = "jpg";
    return UPSCALER_PHOTO_FORMATS[key] || UPSCALER_PHOTO_FORMATS.png;
  }

  /* ==========================================================
     8. REMOVE BG MANUAL BRUSH HELPERS (Murni & Dapat Diuji)
     ========================================================== */
  function computeBrushFeatherRadii(brushSize, softnessPct) {
    var size = Math.max(2, Math.min(300, Number(brushSize) || 32));
    var outerRadius = size / 2;
    var soft = Math.max(0, Math.min(100, Number(softnessPct) || 0)) / 100;
    var innerRadius = Math.max(0, outerRadius * (1 - soft));
    return {
      size: size,
      radius: outerRadius,
      innerRadius: innerRadius,
      outerRadius: outerRadius,
      softness: soft
    };
  }

  function interpolateBrushStroke(x0, y0, x1, y1, radius) {
    var r = Math.max(1, Number(radius) || 8);
    var dx = x1 - x0;
    var dy = y1 - y0;
    var dist = Math.hypot(dx, dy);
    if (dist < 0.5) {
      return [{ x: x1, y: y1 }];
    }
    var step = Math.max(1, r * 0.24);
    var count = Math.max(1, Math.ceil(dist / step));
    var pts = [];
    for (var i = 1; i <= count; i++) {
      var t = i / count;
      pts.push({ x: x0 + dx * t, y: y0 + dy * t });
    }
    return pts;
  }

  function createBrushHistoryStack(maxDepth) {
    var limit = Math.max(2, Math.min(60, Math.round(Number(maxDepth) || 12)));
    var items = [];
    var index = -1;
    return {
      reset: function (initialState) {
        items = initialState !== undefined ? [initialState] : [];
        index = items.length - 1;
        return this.current();
      },
      push: function (snapshot) {
        if (index < items.length - 1) {
          items = items.slice(0, index + 1);
        }
        items.push(snapshot);
        if (items.length > limit) {
          items.shift();
        }
        index = items.length - 1;
        return snapshot;
      },
      canUndo: function () { return index > 0; },
      canRedo: function () { return index >= 0 && index < items.length - 1; },
      undo: function () {
        if (index <= 0) return null;
        index -= 1;
        return items[index];
      },
      redo: function () {
        if (index < 0 || index >= items.length - 1) return null;
        index += 1;
        return items[index];
      },
      current: function () { return index >= 0 ? items[index] : null; },
      size: function () { return items.length; },
      cursor: function () { return index; }
    };
  }

  var api = {
    UPSCALER_MODELS: UPSCALER_MODELS,
    getUpscalerPreset: getUpscalerPreset,
    UPSCALER_FILTER_PRESETS: UPSCALER_FILTER_PRESETS,
    getUpscalerFilterPreset: getUpscalerFilterPreset,
    UPSCALER_PHOTO_FORMATS: UPSCALER_PHOTO_FORMATS,
    resolveUpscalerPhotoFormat: resolveUpscalerPhotoFormat,
    computeBrushFeatherRadii: computeBrushFeatherRadii,
    interpolateBrushStroke: interpolateBrushStroke,
    createBrushHistoryStack: createBrushHistoryStack,
    computeSpanInputDimensions: computeSpanInputDimensions,
    computeUpscalerOutputDimensions: computeUpscalerOutputDimensions,
    COMPRESSOR_PRESETS: COMPRESSOR_PRESETS,
    resolveTargetDimensions: resolveTargetDimensions,
    estimateCompressedVideo: estimateCompressedVideo,
    buildHandbrakeFFmpegArgs: buildHandbrakeFFmpegArgs,
    computeCompressorTargetBitrate: computeCompressorTargetBitrate,
    computeInterpolationBitrate: computeInterpolationBitrate,
    selectBaselineH264Codecs: selectBaselineH264Codecs,
    computeUniformFrameTiming: computeUniformFrameTiming,
    patchMp4Timescale: patchMp4Timescale,
    REMBG_MODELS: REMBG_MODELS,
    MODEL_META: REMBG_MODELS,
    AI_MODELS_GITHUB_BASE: AI_MODELS_GITHUB_BASE,
    UPSCALER_AI_MODELS: UPSCALER_AI_MODELS,
    resolveUpscalerAiModel: resolveUpscalerAiModel,
    RIFE_MODEL_META: RIFE_MODEL_META,
    getRembgModelUrls: getRembgModelUrls,
    getUpscalerModelUrls: getUpscalerModelUrls,
    getRifeModelUrls: getRifeModelUrls,
    computeRifeDimensions: computeRifeDimensions,
    float32ToFloat16Bits: float32ToFloat16Bits,
    float16BitsToFloat32: float16BitsToFloat32,
    packRgbNchwPadded: packRgbNchwPadded,
    packRifeInputChannels: packRifeInputChannels,
    unpackRifeOutputToRgba: unpackRifeOutputToRgba,
    smoothstepAlpha: smoothstepAlpha,
    clampZoomPan: clampZoomPan,
    parseHexColor: parseHexColor,
    segmentForegroundRgba: segmentForegroundRgba,
    encodePcmWav: encodePcmWav,
    isSequenceImagePath: isSequenceImagePath,
    naturalSortNames: naturalSortNames,
    parseZipEntries: parseZipEntries,
    decompressZipEntry: decompressZipEntry,
    buildSequenceFFmpegArgs: buildSequenceFFmpegArgs,
    formatBytes: formatBytes,
    formatDuration: formatDuration
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.AwanMediaCore = api;
  }
})(typeof window !== "undefined" ? window : globalThis);
