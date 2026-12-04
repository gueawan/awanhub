/* ============================================================
   video-export-core.js - Mesin Ekspor Video CFR & Muxer Biner Murni
   Untuk seluruh alat penghasil video AWAN Hub tanpa CDN eksternal.
   Mendukung 3 format & codec asli:
   1. MP4 (H.264 / avc1)   - Kompatibel universal (bawaan)
   2. MP4 (H.265 / hvc1)   - Ukuran lebih kecil, auto-fallback ke H.264
   3. WebM (VP9 / V_VP9)   - Format web efisien berbasis VP9
   ============================================================ */
(function (root) {
  "use strict";

  var VIDEO_EXPORT_FORMATS = [
    {
      id: "mp4-h264",
      label: "MP4 (H.264)",
      shortLabel: "MP4 H.264",
      desc: "Kompatibel universal (HP, WhatsApp, Desktop)",
      ext: "mp4",
      mime: "video/mp4",
      container: "mp4",
      codecFamily: "h264",
      boxType: "avc1",
      ffmpegCodec: "libx264",
      webCodecsList: [
        "avc1.42E01F",
        "avc1.42001E",
        "avc1.42E028",
        "avc1.42E02A",
        "avc1.42001F",
        "avc1.420028",
        "avc1.42E032"
      ]
    },
    {
      id: "mp4-h265",
      label: "MP4 (H.265 / HEVC)",
      shortLabel: "MP4 H.265",
      desc: "Ukuran lebih kecil (otomatis ke H.264 jika tidak didukung)",
      ext: "mp4",
      mime: "video/mp4",
      container: "mp4",
      codecFamily: "hevc",
      boxType: "hvc1",
      ffmpegCodec: "libx265",
      webCodecsList: [
        "hvc1.1.6.L93.B0",
        "hev1.1.6.L93.B0",
        "hvc1.1.6.L120.B0",
        "hev1.1.6.L120.B0",
        "hvc1.1.6.L90.B0"
      ]
    },
    {
      id: "webm-vp9",
      label: "WebM (VP9)",
      shortLabel: "WebM VP9",
      desc: "Format web modern efisien berbasis VP9",
      ext: "webm",
      mime: "video/webm",
      container: "webm",
      codecFamily: "vp9",
      boxType: "V_VP9",
      ffmpegCodec: "libvpx-vp9",
      webCodecsList: [
        "vp09.00.31.08",
        "vp09.00.20.08",
        "vp09.00.10.08"
      ]
    }
  ];

  function getFormatMeta(formatId) {
    var key = String(formatId || "mp4-h264").toLowerCase();
    for (var i = 0; i < VIDEO_EXPORT_FORMATS.length; i++) {
      if (VIDEO_EXPORT_FORMATS[i].id === key) return VIDEO_EXPORT_FORMATS[i];
    }
    if (key === "mp4" || key === "h264") return VIDEO_EXPORT_FORMATS[0];
    if (key === "hevc" || key === "h265") return VIDEO_EXPORT_FORMATS[1];
    if (key === "webm" || key === "vp9") return VIDEO_EXPORT_FORMATS[2];
    return VIDEO_EXPORT_FORMATS[0];
  }

  /* ==========================================================
     1. PENJADWAL FRAME CFR DETERMINISTIK (Constant Frame Rate)
     Menghilangkan stutter akibat VFR / captureStream real-time.
     ========================================================== */
  function selectNoBFrameH264Codecs(width, height, fps) {
    var w = Math.max(2, Math.round((Number(width) || 640) / 2) * 2);
    var h = Math.max(2, Math.round((Number(height) || 360) / 2) * 2);
    var rate = Math.max(1, Math.min(240, Math.round(Number(fps) || 30)));
    var mbFrame = Math.ceil(w / 16) * Math.ceil(h / 16);
    var mbPerSec = mbFrame * rate;

    /* Profil H.264 Baseline / Constrained Baseline menonaktifkan B-frame agar DTS === PTS */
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

  function buildCfrFrameSchedule(opts) {
    var cfg = opts && typeof opts === "object" ? opts : {};
    var durationSec = Math.max(0.1, Number(cfg.durationSec) || 1);
    var sourceFps = Math.max(1, Math.min(120, Number(cfg.sourceFps) || 30));
    var targetFps = Math.max(1, Math.min(240, Math.round(Number(cfg.targetFps) || 60)));
    var maxFrames = Math.max(2, Math.round(Number(cfg.maxFrames) || 3600));
    var speedFactor = Number(cfg.speedFactor) > 0 ? Number(cfg.speedFactor) : 1;

    /* Jika speedFactor < 1 (misal 0.5x slow-mo), durasi keluaran memanjang = durationSec / speedFactor */
    var outDurationSec = durationSec / speedFactor;
    var rawOutFrames = Math.max(2, Math.round(outDurationSec * targetFps));
    var totalOutFrames = Math.min(maxFrames, rawOutFrames);
    var frameDurationUs = Math.round(1000000 / targetFps);

    var totalSrcFrames = Math.max(2, Math.round(durationSec * sourceFps));
    var frames = [];
    for (var i = 0; i < totalOutFrames; i++) {
      var progress = totalOutFrames > 1 ? i / (totalOutFrames - 1) : 0;
      var srcTimeSec = progress * durationSec;
      var exactSrcPos = progress * (totalSrcFrames - 1);
      var srcIndexA = Math.min(totalSrcFrames - 1, Math.floor(exactSrcPos));
      var srcIndexB = Math.min(totalSrcFrames - 1, srcIndexA + 1);
      var blendAlpha = Math.max(0, Math.min(1, exactSrcPos - srcIndexA));
      var timing = computeUniformFrameTiming(i, targetFps);
      frames.push({
        index: i,
        timestampUs: timing.timestamp,
        durationUs: timing.duration,
        keyFrame: timing.keyFrame,
        sourceTimeSec: srcTimeSec,
        srcIndexA: srcIndexA,
        srcIndexB: srcIndexB,
        blendAlpha: blendAlpha
      });
    }

    return {
      sourceFps: sourceFps,
      targetFps: targetFps,
      durationSec: durationSec,
      outputDurationSec: totalOutFrames / targetFps,
      frameDurationUs: frameDurationUs,
      totalSrcFrames: totalSrcFrames,
      totalOutFrames: totalOutFrames,
      frames: frames
    };
  }

  /* ==========================================================
     2. HELPER BITSTREAM H.264 (AVC) & H.265 (HEVC) + MUXER MP4
     Menghasilkan berkas ISO BMFF .mp4 valid (+faststart: ftyp, moov, mdat)
     ========================================================== */
  function concatBytes(arrays) {
    var total = 0;
    for (var i = 0; i < arrays.length; i++) total += arrays[i].byteLength;
    var out = new Uint8Array(total);
    var off = 0;
    for (var j = 0; j < arrays.length; j++) {
      out.set(arrays[j], off);
      off += arrays[j].byteLength;
    }
    return out;
  }

  function asciiBytes(str) {
    var out = new Uint8Array(str.length);
    for (var i = 0; i < str.length; i++) out[i] = str.charCodeAt(i) & 0xff;
    return out;
  }

  function u16be(val) {
    return new Uint8Array([(val >>> 8) & 0xff, val & 0xff]);
  }

  function u32be(val) {
    var v = val >>> 0;
    return new Uint8Array([(v >>> 24) & 0xff, (v >>> 16) & 0xff, (v >>> 8) & 0xff, v & 0xff]);
  }

  function mp4Box(type, parts) {
    var payload = Array.isArray(parts) ? concatBytes(parts) : (parts || new Uint8Array(0));
    var size = 8 + payload.byteLength;
    var out = new Uint8Array(size);
    out[0] = (size >>> 24) & 0xff;
    out[1] = (size >>> 16) & 0xff;
    out[2] = (size >>> 8) & 0xff;
    out[3] = size & 0xff;
    out[4] = type.charCodeAt(0);
    out[5] = type.charCodeAt(1);
    out[6] = type.charCodeAt(2);
    out[7] = type.charCodeAt(3);
    out.set(payload, 8);
    return out;
  }

  function mp4FullBox(type, version, flags, parts) {
    var header = new Uint8Array(4);
    header[0] = version & 0xff;
    header[1] = (flags >>> 16) & 0xff;
    header[2] = (flags >>> 8) & 0xff;
    header[3] = flags & 0xff;
    var list = [header].concat(Array.isArray(parts) ? parts : (parts ? [parts] : []));
    return mp4Box(type, list);
  }

  function isValidLengthPrefixed(bytes) {
    if (!bytes || bytes.byteLength < 5) return false;
    var len = bytes.byteLength;
    var pos = 0;
    var count = 0;
    while (pos + 4 <= len) {
      var nalLen = ((bytes[pos] << 24) | (bytes[pos + 1] << 16) | (bytes[pos + 2] << 8) | bytes[pos + 3]) >>> 0;
      if (nalLen === 0 || pos + 4 + nalLen > len) return false;
      pos += 4 + nalLen;
      count++;
    }
    return pos === len && count > 0;
  }

  function hasAnnexBStartCode(bytes) {
    if (!bytes || bytes.byteLength < 4) return false;
    if (isValidLengthPrefixed(bytes)) return false;
    return (
      (bytes[0] === 0 && bytes[1] === 0 && bytes[2] === 1) ||
      (bytes[0] === 0 && bytes[1] === 0 && bytes[2] === 0 && bytes[3] === 1)
    );
  }

  function splitAnnexBNals(bytes) {
    var nals = [];
    var len = bytes.byteLength;
    var i = 0;
    while (i < len) {
      var scLen = 0;
      if (i + 3 < len && bytes[i] === 0 && bytes[i + 1] === 0 && bytes[i + 2] === 0 && bytes[i + 3] === 1) {
        scLen = 4;
      } else if (i + 2 < len && bytes[i] === 0 && bytes[i + 1] === 0 && bytes[i + 2] === 1) {
        scLen = 3;
      }
      if (!scLen) {
        i++;
        continue;
      }
      var start = i + scLen;
      var next = start;
      while (next < len) {
        if (
          (next + 3 < len && bytes[next] === 0 && bytes[next + 1] === 0 && bytes[next + 2] === 0 && bytes[next + 3] === 1) ||
          (next + 2 < len && bytes[next] === 0 && bytes[next + 1] === 0 && bytes[next + 2] === 1)
        ) {
          break;
        }
        next++;
      }
      if (next > start) {
        nals.push(bytes.subarray(start, next));
      }
      i = next;
    }
    return nals;
  }

  function annexBToLengthPrefixed(bytes) {
    if (isValidLengthPrefixed(bytes) || !hasAnnexBStartCode(bytes)) return bytes;
    var nals = splitAnnexBNals(bytes);
    if (!nals.length) return bytes;
    var chunks = [];
    for (var i = 0; i < nals.length; i++) {
      chunks.push(u32be(nals[i].byteLength));
      chunks.push(nals[i]);
    }
    return concatBytes(chunks);
  }

  function buildAvcCFromAnnexB(bytes) {
    var nals = splitAnnexBNals(bytes);
    var sps = null;
    var pps = null;
    for (var i = 0; i < nals.length; i++) {
      var nalType = nals[i][0] & 0x1f;
      if (nalType === 7 && !sps) sps = nals[i];
      if (nalType === 8 && !pps) pps = nals[i];
    }
    if (!sps || !pps) return null;
    var profile = sps.length > 1 ? sps[1] : 0x42;
    var compat = sps.length > 2 ? sps[2] : 0x00;
    var level = sps.length > 3 ? sps[3] : 0x1f;
    return concatBytes([
      new Uint8Array([1, profile, compat, level, 0xff, 0xe1]),
      u16be(sps.byteLength),
      sps,
      new Uint8Array([1]),
      u16be(pps.byteLength),
      pps
    ]);
  }

  function buildHvcCFromAnnexB(bytes) {
    var nals = splitAnnexBNals(bytes);
    var vps = null;
    var sps = null;
    var pps = null;
    for (var i = 0; i < nals.length; i++) {
      var nalType = (nals[i][0] >>> 1) & 0x3f;
      if (nalType === 32 && !vps) vps = nals[i];
      if (nalType === 33 && !sps) sps = nals[i];
      if (nalType === 34 && !pps) pps = nals[i];
    }
    if (!sps || !pps) return null;
    var arrays = [];
    if (vps) arrays.push({ type: 32, data: vps });
    arrays.push({ type: 33, data: sps });
    arrays.push({ type: 34, data: pps });

    var header = new Uint8Array(23);
    header[0] = 1; /* configurationVersion */
    header[1] = 0x01; /* Main profile */
    header[2] = 0x60; /* profile compatibility */
    header[12] = 93; /* general_level_idc ~ Level 3.1 */
    header[13] = 0xf0;
    header[15] = 0xfc;
    header[16] = 0xfd; /* chromaFormat 4:2:0 */
    header[17] = 0xf8; /* 8-bit luma */
    header[18] = 0xf8; /* 8-bit chroma */
    header[21] = 0x0f; /* lengthSizeMinusOne = 3 (4-byte NAL length) */
    header[22] = arrays.length;

    var parts = [header];
    for (var k = 0; k < arrays.length; k++) {
      parts.push(new Uint8Array([0x80 | (arrays[k].type & 0x3f)]));
      parts.push(u16be(1));
      parts.push(u16be(arrays[k].data.byteLength));
      parts.push(arrays[k].data);
    }
    return concatBytes(parts);
  }

  function buildFallbackAvcC() {
    /* Minimal valid AVCDecoderConfigurationRecord fallback untuk unit test / metadata */
    return new Uint8Array([1, 0x42, 0xc0, 0x1f, 0xff, 0xe1, 0, 4, 0x67, 0x42, 0xc0, 0x1f, 1, 0, 2, 0x68, 0xce]);
  }

  function buildFallbackHvcC() {
    var h = new Uint8Array(23);
    h[0] = 1;
    h[1] = 0x01;
    h[2] = 0x60;
    h[12] = 93;
    h[13] = 0xf0;
    h[15] = 0xfc;
    h[16] = 0xfd;
    h[17] = 0xf8;
    h[18] = 0xf8;
    h[21] = 0x0f;
    h[22] = 0;
    return h;
  }

  function buildMp4Container(opts) {
    var cfg = opts && typeof opts === "object" ? opts : {};
    var isHevc = cfg.codec === "hvc1" || cfg.codec === "hev1" || cfg.codec === "hevc" || cfg.codec === "mp4-h265";
    var sampleEntryType = isHevc ? "hvc1" : "avc1";
    var configBoxType = isHevc ? "hvcC" : "avcC";

    var width = Math.max(2, Math.round(Number(cfg.width) || 640));
    var height = Math.max(2, Math.round(Number(cfg.height) || 360));
    var fps = Math.max(1, Math.min(240, Math.round(Number(cfg.fps) || 30)));
    var rawSamples = Array.isArray(cfg.samples) ? cfg.samples : [];
    if (rawSamples.length === 0) {
      throw new Error("Tidak ada frame video terenkode untuk dibungkus ke MP4.");
    }

    var configRecord = cfg.decoderConfigDescription
      ? (cfg.decoderConfigDescription instanceof Uint8Array
        ? cfg.decoderConfigDescription
        : new Uint8Array(cfg.decoderConfigDescription))
      : null;

    var normalizedSamples = [];
    var keyIndices = [];
    for (var i = 0; i < rawSamples.length; i++) {
      var s = rawSamples[i];
      var bytes = s.data instanceof Uint8Array ? s.data : new Uint8Array(s.data);
      var isAlreadyAvcc = isValidLengthPrefixed(bytes);
      if (!isAlreadyAvcc && !configRecord && hasAnnexBStartCode(bytes)) {
        configRecord = isHevc ? buildHvcCFromAnnexB(bytes) : buildAvcCFromAnnexB(bytes);
      }
      var mp4Bytes = (!isAlreadyAvcc && hasAnnexBStartCode(bytes)) ? annexBToLengthPrefixed(bytes) : bytes;
      normalizedSamples.push({
        data: mp4Bytes,
        isKey: Boolean(s.isKey || i === 0)
      });
      if (s.isKey || i === 0) {
        keyIndices.push(i + 1); /* 1-based sample index */
      }
    }

    if (!configRecord || configRecord.byteLength < 5) {
      configRecord = isHevc ? buildFallbackHvcC() : buildFallbackAvcC();
    }

    var sampleCount = normalizedSamples.length;
    var mdhdTimescale = fps * 1000;
    var sampleDelta = 1000; /* CFR eksak: setiap frame berdurasi 1000 / (fps*1000) = 1/fps detik */
    var mdhdDuration = sampleCount * sampleDelta;

    var mvhdTimescale = 90000;
    var mvhdDuration = Math.max(1, Math.round((sampleCount * mvhdTimescale) / fps));

    /* ftyp box */
    var ftyp = mp4Box("ftyp", [
      asciiBytes(isHevc ? "mp42" : "isom"),
      u32be(0x00000200),
      asciiBytes("isom"),
      asciiBytes("iso2"),
      asciiBytes(isHevc ? "hvc1" : "avc1"),
      asciiBytes("mp41")
    ]);

    /* Unity matrix (36 bytes) */
    var unityMatrix = concatBytes([
      u32be(0x00010000), u32be(0), u32be(0),
      u32be(0), u32be(0x00010000), u32be(0),
      u32be(0), u32be(0), u32be(0x40000000)
    ]);

    /* mvhd */
    var mvhd = mp4FullBox("mvhd", 0, 0, [
      u32be(0), /* creation_time */
      u32be(0), /* modification_time */
      u32be(mvhdTimescale),
      u32be(mvhdDuration),
      u32be(0x00010000), /* rate = 1.0 */
      u16be(0x0100),     /* volume = 1.0 */
      new Uint8Array(10),
      unityMatrix,
      new Uint8Array(24),
      u32be(2)           /* next_track_ID */
    ]);

    /* tkhd (flags = 3: track enabled + in movie) */
    var tkhd = mp4FullBox("tkhd", 0, 3, [
      u32be(0),
      u32be(0),
      u32be(1),          /* track_ID */
      u32be(0),
      u32be(mvhdDuration),
      new Uint8Array(8),
      u16be(0), u16be(0), u16be(0), u16be(0),
      unityMatrix,
      u32be((width << 16) >>> 0),
      u32be((height << 16) >>> 0)
    ]);

    /* mdhd */
    var mdhd = mp4FullBox("mdhd", 0, 0, [
      u32be(0),
      u32be(0),
      u32be(mdhdTimescale),
      u32be(mdhdDuration),
      u16be(0x55c4), /* und */
      u16be(0)
    ]);

    /* hdlr */
    var hdlr = mp4FullBox("hdlr", 0, 0, [
      u32be(0),
      asciiBytes("vide"),
      new Uint8Array(12),
      asciiBytes("AWAN VideoHandler\0")
    ]);

    /* vmhd & dinf */
    var vmhd = mp4FullBox("vmhd", 0, 1, [new Uint8Array(8)]);
    var urlBox = mp4FullBox("url ", 0, 1, []);
    var dref = mp4FullBox("dref", 0, 0, [u32be(1), urlBox]);
    var dinf = mp4Box("dinf", [dref]);

    /* stsd -> avc1/hvc1 -> avcC/hvcC */
    var visualSampleEntryHeader = concatBytes([
      new Uint8Array(6),
      u16be(1),           /* data_reference_index */
      new Uint8Array(16),
      u16be(width),
      u16be(height),
      u32be(0x00480000),  /* horizresolution 72 dpi */
      u32be(0x00480000),  /* vertresolution 72 dpi */
      u32be(0),
      u16be(1),           /* frame_count */
      new Uint8Array(32), /* compressorname */
      u16be(0x0018),      /* depth 24 */
      u16be(0xffff)
    ]);
    var configBox = mp4Box(configBoxType, [configRecord]);
    var sampleEntry = mp4Box(sampleEntryType, [visualSampleEntryHeader, configBox]);
    var stsd = mp4FullBox("stsd", 0, 0, [u32be(1), sampleEntry]);

    /* stts (CFR tunggal: sampleCount x sampleDelta) */
    var stts = mp4FullBox("stts", 0, 0, [
      u32be(1),
      u32be(sampleCount),
      u32be(sampleDelta)
    ]);

    /* stss (sync samples / keyframes) */
    var stssParts = [u32be(keyIndices.length)];
    for (var k = 0; k < keyIndices.length; k++) stssParts.push(u32be(keyIndices[k]));
    var stss = mp4FullBox("stss", 0, 0, stssParts);

    /* stsc (1 chunk berisi semua sample) */
    var stsc = mp4FullBox("stsc", 0, 0, [
      u32be(1),
      u32be(1),
      u32be(sampleCount),
      u32be(1)
    ]);

    /* stsz (ukuran setiap sample) */
    var stszParts = [u32be(0), u32be(sampleCount)];
    var mdatChunks = [];
    for (var m = 0; m < sampleCount; m++) {
      stszParts.push(u32be(normalizedSamples[m].data.byteLength));
      mdatChunks.push(normalizedSamples[m].data);
    }
    var stsz = mp4FullBox("stsz", 0, 0, stszParts);

    /* Hitung ukuran moov dulu agar stco menunjuk tepat ke awal payload mdat */
    function buildMoovWithOffset(mdatDataOffset) {
      var stco = mp4FullBox("stco", 0, 0, [u32be(1), u32be(mdatDataOffset)]);
      var stbl = mp4Box("stbl", [stsd, stts, stss, stsc, stsz, stco]);
      var minf = mp4Box("minf", [vmhd, dinf, stbl]);
      var mdia = mp4Box("mdia", [mdhd, hdlr, minf]);
      var trak = mp4Box("trak", [tkhd, mdia]);
      return mp4Box("moov", [mvhd, trak]);
    }

    var dummyMoov = buildMoovWithOffset(0);
    var mdatDataOffset = ftyp.byteLength + dummyMoov.byteLength + 8;
    var finalMoov = buildMoovWithOffset(mdatDataOffset);
    var mdat = mp4Box("mdat", mdatChunks);

    return concatBytes([ftyp, finalMoov, mdat]);
  }

  /* ==========================================================
     3. MUXER EBML / WEBM MURNI (VP9 CFR)
     Menghasilkan berkas .webm valid (EBML + Segment + Info + Tracks + Clusters)
     ========================================================== */
  function ebmlVint(value) {
    var v = Math.max(0, Math.floor(value));
    if (v < 0x7f) return new Uint8Array([0x80 | v]);
    if (v < 0x3fff) return new Uint8Array([0x40 | ((v >>> 8) & 0x3f), v & 0xff]);
    if (v < 0x1fffff) return new Uint8Array([0x20 | ((v >>> 16) & 0x1f), (v >>> 8) & 0xff, v & 0xff]);
    if (v < 0x0fffffff) {
      return new Uint8Array([0x10 | ((v >>> 24) & 0x0f), (v >>> 16) & 0xff, (v >>> 8) & 0xff, v & 0xff]);
    }
    var hi = Math.floor(v / 4294967296);
    var lo = v >>> 0;
    return new Uint8Array([
      0x01,
      (hi >>> 16) & 0xff, (hi >>> 8) & 0xff, hi & 0xff,
      (lo >>> 24) & 0xff, (lo >>> 16) & 0xff, (lo >>> 8) & 0xff, lo & 0xff
    ]);
  }

  function ebmlUintBytes(value) {
    var v = Math.max(0, Math.floor(value));
    if (v === 0) return new Uint8Array([0]);
    var out = [];
    while (v > 0) {
      out.unshift(v & 0xff);
      v = Math.floor(v / 256);
    }
    return new Uint8Array(out);
  }

  function ebmlFloat64Bytes(val) {
    var buf = new ArrayBuffer(8);
    new DataView(buf).setFloat64(0, val, false);
    return new Uint8Array(buf);
  }

  function ebmlElem(idBytes, payloadParts) {
    var id = new Uint8Array(idBytes);
    var payload = Array.isArray(payloadParts) ? concatBytes(payloadParts) : (payloadParts || new Uint8Array(0));
    return concatBytes([id, ebmlVint(payload.byteLength), payload]);
  }

  function buildWebmContainer(opts) {
    var cfg = opts && typeof opts === "object" ? opts : {};
    var width = Math.max(2, Math.round(Number(cfg.width) || 640));
    var height = Math.max(2, Math.round(Number(cfg.height) || 360));
    var fps = Math.max(1, Math.min(240, Math.round(Number(cfg.fps) || 30)));
    var codecId = String(cfg.codecId || "V_VP9");
    var samples = Array.isArray(cfg.samples) ? cfg.samples : [];
    if (samples.length === 0) {
      throw new Error("Tidak ada frame video terenkode untuk dibungkus ke WebM.");
    }

    var ebmlHeader = ebmlElem([0x1a, 0x45, 0xdf, 0xa3], [
      ebmlElem([0x42, 0x86], ebmlUintBytes(1)), /* EBMLVersion */
      ebmlElem([0x42, 0xf7], ebmlUintBytes(1)), /* EBMLReadVersion */
      ebmlElem([0x42, 0xf2], ebmlUintBytes(4)), /* EBMLMaxIDLength */
      ebmlElem([0x42, 0xf3], ebmlUintBytes(8)), /* EBMLMaxSizeLength */
      ebmlElem([0x42, 0x82], asciiBytes("webm")),
      ebmlElem([0x42, 0x87], ebmlUintBytes(4)), /* DocTypeVersion */
      ebmlElem([0x42, 0x85], ebmlUintBytes(2))  /* DocTypeReadVersion */
    ]);

    var durationMs = (samples.length / fps) * 1000;
    var defaultDurationNs = Math.round(1000000000 / fps);

    var info = ebmlElem([0x15, 0x49, 0xa9, 0x66], [
      ebmlElem([0x2a, 0xd7, 0xb1], ebmlUintBytes(1000000)), /* TimecodeScale = 1ms */
      ebmlElem([0x4d, 0x80], asciiBytes("AWAN Hub")),       /* MuxingApp */
      ebmlElem([0x57, 0x41], asciiBytes("AWAN VideoExport")), /* WritingApp */
      ebmlElem([0x44, 0x89], ebmlFloat64Bytes(durationMs))
    ]);

    var videoTrack = ebmlElem([0xe0], [
      ebmlElem([0xb0], ebmlUintBytes(width)),
      ebmlElem([0xba], ebmlUintBytes(height))
    ]);

    var trackEntry = ebmlElem([0xae], [
      ebmlElem([0xd7], ebmlUintBytes(1)),         /* TrackNumber = 1 */
      ebmlElem([0x73, 0xc5], ebmlUintBytes(1)),   /* TrackUID = 1 */
      ebmlElem([0x83], ebmlUintBytes(1)),         /* TrackType = video (1) */
      ebmlElem([0x23, 0xe3, 0x83], ebmlUintBytes(defaultDurationNs)),
      ebmlElem([0x86], asciiBytes(codecId)),      /* CodecID = V_VP9 */
      videoTrack
    ]);

    var tracks = ebmlElem([0x16, 0x54, 0xae, 0x6b], [trackEntry]);

    /* Kelompokkan SimpleBlock ke dalam Cluster (masing-masing maks 10 detik / mulai baru di keyframe) */
    var clusters = [];
    var clusterTimecode = 0;
    var clusterBlocks = [];

    function flushCluster() {
      if (!clusterBlocks.length) return;
      var parts = [ebmlElem([0xe7], ebmlUintBytes(clusterTimecode))].concat(clusterBlocks);
      clusters.push(ebmlElem([0x1f, 0x43, 0xb6, 0x75], parts));
      clusterBlocks = [];
    }

    for (var i = 0; i < samples.length; i++) {
      var s = samples[i];
      var data = s.data instanceof Uint8Array ? s.data : new Uint8Array(s.data);
      var isKey = Boolean(s.isKey || i === 0);
      var tsMs = Math.round((i * 1000) / fps);
      if (clusterBlocks.length > 0 && ((isKey && tsMs - clusterTimecode >= 2000) || tsMs - clusterTimecode >= 10000)) {
        flushCluster();
      }
      if (clusterBlocks.length === 0) {
        clusterTimecode = tsMs;
      }
      var relTs = Math.max(-32768, Math.min(32767, tsMs - clusterTimecode));
      var blockHeader = new Uint8Array(4);
      blockHeader[0] = 0x81; /* Track 1 (VINT) */
      blockHeader[1] = (relTs >> 8) & 0xff;
      blockHeader[2] = relTs & 0xff;
      blockHeader[3] = isKey ? 0x80 : 0x00;
      clusterBlocks.push(ebmlElem([0xa3], [blockHeader, data]));
    }
    flushCluster();

    var segment = ebmlElem([0x18, 0x53, 0x80, 0x67], [info, tracks].concat(clusters));
    return concatBytes([ebmlHeader, segment]);
  }

  /* ==========================================================
     4. DETEKSI CODEC WEBCODECS & ENCODER CFR FRAME-BY-FRAME
     ========================================================== */
  async function findSupportedWebCodec(formatMeta, width, height, fps, bitrate, bitrateMode, latencyMode) {
    if (typeof VideoEncoder === "undefined" || typeof VideoEncoder.isConfigSupported !== "function") {
      return null;
    }
    var w = Math.max(2, Math.round(width / 2) * 2);
    var h = Math.max(2, Math.round(height / 2) * 2);
    var rate = Math.max(1, Math.min(240, Math.round(fps || 30)));
    var bps = Math.max(200000, Math.round(bitrate || 5000000));
    var mode = bitrateMode === "constant" || bitrateMode === "variable" ? bitrateMode : "";
    var latMode = latencyMode === "quality" ? "quality" : "realtime";

    var candidates = formatMeta.codecFamily === "h264"
      ? selectNoBFrameH264Codecs(w, h, rate)
      : (formatMeta.webCodecsList || []);

    for (var i = 0; i < candidates.length; i++) {
      var codecStr = candidates[i];
      var variants = [];

      var baseWithExt = {
        codec: codecStr,
        width: w,
        height: h,
        bitrate: bps,
        framerate: rate,
        latencyMode: latMode
      };
      if (formatMeta.codecFamily === "h264") {
        baseWithExt.avc = { format: "avc" };
      } else if (formatMeta.codecFamily === "hevc") {
        baseWithExt.hevc = { format: "hevc" };
      }

      if (mode) {
        variants.push(Object.assign({}, baseWithExt, { bitrateMode: mode }));
      }
      variants.push(baseWithExt);

      if (baseWithExt.avc || baseWithExt.hevc) {
        var simpleRt = {
          codec: codecStr,
          width: w,
          height: h,
          bitrate: bps,
          framerate: rate,
          latencyMode: latMode
        };
        if (mode) {
          variants.push(Object.assign({}, simpleRt, { bitrateMode: mode }));
        }
        variants.push(simpleRt);
      }

      /* Cadangan hanya jika browser menolak properti latencyMode secara ketat */
      var baseNoLat = {
        codec: codecStr,
        width: w,
        height: h,
        bitrate: bps,
        framerate: rate
      };
      if (formatMeta.codecFamily === "h264") {
        baseNoLat.avc = { format: "avc" };
      } else if (formatMeta.codecFamily === "hevc") {
        baseNoLat.hevc = { format: "hevc" };
      }
      if (mode) {
        variants.push(Object.assign({}, baseNoLat, { bitrateMode: mode }));
      }
      variants.push(baseNoLat);

      for (var v = 0; v < variants.length; v++) {
        try {
          var check = await VideoEncoder.isConfigSupported(variants[v]);
          if (check && check.supported) {
            return { codec: codecStr, config: check.config || variants[v] };
          }
        } catch (_) {}
      }
    }
    return null;
  }

  async function probeVideoExportSupport(width, height, fps, bitrate) {
    var w = width || 640;
    var h = height || 360;
    var r = fps || 30;
    var b = bitrate || 4000000;
    var h264 = await findSupportedWebCodec(getFormatMeta("mp4-h264"), w, h, r, b, "", "realtime");
    var h265 = await findSupportedWebCodec(getFormatMeta("mp4-h265"), w, h, r, b, "", "realtime");
    var vp9 = await findSupportedWebCodec(getFormatMeta("webm-vp9"), w, h, r, b, "", "realtime");
    return {
      webCodecsAvailable: typeof VideoEncoder !== "undefined" && typeof VideoFrame !== "undefined",
      "mp4-h264": Boolean(h264),
      "mp4-h265": Boolean(h265),
      "webm-vp9": Boolean(vp9)
    };
  }

  async function resolveWebCodecsTarget(requestedFormatId, width, height, fps, bitrate, bitrateMode, latencyMode) {
    var latMode = latencyMode === "quality" ? "quality" : "realtime";
    var reqMeta = getFormatMeta(requestedFormatId);
    var direct = await findSupportedWebCodec(reqMeta, width, height, fps, bitrate, bitrateMode, latMode);
    if (direct) {
      return {
        formatMeta: reqMeta,
        requestedFormatId: reqMeta.id,
        codec: direct.codec,
        config: direct.config,
        fallbackUsed: false,
        fallbackReason: ""
      };
    }

    /* Jika user memilih H.265 / HEVC tetapi perangkat belum mendukung encoder HEVC -> otomatis fallback ke MP4 H.264 */
    if (reqMeta.id === "mp4-h265") {
      var h264Meta = getFormatMeta("mp4-h264");
      var h264Sup = await findSupportedWebCodec(h264Meta, width, height, fps, bitrate, bitrateMode, latMode);
      if (h264Sup) {
        return {
          formatMeta: h264Meta,
          requestedFormatId: reqMeta.id,
          codec: h264Sup.codec,
          config: h264Sup.config,
          fallbackUsed: true,
          fallbackReason: "Perangkat/browser ini belum mendukung encoder H.265 (HEVC), otomatis beralih ke MP4 (H.264)."
        };
      }
    }

    /* Fallback terakhir ke WebM VP9 jika H.264 tidak tersedia di browser tertentu */
    if (reqMeta.id !== "webm-vp9") {
      var vp9Meta = getFormatMeta("webm-vp9");
      var vp9Sup = await findSupportedWebCodec(vp9Meta, width, height, fps, bitrate, bitrateMode, latMode);
      if (vp9Sup) {
        return {
          formatMeta: vp9Meta,
          requestedFormatId: reqMeta.id,
          codec: vp9Sup.codec,
          config: vp9Sup.config,
          fallbackUsed: true,
          fallbackReason: "Encoder " + reqMeta.label + " tidak tersedia di browser ini, beralih ke WebM (VP9)."
        };
      }
    }

    return null;
  }

  async function createCfrEncoder(opts) {
    var cfg = opts && typeof opts === "object" ? opts : {};
    var width = Math.max(2, Math.round((Number(cfg.width) || 640) / 2) * 2);
    var height = Math.max(2, Math.round((Number(cfg.height) || 360) / 2) * 2);
    var fps = Math.max(1, Math.min(240, Math.round(Number(cfg.fps) || 30)));
    var bitrate = Math.max(200000, Math.round(Number(cfg.bitrate) || 5500000));
    var bitrateMode = cfg.bitrateMode === "constant" || cfg.bitrateMode === "variable" ? cfg.bitrateMode : "";
    var latencyMode = cfg.latencyMode === "quality" ? "quality" : "realtime";
    var formatId = cfg.format || "mp4-h264";

    if (typeof VideoEncoder === "undefined" || typeof VideoFrame === "undefined") {
      throw new Error("Browser ini belum mendukung WebCodecs VideoEncoder untuk ekspor CFR.");
    }

    var target = await resolveWebCodecsTarget(formatId, width, height, fps, bitrate, bitrateMode, latencyMode);
    if (!target) {
      throw new Error("Tidak ada encoder WebCodecs (H.264, H.265, atau VP9) yang didukung di browser ini.");
    }

    var samples = [];
    var decoderDescription = null;
    var encoderError = null;
    var keyFrameInterval = Math.max(1, Math.round(fps));

    var encoder = new VideoEncoder({
      output: function (chunk, meta) {
        if (meta && meta.decoderConfig && meta.decoderConfig.description && !decoderDescription) {
          var desc = meta.decoderConfig.description;
          decoderDescription = desc instanceof Uint8Array
            ? new Uint8Array(desc)
            : new Uint8Array(desc.buffer ? desc.buffer.slice(desc.byteOffset, desc.byteOffset + desc.byteLength) : desc);
        }
        var buf = new Uint8Array(chunk.byteLength);
        chunk.copyTo(buf);
        samples.push({
          data: buf,
          isKey: chunk.type === "key",
          timestamp: chunk.timestamp
        });
      },
      error: function (err) {
        encoderError = err || new Error("VideoEncoder error.");
      }
    });

    encoder.configure(target.config);

    return {
      formatMeta: target.formatMeta,
      requestedFormatId: target.requestedFormatId,
      codec: target.codec,
      config: target.config,
      latencyMode: target.config.latencyMode || latencyMode,
      keyFrameInterval: keyFrameInterval,
      fallbackUsed: target.fallbackUsed,
      fallbackReason: target.fallbackReason,
      width: width,
      height: height,
      fps: fps,

      getQueueSize: function () {
        return typeof encoder.encodeQueueSize === "number" ? encoder.encodeQueueSize : 0;
      },

      encodeCanvasFrame: async function (canvas, frameIndex, forceKey) {
        if (encoderError) throw encoderError;
        while (encoder.encodeQueueSize > 8) {
          await new Promise(function (r) { setTimeout(r, 8); });
          if (encoderError) throw encoderError;
        }
        var timing = computeUniformFrameTiming(frameIndex, fps);
        var vf = new VideoFrame(canvas, {
          timestamp: timing.timestamp,
          duration: timing.duration
        });
        try {
          var keyFrame = Boolean(forceKey) || timing.keyFrame;
          encoder.encode(vf, { keyFrame: keyFrame });
        } finally {
          vf.close();
        }
      },

      finalize: async function () {
        if (encoderError) throw encoderError;
        await encoder.flush();
        try { encoder.close(); } catch (_) {}
        if (encoderError) throw encoderError;
        if (!samples.length) {
          throw new Error("Encoder tidak menghasilkan frame video.");
        }

        var bytes;
        if (target.formatMeta.container === "webm") {
          bytes = buildWebmContainer({
            width: width,
            height: height,
            fps: fps,
            codecId: "V_VP9",
            samples: samples
          });
        } else {
          bytes = buildMp4Container({
            codec: target.formatMeta.boxType,
            width: width,
            height: height,
            fps: fps,
            samples: samples,
            decoderConfigDescription: decoderDescription
          });
        }

        var blob = new Blob([bytes], { type: target.formatMeta.mime });
        return {
          blob: blob,
          bytes: bytes,
          ext: target.formatMeta.ext,
          mime: target.formatMeta.mime,
          formatId: target.formatMeta.id,
          requestedFormatId: target.requestedFormatId,
          codecLabel: target.formatMeta.label,
          fallbackUsed: target.fallbackUsed,
          fallbackReason: target.fallbackReason,
          frameCount: samples.length,
          fps: fps
        };
      }
    };
  }

  /* ==========================================================
     5. HELPER FFMPEG UNTUK 3 FORMAT + AUTO-FALLBACK H.265 -> H.264
     ========================================================== */
  function buildFfmpegCodecArgs(formatId, opts) {
    var meta = getFormatMeta(formatId);
    var cfg = opts && typeof opts === "object" ? opts : {};
    var crf = typeof cfg.crf === "number" ? cfg.crf : 22;
    var preset = cfg.preset || "veryfast";
    var bitrateKbps = Number(cfg.bitrateKbps) || 0;
    var fps = Number(cfg.fps) || 0;
    var keepAudio = cfg.keepAudio !== false;
    var audioKbps = Number(cfg.audioKbps) || 128;
    var copyAudio = Boolean(cfg.copyAudio);
    var alpha = Boolean(cfg.alpha);

    var videoArgs = [];
    var audioArgs = [];
    var tailArgs = [];

    if (fps > 0) {
      videoArgs.push("-vsync", "cfr", "-r", String(Math.round(fps)));
    }

    var gopSize = fps > 0 ? Math.max(1, Math.round(fps)) : 0;

    if (meta.id === "webm-vp9") {
      videoArgs.push("-c:v", "libvpx-vp9");
      if (bitrateKbps > 0) {
        videoArgs.push("-b:v", bitrateKbps + "k");
      } else {
        videoArgs.push("-crf", String(Math.min(40, crf + 8)), "-b:v", "0");
      }
      videoArgs.push("-deadline", "realtime", "-cpu-used", "4");
      if (gopSize > 0) videoArgs.push("-g", String(gopSize));
      videoArgs.push("-pix_fmt", alpha ? "yuva420p" : "yuv420p");
      if (keepAudio) {
        audioArgs.push("-c:a", "libopus", "-b:a", audioKbps + "k");
      } else {
        audioArgs.push("-an");
      }
    } else if (meta.id === "mp4-h265") {
      videoArgs.push("-c:v", "libx265", "-tag:v", "hvc1", "-preset", preset, "-x265-params", "bframes=0");
      if (bitrateKbps > 0) {
        videoArgs.push("-b:v", bitrateKbps + "k");
      } else {
        videoArgs.push("-crf", String(Math.min(36, crf + 3)));
      }
      if (gopSize > 0) videoArgs.push("-g", String(gopSize));
      videoArgs.push("-pix_fmt", alpha ? "yuva420p" : "yuv420p");
      if (keepAudio) {
        audioArgs = copyAudio ? ["-c:a", "copy"] : ["-c:a", "aac", "-b:a", audioKbps + "k"];
      } else {
        audioArgs.push("-an");
      }
      tailArgs.push("-movflags", "+faststart");
    } else {
      videoArgs.push("-c:v", "libx264", "-profile:v", "baseline", "-bf", "0", "-preset", preset);
      if (bitrateKbps > 0) {
        videoArgs.push("-b:v", bitrateKbps + "k");
      } else {
        videoArgs.push("-crf", String(crf));
      }
      if (gopSize > 0) videoArgs.push("-g", String(gopSize));
      videoArgs.push("-pix_fmt", "yuv420p");
      if (keepAudio) {
        audioArgs = copyAudio ? ["-c:a", "copy"] : ["-c:a", "aac", "-b:a", audioKbps + "k"];
      } else {
        audioArgs.push("-an");
      }
      tailArgs.push("-movflags", "+faststart");
    }

    return {
      formatMeta: meta,
      ext: meta.ext,
      mime: meta.mime,
      videoArgs: videoArgs,
      audioArgs: audioArgs,
      tailArgs: tailArgs
    };
  }

  /* ==========================================================
     6. HELPER SEEK VIDEO DETERMINISTIK + SINKRONISASI FRAME BARU
     Menunggu event seeked sekaligus requestVideoFrameCallback
     (atau dua kali requestAnimationFrame) agar tidak mengambil
     frame ganda / macet saat menggambar ke canvas.
     ========================================================== */
  function waitForVideoFrameReady(video, timeoutMs) {
    var maxWait = Number(timeoutMs) > 0 ? Number(timeoutMs) : 140;
    return new Promise(function (resolve) {
      var settled = false;
      var vfcId = null;
      var raf1 = 0;
      var raf2 = 0;

      function done() {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        if (vfcId !== null && video && typeof video.cancelVideoFrameCallback === "function") {
          try { video.cancelVideoFrameCallback(vfcId); } catch (_) {}
        }
        if (typeof cancelAnimationFrame === "function") {
          if (raf1) cancelAnimationFrame(raf1);
          if (raf2) cancelAnimationFrame(raf2);
        }
        resolve();
      }

      var timer = setTimeout(done, maxWait);

      if (video && typeof video.requestVideoFrameCallback === "function") {
        try {
          vfcId = video.requestVideoFrameCallback(done);
        } catch (_) {}
      }

      if (typeof requestAnimationFrame === "function") {
        raf1 = requestAnimationFrame(function () {
          raf2 = requestAnimationFrame(done);
        });
      } else {
        setTimeout(done, 16);
      }
    });
  }

  function seekVideoDeterministic(video, timeSec, timeoutMs) {
    var maxWait = Number(timeoutMs) > 0 ? Number(timeoutMs) : 1200;
    var dur = isFinite(video.duration) && video.duration > 0 ? video.duration : 1;
    var clamped = Math.max(0, Math.min(Math.max(0, dur - 0.002), Number(timeSec) || 0));

    return new Promise(function (resolve) {
      var needsSeek = Math.abs((video.currentTime || 0) - clamped) >= 0.0005 || (video.readyState || 0) < 2;

      function afterSeek() {
        if ((video.readyState || 0) >= 2) {
          waitForVideoFrameReady(video, 120).then(resolve);
          return;
        }
        var dataSettled = false;
        function onDataReady() {
          if (dataSettled) return;
          dataSettled = true;
          clearTimeout(dataTimer);
          video.removeEventListener("loadeddata", onDataReady);
          video.removeEventListener("canplay", onDataReady);
          waitForVideoFrameReady(video, 120).then(resolve);
        }
        var dataTimer = setTimeout(onDataReady, Math.min(400, maxWait));
        video.addEventListener("loadeddata", onDataReady, { once: true });
        video.addEventListener("canplay", onDataReady, { once: true });
      }

      if (!needsSeek) {
        afterSeek();
        return;
      }

      var settled = false;
      function onSeeked() {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        video.removeEventListener("seeked", onSeeked);
        afterSeek();
      }
      var timer = setTimeout(onSeeked, maxWait);
      video.addEventListener("seeked", onSeeked, { once: true });
      try {
        video.currentTime = clamped;
      } catch (_) {
        onSeeked();
      }
    });
  }

  /* ==========================================================
     7. PEMBACA FRAME BERURUTAN (SEQUENTIAL FRAME READER)
     Membaca frame secara berurutan lewat pemutaran sekuensial +
     requestVideoFrameCallback dengan penyaring frame duplikat
     serta cadangan seek deterministik otomatis bila tertolak.
     ========================================================== */
  async function readVideoFramesSequentially(video, opts) {
    var cfg = opts && typeof opts === "object" ? opts : {};
    var durationSec = Math.max(0.1, Number(cfg.durationSec) || (isFinite(video.duration) && video.duration > 0 ? video.duration : 1));
    var targetFps = Math.max(1, Math.min(240, Math.round(Number(cfg.targetFps) || 30)));
    var expectedFrames = Math.max(2, Math.round(Number(cfg.expectedFrames) || (durationSec * targetFps)));
    var maxFrames = Math.max(2, Math.round(Number(cfg.maxFrames) || expectedFrames));
    var totalSlots = Math.min(maxFrames, expectedFrames);
    var onFrame = typeof cfg.onFrame === "function" ? cfg.onFrame : null;
    var playbackRate = Number(cfg.playbackRate) > 0 ? Number(cfg.playbackRate) : 1;
    var getQueueSize = typeof cfg.getQueueSize === "function" ? cfg.getQueueSize : null;
    var maxQueueSize = Math.max(2, Number(cfg.maxQueueSize) || 6);

    var canSequential = Boolean(
      video &&
      typeof video.requestVideoFrameCallback === "function" &&
      typeof video.play === "function" &&
      cfg.forceSeek !== true
    );

    if (!canSequential) {
      var seekCount = 0;
      var safeEnd = Math.max(0, durationSec - (0.5 / targetFps));
      for (var sIdx = 0; sIdx < totalSlots; sIdx++) {
        var tSec = totalSlots > 1 ? (sIdx / (totalSlots - 1)) * safeEnd : 0;
        await seekVideoDeterministic(video, tSec, 1200);
        if (onFrame) await onFrame(video, sIdx, tSec, false);
        seekCount++;
      }
      return { mode: "seek-fallback", capturedFrames: seekCount, uniqueFrames: seekCount };
    }

    try { video.pause(); } catch (_) {}
    video.muted = true;
    video.loop = false;
    try { video.playbackRate = playbackRate; } catch (_) {}
    await seekVideoDeterministic(video, 0, 1000);

    var minStepSec = Math.max(0.0015, 0.35 / targetFps);
    var lastMediaTime = -1;
    var nextSlot = 0;
    var uniqueFrames = 0;
    var emittedFrames = 0;
    var finished = false;
    var vfcId = null;
    var stallTimer = null;

    var seqResult = await new Promise(function (resolve) {
      function cleanup(reason) {
        if (finished) return;
        finished = true;
        if (stallTimer) clearTimeout(stallTimer);
        if (vfcId !== null && typeof video.cancelVideoFrameCallback === "function") {
          try { video.cancelVideoFrameCallback(vfcId); } catch (_) {}
        }
        video.removeEventListener("ended", onEnded);
        video.removeEventListener("error", onErr);
        try { video.pause(); } catch (_) {}
        resolve({ reason: reason, nextSlot: nextSlot, uniqueFrames: uniqueFrames, emittedFrames: emittedFrames });
      }

      function resetStallTimer() {
        if (stallTimer) clearTimeout(stallTimer);
        stallTimer = setTimeout(function () {
          cleanup("stall");
        }, Math.max(1800, Math.round(4000 / playbackRate)));
      }

      function onEnded() { cleanup("ended"); }
      function onErr() { cleanup("error"); }

      video.addEventListener("ended", onEnded, { once: true });
      video.addEventListener("error", onErr, { once: true });

      async function handleFrame(_now, metadata) {
        if (finished) return;
        resetStallTimer();

        var mediaTime = (metadata && typeof metadata.mediaTime === "number" && isFinite(metadata.mediaTime))
          ? metadata.mediaTime
          : (Number(video.currentTime) || 0);

        /* Cegah frame duplikat bila callback berulang pada waktu media yang sama */
        if (lastMediaTime >= 0 && mediaTime <= lastMediaTime + minStepSec) {
          if (!video.ended && nextSlot < totalSlots) {
            vfcId = video.requestVideoFrameCallback(handleFrame);
          } else {
            cleanup("completed");
          }
          return;
        }

        lastMediaTime = mediaTime;
        uniqueFrames++;

        var targetSlot = Math.min(totalSlots - 1, Math.max(nextSlot, Math.round(mediaTime * targetFps)));
        var pausedForQueue = false;
        if (getQueueSize && getQueueSize() > maxQueueSize) {
          pausedForQueue = true;
          try { video.pause(); } catch (_) {}
        }

        try {
          if (cfg.emitUniqueOnly) {
            if (onFrame) await onFrame(video, nextSlot, mediaTime, true);
            nextSlot++;
            emittedFrames++;
          } else {
            while (nextSlot <= targetSlot && nextSlot < totalSlots) {
              if (onFrame) await onFrame(video, nextSlot, mediaTime, nextSlot === targetSlot);
              nextSlot++;
              emittedFrames++;
            }
          }
        } catch (err) {
          cleanup("callback-error:" + (err && err.message ? err.message : "unknown"));
          return;
        }

        if (nextSlot >= totalSlots || mediaTime >= durationSec - (0.35 / targetFps) || video.ended) {
          cleanup("completed");
          return;
        }

        if (pausedForQueue && !finished) {
          try { await video.play(); } catch (_) {}
        }

        if (!finished) {
          vfcId = video.requestVideoFrameCallback(handleFrame);
        }
      }

      resetStallTimer();
      vfcId = video.requestVideoFrameCallback(handleFrame);
      try {
        var playPromise = video.play();
        if (playPromise && typeof playPromise.catch === "function") {
          playPromise.catch(function () {
            cleanup("play-rejected");
          });
        }
      } catch (_) {
        cleanup("play-rejected");
      }
    });

    if (seqResult.reason === "play-rejected" || seqResult.reason === "error" || (seqResult.reason === "stall" && seqResult.emittedFrames < 2)) {
      var safeEndFb = Math.max(0, durationSec - (0.5 / targetFps));
      for (var fbIdx = seqResult.nextSlot; fbIdx < totalSlots; fbIdx++) {
        var fbTime = totalSlots > 1 ? (fbIdx / (totalSlots - 1)) * safeEndFb : 0;
        await seekVideoDeterministic(video, fbTime, 1200);
        if (onFrame) await onFrame(video, fbIdx, fbTime, false);
        emittedFrames++;
        uniqueFrames++;
      }
      return { mode: "seek-fallback", capturedFrames: emittedFrames, uniqueFrames: uniqueFrames };
    }

    if (!cfg.emitUniqueOnly && seqResult.nextSlot < totalSlots && seqResult.nextSlot > 0) {
      var safeTail = Math.max(0, durationSec - (0.5 / targetFps));
      for (var tailIdx = seqResult.nextSlot; tailIdx < totalSlots; tailIdx++) {
        var tailTime = totalSlots > 1 ? (tailIdx / (totalSlots - 1)) * safeTail : safeTail;
        await seekVideoDeterministic(video, tailTime, 800);
        if (onFrame) await onFrame(video, tailIdx, tailTime, false);
        emittedFrames++;
      }
    }

    return {
      mode: "sequential",
      capturedFrames: emittedFrames,
      uniqueFrames: uniqueFrames,
      reason: seqResult.reason
    };
  }

  var api = {
    VIDEO_EXPORT_FORMATS: VIDEO_EXPORT_FORMATS,
    getFormatMeta: getFormatMeta,
    selectNoBFrameH264Codecs: selectNoBFrameH264Codecs,
    computeUniformFrameTiming: computeUniformFrameTiming,
    buildCfrFrameSchedule: buildCfrFrameSchedule,
    splitAnnexBNals: splitAnnexBNals,
    annexBToLengthPrefixed: annexBToLengthPrefixed,
    buildMp4Container: buildMp4Container,
    buildWebmContainer: buildWebmContainer,
    probeVideoExportSupport: probeVideoExportSupport,
    resolveWebCodecsTarget: resolveWebCodecsTarget,
    createCfrEncoder: createCfrEncoder,
    buildFfmpegCodecArgs: buildFfmpegCodecArgs,
    waitForVideoFrameReady: waitForVideoFrameReady,
    seekVideoDeterministic: seekVideoDeterministic,
    readVideoFramesSequentially: readVideoFramesSequentially
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.AwanVideoExport = api;
  }
})(typeof window !== "undefined" ? window : globalThis);
