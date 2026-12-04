/* ============================================================
   alight-tools-core.js - Modul murni untuk 3 alat Alight Motion
   AWAN Hub (Beatmark, AM 5MB, Pre-Gen).
   Tanpa ketergantungan DOM sehingga dapat diuji langsung via node:test.
   ============================================================ */
(function (root) {
  "use strict";

  var FIVE_MB = 5 * 1024 * 1024;

  function escapeXmlAttr(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&apos;");
  }

  function utf8ByteLength(str) {
    var s = String(str || "");
    if (typeof TextEncoder !== "undefined") {
      return new TextEncoder().encode(s).length;
    }
    var bytes = 0;
    for (var i = 0; i < s.length; i++) {
      var c = s.charCodeAt(i);
      bytes += c < 128 ? 1 : c < 2048 ? 2 : 3;
    }
    return bytes;
  }

  /* ==========================================================
     1. BEATMARK: Konversi Beat After Effects / BPM ke Alight Motion
     ========================================================== */
  function parseAfterEffectsBeats(rawText, fps) {
    var frameRate = Math.max(1, Math.min(240, Number(fps) || 60));
    var lines = String(rawText || "").split(/\r?\n/);
    var beats = [];
    var seenMs = {};

    function addBeat(ms, label) {
      var cleanMs = Math.max(0, Math.round(ms));
      if (seenMs[cleanMs]) return;
      seenMs[cleanMs] = true;
      beats.push({
        ms: cleanMs,
        sec: Number((cleanMs / 1000).toFixed(3)),
        frame: Math.round((cleanMs / 1000) * frameRate),
        label: label || ("Beat " + (beats.length + 1))
      });
    }

    for (var i = 0; i < lines.length; i++) {
      var line = lines[i].trim();
      if (!line) continue;
      if (/^(adobe after effects|units per second|source width|source height|source pixel|comp pixel|transform|effects|end of keyframe|frame\b|time\b)/i.test(line)) {
        continue;
      }

      // Format SMPTE HH:MM:SS:FF atau MM:SS:FF
      var smpte4 = line.match(/^(\d{1,2}):(\d{2}):(\d{2}):(\d{1,3})(?:\s+(.*))?$/);
      if (smpte4) {
        var hrs = Number(smpte4[1]);
        var mins = Number(smpte4[2]);
        var secs = Number(smpte4[3]);
        var frms = Number(smpte4[4]);
        var totalSec = hrs * 3600 + mins * 60 + secs + frms / frameRate;
        addBeat(totalSec * 1000, smpte4[5] ? smpte4[5].trim() : "");
        continue;
      }

      // Format MM:SS.mmm atau MM:SS
      var mmss = line.match(/^(\d{1,2}):(\d{2}(?:\.\d+)?)(?:\s+(.*))?$/);
      if (mmss) {
        var totalS = Number(mmss[1]) * 60 + Number(mmss[2]);
        addBeat(totalS * 1000, mmss[3] ? mmss[3].trim() : "");
        continue;
      }

      // Format milidetik eksplisit (misal 1250ms)
      var msMatch = line.match(/^(\d+(?:\.\d+)?)\s*ms\b(?:\s+(.*))?$/i);
      if (msMatch) {
        addBeat(Number(msMatch[1]), msMatch[2] ? msMatch[2].trim() : "");
        continue;
      }

      // Format detik eksplisit (misal 1.25s)
      var secMatch = line.match(/^(\d+(?:\.\d+)?)\s*s\b(?:\s+(.*))?$/i);
      if (secMatch) {
        addBeat(Number(secMatch[1]) * 1000, secMatch[2] ? secMatch[2].trim() : "");
        continue;
      }

      // Format baris Keyframe Data After Effects: "<frame>\t<val1>\t<val2>" atau angka frame tunggal
      var tokens = line.split(/[\t,;]+|\s+/);
      var firstNum = Number(tokens[0]);
      if (tokens.length >= 1 && tokens[0] !== "" && isFinite(firstNum) && firstNum >= 0) {
        var isDecimalSec = tokens[0].indexOf(".") !== -1 && tokens.length === 1;
        var computedMs = isDecimalSec ? firstNum * 1000 : (firstNum / frameRate) * 1000;
        addBeat(computedMs, "");
      }
    }

    beats.sort(function (a, b) { return a.ms - b.ms; });
    for (var b = 0; b < beats.length; b++) {
      if (!beats[b].label || /^Beat \d+$/.test(beats[b].label)) {
        beats[b].label = "Beat " + (b + 1);
      }
    }
    return beats;
  }

  function generateBpmBeats(bpm, durationSec, offsetMs, fps) {
    var safeBpm = Math.max(30, Math.min(300, Number(bpm) || 128));
    var safeDur = Math.max(1, Math.min(600, Number(durationSec) || 15));
    var safeOff = Math.max(0, Number(offsetMs) || 0);
    var frameRate = Math.max(1, Math.min(240, Number(fps) || 60));
    var stepMs = 60000 / safeBpm;
    var limitMs = safeDur * 1000;
    var list = [];
    var idx = 1;
    for (var t = safeOff; t <= limitMs + 1; t += stepMs) {
      var ms = Math.round(t);
      list.push({
        ms: ms,
        sec: Number((ms / 1000).toFixed(3)),
        frame: Math.round((ms / 1000) * frameRate),
        label: "Beat " + idx
      });
      idx++;
    }
    return list;
  }

  function buildAlightMotionBeatXml(beats, opts) {
    var cfg = opts && typeof opts === "object" ? opts : {};
    var title = String(cfg.title || "AWAN Beatmark").trim() || "AWAN Beatmark";
    var fps = Math.max(1, Math.min(240, Number(cfg.fps) || 60));
    var width = Number(cfg.width) || 1080;
    var height = Number(cfg.height) || 1920;
    var list = Array.isArray(beats) ? beats : [];
    var lastMs = list.length ? list[list.length - 1].ms + 2000 : 15000;
    var durationMs = Math.max(Number(cfg.durationMs) || 0, lastMs);

    var lines = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<scene title="' + escapeXmlAttr(title) + '" width="' + width + '" height="' + height + '" exportWidth="' + width + '" exportHeight="' + height + '" precompose="dynamicResolution" bgcolor="#ff000000" totalTime="' + durationMs + '" fps="' + fps + '" modifiedTime="' + Date.now() + '" amver="1006438" ffver="106" am="com.alightcreative.motion/5.0.270" amBuild="1006438" retime="freeze" retimeAdaptFPS="false">'
    ];

    for (var i = 0; i < list.length; i++) {
      var b = list[i];
      lines.push('  <bookmark t="' + Math.max(0, Math.round(b.ms)) + '" />');
    }

    lines.push(
      '  <shape id="1001" label="Beat Reference Layer" startTime="0" endTime="' + durationMs + '" fillType="color" s=".rect">',
      '    <transform>',
      '      <location value="' + (width / 2).toFixed(1) + ',' + (height / 2).toFixed(1) + ',0.0" />',
      '      <opacity value="0.0" />',
      '    </transform>',
      '    <fillColor value="#ff000000" />',
      '  </shape>',
      '</scene>'
    );

    return lines.join("\n");
  }

  /* Adaptasi 100% parser After Effects XML (.xml / .aepx) dari Beatmark referensi */
  function extractAeCdtaTiming(bdataHex) {
    var timebase = 30720;
    var detectedFps = 30;
    var bdata = String(bdataHex || "").trim();
    if (bdata.length >= 24) {
      var frameDurationTicks = parseInt(bdata.substring(8, 16), 16);
      var extractedTimebase = parseInt(bdata.substring(16, 24), 16);
      if (frameDurationTicks > 0 && extractedTimebase > 0) {
        timebase = extractedTimebase;
        detectedFps = Math.max(1, Math.round(timebase / frameDurationTicks));
      }
    }
    return { timebase: timebase, detectedFps: detectedFps };
  }

  function extractAeLdatBeatsMs(bdataHexList, timebase) {
    var tb = Number(timebase) > 0 ? Number(timebase) : 30720;
    var list = Array.isArray(bdataHexList) ? bdataHexList : [];
    var beats = [];
    for (var n = 0; n < list.length; n++) {
      var bdata = String(list[n] || "").trim();
      if (!bdata) continue;
      for (var i = 0; i + 32 <= bdata.length; i += 32) {
        var hexTime = bdata.substring(i, i + 8);
        var val = parseInt(hexTime, 16);
        if (!isNaN(val)) {
          var ms = Math.round((val / tb) * 1000);
          if (beats.indexOf(ms) === -1) beats.push(ms);
        }
      }
    }
    beats.sort(function (a, b) { return a - b; });
    return beats;
  }

  function generateAmBeatmarkXml(cfg) {
    var opts = cfg && typeof cfg === "object" ? cfg : {};
    var title = String(opts.title || "Project XML").trim() || "Project XML";
    var w = parseInt(opts.w || opts.width, 10) || 1080;
    var h = parseInt(opts.h || opts.height, 10) || 1920;
    var fps = parseInt(opts.fps, 10) || 30;
    var duration = parseInt(opts.duration || opts.durationMs, 10) || 5000;
    var beats = Array.isArray(opts.beats) ? opts.beats : [];

    var xml = "<?xml version='1.0' encoding='UTF-8' ?>\n";
    xml += '<scene title="' + escapeXmlAttr(title) + '" width="' + w + '" height="' + h + '" exportWidth="' + w + '" exportHeight="' + h + '" precompose="dynamicResolution" bgcolor="#ff000000" totalTime="' + duration + '" fps="' + fps + '" modifiedTime="' + Date.now() + '" amver="1028425" ffver="106" am="com.alightcreative.motion/5.0.273.1028425" amplatform="android" retime="freeze" retimeAdaptFPS="false">\n';

    for (var i = 0; i < beats.length; i++) {
      var ms = typeof beats[i] === "object" && beats[i] !== null ? beats[i].ms : beats[i];
      xml += '  <bookmark t="' + Math.max(0, Math.round(Number(ms) || 0)) + '" />\n';
    }

    var centerX = (w / 2).toFixed(6);
    var centerY = (h / 2).toFixed(6);
    var randomId = Math.floor(Math.random() * 900000000) + 100000000;

    xml += '  <shape id="' + randomId + '" label="placeholder" startTime="0" endTime="' + duration + '" fillType="color" mediaFillMode="fill" s=".rect">\n';
    xml += "    <transform>\n";
    xml += '      <location value="' + centerX + "," + centerY + ',0.000000" />\n';
    xml += '      <scale value="5.400000,5.400000" />\n';
    xml += "    </transform>\n";
    xml += '    <fillColor value="#ff5f3a8e" />\n';
    xml += '    <property name="size" type="vec2" value="100.000000,100.000000" />\n';
    xml += "  </shape>\n";
    xml += "</scene>";
    return xml;
  }

  function isAmMediaFilename(label) {
    return /\.(png|jpe?g|webp|gif|mp4|mov|3gp|mkv|webm)$/i.test(String(label || ""));
  }

  function isAmVideoFilename(label) {
    return /\.(mp4|mov|3gp|mkv|webm)$/i.test(String(label || ""));
  }

  function getAmPlaceholderFilename(type, originalLabel) {
    var lbl = String(originalLabel || "");
    if (type === "video") {
      if (/\.mov$/i.test(lbl)) return "placeholder.mov";
      if (/\.3gp$/i.test(lbl)) return "placeholder.3gp";
      if (/\.mkv$/i.test(lbl)) return "placeholder.mkv";
      if (/\.webm$/i.test(lbl)) return "placeholder.webm";
      return "placeholder.mp4";
    }
    if (type === "photo") {
      if (/\.jpe?g$/i.test(lbl)) return "placeholder.jpg";
      if (/\.webp$/i.test(lbl)) return "placeholder.webp";
      if (/\.gif$/i.test(lbl)) return "placeholder.gif";
      return "placeholder.png";
    }
    if (type === "audio") {
      if (/\.wav$/i.test(lbl)) return "placeholder.wav";
      if (/\.ogg$/i.test(lbl)) return "placeholder.ogg";
      if (/\.aac$/i.test(lbl)) return "placeholder.aac";
      return "placeholder.mp3";
    }
    return "placeholder";
  }

  /* ==========================================================
     2. AM 5MB: Inspeksi, Ganti Media & Optimasi XML Alight Motion
     ========================================================== */
  function inspectAlightXml(xmlText) {
    var text = String(xmlText || "");
    var bytes = utf8ByteLength(text);
    var titleMatch = text.match(/<scene\b[^>]*\btitle="([^"]*)"/i);
    var fpsMatch = text.match(/<scene\b[^>]*\bfps="([^"]*)"/i);
    var timeMatch = text.match(/<scene\b[^>]*\btotalTime="([^"]*)"/i);
    var wMatch = text.match(/<scene\b[^>]*\bwidth="([^"]*)"/i);
    var hMatch = text.match(/<scene\b[^>]*\bheight="([^"]*)"/i);

    var refs = [];
    var seen = {};
    var attrRegex = /<(image|video|audio|media|shape)\b([^>]*)>/gi;
    var match;
    while ((match = attrRegex.exec(text)) !== null) {
      var tag = match[1].toLowerCase();
      var attrs = match[2] || "";
      var labelMatch = attrs.match(/\blabel="([^"]*)"/i);
      var mediaMatch = attrs.match(/\b(media|src|file|uri)="([^"]+)"/i);
      if (mediaMatch) {
        var attrName = mediaMatch[1];
        var val = mediaMatch[2];
        var key = attrName + "::" + val;
        if (!seen[key]) {
          seen[key] = true;
          refs.push({
            id: "ref-" + (refs.length + 1),
            tag: tag,
            attr: attrName,
            label: (labelMatch && labelMatch[1]) || (tag.toUpperCase() + " " + (refs.length + 1)),
            value: val,
            isDataUri: /^data:/i.test(val)
          });
        }
      }
    }

    var commentMatches = text.match(/<!--[\s\S]*?-->/g);
    var base64Matches = text.match(/data:[^"'\s>]{64,}/gi);

    return {
      validXml: /<scene\b/i.test(text) && /<\/scene>/i.test(text),
      title: titleMatch ? titleMatch[1] : "Proyek Alight Motion",
      fps: fpsMatch ? Number(fpsMatch[1]) || 60 : 60,
      totalTimeMs: timeMatch ? Number(timeMatch[1]) || 0 : 0,
      width: wMatch ? Number(wMatch[1]) || 1080 : 1080,
      height: hMatch ? Number(hMatch[1]) || 1920 : 1920,
      bytes: bytes,
      under5MB: bytes <= FIVE_MB,
      commentCount: commentMatches ? commentMatches.length : 0,
      embeddedDataCount: base64Matches ? base64Matches.length : 0,
      mediaRefs: refs
    };
  }

  function replaceXmlMediaRefs(xmlText, replacements) {
    var out = String(xmlText || "");
    var map = replacements && typeof replacements === "object" ? replacements : {};
    var keys = Object.keys(map);
    var replacedCount = 0;
    for (var i = 0; i < keys.length; i++) {
      var oldVal = keys[i];
      var newVal = String(map[oldVal] || "").trim();
      if (!oldVal || !newVal || oldVal === newVal) continue;
      var escapedOld = oldVal.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      var re = new RegExp('(\\b(?:media|src|file|uri)=")' + escapedOld + '(")', "g");
      var next = out.replace(re, function (_m, p1, p2) {
        replacedCount++;
        return p1 + escapeXmlAttr(newVal) + p2;
      });
      out = next;
    }
    return {
      xml: out,
      replacedCount: replacedCount,
      bytes: utf8ByteLength(out),
      under5MB: utf8ByteLength(out) <= FIVE_MB
    };
  }

  function optimizeAlightXmlUnder5MB(xmlText, opts) {
    var cfg = opts && typeof opts === "object" ? opts : {};
    var stripComments = cfg.stripComments !== false;
    var minifyWhitespace = cfg.minifyWhitespace !== false;
    var stripEmbeddedBase64 = Boolean(cfg.stripEmbeddedBase64);
    var originalBytes = utf8ByteLength(xmlText);
    var out = String(xmlText || "");

    if (stripComments) {
      out = out.replace(/<!--[\s\S]*?-->/g, "");
    }
    if (stripEmbeddedBase64) {
      var idx = 1;
      out = out.replace(/(\b(?:media|src|file|uri)=")data:([^;"]+);base64,[^"]+(")/gi, function (_m, p1, mime, p3) {
        var ext = mime.indexOf("png") !== -1 ? "png" : mime.indexOf("mp4") !== -1 ? "mp4" : "jpg";
        var replacement = "content://media/external/awan_asset_" + (idx++) + "." + ext;
        return p1 + replacement + p3;
      });
    }
    if (minifyWhitespace) {
      out = out.replace(/>\s+</g, "><").replace(/[ \t]{2,}/g, " ").trim();
    }

    var optimizedBytes = utf8ByteLength(out);
    return {
      xml: out,
      originalBytes: originalBytes,
      optimizedBytes: optimizedBytes,
      savedBytes: Math.max(0, originalBytes - optimizedBytes),
      under5MB: optimizedBytes <= FIVE_MB
    };
  }

  /* ==========================================================
     3. PRE-GEN: Generator Preset XML Alight Motion
     ========================================================== */
  var EASING_CURVES = {
    smoothOut: { id: "smoothOut", name: "Smooth Out", value: "cubicBezier 0.22 1.0 0.36 1.0", svgPath: "M 10 90 C 30 10, 42 10, 90 10" },
    snappyWhip: { id: "snappyWhip", name: "Snappy Whip", value: "cubicBezier 0.78 0.0 0.18 1.0", svgPath: "M 10 90 C 74 90, 24 10, 90 10" },
    elasticPop: { id: "elasticPop", name: "Pop Overshoot", value: "cubicBezier 0.18 1.25 0.32 1.0", svgPath: "M 10 90 C 26 2, 38 10, 90 10" },
    linear: { id: "linear", name: "Linear", value: "linear", svgPath: "M 10 90 L 90 10" }
  };

  var ALIGHT_PRESETS = {
    "shake-smooth": {
      id: "shake-smooth",
      name: "Smooth Shake",
      category: "Gerak",
      desc: "Efek guncangan kamera halus dengan Tiles Mirror dan Motion Blur agar tepi tidak terpotong."
    },
    "zoom-punch": {
      id: "zoom-punch",
      name: "Zoom Punch",
      category: "Transisi",
      desc: "Hentakan zoom in cepat lalu pulih mulus mengikuti beat, lengkap dengan kurva easing."
    },
    "whip-pan": {
      id: "whip-pan",
      name: "Whip Pan",
      category: "Transisi",
      desc: "Transisi geser cepat horizontal dengan Tiles Mirror dan sudut kemiringan dinamis."
    },
    "text-kinetic": {
      id: "text-kinetic",
      name: "Kinetic Text Pop",
      category: "Tipografi",
      desc: "Layer teks animasi masuk membesar lembut dengan fade opacity dan efek glow tipis."
    },
    "cc-glow": {
      id: "cc-glow",
      name: "Cinematic CC & Glow",
      category: "Warna",
      desc: "Adjustment layer Exposure/Gamma, Sharpen, dan Glow lembut siap tempel di atas klip."
    },
    "blur-pulse": {
      id: "blur-pulse",
      name: "Blur Pulse",
      category: "Efek",
      desc: "Denyut Gaussian Blur dan Exposure Flash singkat untuk penekanan drop musik."
    }
  };

  function generateAlightPresetXml(opts) {
    var cfg = opts && typeof opts === "object" ? opts : {};
    var preset = ALIGHT_PRESETS[cfg.presetId] || ALIGHT_PRESETS["shake-smooth"];
    var easing = EASING_CURVES[cfg.easingId] || EASING_CURVES.smoothOut;
    var title = String(cfg.title || ("AWAN - " + preset.name)).trim() || preset.name;
    var fps = Math.max(24, Math.min(120, Number(cfg.fps) || 60));
    var durationMs = Math.max(300, Math.min(10000, Math.round(Number(cfg.durationMs) || 1200)));
    var intensity = Math.max(10, Math.min(100, Number(cfg.intensity) || 65));
    var scaleFactor = intensity / 100;
    var width = Number(cfg.width) || 1080;
    var height = Number(cfg.height) || 1920;
    var cx = (width / 2).toFixed(1);
    var cy = (height / 2).toFixed(1);

    var effectBlocks = [];
    var transformLines = [
      '      <location value="' + cx + ',' + cy + ',0.0" />',
      '      <scale value="1.0,1.0" />',
      '      <rotation value="0.0" />'
    ];

    if (preset.id === "shake-smooth") {
      var mag = (20 + scaleFactor * 160).toFixed(1);
      var freq = (1.6 + scaleFactor * 3.4).toFixed(2);
      effectBlocks.push(
        '    <effect id="com.alightcreative.effects.tiles" locallyApplied="false">',
        '      <property name="scale" type="float" value="1.0" />',
        '      <property name="mirror" type="bool" value="true" />',
        '    </effect>',
        '    <effect id="com.alightcreative.effects.oscillate3" locallyApplied="false">',
        '      <property name="angle" type="float" value="45.0" />',
        '      <property name="freq" type="float" value="' + freq + '" />',
        '      <property name="mag" type="float">',
        '        <kf t="0.0" v="' + mag + '" e="' + easing.value + '" />',
        '        <kf t="1.0" v="0.0" />',
        '      </property>',
        '    </effect>',
        '    <effect id="com.alightcreative.effects.motionblur" locallyApplied="false">',
        '      <property name="tune" type="float" value="' + (0.6 + scaleFactor * 0.8).toFixed(2) + '" />',
        '    </effect>'
      );
    } else if (preset.id === "zoom-punch") {
      var peakScale = (1.12 + scaleFactor * 0.45).toFixed(2);
      transformLines = [
        '      <location value="' + cx + ',' + cy + ',0.0" />',
        '      <scale>',
        '        <kf t="0.0" v="' + peakScale + ',' + peakScale + '" e="' + easing.value + '" />',
        '        <kf t="1.0" v="1.0,1.0" />',
        '      </scale>',
        '      <rotation value="0.0" />'
      ];
      effectBlocks.push(
        '    <effect id="com.alightcreative.effects.tiles" locallyApplied="false">',
        '      <property name="mirror" type="bool" value="true" />',
        '    </effect>',
        '    <effect id="com.alightcreative.effects.motionblur" locallyApplied="false">',
        '      <property name="tune" type="float" value="' + (0.5 + scaleFactor * 0.7).toFixed(2) + '" />',
        '    </effect>'
      );
    } else if (preset.id === "whip-pan") {
      var shiftX = (width * (0.45 + scaleFactor * 0.55)).toFixed(1);
      var tilt = (4 + scaleFactor * 10).toFixed(1);
      transformLines = [
        '      <location>',
        '        <kf t="0.0" v="' + (width / 2 - Number(shiftX)).toFixed(1) + ',' + cy + ',0.0" e="' + easing.value + '" />',
        '        <kf t="1.0" v="' + cx + ',' + cy + ',0.0" />',
        '      </location>',
        '      <rotation>',
        '        <kf t="0.0" v="-' + tilt + '" e="' + easing.value + '" />',
        '        <kf t="1.0" v="0.0" />',
        '      </rotation>'
      ];
      effectBlocks.push(
        '    <effect id="com.alightcreative.effects.tiles" locallyApplied="false">',
        '      <property name="mirror" type="bool" value="true" />',
        '    </effect>',
        '    <effect id="com.alightcreative.effects.motionblur" locallyApplied="false">',
        '      <property name="tune" type="float" value="1.20" />',
        '    </effect>'
      );
    } else if (preset.id === "text-kinetic") {
      transformLines = [
        '      <location value="' + cx + ',' + cy + ',0.0" />',
        '      <scale>',
        '        <kf t="0.0" v="0.72,0.72" e="' + easing.value + '" />',
        '        <kf t="1.0" v="1.0,1.0" />',
        '      </scale>',
        '      <opacity>',
        '        <kf t="0.0" v="0.0" e="' + easing.value + '" />',
        '        <kf t="0.35" v="1.0" />',
        '      </opacity>'
      ];
      effectBlocks.push(
        '    <effect id="com.alightcreative.effects.glow2" locallyApplied="false">',
        '      <property name="radius" type="float" value="' + (18 + scaleFactor * 42).toFixed(1) + '" />',
        '      <property name="alpha" type="float" value="' + (0.35 + scaleFactor * 0.45).toFixed(2) + '" />',
        '    </effect>'
      );
    } else if (preset.id === "cc-glow") {
      effectBlocks.push(
        '    <effect id="com.alightcreative.effects.exposure" locallyApplied="false">',
        '      <property name="exposure" type="float" value="' + (0.12 + scaleFactor * 0.32).toFixed(2) + '" />',
        '      <property name="gamma" type="float" value="' + (0.94 - scaleFactor * 0.14).toFixed(2) + '" />',
        '    </effect>',
        '    <effect id="com.alightcreative.effects.sharpen" locallyApplied="false">',
        '      <property name="strength" type="float" value="' + (0.25 + scaleFactor * 0.65).toFixed(2) + '" />',
        '      <property name="radius" type="float" value="1.40" />',
        '    </effect>',
        '    <effect id="com.alightcreative.effects.glow2" locallyApplied="false">',
        '      <property name="radius" type="float" value="' + (24 + scaleFactor * 36).toFixed(1) + '" />',
        '      <property name="alpha" type="float" value="0.45" />',
        '    </effect>'
      );
    } else {
      var blurPeak = (0.18 + scaleFactor * 0.55).toFixed(2);
      var expPeak = (0.35 + scaleFactor * 0.85).toFixed(2);
      effectBlocks.push(
        '    <effect id="com.alightcreative.effects.gaussianblur" locallyApplied="false">',
        '      <property name="strength" type="float">',
        '        <kf t="0.0" v="' + blurPeak + '" e="' + easing.value + '" />',
        '        <kf t="1.0" v="0.0" />',
        '      </property>',
        '    </effect>',
        '    <effect id="com.alightcreative.effects.exposure" locallyApplied="false">',
        '      <property name="exposure" type="float">',
        '        <kf t="0.0" v="' + expPeak + '" e="' + easing.value + '" />',
        '        <kf t="0.6" v="0.0" />',
        '      </property>',
        '    </effect>'
      );
    }

    var layerTag = preset.id === "text-kinetic"
      ? '  <text id="2001" label="' + escapeXmlAttr(title) + '" startTime="0" endTime="' + durationMs + '" size="64.0" align="center">'
      : '  <shape id="2001" label="' + escapeXmlAttr(title) + '" startTime="0" endTime="' + durationMs + '" fillType="color" s=".rect">';
    var layerClose = preset.id === "text-kinetic" ? "  </text>" : "  </shape>";
    var extraBody = preset.id === "text-kinetic"
      ? '    <content>' + escapeXmlAttr(cfg.sampleText || "AWAN PRESET") + '</content>'
      : '    <fillColor value="#ff1d1b20" />';

    var lines = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<scene title="' + escapeXmlAttr(title) + '" width="' + width + '" height="' + height + '" exportWidth="' + width + '" exportHeight="' + height + '" precompose="dynamicResolution" bgcolor="#ff000000" totalTime="' + durationMs + '" fps="' + fps + '" modifiedTime="' + Date.now() + '" amver="1006438" ffver="106" am="com.alightcreative.motion/5.0.270" amBuild="1006438" retime="freeze" retimeAdaptFPS="false">',
      layerTag,
      '    <transform>'
    ]
      .concat(transformLines)
      .concat(['    </transform>', extraBody])
      .concat(effectBlocks)
      .concat([layerClose, '</scene>']);

    return lines.join("\n");
  }

  var api = {
    FIVE_MB: FIVE_MB,
    EASING_CURVES: EASING_CURVES,
    ALIGHT_PRESETS: ALIGHT_PRESETS,
    escapeXmlAttr: escapeXmlAttr,
    utf8ByteLength: utf8ByteLength,
    parseAfterEffectsBeats: parseAfterEffectsBeats,
    generateBpmBeats: generateBpmBeats,
    buildAlightMotionBeatXml: buildAlightMotionBeatXml,
    extractAeCdtaTiming: extractAeCdtaTiming,
    extractAeLdatBeatsMs: extractAeLdatBeatsMs,
    generateAmBeatmarkXml: generateAmBeatmarkXml,
    isAmMediaFilename: isAmMediaFilename,
    isAmVideoFilename: isAmVideoFilename,
    getAmPlaceholderFilename: getAmPlaceholderFilename,
    inspectAlightXml: inspectAlightXml,
    replaceXmlMediaRefs: replaceXmlMediaRefs,
    optimizeAlightXmlUnder5MB: optimizeAlightXmlUnder5MB,
    generateAlightPresetXml: generateAlightPresetXml
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.AwanAlightCore = api;
  }
})(typeof window !== "undefined" ? window : globalThis);
