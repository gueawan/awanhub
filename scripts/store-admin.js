/* ============================================================
   store-admin.js - Ekstensi eksklusif Panel Admin untuk window.AwanStore
   Hanya dimuat oleh admin.html (auto-translate batch, galeri SVG, PIN SHA-256).
   ============================================================ */
(function () {
  var S = window.AwanStore;
  if (!S) return;

  /* ---------- Auto-Translate Client-Side (Gratis Tanpa API Key) ---------- */

  function mapLangForGtx(code) {
    if (code === "jv") return "jw";
    if (code === "zh") return "zh-CN";
    return code || "id";
  }

  function mapLangForMyMemory(code) {
    if (code === "zh") return "zh-CN";
    return code || "id";
  }

  async function fetchJsonWithTimeout(url, fetchImpl, timeoutMs) {
    var ms = Number(timeoutMs) > 0 ? Number(timeoutMs) : 8000;
    try {
      var res = await S.safeFetch(url, { timeoutMs: ms }, typeof fetchImpl === "function" ? fetchImpl : null);
      if (!res || !res.ok) return null;
      return await res.json();
    } catch (e) {
      return null;
    }
  }

  var gtxCooldownUntil = 0;

  async function translateChunkGtx(chunk, sourceLang, targetLang, fetchImpl, providerState, isCustomFetch) {
    if (providerState && providerState.gtxBlocked) return "";
    if (!isCustomFetch && Date.now() < gtxCooldownUntil) {
      if (providerState) providerState.gtxBlocked = true;
      return "";
    }
    var sl = mapLangForGtx(sourceLang);
    var tl = mapLangForGtx(targetLang);
    var url = "https://translate.googleapis.com/translate_a/single?client=gtx&sl=" +
      encodeURIComponent(sl) + "&tl=" + encodeURIComponent(tl) +
      "&dt=t&q=" + encodeURIComponent(chunk);
    var data = await fetchJsonWithTimeout(url, fetchImpl, 5000);
    if (!Array.isArray(data) || !Array.isArray(data[0])) {
      if (providerState) providerState.gtxBlocked = true;
      if (!isCustomFetch) gtxCooldownUntil = Date.now() + 5 * 60 * 1000;
      return "";
    }
    var joined = data[0].map(function (part) {
      return Array.isArray(part) && typeof part[0] === "string" ? part[0] : "";
    }).join("");
    return joined.trim() ? joined : "";
  }

  async function translateChunkMyMemory(chunk, sourceLang, targetLang, fetchImpl, providerState) {
    if (providerState && providerState.myMemoryBlocked) return "";
    var sl = mapLangForMyMemory(sourceLang);
    var tl = mapLangForMyMemory(targetLang);
    var url = "https://api.mymemory.translated.net/get?q=" +
      encodeURIComponent(chunk.slice(0, 480)) +
      "&langpair=" + encodeURIComponent(sl + "|" + tl);
    var data = await fetchJsonWithTimeout(url, fetchImpl, 6500);
    if (!data || !data.responseData || typeof data.responseData.translatedText !== "string") return "";
    var out = data.responseData.translatedText.trim();
    if (/^MYMEMORY WARNING:/i.test(out)) {
      if (providerState) providerState.myMemoryBlocked = true;
      return "";
    }
    if (Number(data.responseStatus) && Number(data.responseStatus) !== 200) return "";
    if (!out || /^PLEASE SELECT TWO DISTINCT LANGUAGES/i.test(out)) return "";
    return out;
  }

  async function translateTextClient(text, sourceLang, targetLang, fetchImpl, options) {
    var raw = String(text == null ? "" : text);
    if (!raw.trim()) return { text: "", provider: "noop", fallback: false };
    var srcLang = sourceLang || "id";
    var dstLang = targetLang || "en";
    if (srcLang === dstLang) return { text: raw, provider: "same", fallback: false };
    var isCustomFetch = typeof fetchImpl === "function";
    var hasNativeFetch = typeof fetch === "function" || (typeof globalThis !== "undefined" && typeof globalThis.fetch === "function");
    var doFetch = isCustomFetch ? fetchImpl : (hasNativeFetch ? null : false);
    if (doFetch === false) return { text: raw, provider: "fallback", fallback: true };

    var preserveLines = Boolean(options && options.preserveLines);
    var providerState = (options && options.providerState) ? options.providerState : { gtxBlocked: false, myMemoryBlocked: false };

    if (!providerState.gtxBlocked && (isCustomFetch || Date.now() >= gtxCooldownUntil)) {
      if (!preserveLines && raw.length <= 2500) {
        var gtxDirect = await translateChunkGtx(raw, srcLang, dstLang, doFetch, providerState, isCustomFetch);
        if (gtxDirect) return { text: gtxDirect.trim(), provider: "gtx", fallback: false };
      } else {
        var lines = raw.split(/\r?\n/);
        var gtxWhole = raw.length <= 2500 ? await translateChunkGtx(raw, srcLang, dstLang, doFetch, providerState, isCustomFetch) : "";
        if (gtxWhole) {
          var gtxLines = gtxWhole.split(/\r?\n/).map(function (l) { return l.trim(); }).filter(Boolean);
          var origNonEmpty = lines.map(function (l) { return l.trim(); }).filter(Boolean);
          if (!preserveLines || gtxLines.length === origNonEmpty.length) {
            return { text: preserveLines ? gtxLines.join("\n") : gtxWhole.trim(), provider: "gtx", fallback: false };
          }
        }
        if (!providerState.gtxBlocked) {
          var gtxPerLine = [];
          var gtxAnyOk = false;
          var gtxAllOk = true;
          for (var i = 0; i < lines.length; i++) {
            var line = lines[i];
            if (!line.trim()) {
              gtxPerLine.push("");
              continue;
            }
            if (providerState.gtxBlocked) {
              gtxAllOk = false;
              gtxPerLine.push(line);
              continue;
            }
            var tLine = await translateChunkGtx(line, srcLang, dstLang, doFetch, providerState, isCustomFetch);
            if (tLine) {
              gtxAnyOk = true;
              gtxPerLine.push(tLine.trim());
            } else {
              gtxAllOk = false;
              gtxPerLine.push(line);
            }
          }
          if (gtxAllOk && gtxAnyOk) {
            return { text: gtxPerLine.join("\n").trim(), provider: "gtx", fallback: false };
          }
        }
      }
    }

    if (!providerState.myMemoryBlocked) {
      var segments = raw.split(/\r?\n/);
      var mmOut = [];
      var mmTranslatedAny = false;
      var mmHadFallback = false;
      for (var s = 0; s < segments.length; s++) {
        var seg = segments[s];
        if (!seg.trim()) {
          mmOut.push("");
          continue;
        }
        var mmRes = await translateChunkMyMemory(seg, srcLang, dstLang, doFetch, providerState);
        if (mmRes) {
          mmTranslatedAny = true;
          mmOut.push(mmRes);
        } else {
          mmHadFallback = true;
          mmOut.push(seg);
        }
      }
      if (mmTranslatedAny) {
        return { text: mmOut.join("\n").trim(), provider: "mymemory", fallback: mmHadFallback };
      }
    }

    return { text: raw, provider: "fallback", fallback: true };
  }

  async function autoTranslateContentBatch(primaryData, existingTranslations, options, fetchImpl) {
    var opts = options && typeof options === "object" ? options : {};
    var sourceLang = opts.sourceLang || "id";
    var scope = opts.scope === "about" || opts.scope === "help" ? opts.scope : "all";
    var forceOverwrite = Boolean(opts.forceOverwrite);
    var onProgress = typeof opts.onProgress === "function" ? opts.onProgress : null;
    var langCodes = Array.isArray(S.TRANSLATION_LANG_CODES) ? S.TRANSLATION_LANG_CODES : [];
    var targetLangs = Array.isArray(opts.targetLangs) && opts.targetLangs.length
      ? opts.targetLangs.filter(function (c) { return langCodes.indexOf(c) !== -1 && c !== sourceLang; })
      : langCodes.filter(function (c) { return c !== sourceLang; });

    var baseTranslations = S.normalizeTranslations(existingTranslations || {});
    var src = primaryData && typeof primaryData === "object" ? primaryData : {};
    var pAboutTitle = typeof src.aboutTitle === "string" ? src.aboutTitle.trim() : "";
    var pAboutBody = typeof src.aboutBody === "string" ? src.aboutBody.trim() : "";

    var total = targetLangs.length;
    var completed = 0;
    var translatedCount = 0;
    var fallbackCount = 0;
    var skippedManualCount = 0;
    var nowIso = new Date().toISOString();
    var providerState = { gtxBlocked: false, myMemoryBlocked: false };

    async function processOneLang(lang) {
      var prev = baseTranslations[lang] ? Object.assign({}, baseTranslations[lang]) : {
        aboutTitle: "", aboutBody: "",
        manualAbout: false, updatedAt: ""
      };
      var langHadTranslation = false;
      var langHadFallback = false;
      var langSkipped = false;

      if (scope === "all" || scope === "about") {
        if (prev.manualAbout && !forceOverwrite) {
          langSkipped = true;
        } else {
          var rAboutTitle = await translateTextClient(pAboutTitle, sourceLang, lang, fetchImpl, { providerState: providerState });
          var rAboutBody = await translateTextClient(pAboutBody, sourceLang, lang, fetchImpl, { providerState: providerState });
          prev.aboutTitle = rAboutTitle.text || pAboutTitle;
          prev.aboutBody = rAboutBody.text || pAboutBody;
          prev.manualAbout = false;
          if (rAboutTitle.fallback || rAboutBody.fallback) langHadFallback = true;
          if (!rAboutTitle.fallback || !rAboutBody.fallback) langHadTranslation = true;
        }
      }

      prev.updatedAt = nowIso;
      baseTranslations[lang] = prev;

      if (langSkipped && !langHadTranslation && !langHadFallback) skippedManualCount++;
      else if (langHadFallback && !langHadTranslation) fallbackCount++;
      else translatedCount++;

      completed++;
      if (onProgress) {
        try {
          onProgress({
            completed: completed,
            total: total,
            lang: lang,
            translatedCount: translatedCount,
            fallbackCount: fallbackCount,
            skippedManualCount: skippedManualCount
          });
        } catch (e) {}
      }
    }

    if (targetLangs.length > 0) {
      await processOneLang(targetLangs[0]);
    }

    var cursor = 1;
    var remaining = Math.max(0, targetLangs.length - 1);
    var concurrency = Math.min(3, remaining);
    var workers = [];
    for (var w = 0; w < concurrency; w++) {
      workers.push((async function () {
        while (cursor < targetLangs.length) {
          var idx = cursor++;
          await processOneLang(targetLangs[idx]);
        }
      })());
    }
    await Promise.all(workers);

    return {
      translations: S.normalizeTranslations(baseTranslations),
      stats: {
        total: total,
        translatedCount: translatedCount,
        fallbackCount: fallbackCount,
        skippedManualCount: skippedManualCount
      }
    };
  }

  /* ---------- Utilitas Verifikasi PIN SHA-256 ---------- */

  var ADMIN_SESSION_KEY = "awan-admin-auth-v1";
  var ADMIN_PIN_HASH_KEY = "awan-admin-pin-hash-v1";
  var DEFAULT_ADMIN_PIN_HASH = "8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92";
  var ADMIN_PIN_HASH = DEFAULT_ADMIN_PIN_HASH;

  function sha256Fallback(ascii) {
    function rightRotate(value, amount) {
      return (value >>> amount) | (value << (32 - amount));
    }
    var mathPow = Math.pow;
    var maxWord = mathPow(2, 32);
    var result = "";
    var words = [];
    var asciiBitLength = ascii.length * 8;
    var hash = [];
    var k = [];
    var primeCounter = 0;
    var isComposite = {};
    for (var candidate = 2; primeCounter < 64; candidate++) {
      if (!isComposite[candidate]) {
        for (var i = 0; i < 313; i += candidate) isComposite[i] = candidate;
        hash[primeCounter] = (mathPow(candidate, 0.5) * maxWord) | 0;
        k[primeCounter++] = (mathPow(candidate, 1 / 3) * maxWord) | 0;
      }
    }
    ascii += "\x80";
    while (ascii.length % 64 - 56) ascii += "\x00";
    for (var j = 0; j < ascii.length; j++) {
      var code = ascii.charCodeAt(j);
      words[j >> 2] |= code << ((3 - j) % 4) * 8;
    }
    words[words.length] = (asciiBitLength / maxWord) | 0;
    words[words.length] = asciiBitLength;
    for (var m = 0; m < words.length;) {
      var w = words.slice(m, m += 16);
      var oldHash = hash.slice(0, 8);
      for (var tIdx = 0; tIdx < 64; tIdx++) {
        var w15 = w[tIdx - 15], w2 = w[tIdx - 2];
        var a = hash[0], e = hash[4];
        var temp1 = hash[7] +
          (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25)) +
          ((e & hash[5]) ^ ((~e) & hash[6])) +
          k[tIdx] +
          (w[tIdx] = (tIdx < 16) ? w[tIdx] : (
            w[tIdx - 16] +
            (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3)) +
            w[tIdx - 7] +
            (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))
          ) | 0);
        var temp2 = (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22)) +
          ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));
        hash = [(temp1 + temp2) | 0].concat(hash);
        hash[4] = (hash[4] + temp1) | 0;
      }
      for (var hIdx = 0; hIdx < 8; hIdx++) {
        hash[hIdx] = (hash[hIdx] + oldHash[hIdx]) | 0;
      }
    }
    for (var rIdx = 0; rIdx < 8; rIdx++) {
      for (var sIdx = 3; sIdx + 1; sIdx--) {
        var b = (hash[rIdx] >> (sIdx * 8)) & 255;
        result += ((b < 16) ? "0" : "") + b.toString(16);
      }
    }
    return result;
  }

  function sha256Hex(text) {
    var raw = String(text == null ? "" : text);
    if (typeof crypto !== "undefined" && crypto.subtle && typeof TextEncoder !== "undefined") {
      try {
        var bytes = new TextEncoder().encode(raw);
        return crypto.subtle.digest("SHA-256", bytes).then(function (buf) {
          var arr = new Uint8Array(buf);
          var hex = "";
          for (var i = 0; i < arr.length; i++) {
            hex += (arr[i] < 16 ? "0" : "") + arr[i].toString(16);
          }
          return hex;
        }).catch(function () {
          return sha256Fallback(unescape(encodeURIComponent(raw)));
        });
      } catch (e) {}
    }
    return Promise.resolve(sha256Fallback(unescape(encodeURIComponent(raw))));
  }

  function isValidAdminPinFormat(pin) {
    return /^\d{4,6}$/.test(String(pin == null ? "" : pin).trim());
  }

  function getStoredAdminPinHash() {
    try {
      var saved = localStorage.getItem(ADMIN_PIN_HASH_KEY);
      if (saved && /^[a-f0-9]{64}$/i.test(saved.trim())) {
        return saved.trim().toLowerCase();
      }
    } catch (e) {}
    return DEFAULT_ADMIN_PIN_HASH;
  }

  function isUsingDefaultAdminPin() {
    return getStoredAdminPinHash() === DEFAULT_ADMIN_PIN_HASH;
  }

  function verifyAdminPin(pin) {
    var clean = String(pin == null ? "" : pin).trim();
    if (!clean) return Promise.resolve(false);
    var expected = getStoredAdminPinHash();
    return sha256Hex(clean).then(function (hex) {
      return hex === expected;
    });
  }

  function changeAdminPin(currentPin, newPin) {
    var cur = String(currentPin == null ? "" : currentPin).trim();
    var next = String(newPin == null ? "" : newPin).trim();
    if (!isValidAdminPinFormat(next)) {
      return Promise.resolve({ ok: false, error: "PIN baru wajib berisi 4 sampai 6 digit angka." });
    }
    return verifyAdminPin(cur).then(function (valid) {
      if (!valid) {
        return { ok: false, error: "PIN saat ini salah." };
      }
      return sha256Hex(next).then(function (nextHash) {
        try {
          localStorage.setItem(ADMIN_PIN_HASH_KEY, nextHash);
        } catch (e) {
          return { ok: false, error: "Gagal menyimpan hash PIN baru ke penyimpanan browser." };
        }
        return { ok: true, hash: nextHash };
      });
    });
  }

  function resetAdminPinToDefault() {
    try {
      localStorage.removeItem(ADMIN_PIN_HASH_KEY);
    } catch (e) {}
    return DEFAULT_ADMIN_PIN_HASH;
  }

  var adminUnlockedInMemory = false;

  try { sessionStorage.removeItem(ADMIN_SESSION_KEY); } catch (e) {}

  function isAdminUnlocked() {
    return adminUnlockedInMemory === true;
  }

  function setAdminUnlocked(flag) {
    adminUnlockedInMemory = Boolean(flag);
    try { sessionStorage.removeItem(ADMIN_SESSION_KEY); } catch (e) {}
  }

  /* ---------- Galeri Ikon SVG Admin ---------- */

  var SVG_GALLERY = [
    { id: "tool", label: "Pengaturan Alat", category: "aplikasi", keywords: "tool alat slider" },
    { id: "grid", label: "Kisi Aplikasi", category: "aplikasi", keywords: "grid kotak menu" },
    { id: "terminal", label: "Terminal", category: "aplikasi", keywords: "cli console shell" },
    { id: "code", label: "Kode", category: "aplikasi", keywords: "coding html js dev" },
    { id: "rocket", label: "Roket", category: "aplikasi", keywords: "launch cepat proyek" },
    { id: "calculator", label: "Kalkulator", category: "aplikasi", keywords: "hitung angka" },
    { id: "note", label: "Catatan", category: "aplikasi", keywords: "dokumen teks memo" },
    { id: "fileCompress", label: "Kompres File", category: "aplikasi", keywords: "zip pdf file" },
    { id: "pdfConvert", label: "Konverter PDF", category: "aplikasi", keywords: "pdf dokumen ubah" },
    { id: "cloudDownload", label: "Unduh Awan", category: "aplikasi", keywords: "download cloud" },
    { id: "download", label: "Unduh", category: "aplikasi", keywords: "download simpan" },
    { id: "chart", label: "Analitik", category: "aplikasi", keywords: "grafik statistik" },
    { id: "flowink", label: "Diagram Flow", category: "aplikasi", keywords: "flowchart mindmap" },
    { id: "globe", label: "Web", category: "aplikasi", keywords: "browser tautan situs" },
    { id: "video", label: "Kamera Video", category: "video", keywords: "rekam film klip" },
    { id: "camera", label: "Kamera Foto", category: "video", keywords: "jepret potret" },
    { id: "photoBooth", label: "Photo Booth", category: "video", keywords: "strip foto kolase" },
    { id: "image", label: "Galeri Foto", category: "video", keywords: "gambar piksel" },
    { id: "compress", label: "Kompres Video", category: "video", keywords: "perkecil mp4" },
    { id: "upscale", label: "Upscaler HD", category: "video", keywords: "resolusi tajam 4x" },
    { id: "fps", label: "Interpolasi FPS", category: "video", keywords: "frame 60fps halus" },
    { id: "bg", label: "Hapus Latar", category: "video", keywords: "remove bg transparan" },
    { id: "audio", label: "Gelombang Audio", category: "video", keywords: "mp3 suara musik" },
    { id: "music", label: "Musik", category: "video", keywords: "lagu nada suara" },
    { id: "slow", label: "Slow Motion", category: "video", keywords: "lambat waktu jam" },
    { id: "frames", label: "Rol Film", category: "video", keywords: "sequence frame" },
    { id: "cut", label: "Potong Media", category: "video", keywords: "trim gunting edit" },
    { id: "palette", label: "Palet Warna", category: "video", keywords: "desain filter warna" },
    { id: "method", label: "Studio Method", category: "video", keywords: "awan method patch" },
    { id: "aiBrain", label: "Otak AI", category: "ai", keywords: "kecerdasan neural pintar" },
    { id: "aiChip", label: "Prosesor AI", category: "ai", keywords: "gpu chip model" },
    { id: "aiBot", label: "Robot AI", category: "ai", keywords: "bot otomatis asisten" },
    { id: "aiWand", label: "Sihir AI", category: "ai", keywords: "magic otomatis enhance" },
    { id: "aiNeural", label: "Jaringan Neural", category: "ai", keywords: "node graph model" },
    { id: "gen", label: "AM Premium", category: "ai", keywords: "generator gelombang bintang" },
    { id: "gamepad", label: "Gamepad", category: "game", keywords: "main kontroler konsol" },
    { id: "trophy", label: "Piala", category: "game", keywords: "juara skor turnamen" },
    { id: "dice", label: "Dadu", category: "game", keywords: "acak permainan" },
    { id: "puzzle", label: "Teka-Teki", category: "game", keywords: "puzzle logika" },
    { id: "socialTiktok", label: "TikTok", category: "sosial", keywords: "tiktok musik video" },
    { id: "socialInstagram", label: "Instagram", category: "sosial", keywords: "ig foto story" },
    { id: "socialWhatsapp", label: "WhatsApp", category: "sosial", keywords: "wa chat pesan" },
    { id: "socialGithub", label: "GitHub", category: "sosial", keywords: "repo git kode" },
    { id: "youtube", label: "YouTube", category: "sosial", keywords: "yt video kanal" },
    { id: "telegram", label: "Telegram", category: "sosial", keywords: "pesan kirim" },
    { id: "discord", label: "Discord", category: "sosial", keywords: "komunitas suara" },
    { id: "folder", label: "Folder Standar", category: "folder", keywords: "map berkas koleksi" },
    { id: "folderStar", label: "Folder Favorit", category: "folder", keywords: "unggulan bintang" },
    { id: "folderMedia", label: "Folder Media", category: "folder", keywords: "video putar koleksi" },
    { id: "archive", label: "Arsip", category: "folder", keywords: "kotak simpan paket" },
    { id: "briefcase", label: "Tas Proyek", category: "folder", keywords: "kerja kantor portofolio" }
  ];

  Object.assign(S, {
    ADMIN_SESSION_KEY: ADMIN_SESSION_KEY,
    ADMIN_PIN_HASH_KEY: ADMIN_PIN_HASH_KEY,
    DEFAULT_ADMIN_PIN_HASH: DEFAULT_ADMIN_PIN_HASH,
    ADMIN_PIN_HASH: ADMIN_PIN_HASH,
    SVG_GALLERY: SVG_GALLERY,
    mapLangForGtx: mapLangForGtx,
    mapLangForMyMemory: mapLangForMyMemory,
    translateTextClient: translateTextClient,
    autoTranslateContentBatch: autoTranslateContentBatch,
    sha256Hex: sha256Hex,
    isValidAdminPinFormat: isValidAdminPinFormat,
    getStoredAdminPinHash: getStoredAdminPinHash,
    isUsingDefaultAdminPin: isUsingDefaultAdminPin,
    verifyAdminPin: verifyAdminPin,
    changeAdminPin: changeAdminPin,
    resetAdminPinToDefault: resetAdminPinToDefault,
    isAdminUnlocked: isAdminUnlocked,
    setAdminUnlocked: setAdminUnlocked
  });
})();
