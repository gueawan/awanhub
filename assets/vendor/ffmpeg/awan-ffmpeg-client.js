/* ============================================================
   awan-ffmpeg-client.js - Loader FFmpeg lokal AWAN Hub
   Mengutamakan ffmpeg-core.js (single-thread) dari
   ../assets/vendor/ffmpeg/ tanpa ketergantungan CDN eksternal.
   Mendukung auto-fallback ke mode pemrosesan native browser
   jika file biner ffmpeg-core.wasm belum tersedia di server.
   ============================================================ */
(function () {
  "use strict";

  var VENDOR_BASE = "../assets/vendor/ffmpeg/";
  var scriptPromise = null;
  var wasmAvailability = null;

  function isMobileDevice() {
    return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Mobile|Tablet/i.test(navigator.userAgent || "") ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  }

  function isValidWasmBuffer(buf) {
    if (!buf || buf.byteLength < 65536) return false;
    var u8 = new Uint8Array(buf);
    return u8[0] === 0x00 && u8[1] === 0x61 && u8[2] === 0x73 && u8[3] === 0x6d;
  }

  async function fetchFile(input) {
    if (!input) return new Uint8Array(0);
    if (input instanceof Uint8Array) return input;
    if (input instanceof ArrayBuffer) return new Uint8Array(input);
    if (typeof Blob !== "undefined" && input instanceof Blob) {
      return new Uint8Array(await input.arrayBuffer());
    }
    if (typeof input === "string") {
      var res = await fetch(input);
      if (!res.ok) throw new Error("Gagal membaca berkas: " + input);
      return new Uint8Array(await res.arrayBuffer());
    }
    throw new Error("Format input FFmpeg tidak didukung.");
  }

  async function toBlobURL(url, mimeType, expectWasm) {
    var res = await fetch(url, { cache: "force-cache" });
    if (!res.ok) {
      throw new Error("Aset FFmpeg lokal tidak ditemukan (" + res.status + "): " + url);
    }
    var buf = await res.arrayBuffer();
    if (expectWasm) {
      if (!isValidWasmBuffer(buf)) {
        throw new Error("Biner ffmpeg-core.wasm lokal tidak valid.");
      }
    } else if (buf.byteLength < 256) {
      throw new Error("Skrip FFmpeg lokal terlalu kecil atau rusak: " + url);
    } else {
      var head = new TextDecoder().decode(new Uint8Array(buf.slice(0, 24))).trim();
      if (head.charAt(0) === "<") {
        throw new Error("Respon HTML tidak terduga saat memuat " + url);
      }
    }
    return URL.createObjectURL(new Blob([buf], { type: mimeType }));
  }

  async function checkLocalWasm(basePath) {
    var base = basePath || VENDOR_BASE;
    if (wasmAvailability !== null) return wasmAvailability;
    try {
      var res = await fetch(base + "ffmpeg-core.wasm", { method: "GET" });
      if (!res.ok) {
        wasmAvailability = false;
        return false;
      }
      var ct = (res.headers.get("content-type") || "").toLowerCase();
      if (ct.indexOf("text/html") !== -1) {
        wasmAvailability = false;
        return false;
      }
      var buf = await res.arrayBuffer();
      wasmAvailability = isValidWasmBuffer(buf);
      return wasmAvailability;
    } catch (_) {
      wasmAvailability = false;
      return false;
    }
  }

  function loadFFmpegScript(basePath) {
    var base = basePath || VENDOR_BASE;
    if (window.FFmpegWASM && window.FFmpegWASM.FFmpeg) {
      return Promise.resolve(true);
    }
    if (scriptPromise) return scriptPromise;

    scriptPromise = new Promise(function (resolve, reject) {
      var s = document.createElement("script");
      s.src = base + "ffmpeg.js";
      s.onload = function () {
        if (window.FFmpegWASM && window.FFmpegWASM.FFmpeg) {
          resolve(true);
        } else {
          scriptPromise = null;
          reject(new Error("FFmpegWASM tidak tersedia setelah memuat ffmpeg.js lokal."));
        }
      };
      s.onerror = function () {
        scriptPromise = null;
        reject(new Error("Gagal memuat " + base + "ffmpeg.js"));
      };
      document.head.appendChild(s);
    });
    return scriptPromise;
  }

  async function loadCore(ffmpeg, base, useMT, log) {
    var coreName = useMT ? "ffmpeg-core-mt.js" : "ffmpeg-core.js";
    var wasmName = useMT ? "ffmpeg-core-mt.wasm" : "ffmpeg-core.wasm";
    var tasks = [
      toBlobURL(base + coreName, "text/javascript", false),
      toBlobURL(base + wasmName, "application/wasm", true)
    ];
    if (useMT) {
      tasks.push(toBlobURL(base + "ffmpeg-core-mt.worker.js", "text/javascript", false));
    }
    var urls = await Promise.all(tasks);
    var cfg = {
      coreURL: urls[0],
      wasmURL: urls[1]
    };
    if (useMT && urls[2]) {
      cfg.workerURL = urls[2];
    }
    if (typeof log === "function") {
      log("Memuat engine FFmpeg (" + (useMT ? "multi-thread" : "single-thread") + ") dari aset lokal...");
    }
    await ffmpeg.load(cfg);
  }

  async function createInstance(opts) {
    opts = opts || {};
    var base = opts.basePath || VENDOR_BASE;
    var log = typeof opts.log === "function" ? opts.log : function () {};

    var hasWasm = await checkLocalWasm(base);
    if (!hasWasm) {
      throw new Error("Biner lokal ffmpeg-core.wasm belum tersedia, beralih ke mesin pemrosesan browser native.");
    }

    await loadFFmpegScript(base);

    /* Utamakan single-thread (ffmpeg-core.js) agar kompatibel penuh di Vercel dan semua browser.
       Multi-thread hanya dipakai jika diminta eksplisit dan SharedArrayBuffer aktif. */
    var preferMT = opts.preferMultiThread === true &&
      !isMobileDevice() &&
      window.crossOriginIsolated === true &&
      typeof SharedArrayBuffer !== "undefined";

    var ffmpeg = new window.FFmpegWASM.FFmpeg();
    try {
      await loadCore(ffmpeg, base, preferMT, log);
      log("FFmpeg siap (" + (preferMT ? "multi-thread" : "single-thread") + ").");
      return ffmpeg;
    } catch (err) {
      if (preferMT) {
        log("Multi-thread gagal, beralih otomatis ke single-thread (ffmpeg-core.js)...");
        ffmpeg = new window.FFmpegWASM.FFmpeg();
        await loadCore(ffmpeg, base, false, log);
        log("FFmpeg siap (single-thread).");
        return ffmpeg;
      }
      throw err;
    }
  }

  window.AwanFFmpeg = {
    createInstance: createInstance,
    fetchFile: fetchFile,
    toBlobURL: toBlobURL,
    checkLocalWasm: checkLocalWasm,
    isMobileDevice: isMobileDevice,
    VENDOR_BASE: VENDOR_BASE
  };
})();
