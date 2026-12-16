/* ============================================================
   store.js - data dan utilitas bersama untuk index.html dan admin.html
   Script klasik (bukan module) supaya situs jalan lewat file:// juga.
   Semua fungsi terekspos lewat window.AwanStore.
   Sumber data utama: data/projects.json dan data/tools.json.
   FALLBACK_* hanya dipakai kalau file JSON gagal dimuat.
   Perubahan lewat Admin tersimpan di localStorage browser.
   ============================================================ */
(function () {
  var DATA_KEY = "awan-projects-v4";
  var TOOLS_KEY = "awan-tools-v4";
  var SITE_KEY = "awan-site-v1";
  var LOCAL_HTML_KEY = "awan-local-html-v1";
  var THEME_KEY = "awan-theme";
  var SCHEME_KEY = "awan-scheme";

  var CATEGORIES = ["TikTok", "Video", "Alat"];
  var STATUSES = ["Aktif", "Selesai", "Prototipe", "Dijeda"];

  var fallbackStatus = { projects: false, folders: false, site: false };

  var FALLBACK_SITE = {
    avatar: "",
    gallery: [],
    frequentOrder: [],
    socials: {
      github: "https://github.com/gueawan",
      whatsapp: "https://wa.me/",
      instagram: "https://instagram.com/",
      tiktok: "https://tiktok.com/@gueawan_"
    },
    texts: {
      siteTitle: "AWAN Hub",
      wordmark: "AWAN",
      lockHint: "Tekan Enter atau klik Masuk",
      frequentTitle: "Sering dibuka",
      aboutTitle: "Tentang Awan",
      aboutBody: "Halo, aku Awan! Salam kenal. Aku suka ngedit video sama ngoding, makanya aku bikin web ini buat nyimpen berbagai hasil proyekku. Sekalian, di sini juga aku isi banyak tools praktis biar urusan editing dan kerjaan kreatif sehari-hari jadi jauh lebih gampang. Semua tools di sini kubikin gratis buat dipakai siapa aja, dan kalau mau lihat kode sumber proyek web ini, langsung mampir ke GitHub-ku aja. Kalau ada kendala atau saran, hubungi sosial mediaku ya!",
      helpTitle: "Bantuan",
      helpIntro: "Cara memakai hub ini:",
      helpItems: "Klik folder untuk melihat isinya, lalu klik aplikasi untuk membukanya.\nTombol launcher di shelf bawah membuka semua aplikasi dan kolom cari.\nAplikasi yang sering kamu buka muncul di strip Sering dibuka.\nAwan Method membuka Studio patch 1080p langsung di jendela ini.\nMode Admin tersembunyi untuk menambah folder, proyek, dan tool baru."
    },
    translations: {},
    apiEndpoints: {
      tiktokResolve: "/api/tiktok-resolve",
      tiktokFps: "/api/tiktok-fps"
    }
  };

  var FALLBACK_PROJECTS = [
    {
      id: "awan-method-studio",
      name: "Awan Method Studio",
      short: "Patcher video TikTok 1080p60 offline dalam satu file HTML. Dua method: OBX dan Awan LFE.",
      long: "Alat patch video TikTok 1080p60 yang jalan sepenuhnya offline di browser. Pilih video, pilih method di langkah 02 (VERSI 1 OBX atau VERSI 2 AWAN LFE), lalu proses. OBX mengganti 4 sampel AAC terakhir dengan frame PCE two-LFE, sementara Awan LFE menempelkan ekor audio LFE+LFE2 dengan sample rate asli file. Alat ini juga otomatis membuang track tambahan seperti tmcd dan menolak video di atas 1080p atau di atas 100 MB.",
      category: "TikTok",
      icon: "method",
      type: "method",
      url: "tools/awan-method-studio.html",
      allowNewTab: false,
      status: "Aktif",
      tags: ["TikTok", "1080p", "Offline"],
      links: []
    },
    {
      id: "fog-mirror",
      name: "Fog Mirror",
      short: "Ruang refleksi visual dan eksperimen web interaktif dengan efek kaca berkabut buatan Awan.",
      long: "Fog Mirror adalah proyek web interaktif dengan nuansa cermin berkabut yang responsif dan ringan langsung di browser.",
      category: "Alat",
      icon: "fogMirror",
      type: "external",
      url: "https://fog-mirror.vercel.app/",
      allowNewTab: true,
      status: "Aktif",
      tags: ["Web", "Visual", "Interaktif"],
      links: [
        { label: "Buka Fog Mirror", url: "https://fog-mirror.vercel.app/" }
      ]
    },
    {
      id: "flowink",
      name: "Flowink",
      short: "Editor flowchart dan mind map berbasis browser, buatan Awan. Tulis teks, jadi diagram; ekspor PNG, SVG, dan PDF.",
      long: "Flowink memungkinkan kamu menulis struktur teks sederhana lalu otomatis merender flowchart dan mind map yang rapi, siap ekspor ke PNG, SVG, dan PDF.",
      category: "Alat",
      icon: "flowink",
      type: "external",
      url: "https://flowink-studio.vercel.app/",
      repo: "https://github.com/gueawan/Flowink",
      allowNewTab: true,
      status: "Aktif",
      tags: ["Flowchart", "Mind Map", "SVG"],
      links: [
        { label: "Buka Flowink", url: "https://flowink-studio.vercel.app/" },
        { label: "Repo GitHub", url: "https://github.com/gueawan/Flowink" }
      ]
    },
    {
      id: "photo-booth",
      name: "Photo Booth",
      short: "Studio photo strip interaktif langsung di browser dengan kamera webcam, filter live, bingkai, stiker, dan unduh PNG/JPG HD.",
      long: "Photo Booth client-side penuh dengan dukungan webcam langsung maupun unggah foto galeri, 4 tata letak strip, 7 filter real-time, 6 gaya bingkai, stiker dekorasi, teks kustom, dan ekspor PNG/JPG beresolusi tinggi.",
      category: "Video",
      icon: "photoBooth",
      type: "local",
      url: "tools/photo-booth.html",
      allowNewTab: true,
      status: "Aktif",
      tags: ["Kamera", "Photo Strip", "Canvas"],
      links: [
        { label: "Buka Photo Booth", url: "tools/photo-booth.html" }
      ]
    }
  ];

  var FALLBACK_FOLDERS = [
    { id: "proyek", name: "Proyek", color: "green", icon: "folder", desc: "Proyek-proyek yang kubangun", kind: "projects" },
    { id: "tiktok", name: "TikTok", color: "pink", icon: "tiktok", desc: "Unduh, analisis, dan patch video", kind: "tools", tools: [
      { id: "tiktok-downloader", name: "TikTok Downloader", desc: "Unduh video TikTok HD tanpa watermark, versi standar, atau audio MP3 langsung di browser.", icon: "download", type: "local", url: "tools/tiktok-downloader.html", comingSoon: false, allowNewTab: true },
      { id: "tiktok-analyzer", name: "TikTok Analyzer", desc: "Inspeksi mendalam statistik video, engagement rate, FPS, resolusi, bitrate, dan deteksi metode MP4.", icon: "chart", type: "local", url: "tools/tiktok-analyzer.html", comingSoon: false, allowNewTab: true },
      { id: "tiktok-method", name: "Awan Method Studio", desc: "Patch video jadi 1080p60 dengan method OBX atau Awan LFE.", icon: "method", type: "method", url: "tools/awan-method-studio.html", allowNewTab: false }
    ] },
    { id: "video-tools", name: "Video/Foto Tools", color: "violet", icon: "video", desc: "Olah video dan foto langsung di browser", kind: "tools", tools: [
      { id: "video-compressor", name: "Video Compressor", desc: "Kompres ukuran video dengan 4 preset gaya HandBrake (CRF 22 High, Ringan, Ekstrem, dan Kustom) langsung di browser.", icon: "compress", type: "local", url: "tools/video-compressor.html", comingSoon: false, allowNewTab: true },
      { id: "media-upscaler", name: "Media Upscaler", desc: "Perjelas dan tingkatkan resolusi gambar atau video dengan 3 model AI, manajemen 1 model aktif, dan pratinjau Asli vs Enhanced.", icon: "upscale", type: "local", url: "tools/media-upscaler.html", comingSoon: false, allowNewTab: true },
      { id: "interpolation", name: "Interpolation", desc: "Gandakan FPS video (2x, 4x, 8x) lebih halus lengkap dengan trik timescale MP4 untuk TikTok.", icon: "fps", type: "local", url: "tools/interpolation.html", comingSoon: false, allowNewTab: true },
      { id: "remove-bg", name: "Remove BG", desc: "Hapus atau ganti latar belakang foto dan video (Transparan, Putih, Hitam, Hijau, atau Warna Kustom) langsung di browser.", icon: "bg", type: "local", url: "tools/remove-bg.html", comingSoon: false, allowNewTab: true },
      { id: "mp4-to-mp3", name: "MP4 to MP3", desc: "Ekstrak audio MP3, M4A, atau WAV dari file video lengkap dengan pemutar pratinjau audio.", icon: "audio", type: "local", url: "tools/mp4-to-mp3.html", comingSoon: false, allowNewTab: true },
      { id: "slowtime", name: "SlowTime", desc: "Putar pratinjau dan buat video slow motion halus (0.25x, 0.5x, 0.75x) dari tautan video atau file lokal.", icon: "slow", type: "local", url: "tools/slowtime.html", comingSoon: false, allowNewTab: true }
    ] },
    { id: "tools-lain", name: "Tools Lain", color: "amber", icon: "grid", desc: "Alight Motion, utilitas dokumen, dan tools kuliah", kind: "tools", tools: [
      { id: "universal-downloader", name: "All-in-One Downloader", desc: "Unduh video HD tanpa watermark, audio MP3, dan thumbnail dari TikTok, Instagram, YouTube, X, Facebook, atau Pinterest.", icon: "cloudDownload", type: "local", url: "tools/universal-downloader.html", allowNewTab: true },
      { id: "file-compressor", name: "File Compressor", desc: "Kompres ukuran foto, video, dan PDF langsung di browser dengan preset atau target ukuran kustom.", icon: "fileCompress", type: "local", url: "tools/file-compressor.html", allowNewTab: true },
      { id: "pdf-converter", name: "PDF Converter", desc: "Konversi PDF dua arah di browser: Foto/Dokumen ke PDF serta PDF ke Gambar atau Teks.", icon: "pdfConvert", type: "local", url: "tools/pdf-converter.html", allowNewTab: true },
      { id: "sequence-to-vid", name: "Sequence to Vid", desc: "Gabungkan urutan gambar dari arsip ZIP menjadi video MP4 dengan FPS dan bitrate pilihan.", icon: "frames", type: "local", url: "tools/sequence-to-vid.html", comingSoon: false, allowNewTab: true },
      { id: "beatmark", name: "Beatmark", desc: "Untuk konversi beat After Effects ke Alight Motion.", icon: "beat", type: "local", url: "tools/beat-mark.html", comingSoon: false, allowNewTab: true },
      { id: "am-5mb", name: "AM 5MB", desc: "Untuk mengganti media proyek XML Alight Motion.", icon: "swap", type: "local", url: "tools/am-5mb.html", comingSoon: false, allowNewTab: true },
      { id: "pre-gen", name: "Pre-Gen", desc: "Generator preset XML Alight Motion (Shake, Zoom, Transisi, Text Pop) dengan pratinjau kurva easing.", icon: "gen", type: "local", url: "tools/pre-gen.html", comingSoon: false, allowNewTab: true },
      { id: "flowink", name: "Flowink", desc: "Editor flowchart dan mind map berbasis browser, buatan Awan. Tulis teks, jadi diagram; ekspor PNG, SVG, dan PDF.", icon: "flowink", type: "link", url: "https://flowink-studio.vercel.app/", repo: "https://github.com/gueawan/Flowink", allowNewTab: true }
    ] }
  ];

  /* ---------- Normalisasi ---------- */

  function slugify(text) {
    return String(text).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 48) || "item";
  }

  function safeUrl(raw) {
    if (typeof raw !== "string") return "";
    var u = raw.trim();
    if (!u) return "";
    if (/^(https?:\/\/|\/|\.\/|\.\.\/|tools\/|assets\/)/i.test(u)) return u;
    return "";
  }

  var BUILTIN_LOCAL_TOOLS = {
    "awan-method-studio": "tools/awan-method-studio.html",
    "tiktok-method": "tools/awan-method-studio.html",
    "photo-booth": "tools/photo-booth.html",
    "media-upscaler": "tools/media-upscaler.html",
    "upscaler": "tools/media-upscaler.html",
    "video-upscaler": "tools/media-upscaler.html",
    "image-upscaler": "tools/media-upscaler.html",
    "interpolation": "tools/interpolation.html",
    "fps-interpolation": "tools/interpolation.html",
    "video-interpolation": "tools/interpolation.html",
    "remove-bg": "tools/remove-bg.html",
    "removebg": "tools/remove-bg.html",
    "background-remover": "tools/remove-bg.html",
    "video-compressor": "tools/video-compressor.html",
    "compress-video": "tools/video-compressor.html",
    "mp4-to-mp3": "tools/mp4-to-mp3.html",
    "video-to-mp3": "tools/mp4-to-mp3.html",
    "file-compressor": "tools/file-compressor.html",
    "pdf-converter": "tools/pdf-converter.html",
    "universal-downloader": "tools/universal-downloader.html",
    "all-in-one-downloader": "tools/universal-downloader.html",
    "slowtime": "tools/slowtime.html",
    "slow-time": "tools/slowtime.html",
    "tiktok-downloader": "tools/tiktok-downloader.html",
    "tiktok-analyzer": "tools/tiktok-analyzer.html",
    "tiktok-analytics": "tools/tiktok-analyzer.html",
    "sequence-to-vid": "tools/sequence-to-vid.html",
    "sequence": "tools/sequence-to-vid.html",
    "beatmark": "tools/beat-mark.html",
    "beat-mark": "tools/beat-mark.html",
    "am-5mb": "tools/am-5mb.html",
    "pre-gen": "tools/pre-gen.html",
    "pregen": "tools/pre-gen.html"
  };

  function isLocalToolHtmlUrl(raw) {
    if (typeof raw !== "string") return false;
    return /^(?:\.?\/)?tools\/[^?#]+\.html?(?:[?#].*)?$/i.test(raw.trim());
  }

  function resolveBuiltinToolUrl(item) {
    if (!item || typeof item !== "object") return "";
    if (typeof item.url === "string" && isLocalToolHtmlUrl(item.url)) {
      return item.url.trim().replace(/^\.\//, "");
    }
    var idKey = typeof item.id === "string" ? item.id.trim().toLowerCase() : "";
    if (idKey && BUILTIN_LOCAL_TOOLS[idKey]) return BUILTIN_LOCAL_TOOLS[idKey];
    var nameKey = typeof item.name === "string" ? slugify(item.name) : "";
    if (nameKey && BUILTIN_LOCAL_TOOLS[nameKey]) return BUILTIN_LOCAL_TOOLS[nameKey];
    return "";
  }

  function safeMediaUrl(raw) {
    if (typeof raw !== "string") return "";
    var u = raw.trim();
    if (!u) return "";
    if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(u)) return u;
    return safeUrl(u);
  }

  function safeApiEndpoint(raw, fallback) {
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
      } catch (e) {}
    }
    return fb;
  }

  var DEFAULT_ABOUT_BODY = "Halo, aku Awan! Salam kenal. Aku suka ngedit video sama ngoding, makanya aku bikin web ini buat nyimpen berbagai hasil proyekku. Sekalian, di sini juga aku isi banyak tools praktis biar urusan editing dan kerjaan kreatif sehari-hari jadi jauh lebih gampang. Semua tools di sini kubikin gratis buat dipakai siapa aja, dan kalau mau lihat kode sumber proyek web ini, langsung mampir ke GitHub-ku aja. Kalau ada kendala atau saran, hubungi sosial mediaku ya!";
  var LEGACY_ABOUT_BIO_RX = /bagian\s+ini\s+diisi\s+tentang\s+dirimu\s+sendiri|mahasiswa\s+semester\s+1\s+informatika|first-semester\s+computer\s+science|pelajar\s+semester\s+1\s+informatik|estudiante\s+de\s+primer\s+semestre\s+de\s+inform|컴퓨터공학\s*1학기|情報工学1学期|นักศึกษาวิทยาการคอมพิวเตอร์ปี\s*1|طالب\s+في\s+الفصل\s+الأول\s+لعلوم\s+الحاسوب|计算机专业大一学生/i;

  function sanitizeAboutBody(raw, fallback) {
    var text = typeof raw === "string" ? raw.trim() : "";
    if (!text) return fallback;
    if (LEGACY_ABOUT_BIO_RX.test(text)) return DEFAULT_ABOUT_BODY;
    return text;
  }

  function normalizeSite(raw) {
    var s = raw && typeof raw === "object" ? raw : {};
    var soc = s.socials && typeof s.socials === "object" ? s.socials : {};
    var txt = s.texts && typeof s.texts === "object" ? s.texts : {};
    var eps = s.apiEndpoints && typeof s.apiEndpoints === "object" ? s.apiEndpoints : {};
    var gallery = Array.isArray(s.gallery)
      ? s.gallery.map(function (item, idx) {
          if (typeof item === "string") {
            var srcStr = safeMediaUrl(item);
            return srcStr ? { id: "photo-" + idx, src: srcStr, alt: "Foto " + (idx + 1) } : null;
          }
          if (!item || typeof item !== "object") return null;
          var src = safeMediaUrl(item.src || "");
          if (!src) return null;
          return {
            id: typeof item.id === "string" && item.id.trim() ? item.id.trim() : "photo-" + idx,
            src: src,
            alt: typeof item.alt === "string" && item.alt.trim() ? item.alt.trim() : "Foto " + (idx + 1)
          };
        }).filter(Boolean)
      : [];
    var avatar = safeMediaUrl(s.avatar || "");
    if (!avatar) {
      var legacyAvatar = loadAvatar();
      if (legacyAvatar) avatar = legacyAvatar;
    }
    var seenFreq = {};
    var frequentOrder = Array.isArray(s.frequentOrder)
      ? s.frequentOrder.map(function (k) { return typeof k === "string" ? k.trim() : ""; }).filter(function (k) {
          if (!/^(p|t):[a-z0-9_-]+$/i.test(k) || seenFreq[k]) return false;
          seenFreq[k] = true;
          return true;
        }).slice(0, 5)
      : [];
    var rawHelpItems = Array.isArray(txt.helpItems)
      ? txt.helpItems.map(function (line) { return String(line == null ? "" : line).trim(); }).filter(Boolean).join("\n")
      : (typeof txt.helpItems === "string" ? txt.helpItems.trim() : "");
    var translations = normalizeTranslations(s.translations);
    return {
      avatar: avatar,
      gallery: gallery,
      frequentOrder: frequentOrder,
      socials: {
        github: safeUrl(typeof soc.github === "string" ? soc.github : FALLBACK_SITE.socials.github),
        whatsapp: safeUrl(typeof soc.whatsapp === "string" ? soc.whatsapp : FALLBACK_SITE.socials.whatsapp),
        instagram: safeUrl(typeof soc.instagram === "string" ? soc.instagram : FALLBACK_SITE.socials.instagram),
        tiktok: safeUrl(typeof soc.tiktok === "string" ? soc.tiktok : FALLBACK_SITE.socials.tiktok)
      },
      texts: {
        siteTitle: typeof txt.siteTitle === "string" && txt.siteTitle.trim() ? txt.siteTitle.trim() : FALLBACK_SITE.texts.siteTitle,
        wordmark: typeof txt.wordmark === "string" && txt.wordmark.trim() ? txt.wordmark.trim().slice(0, 18) : FALLBACK_SITE.texts.wordmark,
        lockHint: typeof txt.lockHint === "string" && txt.lockHint.trim() ? txt.lockHint.trim() : FALLBACK_SITE.texts.lockHint,
        frequentTitle: typeof txt.frequentTitle === "string" && txt.frequentTitle.trim() ? txt.frequentTitle.trim() : FALLBACK_SITE.texts.frequentTitle,
        aboutTitle: typeof txt.aboutTitle === "string" && txt.aboutTitle.trim() ? txt.aboutTitle.trim() : FALLBACK_SITE.texts.aboutTitle,
        aboutBody: sanitizeAboutBody(txt.aboutBody, FALLBACK_SITE.texts.aboutBody),
        helpTitle: typeof txt.helpTitle === "string" && txt.helpTitle.trim() ? txt.helpTitle.trim() : FALLBACK_SITE.texts.helpTitle,
        helpIntro: typeof txt.helpIntro === "string" && txt.helpIntro.trim() ? txt.helpIntro.trim() : FALLBACK_SITE.texts.helpIntro,
        helpItems: rawHelpItems || FALLBACK_SITE.texts.helpItems
      },
      translations: translations,
      apiEndpoints: {
        tiktokResolve: safeApiEndpoint(eps.tiktokResolve, FALLBACK_SITE.apiEndpoints.tiktokResolve),
        tiktokFps: safeApiEndpoint(eps.tiktokFps, FALLBACK_SITE.apiEndpoints.tiktokFps)
      }
    };
  }

  var TRANSLATION_LANG_CODES = ["id", "en", "jv", "su", "ko", "ja", "th", "ar", "zh", "es", "ms"];

  function normalizeTranslations(raw) {
    var out = {};
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return out;
    TRANSLATION_LANG_CODES.forEach(function (code) {
      var entry = raw[code];
      if (!entry || typeof entry !== "object" || Array.isArray(entry)) return;
      var helpItemsStr = Array.isArray(entry.helpItems)
        ? entry.helpItems.map(function (l) { return String(l == null ? "" : l).trim(); }).filter(Boolean).join("\n")
        : (typeof entry.helpItems === "string" ? entry.helpItems.trim() : "");
      var cleaned = {
        aboutTitle: typeof entry.aboutTitle === "string" ? entry.aboutTitle.trim() : "",
        aboutBody: sanitizeAboutBody(entry.aboutBody, ""),
        helpTitle: typeof entry.helpTitle === "string" ? entry.helpTitle.trim() : "",
        helpIntro: typeof entry.helpIntro === "string" ? entry.helpIntro.trim() : "",
        helpItems: helpItemsStr,
        manualAbout: Boolean(entry.manualAbout),
        manualHelp: Boolean(entry.manualHelp),
        updatedAt: typeof entry.updatedAt === "string" ? entry.updatedAt.trim() : ""
      };
      var hasAnyContent = Boolean(
        cleaned.aboutTitle || cleaned.aboutBody || cleaned.helpTitle ||
        cleaned.helpIntro || cleaned.helpItems || cleaned.manualAbout || cleaned.manualHelp
      );
      if (hasAnyContent) out[code] = cleaned;
    });
    return out;
  }

  function parseHelpItemsText(raw) {
    var src = Array.isArray(raw) ? raw.join("\n") : String(raw == null ? "" : raw);
    return src
      .split(/\r?\n/)
      .map(function (line) {
        return line.replace(/^\s*(?:[-*•]|\d+[.)])\s+/, "").trim();
      })
      .filter(Boolean);
  }

  function normalizeCompareText(str) {
    return String(str == null ? "" : str).replace(/\s+/g, " ").trim().toLowerCase();
  }

  function isDefaultLockHint(text) {
    var norm = normalizeCompareText(text);
    if (!norm) return true;
    return norm === normalizeCompareText(FALLBACK_SITE.texts.lockHint);
  }

  function isDefaultFrequentTitle(text) {
    var norm = normalizeCompareText(text);
    if (!norm) return true;
    return norm === normalizeCompareText(FALLBACK_SITE.texts.frequentTitle);
  }

  function isDefaultAbout(title, body) {
    if (title && typeof title === "object") {
      body = title.aboutBody;
      title = title.aboutTitle;
    }
    var normTitle = normalizeCompareText(title);
    var normBody = normalizeCompareText(body);
    var defTitle = normalizeCompareText(FALLBACK_SITE.texts.aboutTitle);
    var defBody = normalizeCompareText(FALLBACK_SITE.texts.aboutBody);
    var titleOk = !normTitle || normTitle === defTitle;
    var bodyOk = !normBody || normBody === defBody;
    return titleOk && bodyOk;
  }

  function isDefaultHelp(title, intro, itemsText) {
    if (title && typeof title === "object") {
      intro = title.helpIntro;
      itemsText = title.helpItems;
      title = title.helpTitle;
    }
    var normTitle = normalizeCompareText(title);
    var normIntro = normalizeCompareText(intro);
    var normItems = normalizeCompareText(itemsText);
    var defTitle = normalizeCompareText(FALLBACK_SITE.texts.helpTitle);
    var defIntro = normalizeCompareText(FALLBACK_SITE.texts.helpIntro);
    var defItems = normalizeCompareText(FALLBACK_SITE.texts.helpItems);
    var legacyItems = normalizeCompareText(
      "Klik folder untuk melihat isinya, lalu klik aplikasi untuk membukanya.\nTombol launcher di shelf bawah membuka semua aplikasi dan kolom cari.\nAplikasi yang sering kamu buka muncul di strip Sering dibuka.\nAwan Method membuka Studio patch 1080p langsung di jendela ini.\nHalaman Admin untuk menambah proyek dan tool baru."
    );
    var titleOk = !normTitle || normTitle === defTitle;
    var introOk = !normIntro || normIntro === defIntro;
    var itemsOk = !normItems || normItems === defItems || normItems === legacyItems;
    return titleOk && introOk && itemsOk;
  }

  function getLocalizedFolderName(folder, langCode) {
    if (!folder || typeof folder !== "object") return "";
    var lang = resolveLang(langCode || loadLang());
    var rawName = typeof folder.name === "string" ? folder.name.trim() : "";
    var id = typeof folder.id === "string" ? folder.id.trim().toLowerCase() : "";
    if (id === "tiktok") return rawName || "TikTok";
    var defaults = {
      "proyek": { def: "Proyek", key: "folderProyek" },
      "video-tools": { def: "Video/Foto Tools", key: "folderVideoTools" },
      "tools-lain": { def: "Tools Lain", key: "folderToolsLain" }
    };
    var meta = defaults[id];
    if (meta && (!rawName || normalizeCompareText(rawName) === normalizeCompareText(meta.def))) {
      return t(meta.key, lang);
    }
    return rawName;
  }

  function getLocalizedFolderDesc(folder, langCode) {
    if (!folder || typeof folder !== "object") return "";
    var lang = resolveLang(langCode || loadLang());
    var rawDesc = typeof folder.desc === "string" ? folder.desc.trim() : "";
    var id = typeof folder.id === "string" ? folder.id.trim().toLowerCase() : "";
    var defaults = {
      "proyek": { def: "Proyek-proyek yang kubangun", key: "folderProyekDesc" },
      "tiktok": { def: "Unduh, analisis, dan patch video", key: "folderTiktokDesc" },
      "video-tools": { def: "Olah video dan foto langsung di browser", key: "folderVideoToolsDesc" },
      "tools-lain": { def: "Alight Motion, utilitas dokumen, dan tools kuliah", key: "folderToolsLainDesc" }
    };
    var meta = defaults[id];
    if (meta && (!rawDesc || normalizeCompareText(rawDesc) === normalizeCompareText(meta.def))) {
      return t(meta.key, lang);
    }
    return rawDesc;
  }

  function getLocalizedAbout(siteConfig, langCode) {
    var lang = resolveLang(langCode || loadLang());
    var norm = normalizeSite(siteConfig || FALLBACK_SITE);
    var txt = norm.texts;
    var entry = norm.translations && norm.translations[lang];
    var primaryTitle = txt.aboutTitle || FALLBACK_SITE.texts.aboutTitle;
    var primaryBody = txt.aboutBody || FALLBACK_SITE.texts.aboutBody;
    if (lang === "id") {
      if (entry && entry.manualAbout) {
        return {
          title: entry.aboutTitle || primaryTitle,
          body: entry.aboutBody || primaryBody,
          lang: lang,
          source: "manual"
        };
      }
      return { title: primaryTitle, body: primaryBody, lang: lang, source: "primary" };
    }
    if (entry && (entry.aboutTitle || entry.aboutBody)) {
      return {
        title: entry.aboutTitle || primaryTitle,
        body: entry.aboutBody || primaryBody,
        lang: lang,
        source: entry.manualAbout ? "manual" : "auto"
      };
    }
    var dict = I18N[lang];
    if (isDefaultAbout(primaryTitle, primaryBody) && dict && dict.aboutTitle && dict.aboutBody) {
      return {
        title: dict.aboutTitle,
        body: dict.aboutBody,
        lang: lang,
        source: "builtin"
      };
    }
    return { title: primaryTitle, body: primaryBody, lang: lang, source: "primary" };
  }

  function getLocalizedHelp(siteConfig, langCode) {
    var lang = resolveLang(langCode || loadLang());
    var norm = normalizeSite(siteConfig || FALLBACK_SITE);
    var txt = norm.texts;
    var entry = norm.translations && norm.translations[lang];
    var primaryTitle = txt.helpTitle || FALLBACK_SITE.texts.helpTitle;
    var primaryIntro = txt.helpIntro || FALLBACK_SITE.texts.helpIntro;
    var primaryItemsText = txt.helpItems || FALLBACK_SITE.texts.helpItems;

    if (lang === "id") {
      if (entry && entry.manualHelp) {
        var manualItemsText = entry.helpItems || primaryItemsText;
        return {
          title: entry.helpTitle || primaryTitle,
          intro: entry.helpIntro || primaryIntro,
          itemsText: manualItemsText,
          items: parseHelpItemsText(manualItemsText),
          lang: lang,
          source: "manual"
        };
      }
      return {
        title: primaryTitle,
        intro: primaryIntro,
        itemsText: primaryItemsText,
        items: parseHelpItemsText(primaryItemsText),
        lang: lang,
        source: "primary"
      };
    }

    if (entry && (entry.helpTitle || entry.helpIntro || entry.helpItems)) {
      var trItemsText = entry.helpItems || primaryItemsText;
      return {
        title: entry.helpTitle || primaryTitle,
        intro: entry.helpIntro || primaryIntro,
        itemsText: trItemsText,
        items: parseHelpItemsText(trItemsText),
        lang: lang,
        source: entry.manualHelp ? "manual" : "auto"
      };
    }

    var dict = I18N[lang];
    if (isDefaultHelp(primaryTitle, primaryIntro, primaryItemsText) && dict && dict.helpIntro && dict.helpFolders) {
      var builtInItems = [
        dict.helpFolders,
        dict.helpLauncher,
        dict.helpFrequent,
        dict.helpMethod,
        dict.helpAdmin
      ].filter(Boolean);
      return {
        title: dict.help || primaryTitle,
        intro: dict.helpIntro,
        itemsText: builtInItems.join("\n"),
        items: builtInItems,
        lang: lang,
        source: "builtin"
      };
    }

    return {
      title: primaryTitle,
      intro: primaryIntro,
      itemsText: primaryItemsText,
      items: parseHelpItemsText(primaryItemsText),
      lang: lang,
      source: "primary"
    };
  }

  /* ---------- Wrapper Fetch Aman (Tanpa Menimpa window.fetch) ---------- */

  function safeFetch(input, init, customFetch) {
    var globalObj = typeof globalThis !== "undefined" ? globalThis : (typeof window !== "undefined" ? window : null);
    var fn = typeof customFetch === "function"
      ? customFetch
      : (globalObj && typeof globalObj.fetch === "function" ? globalObj.fetch : (typeof fetch === "function" ? fetch : null));
    if (typeof fn !== "function") {
      return Promise.reject(new Error("Fetch API tidak tersedia"));
    }
    var opts = init && typeof init === "object" ? Object.assign({}, init) : {};
    var timeoutMs = Number(opts.timeoutMs) > 0 ? Number(opts.timeoutMs) : 0;
    if ("timeoutMs" in opts) delete opts.timeoutMs;
    var controller = (timeoutMs > 0 && !opts.signal && typeof AbortController === "function") ? new AbortController() : null;
    if (controller) opts.signal = controller.signal;
    var timer = controller ? setTimeout(function () { try { controller.abort(); } catch (e) {} }, timeoutMs) : null;
    var hasOpts = Object.keys(opts).length > 0;
    var callPromise;
    try {
      callPromise = typeof customFetch === "function"
        ? (hasOpts ? fn(input, opts) : fn(input))
        : (hasOpts ? fn.call(globalObj, input, opts) : fn.call(globalObj, input));
    } catch (syncErr) {
      if (timer) clearTimeout(timer);
      return Promise.reject(syncErr);
    }
    return Promise.resolve(callPromise).then(function (res) {
      if (timer) clearTimeout(timer);
      return res;
    }, function (err) {
      if (timer) clearTimeout(timer);
      throw err;
    });
  }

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
      var res = await safeFetch(url, { timeoutMs: ms }, typeof fetchImpl === "function" ? fetchImpl : null);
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

    // 1. Coba Google Translate GTX terlebih dulu (berhenti otomatis jika kena 429/CORS)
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
          // Terjemahkan per baris non-kosong agar jumlah baris tetap terjaga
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

    // 2. Cadangan: MyMemory API (gratis tanpa API key, CORS aktif, split per baris agar < 480 karakter)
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

    // 3. Offline / semua endpoint gagal -> pakai teks utama sebagai fallback
    return { text: raw, provider: "fallback", fallback: true };
  }

  async function autoTranslateContentBatch(primaryData, existingTranslations, options, fetchImpl) {
    var opts = options && typeof options === "object" ? options : {};
    var sourceLang = opts.sourceLang || "id";
    var scope = opts.scope === "about" || opts.scope === "help" ? opts.scope : "all";
    var forceOverwrite = Boolean(opts.forceOverwrite);
    var onProgress = typeof opts.onProgress === "function" ? opts.onProgress : null;
    var targetLangs = Array.isArray(opts.targetLangs) && opts.targetLangs.length
      ? opts.targetLangs.filter(function (c) { return TRANSLATION_LANG_CODES.indexOf(c) !== -1 && c !== sourceLang; })
      : TRANSLATION_LANG_CODES.filter(function (c) { return c !== sourceLang; });

    var baseTranslations = normalizeTranslations(existingTranslations || {});
    var src = primaryData && typeof primaryData === "object" ? primaryData : {};
    var pAboutTitle = typeof src.aboutTitle === "string" ? src.aboutTitle.trim() : "";
    var pAboutBody = typeof src.aboutBody === "string" ? src.aboutBody.trim() : "";
    var pHelpTitle = typeof src.helpTitle === "string" ? src.helpTitle.trim() : "";
    var pHelpIntro = typeof src.helpIntro === "string" ? src.helpIntro.trim() : "";
    var pHelpItems = typeof src.helpItems === "string" ? src.helpItems.trim() : "";

    var total = targetLangs.length;
    var completed = 0;
    var translatedCount = 0;
    var fallbackCount = 0;
    var skippedManualCount = 0;
    var nowIso = new Date().toISOString();
    var providerState = { gtxBlocked: false, myMemoryBlocked: false };

    async function processOneLang(lang) {
      var prev = baseTranslations[lang] ? Object.assign({}, baseTranslations[lang]) : {
        aboutTitle: "", aboutBody: "", helpTitle: "", helpIntro: "", helpItems: "",
        manualAbout: false, manualHelp: false, updatedAt: ""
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

      if (scope === "all" || scope === "help") {
        if (prev.manualHelp && !forceOverwrite) {
          langSkipped = true;
        } else {
          var rHelpTitle = await translateTextClient(pHelpTitle, sourceLang, lang, fetchImpl, { providerState: providerState });
          var rHelpIntro = await translateTextClient(pHelpIntro, sourceLang, lang, fetchImpl, { providerState: providerState });
          var rHelpItems = await translateTextClient(pHelpItems, sourceLang, lang, fetchImpl, { preserveLines: true, providerState: providerState });
          prev.helpTitle = rHelpTitle.text || pHelpTitle;
          prev.helpIntro = rHelpIntro.text || pHelpIntro;
          prev.helpItems = rHelpItems.text || pHelpItems;
          prev.manualHelp = false;
          if (rHelpTitle.fallback || rHelpIntro.fallback || rHelpItems.fallback) langHadFallback = true;
          if (!rHelpTitle.fallback || !rHelpIntro.fallback || !rHelpItems.fallback) langHadTranslation = true;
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

    // Proses bahasa pertama lebih dulu agar deteksi rate-limit/CORS provider terjadi maksimal sekali
    if (targetLangs.length > 0) {
      await processOneLang(targetLangs[0]);
    }

    // Sisa bahasa diproses paralel terbatas (maks 3 worker) supaya cepat dan ramah rate-limit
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
      translations: normalizeTranslations(baseTranslations),
      stats: {
        total: total,
        translatedCount: translatedCount,
        fallbackCount: fallbackCount,
        skippedManualCount: skippedManualCount
      }
    };
  }

  function normalizeProject(raw, index) {
    var p = raw && typeof raw === "object" ? raw : {};
    var name = typeof p.name === "string" && p.name.trim() ? p.name.trim() : "Proyek tanpa nama";
    var links = Array.isArray(p.links)
      ? p.links.filter(function (l) { return l && typeof l.url === "string" && safeUrl(l.url); })
          .map(function (l) { var clean = safeUrl(l.url); return { label: typeof l.label === "string" && l.label.trim() ? l.label.trim() : clean, url: clean }; })
      : [];
    var url = safeUrl(typeof p.url === "string" ? p.url : (links[0] ? links[0].url : ""));
    var repo = safeUrl(typeof p.repo === "string" ? p.repo : "");
    var rawIcon = typeof p.icon === "string" && p.icon.trim() ? p.icon.trim() : "";
    if (rawIcon === "spark") rawIcon = "method";
    var id = typeof p.id === "string" && p.id.trim() ? p.id.trim() : slugify(name) + "-" + index;
    var builtinUrl = resolveBuiltinToolUrl({ id: id, name: name, url: url });
    if (!url && builtinUrl) url = builtinUrl;
    var type = typeof p.type === "string" && p.type.trim() ? p.type.trim() : "";
    if (isLocalToolHtmlUrl(url) && type !== "method") {
      type = "local";
    } else if (!type) {
      if (id === "awan-method-studio") type = "method";
      else if (/^https?:\/\//i.test(url)) type = "external";
      else if (url) type = "local";
      else type = "info";
    }
    var comingSoon = typeof p.comingSoon === "boolean" ? p.comingSoon : (type === "soon");
    var localFileName = typeof p.localFileName === "string" ? p.localFileName.trim() : "";
    var defaultAllowNewTab = !(id === "awan-method-studio" || type === "method");
    var allowNewTab = typeof p.allowNewTab === "boolean" ? p.allowNewTab : defaultAllowNewTab;
    return {
      id: id,
      name: name,
      short: typeof p.short === "string" ? p.short.trim() : "",
      long: typeof p.long === "string" ? p.long.trim() : "",
      category: typeof p.category === "string" && p.category.trim() ? p.category.trim() : "Lainnya",
      icon: rawIcon,
      type: type,
      comingSoon: comingSoon,
      allowNewTab: allowNewTab,
      localFileName: localFileName,
      url: url,
      repo: repo,
      status: STATUSES.indexOf(p.status) !== -1 ? p.status : "Aktif",
      tags: Array.isArray(p.tags) ? p.tags.map(function (t) { return String(t).trim(); }).filter(Boolean) : [],
      links: links
    };
  }

  function normalizeTool(raw, index) {
    var t = raw && typeof raw === "object" ? raw : {};
    var name = typeof t.name === "string" && t.name.trim() ? t.name.trim() : "Tool tanpa nama";
    var rawIcon = typeof t.icon === "string" && t.icon.trim() ? t.icon.trim() : "default";
    if (rawIcon === "spark") rawIcon = "method";
    var rawType = typeof t.type === "string" ? t.type : "soon";
    var id = typeof t.id === "string" && t.id.trim() ? t.id.trim() : slugify(name) + "-" + index;
    var url = safeUrl(typeof t.url === "string" ? t.url : "");
    var builtinUrl = resolveBuiltinToolUrl({ id: id, name: name, url: url });
    var wasLegacyPlaceholder = rawType === "ffmpeg" || rawType === "tiktok-downloader" || rawType === "tiktok-analyzer" || (!url && rawType === "soon");
    if (builtinUrl && !/^https?:\/\//i.test(url)) {
      if (!url || wasLegacyPlaceholder) {
        url = builtinUrl;
        rawType = (id === "tiktok-method" || id === "awan-method-studio") ? "method" : "local";
      }
    }
    if (isLocalToolHtmlUrl(url) && rawType !== "method") {
      rawType = "local";
    }
    var comingSoon = typeof t.comingSoon === "boolean"
      ? (wasLegacyPlaceholder && builtinUrl ? false : t.comingSoon)
      : (rawType === "soon");
    var defaultAllowNewTab = !(id === "tiktok-method" || id === "awan-method-studio" || rawType === "method");
    var allowNewTab = typeof t.allowNewTab === "boolean" ? t.allowNewTab : defaultAllowNewTab;
    var localFileName = typeof t.localFileName === "string" ? t.localFileName.trim() : "";
    return {
      id: id,
      name: name,
      desc: typeof t.desc === "string" ? t.desc.trim() : "",
      icon: rawIcon,
      type: rawType,
      comingSoon: comingSoon,
      allowNewTab: allowNewTab,
      localFileName: localFileName,
      job: typeof t.job === "string" ? t.job : "",
      note: typeof t.note === "string" ? t.note : "",
      url: url,
      repo: safeUrl(typeof t.repo === "string" ? t.repo : "")
    };
  }

  function normalizeFolder(raw, index) {
    var f = raw && typeof raw === "object" ? raw : {};
    var name = typeof f.name === "string" && f.name.trim() ? f.name.trim() : "Folder tanpa nama";
    return {
      id: typeof f.id === "string" && f.id.trim() ? f.id.trim() : slugify(name) + "-" + index,
      name: name,
      color: ["green", "pink", "violet", "amber"].indexOf(f.color) !== -1 ? f.color : "green",
      icon: typeof f.icon === "string" && f.icon.trim() ? f.icon.trim() : "folder",
      desc: typeof f.desc === "string" ? f.desc.trim() : "",
      kind: f.kind === "tools" ? "tools" : "projects",
      tools: Array.isArray(f.tools) ? f.tools.map(function (t, i) { return normalizeTool(t, i); }) : []
    };
  }

  function normalizeProjects(raw) {
    if (raw && Array.isArray(raw.projects)) return raw.projects.map(function (p, i) { return normalizeProject(p, i); });
    if (!Array.isArray(raw)) return null;
    return raw.map(function (p, i) { return normalizeProject(p, i); });
  }

  function normalizeFolders(raw) {
    if (raw && Array.isArray(raw.folders)) return raw.folders.map(function (f, i) { return normalizeFolder(f, i); });
    if (Array.isArray(raw)) return raw.map(function (f, i) { return normalizeFolder(f, i); });
    return null;
  }

  /* ---------- Memuat dan menyimpan ---------- */

  function readSaved(key, normalizer) {
    try {
      var saved = localStorage.getItem(key);
      if (saved) {
        var parsed = normalizer(JSON.parse(saved));
        if (parsed) return parsed;
      }
    } catch (e) { console.warn("Gagal membaca data tersimpan:", e); }
    return null;
  }

  /* ---------- Sinkronisasi Cloud Supabase (tabel site_config id='main') ---------- */

  var remoteBundlePromise = null;

  function waitForSupabase(timeoutMs) {
    if (typeof window === "undefined") return Promise.resolve(null);
    if (window.AwanSupabase) return Promise.resolve(window.AwanSupabase);
    return new Promise(function (resolve) {
      var done = false;
      var timer = window.setTimeout(function () {
        if (done) return;
        done = true;
        resolve(window.AwanSupabase || null);
      }, Number(timeoutMs) > 0 ? Number(timeoutMs) : 1600);
      function onReady() {
        if (done) return;
        done = true;
        window.clearTimeout(timer);
        resolve(window.AwanSupabase || null);
      }
      window.addEventListener("awan-supabase-ready", onReady, { once: true });
    });
  }

  function parseRemoteBundleData(rawData) {
    if (!rawData || typeof rawData !== "object" || Array.isArray(rawData)) return null;
    var hasNested = Boolean(rawData.site || Array.isArray(rawData.folders) || Array.isArray(rawData.projects));
    var siteObj = hasNested
      ? (rawData.site ? normalizeSite(rawData.site) : null)
      : ((rawData.texts || rawData.socials || rawData.avatar !== undefined || rawData.gallery) ? normalizeSite(rawData) : null);
    var foldersArr = Array.isArray(rawData.folders) ? normalizeFolders(rawData.folders) : null;
    var projectsArr = Array.isArray(rawData.projects) ? normalizeProjects(rawData.projects) : null;
    var localHtmlObj = (rawData.localHtml && typeof rawData.localHtml === "object" && !Array.isArray(rawData.localHtml))
      ? rawData.localHtml
      : null;
    return {
      site: siteObj,
      folders: foldersArr,
      projects: projectsArr,
      localHtml: localHtmlObj
    };
  }

  function loadRemoteConfigBundle(forceRefresh) {
    if (remoteBundlePromise && !forceRefresh) return remoteBundlePromise;
    remoteBundlePromise = (async function () {
      var sb = await waitForSupabase(1600);
      if (!sb || !sb.isConfigured()) return null;
      var res = await sb.fetchSiteConfig();
      if (!res || !res.ok || !res.exists || !res.data) return null;
      var parsed = parseRemoteBundleData(res.data);
      if (!parsed) return null;
      if (parsed.site) saveSite(parsed.site);
      if (parsed.folders) saveFolders(parsed.folders);
      if (parsed.projects) saveProjects(parsed.projects);
      if (parsed.localHtml) saveLocalHtmlMap(parsed.localHtml);
      return parsed;
    })().catch(function () {
      return null;
    });
    return remoteBundlePromise;
  }

  async function saveCloudConfig(bundle) {
    var sb = await waitForSupabase(2000);
    if (!sb || !sb.isConfigured()) {
      return { ok: false, error: "Supabase belum dikonfigurasi." };
    }
    var payload = {
      site: normalizeSite((bundle && bundle.site) || FALLBACK_SITE),
      folders: Array.isArray(bundle && bundle.folders) ? normalizeFolders(bundle.folders) : [],
      projects: Array.isArray(bundle && bundle.projects) ? normalizeProjects(bundle.projects) : [],
      localHtml: (bundle && bundle.localHtml && typeof bundle.localHtml === "object") ? bundle.localHtml : {},
      updatedAt: new Date().toISOString()
    };
    var res = await sb.upsertSiteConfig(payload);
    if (res && res.ok) {
      remoteBundlePromise = Promise.resolve({
        site: payload.site,
        folders: payload.folders,
        projects: payload.projects,
        localHtml: payload.localHtml
      });
    }
    return res || { ok: false, error: "Gagal menyimpan ke Supabase." };
  }

  async function loadProjects() {
    fallbackStatus.projects = false;
    var remote = await loadRemoteConfigBundle(false);
    if (remote && remote.projects && remote.projects.length) return remote.projects;
    var saved = readSaved(DATA_KEY, normalizeProjects);
    if (saved) return saved;
    try {
      var res = await safeFetch("data/projects.json");
      if (res.ok) {
        var parsed = normalizeProjects(await res.json());
        if (parsed) return parsed;
      }
    } catch (e) { console.warn("Gagal memuat data/projects.json, memakai data cadangan:", e); }
    fallbackStatus.projects = true;
    return FALLBACK_PROJECTS.map(function (p, i) { return normalizeProject(p, i); });
  }

  async function loadFolders() {
    fallbackStatus.folders = false;
    var remote = await loadRemoteConfigBundle(false);
    if (remote && remote.folders && remote.folders.length) return remote.folders;
    var saved = readSaved(TOOLS_KEY, normalizeFolders);
    if (saved) return saved;
    var sources = ["data/folders.json", "data/tools.json"];
    for (var i = 0; i < sources.length; i++) {
      try {
        var res = await safeFetch(sources[i]);
        if (res.ok) {
          var parsed = normalizeFolders(await res.json());
          if (parsed) return parsed;
        }
      } catch (e) {
        if (i === sources.length - 1) console.warn("Gagal memuat data/tools.json, memakai data cadangan:", e);
      }
    }
    fallbackStatus.folders = true;
    return FALLBACK_FOLDERS.map(function (f, i) { return normalizeFolder(f, i); });
  }

  function migrateLegacyAboutStorage() {
    try {
      var raw = localStorage.getItem(SITE_KEY);
      if (!raw || !LEGACY_ABOUT_BIO_RX.test(raw)) return;
      var parsed = JSON.parse(raw);
      var cleaned = normalizeSite(parsed);
      localStorage.setItem(SITE_KEY, JSON.stringify(cleaned));
    } catch (e) {}
  }

  migrateLegacyAboutStorage();

  async function loadSite() {
    fallbackStatus.site = false;
    migrateLegacyAboutStorage();
    var remote = await loadRemoteConfigBundle(false);
    if (remote && remote.site) return remote.site;
    var saved = readSaved(SITE_KEY, normalizeSite);
    if (saved) return saved;
    var sources = ["data/profile.json", "data/site.json"];
    for (var i = 0; i < sources.length; i++) {
      try {
        var res = await safeFetch(sources[i]);
        if (res.ok) {
          var parsed = normalizeSite(await res.json());
          if (parsed) return parsed;
        }
      } catch (e) {
        if (i === sources.length - 1) console.warn("Gagal memuat data/site.json, memakai data cadangan:", e);
      }
    }
    fallbackStatus.site = true;
    return normalizeSite(FALLBACK_SITE);
  }

  function usedFallback() {
    return !!(fallbackStatus.projects || fallbackStatus.folders);
  }

  function saveProjects(projects) {
    try { localStorage.setItem(DATA_KEY, JSON.stringify(projects)); return true; } catch (e) { return false; }
  }
  function saveFolders(folders) {
    try { localStorage.setItem(TOOLS_KEY, JSON.stringify({ folders: folders })); return true; } catch (e) { return false; }
  }
  function saveSite(site) {
    try { localStorage.setItem(SITE_KEY, JSON.stringify(normalizeSite(site))); return true; } catch (e) { return false; }
  }
  function clearSavedProjects() { try { localStorage.removeItem(DATA_KEY); } catch (e) {} }
  function clearSavedFolders() { try { localStorage.removeItem(TOOLS_KEY); } catch (e) {} }
  function clearSavedSite() { try { localStorage.removeItem(SITE_KEY); } catch (e) {} }

  /* ---------- Penyimpanan file proyek HTML lokal (unggahan Admin) ---------- */

  function loadLocalHtmlMap() {
    try {
      var raw = localStorage.getItem(LOCAL_HTML_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) return parsed;
      }
    } catch (e) {}
    return {};
  }
  function saveLocalHtmlMap(map) {
    try {
      localStorage.setItem(LOCAL_HTML_KEY, JSON.stringify(map || {}));
      return true;
    } catch (e) {
      return false;
    }
  }
  function getLocalHtml(pathKey) {
    if (!pathKey || typeof pathKey !== "string") return "";
    var map = loadLocalHtmlMap();
    return typeof map[pathKey.trim()] === "string" ? map[pathKey.trim()] : "";
  }
  function setLocalHtml(pathKey, htmlContent) {
    if (!pathKey || typeof pathKey !== "string" || typeof htmlContent !== "string") return false;
    var map = loadLocalHtmlMap();
    map[pathKey.trim()] = htmlContent;
    return saveLocalHtmlMap(map);
  }
  function removeLocalHtml(pathKey) {
    if (!pathKey || typeof pathKey !== "string") return;
    var map = loadLocalHtmlMap();
    if (Object.prototype.hasOwnProperty.call(map, pathKey.trim())) {
      delete map[pathKey.trim()];
      saveLocalHtmlMap(map);
    }
  }
  function clearLocalHtml() {
    try { localStorage.removeItem(LOCAL_HTML_KEY); } catch (e) {}
  }

  /* ---------- Utilitas urutan manual & urut otomatis ---------- */

  function moveItem(list, index, delta) {
    if (!Array.isArray(list)) return [];
    var copy = list.slice();
    var target = index + delta;
    if (index < 0 || index >= copy.length || target < 0 || target >= copy.length) return copy;
    var tmp = copy[index];
    copy[index] = copy[target];
    copy[target] = tmp;
    return copy;
  }

  function sortFoldersAuto(folderList, mode, projectsCount) {
    if (!Array.isArray(folderList)) return [];
    var copy = folderList.slice();
    function itemCount(f) {
      return f && f.kind === "projects" ? (Number(projectsCount) || 0) : ((f && Array.isArray(f.tools)) ? f.tools.length : 0);
    }
    copy.sort(function (a, b) {
      if (mode === "count") {
        var diff = itemCount(b) - itemCount(a);
        if (diff !== 0) return diff;
      }
      return String((a && a.name) || "").localeCompare(String((b && b.name) || ""), "id", { sensitivity: "base" });
    });
    return copy;
  }

  /* ---------- Tema dan skema ---------- */

  function loadTheme() {
    var saved = null;
    try { saved = localStorage.getItem(THEME_KEY); } catch (e) {}
    return saved === "brutalist" || saved === "material" ? saved : "material";
  }
  function saveTheme(theme) { try { localStorage.setItem(THEME_KEY, theme); } catch (e) {} }
  function loadScheme() {
    var saved = null;
    try { saved = localStorage.getItem(SCHEME_KEY); } catch (e) {}
    return saved === "dark" || saved === "light" ? saved : "dark";
  }
  function saveScheme(scheme) { try { localStorage.setItem(SCHEME_KEY, scheme); } catch (e) {} }
  var viewTransitionSeq = 0;
  function resolveRevealOrigin(options) {
    var vw = window.innerWidth || document.documentElement.clientWidth || 0;
    var vh = window.innerHeight || document.documentElement.clientHeight || 0;
    var x = vw / 2;
    var y = vh / 2;
    var ev = options && options.event;
    var el = options && options.originEl;
    if (ev && typeof ev.clientX === "number" && typeof ev.clientY === "number" && (ev.clientX !== 0 || ev.clientY !== 0)) {
      x = ev.clientX;
      y = ev.clientY;
    } else if (el && typeof el.getBoundingClientRect === "function") {
      var rect = el.getBoundingClientRect();
      if (rect.width > 0 || rect.height > 0) {
        x = rect.left + rect.width / 2;
        y = rect.top + rect.height / 2;
      }
    }
    var maxRadius = Math.hypot(Math.max(x, vw - x), Math.max(y, vh - y));
    return { x: x, y: y, maxRadius: maxRadius };
  }
  function runViewTransition(mutateFn, options) {
    if (typeof mutateFn !== "function") return;
    var reduce = false;
    try {
      reduce = Boolean(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    } catch (e) {}
    var root = document.documentElement;
    if (
      reduce ||
      typeof document.startViewTransition !== "function" ||
      typeof root.animate !== "function"
    ) {
      mutateFn();
      return;
    }
    var mode = (options && options.type) || "fade";
    var duration = (options && options.duration) || (mode === "circle" ? 550 : 420);
    var easing = (options && options.easing) || "cubic-bezier(0.22, 1, 0.36, 1)";
    var origin = mode === "circle" ? resolveRevealOrigin(options) : null;
    var mySeq = ++viewTransitionSeq;
    root.classList.add("is-theme-transitioning");
    var cleanup = function () {
      if (viewTransitionSeq === mySeq) {
        root.classList.remove("is-theme-transitioning");
      }
    };
    try {
      var transition = document.startViewTransition(function () {
        mutateFn();
      });
      if (transition && transition.ready && typeof transition.ready.then === "function") {
        transition.ready.then(function () {
          if (mode === "circle" && origin) {
            root.animate(
              {
                clipPath: [
                  "circle(0px at " + origin.x + "px " + origin.y + "px)",
                  "circle(" + origin.maxRadius + "px at " + origin.x + "px " + origin.y + "px)"
                ]
              },
              {
                duration: duration,
                easing: easing,
                fill: "both",
                pseudoElement: "::view-transition-new(root)"
              }
            );
          } else {
            root.animate(
              { opacity: [0, 1] },
              {
                duration: duration,
                easing: easing,
                fill: "both",
                pseudoElement: "::view-transition-new(root)"
              }
            );
          }
        }, function () {});
      }
      if (transition && transition.finished && typeof transition.finished.then === "function") {
        transition.finished.then(cleanup, cleanup);
      } else {
        window.setTimeout(cleanup, duration + 100);
      }
    } catch (e) {
      cleanup();
      mutateFn();
    }
  }
  function applyTheme(theme, scheme) {
    var root = document.documentElement;
    root.setAttribute("data-theme", theme);
    root.setAttribute("data-scheme", scheme);
    document.querySelectorAll("[data-theme-btn]").forEach(function (btn) {
      btn.setAttribute("aria-pressed", btn.getAttribute("data-theme-btn") === theme ? "true" : "false");
    });
    var toggle = document.getElementById("scheme-toggle");
    if (toggle) {
      toggle.setAttribute("aria-pressed", scheme === "dark" ? "true" : "false");
      toggle.setAttribute("aria-label", scheme === "dark" ? t("lightMode") : t("darkMode"));
      toggle.setAttribute("title", scheme === "dark" ? t("lightMode") : t("darkMode"));
    }
  }

  /* ---------- Bahasa (i18n) ---------- */

  var LANG_KEY = "awan-lang";
  var LANGS = [
    { code: "auto", label: "Auto" },
    { code: "id", label: "Bahasa Indonesia" },
    { code: "en", label: "English" },
    { code: "jv", label: "Basa Jawa" },
    { code: "su", label: "Basa Sunda" },
    { code: "ko", label: "한국어" },
    { code: "ja", label: "日本語" },
    { code: "th", label: "ไทย" },
    { code: "ar", label: "العربية" },
    { code: "zh", label: "中文" },
    { code: "es", label: "Español" },
    { code: "ms", label: "Bahasa Melayu" }
  ];

  var HELLO_GREETINGS = [
    { code: "id", text: "Halo", lang: "Bahasa Indonesia", hand: true },
    { code: "en", text: "Hello", lang: "English", hand: true },
    { code: "jv", text: "Sugeng rawuh", lang: "Basa Jawa", hand: true },
    { code: "su", text: "Wilujeng sumping", lang: "Basa Sunda", hand: true },
    { code: "ko", text: "안녕하세요", lang: "한국어", hand: false },
    { code: "ja", text: "こんにちは", lang: "日本語", hand: false },
    { code: "th", text: "สวัสดี", lang: "ไทย", hand: false },
    { code: "ar", text: "مرحبا", lang: "العربية", hand: false },
    { code: "zh", text: "你好", lang: "中文", hand: false },
    { code: "es", text: "Hola", lang: "Español", hand: true },
    { code: "ms", text: "Hai", lang: "Bahasa Melayu", hand: true }
  ];

  var I18N = {
    id: {
      search: "Cari", settings: "Pengaturan", language: "Bahasa", palette: "Warna tema", style: "Gaya", scheme: "Skema",
      back: "Kembali", next: "Lanjut", open: "Buka", close: "Tutup", folders: "Folder", projects: "Proyek", tools: "Tools",
      photoPreview: "Pratinjau foto", prevPhoto: "Foto sebelumnya", nextPhoto: "Foto berikutnya",
      classesToday: "Kelas hari ini", noClasses: "Tidak ada kelas hari ini", comingSoon: "Segera hadir",
      admin: "Admin", about: "Tentang", contact: "Kontak", allApps: "Semua aplikasi", cover: "Layar kunci",
      darkMode: "Mode gelap", lightMode: "Mode terang", openHub: "Buka Hub", signIn: "Masuk",
      lockHint: "Tekan Enter atau klik Masuk",
      greetMorning: "Selamat pagi.", greetAfternoon: "Selamat siang.", greetEvening: "Selamat sore.", greetNight: "Selamat malam.",
      weatherLoading: "Memuat cuaca...", weatherUnavailable: "Cuaca tidak tersedia", useGps: "Gunakan GPS", gpsLocating: "Mencari GPS...", gpsLocation: "Lokasi GPS",
      weatherClearDay: "Cerah", weatherClearNight: "Cerah malam", weatherMostlyClearDay: "Sebagian besar cerah", weatherMostlyClearNight: "Malam cerah",
      weatherPartlyCloudy: "Cerah berawan", weatherCloudy: "Berawan", weatherFog: "Berkabut", weatherDrizzle: "Gerimis",
      weatherLightRain: "Hujan ringan", weatherHeavyRain: "Hujan lebat", weatherSnow: "Bersalju", weatherStorm: "Badai petir",
      profilePhoto: "Foto profil", choosePhoto: "Pilih foto", removePhoto: "Hapus foto",
      adminPinTitle: "Akses Admin", adminPinDesc: "Masukkan PIN untuk membuka mode Admin.", adminPinLabel: "PIN Admin", adminPinSubmit: "Verifikasi", adminPinWrong: "PIN salah. Coba lagi.",
      searchPlaceholder: "Ketik nama aplikasi...", launcher: "Peluncur", openNewTab: "Buka di tab baru",
      methodFallback: "Studio tidak bisa dimuat di jendela ini.", frequent: "Sering dibuka",
      activeNow: "Lagi aktif", noActiveProjects: "Tidak ada proyek yang aktif saat ini",
      skipToFolders: "Lewati ke folder", settingsNote: "Pengaturan bahasa, gaya, skema, dan warna tema tersimpan di browser ini.",
      loadingApp: "Memuat aplikasi...", noResults: "Tidak ada aplikasi yang cocok.",
      emptyFolderTitle: "Folder ini kosong", emptyFolderDesc: "Tambah tool lewat halaman Admin.",
      noProjectsTitle: "Belum ada proyek", noProjectsDesc: "Tambah proyek lewat halaman Admin.",
      folderProyek: "Proyek", folderProyekDesc: "Proyek-proyek yang kubangun",
      folderTiktokDesc: "Unduh, analisis, dan patch video",
      folderVideoTools: "Video/Foto Tools", folderVideoToolsDesc: "Olah video dan foto langsung di browser",
      folderToolsLain: "Tools Lain", folderToolsLainDesc: "Alight Motion, utilitas dokumen, dan tools kuliah",
      aboutTitle: "Tentang Awan",
      aboutBody: "Halo, aku Awan! Salam kenal. Aku suka ngedit video sama ngoding, makanya aku bikin web ini buat nyimpen berbagai hasil proyekku. Sekalian, di sini juga aku isi banyak tools praktis biar urusan editing dan kerjaan kreatif sehari-hari jadi jauh lebih gampang. Semua tools di sini kubikin gratis buat dipakai siapa aja, dan kalau mau lihat kode sumber proyek web ini, langsung mampir ke GitHub-ku aja. Kalau ada kendala atau saran, hubungi sosial mediaku ya!",
      help: "Bantuan", helpIntro: "Cara memakai hub ini:",
      helpFolders: "Klik folder untuk melihat isinya, lalu klik aplikasi untuk membukanya.",
      helpLauncher: "Tombol launcher di shelf bawah membuka semua aplikasi dan kolom cari.",
      helpFrequent: "Aplikasi yang sering kamu buka muncul di strip Sering dibuka.",
      helpMethod: "Awan Method membuka Studio patch 1080p langsung di jendela ini.",
      helpAdmin: "Mode Admin tersembunyi untuk menambah folder, proyek, dan tool baru.",
      fallbackNotice: "Menampilkan data bawaan lokal.",
      photoMaxHint: "Maks. 3MB",
      photoTooLargeError: "Ukuran foto melebihi batas maksimal 3MB. Pilih foto yang lebih kecil.",
      photoInvalidTypeError: "Format berkas tidak didukung. Pilih gambar JPG, PNG, atau WebP.",
      cropTitleAvatar: "Edit & Potong Foto Profil",
      cropTitleFrame: "Edit & Potong Bingkai Foto",
      cropDragHint: "Geser foto dengan mouse atau jari untuk mengatur posisi",
      cropRatioCircle: "Rasio 1:1 (Lingkaran Profil)",
      cropRatioFrame: "Rasio 1:1 (Bingkai Slot)",
      cropZoom: "Zoom",
      cropRotate: "Putar 90°",
      cropReset: "Reset Posisi",
      cropCancel: "Batal",
      cropSkip: "Lewati",
      cropApply: "Terapkan & Simpan Potongan",
      cropEditExisting: "Potong Ulang",
      cropSavedAvatar: "Foto profil berhasil dipotong dan disimpan.",
      cropSavedFrame: "Foto bingkai berhasil dipotong dan ditambahkan ke galeri.",
      cropUpdatedFrame: "Potongan foto bingkai berhasil diperbarui.",
      cropLoadError: "Gagal memuat gambar untuk dipotong. Coba berkas lain."
    },
    en: {
      search: "Search", settings: "Settings", language: "Language", palette: "Theme color", style: "Style", scheme: "Theme",
      back: "Back", next: "Next", open: "Open", close: "Close", folders: "Folders", projects: "Projects", tools: "Tools",
      photoPreview: "Photo preview", prevPhoto: "Previous photo", nextPhoto: "Next photo",
      classesToday: "Classes today", noClasses: "No classes today", comingSoon: "Coming soon",
      admin: "Admin", about: "About", contact: "Contact", allApps: "All apps", cover: "Lock screen",
      darkMode: "Dark mode", lightMode: "Light mode", openHub: "Open Hub", signIn: "Sign in",
      lockHint: "Press Enter or click Sign in",
      greetMorning: "Good morning.", greetAfternoon: "Good afternoon.", greetEvening: "Good evening.", greetNight: "Good night.",
      weatherLoading: "Loading weather...", weatherUnavailable: "Weather unavailable", useGps: "Use GPS", gpsLocating: "Locating GPS...", gpsLocation: "GPS Location",
      weatherClearDay: "Clear", weatherClearNight: "Clear night", weatherMostlyClearDay: "Mostly clear", weatherMostlyClearNight: "Clear night",
      weatherPartlyCloudy: "Partly cloudy", weatherCloudy: "Cloudy", weatherFog: "Foggy", weatherDrizzle: "Drizzle",
      weatherLightRain: "Light rain", weatherHeavyRain: "Heavy rain", weatherSnow: "Snowy", weatherStorm: "Thunderstorm",
      profilePhoto: "Profile photo", choosePhoto: "Choose photo", removePhoto: "Remove photo",
      adminPinTitle: "Admin Access", adminPinDesc: "Enter PIN to unlock Admin mode.", adminPinLabel: "Admin PIN", adminPinSubmit: "Verify", adminPinWrong: "Incorrect PIN. Try again.",
      searchPlaceholder: "Type an app name...", launcher: "Launcher", openNewTab: "Open in new tab",
      methodFallback: "The Studio could not load in this window.", frequent: "Frequently opened",
      activeNow: "Active now", noActiveProjects: "No active projects right now",
      skipToFolders: "Skip to folders", settingsNote: "Language, style, theme, and color preferences are saved in this browser.",
      loadingApp: "Loading app...", noResults: "No matching apps found.",
      emptyFolderTitle: "This folder is empty", emptyFolderDesc: "Add tools from the Admin page.",
      noProjectsTitle: "No projects yet", noProjectsDesc: "Add projects from the Admin page.",
      folderProyek: "Projects", folderProyekDesc: "Projects I built",
      folderTiktokDesc: "Download, analyze, and patch videos",
      folderVideoTools: "Video/Photo Tools", folderVideoToolsDesc: "Edit videos and photos right in the browser",
      folderToolsLain: "Other Tools", folderToolsLainDesc: "Alight Motion, document utilities, and study tools",
      aboutTitle: "About Awan",
      aboutBody: "Hi, I am Awan! Nice to meet you. I love video editing and coding, which is why I built this website to collect my various projects. Along the way, I also packed it with practical tools to make daily editing and creative work much easier. Every tool here is completely free for anyone to use, and if you want to check out the source code of this web project, feel free to visit my GitHub. If you run into any issues or have suggestions, reach out on my social media!",
      help: "Help", helpIntro: "How to use this hub:",
      helpFolders: "Tap a folder to see what is inside, then tap an app to open it.",
      helpLauncher: "The launcher button on the bottom shelf opens all apps and search.",
      helpFrequent: "Apps you open often show up in the Frequently opened strip.",
      helpMethod: "Awan Method opens the 1080p patch Studio right in this window.",
      helpAdmin: "Hidden Admin mode lets you manage folders, projects, and tools.",
      fallbackNotice: "Showing built-in local data.",
      photoMaxHint: "Max 3MB",
      photoTooLargeError: "Photo exceeds the 3MB maximum size limit. Please choose a smaller image.",
      photoInvalidTypeError: "Unsupported file format. Please choose a JPG, PNG, or WebP image.",
      cropTitleAvatar: "Edit & Crop Profile Photo",
      cropTitleFrame: "Edit & Crop Frame Photo",
      cropDragHint: "Drag with mouse or finger to adjust position",
      cropRatioCircle: "1:1 Ratio (Profile Circle)",
      cropRatioFrame: "1:1 Ratio (Frame Slot)",
      cropZoom: "Zoom",
      cropRotate: "Rotate 90°",
      cropReset: "Reset Position",
      cropCancel: "Cancel",
      cropSkip: "Skip",
      cropApply: "Apply & Save Crop",
      cropEditExisting: "Recrop",
      cropSavedAvatar: "Profile photo cropped and saved.",
      cropSavedFrame: "Frame photo cropped and added to gallery.",
      cropUpdatedFrame: "Frame photo crop updated.",
      cropLoadError: "Failed to load image for cropping. Please try another file."
    },
    jv: {
      search: "Goleki", settings: "Setelan", language: "Basa", palette: "Werna tema", style: "Gaya", scheme: "Skema",
      back: "Bali", next: "Lanjut", open: "Bukak", close: "Tutup", folders: "Folder", projects: "Proyek", tools: "Piranti",
      photoPreview: "Pratinjau foto", prevPhoto: "Foto sadurunge", nextPhoto: "Foto sabanjure",
      classesToday: "Kelas dina iki", noClasses: "Ora ana kelas dina iki", comingSoon: "Enggal teka",
      admin: "Admin", about: "Babagan", contact: "Kontak", allApps: "Kabeh aplikasi", cover: "Layar kunci",
      darkMode: "Mode peteng", lightMode: "Mode padhang", openHub: "Bukak Hub", signIn: "Mlebu",
      lockHint: "Pencet Enter utawa klik Mlebu",
      greetMorning: "Sugeng enjang.", greetAfternoon: "Sugeng siang.", greetEvening: "Sugeng sonten.", greetNight: "Sugeng dalu.",
      weatherLoading: "Ngemuat cuaca...", weatherUnavailable: "Cuaca ora kasedhiya", useGps: "Gunakake GPS", gpsLocating: "Nggoleki GPS...", gpsLocation: "Lokasi GPS",
      weatherClearDay: "Cerah", weatherClearNight: "Wengi cerah", weatherMostlyClearDay: "Meh cerah", weatherMostlyClearNight: "Wengi cerah",
      weatherPartlyCloudy: "Cerah mendhung", weatherCloudy: "Mendhung", weatherFog: "Pedhut", weatherDrizzle: "Grimis",
      weatherLightRain: "Udan entheng", weatherHeavyRain: "Udan deres", weatherSnow: "Salju", weatherStorm: "Badai bledheg",
      profilePhoto: "Foto profil", choosePhoto: "Pilih foto", removePhoto: "Busak foto",
      adminPinTitle: "Akses Admin", adminPinDesc: "Lebokna PIN kanggo mbukak mode Admin.", adminPinLabel: "PIN Admin", adminPinSubmit: "Verifikasi", adminPinWrong: "PIN salah. Coba maneh.",
      searchPlaceholder: "Ketik jeneng aplikasi...", launcher: "Peluncur", openNewTab: "Bukak ing tab anyar",
      methodFallback: "Studio ora bisa dimuat ing jendela iki.", frequent: "Kerep dibukak",
      activeNow: "Lagi aktif", noActiveProjects: "Ora ana proyek sing aktif saiki",
      skipToFolders: "Langsung menyang folder", settingsNote: "Setelan basa, gaya, skema, lan werna tema kasimpen ing browser iki.",
      loadingApp: "Ngemuat aplikasi...", noResults: "Ora ana aplikasi sing cocok.",
      emptyFolderTitle: "Folder iki kosong", emptyFolderDesc: "Tambah piranti liwat kaca Admin.",
      noProjectsTitle: "Durung ana proyek", noProjectsDesc: "Tambah proyek liwat kaca Admin.",
      folderProyek: "Proyek", folderProyekDesc: "Proyek-proyek sing dakbangun",
      folderTiktokDesc: "Undhuh, analisis, lan patch video",
      folderVideoTools: "Piranti Video/Foto", folderVideoToolsDesc: "Olah video lan foto langsung ing browser",
      folderToolsLain: "Piranti Liyane", folderToolsLainDesc: "Alight Motion, piranti dokumen, lan piranti kuliah",
      aboutTitle: "Babagan Awan",
      aboutBody: "Halo, aku Awan! Salam kenal. Aku seneng ngedit video karo ngoding, mulane aku gawe web iki kanggo nyimpen maneka warna asil proyekku. Sisan, ing kene uga dakisi akeh tools praktis supaya urusan editing lan gawean kreatif saben dina dadi luwih gampang. Kabeh tools ing kene dakgawe gratis kanggo sapa wae, lan yen pengin ndeleng kode sumber proyek web iki, langsung mampir menyang GitHub-ku wae. Yen ana kendala utawa saran, hubungi sosial mediaku ya!",
      help: "Pitulung", helpIntro: "Cara nganggo hub iki:",
      helpFolders: "Klik folder kanggo ndeleng isine, banjur klik aplikasi kanggo mbukak.",
      helpLauncher: "Tombol peluncur ing ngisor mbukak kabeh aplikasi lan kothak goleki.",
      helpFrequent: "Aplikasi sing kerep kokbukak bakal metu ing baris Kerep dibukak.",
      helpMethod: "Awan Method mbukak Studio patch 1080p langsung ing jendela iki.",
      helpAdmin: "Mode Admin ndhelik kanggo nambah folder, proyek, lan piranti anyar.",
      fallbackNotice: "Nuduhake data gawan lokal.",
      photoMaxHint: "Maks. 3MB",
      photoTooLargeError: "Ukuran foto ngluwihi wates maksimal 3MB. Pilih foto sing luwih cilik.",
      photoInvalidTypeError: "Format berkas ora didhukung. Pilih gambar JPG, PNG, utawa WebP.",
      cropTitleAvatar: "Edit & Potong Foto Profil",
      cropTitleFrame: "Edit & Potong Bingkai Foto",
      cropDragHint: "Geser foto nganggo mouse utawa driji kanggo ngatur posisi",
      cropRatioCircle: "Rasio 1:1 (Bunderan Profil)",
      cropRatioFrame: "Rasio 1:1 (Slot Bingkai)",
      cropZoom: "Zoom",
      cropRotate: "Puter 90°",
      cropReset: "Reset Posisi",
      cropCancel: "Batal",
      cropSkip: "Liwati",
      cropApply: "Terapake & Simpen Potongan",
      cropEditExisting: "Potong Maneh",
      cropSavedAvatar: "Foto profil kasil dipotong lan disimpen.",
      cropSavedFrame: "Foto bingkai kasil dipotong lan ditambahake menyang galeri.",
      cropUpdatedFrame: "Potongan foto bingkai kasil dianyari.",
      cropLoadError: "Gagal ngemuat gambar kanggo dipotong. Coba berkas liyane."
    },
    su: {
      search: "Pilari", settings: "Setelan", language: "Basa", palette: "Warna tema", style: "Gaya", scheme: "Skema",
      back: "Balik", next: "Lanjut", open: "Buka", close: "Tutup", folders: "Folder", projects: "Proyek", tools: "Parabot",
      photoPreview: "Pratinjau poto", prevPhoto: "Poto sateuacanna", nextPhoto: "Poto salajengna",
      classesToday: "Kelas kiwari", noClasses: "Teu aya kelas kiwari", comingSoon: "Engke hadir",
      admin: "Admin", about: "Ngeunaan", contact: "Kontak", allApps: "Sadaya aplikasi", cover: "Layar konci",
      darkMode: "Mode poek", lightMode: "Mode caang", openHub: "Buka Hub", signIn: "Asup",
      lockHint: "Pencet Enter atanapi klik Asup",
      greetMorning: "Wilujeng enjing.", greetAfternoon: "Wilujeng siang.", greetEvening: "Wilujeng sonten.", greetNight: "Wilujeng wengi.",
      weatherLoading: "Ngamuat cuaca...", weatherUnavailable: "Cuaca teu sayogi", useGps: "Anggo GPS", gpsLocating: "Milari GPS...", gpsLocation: "Lokasi GPS",
      weatherClearDay: "Cerah", weatherClearNight: "Wengi cerah", weatherMostlyClearDay: "Kalolobaan cerah", weatherMostlyClearNight: "Wengi cerah",
      weatherPartlyCloudy: "Cerah mendung", weatherCloudy: "Mendung", weatherFog: "Halimun", weatherDrizzle: "Girimiis",
      weatherLightRain: "Hujan leutik", weatherHeavyRain: "Hujan gede", weatherSnow: "Salju", weatherStorm: "Badai gelap",
      profilePhoto: "Poto profil", choosePhoto: "Pilih poto", removePhoto: "Hapus poto",
      adminPinTitle: "Akses Admin", adminPinDesc: "Lebetkeun PIN kanggo muka mode Admin.", adminPinLabel: "PIN Admin", adminPinSubmit: "Verifikasi", adminPinWrong: "PIN lepat. Cobi deui.",
      searchPlaceholder: "Ketik ngaran aplikasi...", launcher: "Peluncur", openNewTab: "Buka dina tab anyar",
      methodFallback: "Studio teu bisa dimuat dina jandela ieu.", frequent: "Sering dibuka",
      activeNow: "Nuju aktif", noActiveProjects: "Teu aya proyek anu aktif ayeuna",
      skipToFolders: "Langsung kana folder", settingsNote: "Setelan basa, gaya, skema, sareng warna tema kasimpen dina browser ieu.",
      loadingApp: "Ngamuat aplikasi...", noResults: "Teu aya aplikasi anu cocog.",
      emptyFolderTitle: "Folder ieu kosong", emptyFolderDesc: "Tambah parabot tina kaca Admin.",
      noProjectsTitle: "Teu acan aya proyek", noProjectsDesc: "Tambah proyek tina kaca Admin.",
      folderProyek: "Proyek", folderProyekDesc: "Proyek-proyek anu didamel ku abdi",
      folderTiktokDesc: "Unduh, analisis, sareng patch video",
      folderVideoTools: "Parabot Video/Poto", folderVideoToolsDesc: "Olah video sareng poto langsung dina browser",
      folderToolsLain: "Parabot Sejenna", folderToolsLainDesc: "Alight Motion, parabot dokumen, sareng parabot kuliah",
      aboutTitle: "Ngeunaan Awan",
      aboutBody: "Halo, abdi Awan! Salam kenal. Abdi resep ngedit video sareng ngoding, ku kituna abdi ngadamel web ieu kanggo nyimpen rupa-rupa hasil proyek abdi. Sakalian, di dieu oge dieusi seueur tools praktis supados urusan editing sareng padamelan kreatif sapopoe janten langkung gampang. Sadaya tools di dieu didamel gratis kanggo dianggo ku saha wae, sareng upami hoyong ningali kode sumber proyek web ieu, mangga langsung mampir ka GitHub abdi. Upami aya kendala atanapi saran, hubungi sosial media abdi nya!",
      help: "Bantuan", helpIntro: "Cara nganggo hub ieu:",
      helpFolders: "Klik folder kanggo ningali eusina, teras klik aplikasi kanggo muka.",
      helpLauncher: "Tombol peluncur di handap muka sadaya aplikasi sareng kotak pilarian.",
      helpFrequent: "Aplikasi anu sering dibuka bakal mucunghul dina jajar Sering dibuka.",
      helpMethod: "Awan Method muka Studio patch 1080p langsung dina jandela ieu.",
      helpAdmin: "Mode Admin disumputkeun kanggo nambih folder, proyek, sareng parabot anyar.",
      fallbackNotice: "Nampilkeun data bawaan lokal.",
      photoMaxHint: "Maks. 3MB",
      photoTooLargeError: "Ukuran poto ngaleuwihan wates maksimal 3MB. Pilih poto anu langkung alit.",
      photoInvalidTypeError: "Format berkas teu dirojong. Pilih gambar JPG, PNG, atanapi WebP.",
      cropTitleAvatar: "Edit & Potong Poto Profil",
      cropTitleFrame: "Edit & Potong Bingkai Poto",
      cropDragHint: "Geser poto ku mouse atanapi ramo kanggo ngatur posisi",
      cropRatioCircle: "Rasio 1:1 (Buleudan Profil)",
      cropRatioFrame: "Rasio 1:1 (Slot Bingkai)",
      cropZoom: "Zoom",
      cropRotate: "Puter 90°",
      cropReset: "Reset Posisi",
      cropCancel: "Batal",
      cropSkip: "Liwat",
      cropApply: "Terapkeun & Simpen Potongan",
      cropEditExisting: "Potong Deui",
      cropSavedAvatar: "Poto profil hasil dipotong sareng disimpen.",
      cropSavedFrame: "Poto bingkai hasil dipotong sareng ditambahkeun kana galeri.",
      cropUpdatedFrame: "Potongan poto bingkai hasil diropéa.",
      cropLoadError: "Gagal ngamuat gambar kanggo dipotong. Cobi berkas sanesna."
    },
    ko: {
      search: "검색", settings: "설정", language: "언어", palette: "테마 색상", style: "스타일", scheme: "테마",
      back: "뒤로", next: "다음", open: "열기", close: "닫기", folders: "폴더", projects: "프로젝트", tools: "도구",
      photoPreview: "사진 미리보기", prevPhoto: "이전 사진", nextPhoto: "다음 사진",
      classesToday: "오늘 수업", noClasses: "오늘 수업 없음", comingSoon: "곧 출시",
      admin: "관리자", about: "정보", contact: "연락처", allApps: "모든 앱", cover: "잠금 화면",
      darkMode: "다크 모드", lightMode: "라이트 모드", openHub: "허브 열기", signIn: "들어가기",
      lockHint: "Enter 키를 누르거나 들어가기를 클릭하세요",
      greetMorning: "좋은 아침이에요.", greetAfternoon: "좋은 오후예요.", greetEvening: "좋은 저녁이에요.", greetNight: "좋은 밤이에요.",
      weatherLoading: "날씨 불러오는 중...", weatherUnavailable: "날씨 정보를 불러올 수 없음", useGps: "GPS 사용", gpsLocating: "GPS 위치 확인 중...", gpsLocation: "GPS 위치",
      weatherClearDay: "맑음", weatherClearNight: "맑은 밤", weatherMostlyClearDay: "대체로 맑음", weatherMostlyClearNight: "맑은 밤",
      weatherPartlyCloudy: "구름 조금", weatherCloudy: "흐림", weatherFog: "안개", weatherDrizzle: "이슬비",
      weatherLightRain: "약한 비", weatherHeavyRain: "강한 비", weatherSnow: "눈", weatherStorm: "뇌우",
      profilePhoto: "프로필 사진", choosePhoto: "사진 선택", removePhoto: "사진 삭제",
      adminPinTitle: "관리자 접근", adminPinDesc: "관리자 모드를 열려면 PIN을 입력하세요.", adminPinLabel: "관리자 PIN", adminPinSubmit: "확인", adminPinWrong: "PIN이 일치하지 않습니다. 다시 시도하세요.",
      searchPlaceholder: "앱 이름을 입력하세요...", launcher: "런처", openNewTab: "새 탭에서 열기",
      methodFallback: "이 창에서 스튜디오를 불러올 수 없습니다.", frequent: "자주 여는 앱",
      activeNow: "현재 활성", noActiveProjects: "현재 활성 프로젝트가 없습니다",
      skipToFolders: "폴더로 바로 이동", settingsNote: "언어, 스타일, 테마 및 색상 설정은 이 브라우저에 저장됩니다.",
      loadingApp: "앱 불러오는 중...", noResults: "일치하는 앱이 없습니다.",
      emptyFolderTitle: "이 폴더가 비어 있습니다", emptyFolderDesc: "관리자 페이지에서 도구를 추가하세요.",
      noProjectsTitle: "프로젝트가 아직 없습니다", noProjectsDesc: "관리자 페이지에서 프로젝트를 추가하세요.",
      folderProyek: "프로젝트", folderProyekDesc: "직접 만든 프로젝트 모음",
      folderTiktokDesc: "영상 다운로드, 분석 및 패치",
      folderVideoTools: "동영상/사진 도구", folderVideoToolsDesc: "브라우저에서 바로 동영상과 사진을 편집",
      folderToolsLain: "기타 도구", folderToolsLainDesc: "Alight Motion, 문서 유틸리티 및 학습 도구",
      aboutTitle: "Awan 소개",
      aboutBody: "안녕하세요, 저는 Awan입니다! 반가워요. 영상 편집과 코딩을 좋아해서 제가 만든 여러 프로젝트를 모아두려고 이 웹사이트를 만들었습니다. 더불어 일상적인 편집과 크리에이티브 작업을 훨씬 편하게 해줄 실용적인 도구들도 함께 채워 넣었어요. 이곳의 모든 도구는 누구나 무료로 사용할 수 있으며, 이 웹 프로젝트의 소스 코드가 궁금하다면 제 GitHub에 들러 주세요. 문제가 있거나 제안할 내용이 있다면 제 소셜 미디어로 연락해 주세요!",
      help: "도움말", helpIntro: "이 허브 사용 방법:",
      helpFolders: "폴더를 클릭해 내부 앱을 확인하고, 앱을 클릭해 바로 여세요.",
      helpLauncher: "하단 독의 런처 버튼으로 모든 앱과 검색창을 열 수 있습니다.",
      helpFrequent: "자주 여는 앱은 '자주 여는 앱' 영역에 자동으로 표시됩니다.",
      helpMethod: "Awan Method는 1080p 패치 스튜디오를 이 창에서 바로 실행합니다.",
      helpAdmin: "숨겨진 관리자 모드에서 폴더, 프로젝트, 새 도구를 관리할 수 있습니다.",
      fallbackNotice: "기본 로컬 데이터를 표시하고 있습니다.",
      photoMaxHint: "최대 3MB",
      photoTooLargeError: "사진 크기가 최대 제한인 3MB를 초과했습니다. 더 작은 이미지를 선택하세요.",
      photoInvalidTypeError: "지원되지 않는 파일 형식입니다. JPG, PNG 또는 WebP 이미지를 선택하세요.",
      cropTitleAvatar: "프로필 사진 편집 및 자르기",
      cropTitleFrame: "액자 사진 편집 및 자르기",
      cropDragHint: "마우스나 손가락으로 사진을 드래그해 위치를 조절하세요",
      cropRatioCircle: "1:1 비율 (원형 프로필)",
      cropRatioFrame: "1:1 비율 (액자 슬롯)",
      cropZoom: "확대",
      cropRotate: "90° 회전",
      cropReset: "위치 초기화",
      cropCancel: "취소",
      cropSkip: "건너뛰기",
      cropApply: "적용 및 자르기 저장",
      cropEditExisting: "다시 자르기",
      cropSavedAvatar: "프로필 사진이 잘리고 저장되었습니다.",
      cropSavedFrame: "액자 사진이 잘려 갤러리에 추가되었습니다.",
      cropUpdatedFrame: "액자 사진 자르기가 업데이트되었습니다.",
      cropLoadError: "자를 이미지를 불러오지 못했습니다. 다른 파일을 시도해 주세요."
    },
    ja: {
      search: "検索", settings: "設定", language: "言語", palette: "テーマカラー", style: "スタイル", scheme: "テーマ",
      back: "戻る", next: "次へ", open: "開く", close: "閉じる", folders: "フォルダ", projects: "プロジェクト", tools: "ツール",
      photoPreview: "写真プレビュー", prevPhoto: "前の写真", nextPhoto: "次の写真",
      classesToday: "今日の授業", noClasses: "今日は授業がありません", comingSoon: "近日公開",
      admin: "管理者", about: "概要", contact: "連絡先", allApps: "すべてのアプリ", cover: "ロック画面",
      darkMode: "ダークモード", lightMode: "ライトモード", openHub: "ハブを開く", signIn: "サインイン",
      lockHint: "Enterキーを押すかサインインをクリック",
      greetMorning: "おはようございます。", greetAfternoon: "こんにちは。", greetEvening: "こんばんは。", greetNight: "おやすみなさい。",
      weatherLoading: "天気を取得中...", weatherUnavailable: "天気を取得できません", useGps: "GPSを使用", gpsLocating: "GPS取得中...", gpsLocation: "GPS現在地",
      weatherClearDay: "晴れ", weatherClearNight: "快晴の夜", weatherMostlyClearDay: "おおむね晴れ", weatherMostlyClearNight: "晴れた夜",
      weatherPartlyCloudy: "晴れ時々曇り", weatherCloudy: "曇り", weatherFog: "霧", weatherDrizzle: "霧雨",
      weatherLightRain: "小雨", weatherHeavyRain: "大雨", weatherSnow: "雪", weatherStorm: "雷雨",
      profilePhoto: "プロフィール写真", choosePhoto: "写真を選択", removePhoto: "写真を削除",
      adminPinTitle: "管理者アクセス", adminPinDesc: "管理者モードを開くにはPINを入力してください。", adminPinLabel: "管理者PIN", adminPinSubmit: "確認", adminPinWrong: "PINが正しくありません。もう一度お試しください。",
      searchPlaceholder: "アプリ名を入力...", launcher: "ランチャー", openNewTab: "新しいタブで開く",
      methodFallback: "このウィンドウでスタジオを読み込めませんでした。", frequent: "よく開くアプリ",
      activeNow: "アクティブ", noActiveProjects: "現在アクティブなプロジェクトはありません",
      skipToFolders: "フォルダへスキップ", settingsNote: "言語・スタイル・テーマ・カラー設定はこのブラウザに保存されます。",
      loadingApp: "アプリを読み込み中...", noResults: "一致するアプリが見つかりません。",
      emptyFolderTitle: "このフォルダは空です", emptyFolderDesc: "管理ページからツールを追加できます。",
      noProjectsTitle: "プロジェクトはまだありません", noProjectsDesc: "管理ページからプロジェクトを追加できます。",
      folderProyek: "プロジェクト", folderProyekDesc: "制作したプロジェクト一覧",
      folderTiktokDesc: "動画のダウンロード、分析、パッチ処理",
      folderVideoTools: "動画・写真ツール", folderVideoToolsDesc: "ブラウザ上で直接動画と写真を編集",
      folderToolsLain: "その他のツール", folderToolsLainDesc: "Alight Motion、ドキュメント処理、学習ツール",
      aboutTitle: "Awanについて",
      aboutBody: "こんにちは、Awanです！はじめまして。動画編集とプログラミングが好きで、自分のさまざまなプロジェクトをまとめて保存するためにこのウェブサイトを作りました。あわせて、日々の編集やクリエイティブ作業をもっと手軽にする実用的なツールもたくさん詰め込んでいます。ここにあるツールはすべて誰でも無料で使えますし、このウェブプロジェクトのソースコードを見たい方はぜひ僕のGitHubをのぞいてみてください。不具合や提案があれば、SNSから気軽に連絡してくださいね！",
      help: "ヘルプ", helpIntro: "このハブの使い方:",
      helpFolders: "フォルダをクリックして中身を表示し、アプリをクリックして開きます。",
      helpLauncher: "下部シェルフのランチャーボタンから全アプリ一覧と検索を開けます。",
      helpFrequent: "よく開くアプリは「よく開くアプリ」バーに自動で表示されます。",
      helpMethod: "Awan Methodはこのウィンドウ内で1080pパッチスタジオを開きます。",
      helpAdmin: "非公開の管理モードからフォルダ・プロジェクト・ツールを追加できます。",
      fallbackNotice: "内蔵ローカルデータを表示しています。",
      photoMaxHint: "最大 3MB",
      photoTooLargeError: "写真サイズが上限の3MBを超えています。より小さい画像を選んでください。",
      photoInvalidTypeError: "非対応のファイル形式です。JPG、PNG、またはWebP画像を選んでください。",
      cropTitleAvatar: "プロフィール写真の編集と切り抜き",
      cropTitleFrame: "フレーム写真の編集と切り抜き",
      cropDragHint: "マウスや指でドラッグして位置を調整してください",
      cropRatioCircle: "比率 1:1 (円形プロフィール)",
      cropRatioFrame: "比率 1:1 (フレーム枠)",
      cropZoom: "ズーム",
      cropRotate: "90°回転",
      cropReset: "位置をリセット",
      cropCancel: "キャンセル",
      cropSkip: "スキップ",
      cropApply: "切り抜きを適用して保存",
      cropEditExisting: "再トリミング",
      cropSavedAvatar: "プロフィール写真を切り抜いて保存しました。",
      cropSavedFrame: "フレーム写真を切り抜いてギャラリーに追加しました。",
      cropUpdatedFrame: "フレーム写真の切り抜きを更新しました。",
      cropLoadError: "切り抜き用の画像を読み込めませんでした。別のファイルをお試しください。"
    },
    th: {
      search: "ค้นหา", settings: "ตั้งค่า", language: "ภาษา", palette: "สีธีม", style: "สไตล์", scheme: "ธีม",
      back: "กลับ", next: "ถัดไป", open: "เปิด", close: "ปิด", folders: "โฟลเดอร์", projects: "โปรเจกต์", tools: "เครื่องมือ",
      photoPreview: "ดูตัวอย่างรูปภาพ", prevPhoto: "รูปก่อนหน้า", nextPhoto: "รูปถัดไป",
      classesToday: "คลาสวันนี้", noClasses: "วันนี้ไม่มีคลาส", comingSoon: "เร็วๆ นี้",
      admin: "แอดมิน", about: "เกี่ยวกับ", contact: "ติดต่อ", allApps: "แอปทั้งหมด", cover: "หน้าจอล็อก",
      darkMode: "โหมดมืด", lightMode: "โหมดสว่าง", openHub: "เปิดฮับ", signIn: "เข้าสู่ระบบ",
      lockHint: "กด Enter หรือคลิก เข้าสู่ระบบ",
      greetMorning: "สวัสดีตอนเช้า.", greetAfternoon: "สวัสดีตอนบ่าย.", greetEvening: "สวัสดีตอนเย็น.", greetNight: "ราตรีสวัสดิ์.",
      weatherLoading: "กำลังโหลดสภาพอากาศ...", weatherUnavailable: "ไม่สามารถโหลดสภาพอากาศได้", useGps: "ใช้ GPS", gpsLocating: "กำลังค้นหา GPS...", gpsLocation: "ตำแหน่ง GPS",
      weatherClearDay: "แจ่มใส", weatherClearNight: "กลางคืนแจ่มใส", weatherMostlyClearDay: "ค่อนข้างแจ่มใส", weatherMostlyClearNight: "กลางคืนปลอดโปร่ง",
      weatherPartlyCloudy: "มีเมฆบางส่วน", weatherCloudy: "มีเมฆมาก", weatherFog: "มีหมอก", weatherDrizzle: "ฝนปรอย",
      weatherLightRain: "ฝนตกเล็กน้อย", weatherHeavyRain: "ฝนตกหนัก", weatherSnow: "หิมะตก", weatherStorm: "พายุฝนฟ้าคะนอง",
      profilePhoto: "รูปโปรไฟล์", choosePhoto: "เลือกรูปภาพ", removePhoto: "ลบรูปภาพ",
      adminPinTitle: "เข้าถึงผู้ดูแลระบบ", adminPinDesc: "กรอก PIN เพื่อเปิดโหมดผู้ดูแลระบบ", adminPinLabel: "PIN ผู้ดูแลระบบ", adminPinSubmit: "ยืนยัน", adminPinWrong: "PIN ไม่ถูกต้อง ลองใหม่อีกครั้ง",
      searchPlaceholder: "พิมพ์ชื่อแอป...", launcher: "ตัวเปิด", openNewTab: "เปิดในแท็บใหม่",
      methodFallback: "ไม่สามารถโหลดสตูดิโอในหน้าต่างนี้ได้", frequent: "เปิดบ่อย",
      activeNow: "กำลังใช้งาน", noActiveProjects: "ไม่มีโปรเจกต์ที่กำลังทำอยู่ในขณะนี้",
      skipToFolders: "ข้ามไปยังโฟลเดอร์", settingsNote: "การตั้งค่าภาษา สไตล์ ธีม และสีจะถูกบันทึกไว้ในเบราว์เซอร์นี้",
      loadingApp: "กำลังโหลดแอป...", noResults: "ไม่พบแอปที่ตรงกัน",
      emptyFolderTitle: "โฟลเดอร์นี้ว่างอยู่", emptyFolderDesc: "เพิ่มเครื่องมือผ่านหน้าแอดมิน",
      noProjectsTitle: "ยังไม่มีโปรเจกต์", noProjectsDesc: "เพิ่มโปรเจกต์ผ่านหน้าแอดมิน",
      folderProyek: "โปรเจกต์", folderProyekDesc: "โปรเจกต์ที่ฉันสร้างขึ้น",
      folderTiktokDesc: "ดาวน์โหลด วิเคราะห์ และแพตช์วิดีโอ",
      folderVideoTools: "เครื่องมือวิดีโอ/รูปภาพ", folderVideoToolsDesc: "จัดการวิดีโอและรูปภาพบนเบราว์เซอร์โดยตรง",
      folderToolsLain: "เครื่องมืออื่นๆ", folderToolsLainDesc: "Alight Motion ยูทิลิตี้เอกสาร และเครื่องมือการเรียน",
      aboutTitle: "เกี่ยวกับ Awan",
      aboutBody: "สวัสดี เราชื่อ Awan! ยินดีที่ได้รู้จัก เราชอบตัดต่อวิดีโอกับเขียนโค้ด เลยสร้างเว็บนี้ขึ้นมาเพื่อเก็บรวมผลงานโปรเจกต์ต่าง ๆ ของเรา พร้อมทั้งใส่เครื่องมือที่ใช้งานได้จริงไว้มากมาย เพื่อให้งานตัดต่อและงานสร้างสรรค์ในแต่ละวันง่ายขึ้นมาก เครื่องมือทั้งหมดที่นี่ทำไว้ให้ทุกคนใช้ฟรี และถ้าอยากดูซอร์สโค้ดของโปรเจกต์เว็บนี้ แวะไปดูที่ GitHub ของเราได้เลย หากพบปัญหาหรือมีข้อเสนอแนะ ติดต่อมาทางโซเชียลมีเดียของเราได้นะ!",
      help: "ช่วยเหลือ", helpIntro: "วิธีใช้งานฮับนี้:",
      helpFolders: "คลิกที่โฟลเดอร์เพื่อดูแอปภายใน แล้วคลิกแอปเพื่อเปิดใช้งาน",
      helpLauncher: "ปุ่มตัวเปิดด้านล่างใช้ดูแอปทั้งหมดและค้นหาได้อย่างรวดเร็ว",
      helpFrequent: "แอปที่คุณเปิดบ่อยจะแสดงในแถบ เปิดบ่อย โดยอัตโนมัติ",
      helpMethod: "Awan Method เปิดสตูดิโอแพตช์ 1080p ได้ทันทีในหน้าต่างนี้",
      helpAdmin: "โหมดแอดมินที่ซ่อนอยู่ใช้สำหรับเพิ่มโฟลเดอร์ โปรเจกต์ และเครื่องมือใหม่",
      fallbackNotice: "กำลังแสดงข้อมูลเริ่มต้นในเครื่อง",
      photoMaxHint: "สูงสุด 3MB",
      photoTooLargeError: "ขนาดรูปภาพเกินขีดจำกัดสูงสุด 3MB กรุณาเลือกรูปภาพที่มีขนาดเล็กกว่า",
      photoInvalidTypeError: "รูปแบบไฟล์ไม่รองรับ กรุณาเลือกไฟล์รูปภาพ JPG, PNG หรือ WebP",
      cropTitleAvatar: "แก้ไขและครอบตัดรูปโปรไฟล์",
      cropTitleFrame: "แก้ไขและครอบตัดรูปกรอบภาพ",
      cropDragHint: "ลากรูปภาพด้วยเมาส์หรือนิ้วเพื่อปรับตำแหน่ง",
      cropRatioCircle: "อัตราส่วน 1:1 (โปรไฟล์วงกลม)",
      cropRatioFrame: "อัตราส่วน 1:1 (ช่องกรอบรูป)",
      cropZoom: "ซูม",
      cropRotate: "หมุน 90°",
      cropReset: "รีเซ็ตตำแหน่ง",
      cropCancel: "ยกเลิก",
      cropSkip: "ข้าม",
      cropApply: "ใช้และบันทึกการครอบตัด",
      cropEditExisting: "ครอบตัดใหม่",
      cropSavedAvatar: "ครอบตัดและบันทึกรูปโปรไฟล์เรียบร้อยแล้ว",
      cropSavedFrame: "ครอบตัดและเพิ่มรูปลงในแกลเลอรีกรอบรูปแล้ว",
      cropUpdatedFrame: "อัปเดตการครอบตัดรูปกรอบภาพเรียบร้อยแล้ว",
      cropLoadError: "ไม่สามารถโหลดรูปภาพสำหรับครอบตัดได้ ลองเลือกไฟล์อื่น"
    },
    ar: {
      search: "بحث", settings: "الإعدادات", language: "اللغة", palette: "لون السمة", style: "النمط", scheme: "السمة",
      back: "رجوع", next: "التالي", open: "فتح", close: "إغلاق", folders: "المجلدات", projects: "المشاريع", tools: "الأدوات",
      photoPreview: "معاينة الصورة", prevPhoto: "الصورة السابقة", nextPhoto: "الصورة التالية",
      classesToday: "حصص اليوم", noClasses: "لا حصص اليوم", comingSoon: "قريباً",
      admin: "المسؤول", about: "حول", contact: "اتصل", allApps: "كل التطبيقات", cover: "شاشة القفل",
      darkMode: "الوضع الداكن", lightMode: "الوضع الفاتح", openHub: "فتح المركز", signIn: "دخول",
      lockHint: "اضغط Enter أو انقر على دخول",
      greetMorning: "صباح الخير.", greetAfternoon: "طاب يومك.", greetEvening: "مساء الخير.", greetNight: "ليلة سعيدة.",
      weatherLoading: "جارٍ تحميل الطقس...", weatherUnavailable: "الطقس غير متوفر", useGps: "استخدام GPS", gpsLocating: "جارٍ تحديد GPS...", gpsLocation: "موقع GPS",
      weatherClearDay: "صافٍ", weatherClearNight: "ليلة صافية", weatherMostlyClearDay: "صافٍ غالباً", weatherMostlyClearNight: "ليلة صافية",
      weatherPartlyCloudy: "غائم جزئياً", weatherCloudy: "غائم", weatherFog: "ضبابي", weatherDrizzle: "رذاذ",
      weatherLightRain: "مطر خفيف", weatherHeavyRain: "مطر غزير", weatherSnow: "مثلج", weatherStorm: "عاصفة رعدية",
      profilePhoto: "صورة الملف الشخصي", choosePhoto: "اختيار صورة", removePhoto: "حذف الصورة",
      adminPinTitle: "دخول المسؤول", adminPinDesc: "أدخل رمز PIN لفتح وضع المسؤول.", adminPinLabel: "رمز PIN للمسؤول", adminPinSubmit: "تحقق", adminPinWrong: "رمز PIN غير صحيح. حاول مرة أخرى.",
      searchPlaceholder: "اكتب اسم التطبيق...", launcher: "المشغّل", openNewTab: "فتح في تبويب جديد",
      methodFallback: "تعذّر تحميل الاستوديو في هذه النافذة.", frequent: "الأكثر استخداماً",
      activeNow: "نشط الآن", noActiveProjects: "لا توجد مشاريع نشطة حالياً",
      skipToFolders: "الانتقال إلى المجلدات", settingsNote: "يتم حفظ إعدادات اللغة والنمط والسمة والألوان في هذا المتصفح.",
      loadingApp: "جارٍ تحميل التطبيق...", noResults: "لا توجد تطبيقات مطابقة.",
      emptyFolderTitle: "هذا المجلد فارغ", emptyFolderDesc: "أضف أدوات من صفحة المسؤول.",
      noProjectsTitle: "لا توجد مشاريع بعد", noProjectsDesc: "أضف مشاريع من صفحة المسؤول.",
      folderProyek: "المشاريع", folderProyekDesc: "المشاريع التي قمت ببنائها",
      folderTiktokDesc: "تنزيل وتحليل ومعالجة الفيديوهات",
      folderVideoTools: "أدوات الفيديو والصور", folderVideoToolsDesc: "تعديل الفيديو والصور مباشرة في المتصفح",
      folderToolsLain: "أدوات أخرى", folderToolsLainDesc: "Alight Motion وأدوات المستندات والدراسة",
      aboutTitle: "حول Awan",
      aboutBody: "مرحبا، أنا Awan! تشرفت بمعرفتك. أحب مونتاج الفيديو والبرمجة، ولذلك أنشأت هذا الموقع لحفظ مختلف مشاريعي. وإلى جانب ذلك، أضفت هنا العديد من الأدوات العملية لجعل أعمال المونتاج والإبداع اليومية أسهل بكثير. جميع الأدوات هنا مجانية تماما لاستخدام أي شخص، وإذا أردت الاطلاع على الكود المصدري لهذا المشروع، تفضل بزيارة حسابي على GitHub. وإذا واجهت أي مشكلة أو كان لديك اقتراح، تواصل معي عبر حساباتي على وسائل التواصل الاجتماعي!",
      help: "مساعدة", helpIntro: "كيفية استخدام هذا المركز:",
      helpFolders: "انقر على أي مجلد لعرض محتوياته، ثم انقر على التطبيق لفتحه.",
      helpLauncher: "زر المشغّل في الشريط السفلي يفتح جميع التطبيقات وشريط البحث.",
      helpFrequent: "التطبيقات التي تفتحها باستمرار تظهر تلقائياً في شريط الأكثر استخداماً.",
      helpMethod: "يفتح Awan Method استوديو معالجة 1080p مباشرة داخل هذه النافذة.",
      helpAdmin: "وضع المسؤول المخفي يتيح لك إدارة المجلدات والمشاريع والأدوات الجديدة.",
      fallbackNotice: "يتم عرض البيانات المحلية الافتراضية.",
      photoMaxHint: "الحد الأقصى 3MB",
      photoTooLargeError: "حجم الصورة يتجاوز الحد الأقصى 3MB. يرجى اختيار صورة أصغر حجماً.",
      photoInvalidTypeError: "تنسيق الملف غير مدعوم. يرجى اختيار صورة بصيغة JPG أو PNG أو WebP.",
      cropTitleAvatar: "تعديل وقص صورة الملف الشخصي",
      cropTitleFrame: "تعديل وقص صورة الإطار",
      cropDragHint: "اسحب الصورة بالماوس أو الإصبع لضبط الموضع",
      cropRatioCircle: "نسبة 1:1 (دائرة الملف الشخصي)",
      cropRatioFrame: "نسبة 1:1 (إطار الصور)",
      cropZoom: "تكبير",
      cropRotate: "تدوير 90°",
      cropReset: "إعادة ضبط الموضع",
      cropCancel: "إلغاء",
      cropSkip: "تخطي",
      cropApply: "تطبيق وحفظ القص",
      cropEditExisting: "إعادة القص",
      cropSavedAvatar: "تم قص وحفظ صورة الملف الشخصي بنجاح.",
      cropSavedFrame: "تم قص صورة الإطار وإضافتها إلى المعرض.",
      cropUpdatedFrame: "تم تحديث قص صورة الإطار.",
      cropLoadError: "تعذّر تحميل الصورة للقص. جرّب ملفاً آخر."
    },
    zh: {
      search: "搜索", settings: "设置", language: "语言", palette: "主题颜色", style: "样式", scheme: "主题",
      back: "返回", next: "下一步", open: "打开", close: "关闭", folders: "文件夹", projects: "项目", tools: "工具",
      photoPreview: "照片预览", prevPhoto: "上一张照片", nextPhoto: "下一张照片",
      classesToday: "今日课程", noClasses: "今天没有课", comingSoon: "即将推出",
      admin: "管理", about: "关于", contact: "联系", allApps: "全部应用", cover: "锁屏",
      darkMode: "深色模式", lightMode: "浅色模式", openHub: "打开中心", signIn: "进入",
      lockHint: "按 Enter 键或点击进入",
      greetMorning: "早上好。", greetAfternoon: "中午好。", greetEvening: "下午好。", greetNight: "晚上好。",
      weatherLoading: "正在加载天气...", weatherUnavailable: "无法获取天气", useGps: "使用 GPS", gpsLocating: "正在定位 GPS...", gpsLocation: "GPS 位置",
      weatherClearDay: "晴朗", weatherClearNight: "晴夜", weatherMostlyClearDay: "大部晴朗", weatherMostlyClearNight: "晴朗夜晚",
      weatherPartlyCloudy: "多云间晴", weatherCloudy: "多云", weatherFog: "有雾", weatherDrizzle: "毛毛雨",
      weatherLightRain: "小雨", weatherHeavyRain: "大雨", weatherSnow: "下雪", weatherStorm: "雷阵雨",
      profilePhoto: "头像", choosePhoto: "选择照片", removePhoto: "移除照片",
      adminPinTitle: "管理员访问", adminPinDesc: "请输入 PIN 码以解锁管理员模式。", adminPinLabel: "管理员 PIN", adminPinSubmit: "验证", adminPinWrong: "PIN 码不正确，请重试。",
      searchPlaceholder: "输入应用名称...", launcher: "启动器", openNewTab: "在新标签页中打开",
      methodFallback: "无法在此窗口中加载工作室。", frequent: "常用应用",
      activeNow: "当前活跃", noActiveProjects: "当前没有活跃项目",
      skipToFolders: "跳转到文件夹", settingsNote: "语言、样式、主题和配色设置已保存在此浏览器中。",
      loadingApp: "正在加载应用...", noResults: "未找到匹配的应用。",
      emptyFolderTitle: "此文件夹为空", emptyFolderDesc: "请通过管理页面添加工具。",
      noProjectsTitle: "暂无项目", noProjectsDesc: "请通过管理页面添加项目。",
      folderProyek: "项目", folderProyekDesc: "我构建的项目合集",
      folderTiktokDesc: "视频下载、分析与修补处理",
      folderVideoTools: "视频/照片工具", folderVideoToolsDesc: "直接在浏览器中处理视频和图片",
      folderToolsLain: "其他工具", folderToolsLainDesc: "Alight Motion、文档实用程序和学习工具",
      aboutTitle: "关于 Awan",
      aboutBody: "你好，我是 Awan！很高兴认识你。我喜欢剪辑视频和写代码，所以做了这个网站来存放我的各种项目作品。同时，我也在这里放了很多实用工具，让日常剪辑和创意工作变得轻松许多。这里的所有工具都免费向所有人开放使用，如果你想查看这个网页项目的源代码，欢迎直接访问我的 GitHub。如果遇到问题或有建议，欢迎通过我的社交媒体联系我！",
      help: "帮助", helpIntro: "如何使用此中心:",
      helpFolders: "点击文件夹查看其中的应用，再点击应用即可打开。",
      helpLauncher: "底部栏的启动器按钮可查看所有应用并进行快速搜索。",
      helpFrequent: "你经常打开的应用会自动显示在“常用应用”栏中。",
      helpMethod: "Awan Method 可直接在此窗口内打开 1080p 处理工作室。",
      helpAdmin: "隐藏的管理员模式可用于管理文件夹、项目和新增工具。",
      fallbackNotice: "正在显示内置本地数据。",
      photoMaxHint: "最大 3MB",
      photoTooLargeError: "照片大小超过 3MB 上限，请选择更小的图片。",
      photoInvalidTypeError: "不支持的文件格式，请选择 JPG、PNG 或 WebP 图片。",
      cropTitleAvatar: "编辑与裁剪头像",
      cropTitleFrame: "编辑与裁剪相框照片",
      cropDragHint: "使用鼠标或手指拖动照片以调整位置",
      cropRatioCircle: "1:1 比例（圆形头像）",
      cropRatioFrame: "1:1 比例（相框格）",
      cropZoom: "缩放",
      cropRotate: "旋转 90°",
      cropReset: "重置位置",
      cropCancel: "取消",
      cropSkip: "跳过",
      cropApply: "应用并保存裁剪",
      cropEditExisting: "重新裁剪",
      cropSavedAvatar: "头像已裁剪并保存。",
      cropSavedFrame: "相框照片已裁剪并添加到图库。",
      cropUpdatedFrame: "相框照片裁剪已更新。",
      cropLoadError: "无法加载用于裁剪的图片，请尝试其他文件。"
    },
    es: {
      search: "Buscar", settings: "Ajustes", language: "Idioma", palette: "Color del tema", style: "Estilo", scheme: "Tema",
      back: "Atrás", next: "Siguiente", open: "Abrir", close: "Cerrar", folders: "Carpetas", projects: "Proyectos", tools: "Herramientas",
      photoPreview: "Vista previa de foto", prevPhoto: "Foto anterior", nextPhoto: "Foto siguiente",
      classesToday: "Clases de hoy", noClasses: "No hay clases hoy", comingSoon: "Próximamente",
      admin: "Admin", about: "Acerca de", contact: "Contacto", allApps: "Todas las apps", cover: "Bloqueo",
      darkMode: "Modo oscuro", lightMode: "Modo claro", openHub: "Abrir Hub", signIn: "Entrar",
      lockHint: "Pulsa Enter o haz clic en Entrar",
      greetMorning: "Buenos días.", greetAfternoon: "Buenas tardes.", greetEvening: "Buenas tardes.", greetNight: "Buenas noches.",
      weatherLoading: "Cargando clima...", weatherUnavailable: "Clima no disponible", useGps: "Usar GPS", gpsLocating: "Buscando GPS...", gpsLocation: "Ubicación GPS",
      weatherClearDay: "Despejado", weatherClearNight: "Noche despejada", weatherMostlyClearDay: "Mayormente despejado", weatherMostlyClearNight: "Noche despejada",
      weatherPartlyCloudy: "Parcialmente nublado", weatherCloudy: "Nublado", weatherFog: "Niebla", weatherDrizzle: "Llovizna",
      weatherLightRain: "Lluvia ligera", weatherHeavyRain: "Lluvia intensa", weatherSnow: "Nieve", weatherStorm: "Tormenta eléctrica",
      profilePhoto: "Foto de perfil", choosePhoto: "Elegir foto", removePhoto: "Quitar foto",
      adminPinTitle: "Acceso Admin", adminPinDesc: "Ingresa el PIN para abrir el modo Admin.", adminPinLabel: "PIN Admin", adminPinSubmit: "Verificar", adminPinWrong: "PIN incorrecto. Inténtalo de nuevo.",
      searchPlaceholder: "Escribe el nombre de la app...", launcher: "Lanzador", openNewTab: "Abrir en una pestaña nueva",
      methodFallback: "No se pudo cargar el estudio en esta ventana.", frequent: "Abiertos con frecuencia",
      activeNow: "Activo ahora", noActiveProjects: "No hay proyectos activos ahora",
      skipToFolders: "Ir a las carpetas", settingsNote: "Los ajustes de idioma, estilo, tema y color se guardan en este navegador.",
      loadingApp: "Cargando aplicación...", noResults: "No se encontraron aplicaciones.",
      emptyFolderTitle: "Esta carpeta está vacía", emptyFolderDesc: "Agrega herramientas desde la página de Admin.",
      noProjectsTitle: "Aún no hay proyectos", noProjectsDesc: "Agrega proyectos desde la página de Admin.",
      folderProyek: "Proyectos", folderProyekDesc: "Proyectos que construí",
      folderTiktokDesc: "Descarga, analiza y procesa videos",
      folderVideoTools: "Herramientas de Video/Foto", folderVideoToolsDesc: "Edita videos y fotos directo en el navegador",
      folderToolsLain: "Otras Herramientas", folderToolsLainDesc: "Alight Motion, utilidades de documentos y herramientas de estudio",
      aboutTitle: "Acerca de Awan",
      aboutBody: "Hola, soy Awan! Mucho gusto. Me encanta editar videos y programar, por eso cree esta web para guardar mis distintos proyectos. De paso, tambien la llene de herramientas practicas para que la edicion y el trabajo creativo diario sean mucho mas faciles. Todas las herramientas aqui son gratis para cualquiera, y si quieres ver el codigo fuente de este proyecto web, pasate por mi GitHub. Si tienes algun problema o sugerencia, escribeme por mis redes sociales!",
      help: "Ayuda", helpIntro: "Cómo usar este hub:",
      helpFolders: "Haz clic en una carpeta para ver su contenido y luego abre la app.",
      helpLauncher: "El botón del lanzador en la barra inferior abre todas las apps y el buscador.",
      helpFrequent: "Las apps que abres con frecuencia aparecen en la franja Abiertos con frecuencia.",
      helpMethod: "Awan Method abre el estudio de parches 1080p directamente en esta ventana.",
      helpAdmin: "El modo Admin oculto permite gestionar carpetas, proyectos y nuevas herramientas.",
      fallbackNotice: "Mostrando datos locales predeterminados.",
      photoMaxHint: "Máx. 3MB",
      photoTooLargeError: "La foto supera el límite máximo de 3MB. Elige una imagen más pequeña.",
      photoInvalidTypeError: "Formato de archivo no compatible. Elige una imagen JPG, PNG o WebP.",
      cropTitleAvatar: "Editar y recortar foto de perfil",
      cropTitleFrame: "Editar y recortar foto del marco",
      cropDragHint: "Arrastra con el mouse o el dedo para ajustar la posición",
      cropRatioCircle: "Proporción 1:1 (Círculo de perfil)",
      cropRatioFrame: "Proporción 1:1 (Espacio de marco)",
      cropZoom: "Zoom",
      cropRotate: "Rotar 90°",
      cropReset: "Restablecer posición",
      cropCancel: "Cancelar",
      cropSkip: "Omitir",
      cropApply: "Aplicar y guardar recorte",
      cropEditExisting: "Recortar de nuevo",
      cropSavedAvatar: "Foto de perfil recortada y guardada.",
      cropSavedFrame: "Foto del marco recortada y añadida a la galería.",
      cropUpdatedFrame: "Recorte de la foto del marco actualizado.",
      cropLoadError: "No se pudo cargar la imagen para recortar. Prueba con otro archivo."
    },
    ms: {
      search: "Cari", settings: "Tetapan", language: "Bahasa", palette: "Warna tema", style: "Gaya", scheme: "Skema",
      back: "Kembali", next: "Seterusnya", open: "Buka", close: "Tutup", folders: "Folder", projects: "Projek", tools: "Alatan",
      photoPreview: "Pratonton foto", prevPhoto: "Foto sebelumnya", nextPhoto: "Foto seterusnya",
      classesToday: "Kelas hari ini", noClasses: "Tiada kelas hari ini", comingSoon: "Akan datang",
      admin: "Admin", about: "Tentang", contact: "Hubungi", allApps: "Semua aplikasi", cover: "Skrin kunci",
      darkMode: "Mod gelap", lightMode: "Mod cerah", openHub: "Buka Hab", signIn: "Masuk",
      lockHint: "Tekan Enter atau klik Masuk",
      greetMorning: "Selamat pagi.", greetAfternoon: "Selamat tengah hari.", greetEvening: "Selamat petang.", greetNight: "Selamat malam.",
      weatherLoading: "Memuatkan cuaca...", weatherUnavailable: "Cuaca tidak tersedia", useGps: "Guna GPS", gpsLocating: "Mencari GPS...", gpsLocation: "Lokasi GPS",
      weatherClearDay: "Cerah", weatherClearNight: "Malam cerah", weatherMostlyClearDay: "Kebanyakan cerah", weatherMostlyClearNight: "Malam cerah",
      weatherPartlyCloudy: "Separa mendung", weatherCloudy: "Mendung", weatherFog: "Berkabus", weatherDrizzle: "Hujan renyai",
      weatherLightRain: "Hujan ringan", weatherHeavyRain: "Hujan lebat", weatherSnow: "Bersalji", weatherStorm: "Ribut petir",
      profilePhoto: "Foto profil", choosePhoto: "Pilih foto", removePhoto: "Buang foto",
      adminPinTitle: "Akses Admin", adminPinDesc: "Masukkan PIN untuk membuka mod Admin.", adminPinLabel: "PIN Admin", adminPinSubmit: "Sahkan", adminPinWrong: "PIN salah. Cuba lagi.",
      searchPlaceholder: "Taip nama aplikasi...", launcher: "Pelancar", openNewTab: "Buka dalam tab baharu",
      methodFallback: "Studio tidak dapat dimuat dalam tetingkap ini.", frequent: "Kerap dibuka",
      activeNow: "Sedang aktif", noActiveProjects: "Tiada projek aktif buat masa ini",
      skipToFolders: "Langkau ke folder", settingsNote: "Tetapan bahasa, gaya, skema dan warna tema disimpan dalam pelayar ini.",
      loadingApp: "Memuatkan aplikasi...", noResults: "Tiada aplikasi yang sepadan.",
      emptyFolderTitle: "Folder ini kosong", emptyFolderDesc: "Tambah alatan melalui halaman Admin.",
      noProjectsTitle: "Belum ada projek", noProjectsDesc: "Tambah projek melalui halaman Admin.",
      folderProyek: "Projek", folderProyekDesc: "Projek-projek yang saya bina",
      folderTiktokDesc: "Muat turun, analisis dan tampal video",
      folderVideoTools: "Alatan Video/Foto", folderVideoToolsDesc: "Sunting video dan foto terus dalam pelayar",
      folderToolsLain: "Alatan Lain", folderToolsLainDesc: "Alight Motion, utiliti dokumen dan alatan pengajian",
      aboutTitle: "Tentang Awan",
      aboutBody: "Halo, saya Awan! Salam perkenalan. Saya suka menyunting video dan menulis kod, sebab itu saya bina laman web ini untuk menyimpan pelbagai hasil projek saya. Sekali gus, di sini juga saya isi banyak alatan praktikal supaya urusan suntingan dan kerja kreatif harian jadi jauh lebih mudah. Semua alatan di sini dibina percuma untuk digunakan sesiapa sahaja, dan jika mahu lihat kod sumber projek web ini, terus singgah ke GitHub saya. Jika ada masalah atau cadangan, hubungi media sosial saya ya!",
      help: "Bantuan", helpIntro: "Cara menggunakan hab ini:",
      helpFolders: "Klik folder untuk melihat kandungannya, kemudian klik aplikasi untuk membukanya.",
      helpLauncher: "Butang pelancar di bar bawah membuka semua aplikasi dan kotak carian.",
      helpFrequent: "Aplikasi yang kerap anda buka akan dipaparkan di jalur Kerap dibuka.",
      helpMethod: "Awan Method membuka Studio tampalan 1080p terus dalam tetingkap ini.",
      helpAdmin: "Mod Admin tersembunyi untuk mengurus folder, projek dan alatan baharu.",
      fallbackNotice: "Memaparkan data terbina tempatan.",
      photoMaxHint: "Maks. 3MB",
      photoTooLargeError: "Saiz foto melebihi had maksimum 3MB. Sila pilih gambar yang lebih kecil.",
      photoInvalidTypeError: "Format fail tidak disokong. Sila pilih gambar JPG, PNG atau WebP.",
      cropTitleAvatar: "Sunting & Pangkas Foto Profil",
      cropTitleFrame: "Sunting & Pangkas Foto Bingkai",
      cropDragHint: "Seret foto dengan tetikus atau jari untuk melaraskan kedudukan",
      cropRatioCircle: "Nisbah 1:1 (Bulatan Profil)",
      cropRatioFrame: "Nisbah 1:1 (Slot Bingkai)",
      cropZoom: "Zum",
      cropRotate: "Putar 90°",
      cropReset: "Tetap Semula Kedudukan",
      cropCancel: "Batal",
      cropSkip: "Langkau",
      cropApply: "Gunakan & Simpan Pangkas",
      cropEditExisting: "Pangkas Semula",
      cropSavedAvatar: "Foto profil berjaya dipangkas dan disimpan.",
      cropSavedFrame: "Foto bingkai berjaya dipangkas dan ditambah ke galeri.",
      cropUpdatedFrame: "Pangkas foto bingkai berjaya dikemas kini.",
      cropLoadError: "Gagal memuatkan gambar untuk dipangkas. Cuba fail lain."
    }
  };

  /* Terjemahan Interactive Spotlight Tour (11 bahasa penuh) */
  var TOUR_I18N = {
    id: {
      tourSkip: "Lewati",
      tourBack: "Kembali",
      tourNext: "Lanjut",
      tourFinish: "Selesai",
      tourClose: "Tutup tur panduan",
      tourStep1Title: "Folder Aplikasi",
      tourStep1Desc: "Semua alat dan proyek dikelompokkan di dalam folder agar layar tetap rapi. Klik folder mana saja untuk melihat isinya.",
      tourStep2Title: "Sering Dibuka",
      tourStep2Desc: "Aplikasi yang paling sering kamu pakai otomatis muncul di baris ini supaya lebih cepat diakses kapan saja.",
      tourStep3Title: "Peluncur & Pencarian",
      tourStep3Desc: "Buka seluruh daftar aplikasi sekaligus cari alat yang kamu butuhkan lewat kolom pencarian cepat.",
      tourStep4Title: "Awan Method Studio",
      tourStep4Desc: "Jalan pintas untuk membuka patcher video TikTok 1080p60 langsung di dalam jendela AWAN Hub.",
      tourStep5Title: "Tema & Bahasa",
      tourStep5Desc: "Atur tampilan terang atau gelap, gaya Material 3 atau Neo-Brutalism, warna aksen, serta bahasa hub di sini."
    },
    en: {
      tourSkip: "Skip",
      tourBack: "Back",
      tourNext: "Next",
      tourFinish: "Finish",
      tourClose: "Close guided tour",
      tourStep1Title: "App Folders",
      tourStep1Desc: "Tools and projects are grouped into folders to keep your desktop tidy. Click any folder to view what is inside.",
      tourStep2Title: "Frequently Opened",
      tourStep2Desc: "The apps you open most often appear automatically in this strip for quick one-click access.",
      tourStep3Title: "App Launcher & Search",
      tourStep3Desc: "View every available tool in one place and find what you need instantly using the search bar.",
      tourStep4Title: "Awan Method Studio",
      tourStep4Desc: "Quick shortcut to launch the 1080p60 TikTok video patcher directly inside the AWAN Hub window.",
      tourStep5Title: "Theme & Language",
      tourStep5Desc: "Switch between light or dark mode, Material 3 or Neo-Brutalism style, accent colors, and your preferred language here."
    },
    jv: {
      tourSkip: "Liwati",
      tourBack: "Bali",
      tourNext: "Lanjut",
      tourFinish: "Rampung",
      tourClose: "Tutup tur panduan",
      tourStep1Title: "Folder Aplikasi",
      tourStep1Desc: "Kabeh piranti lan proyek diklumpukake ing njero folder supaya layar tetep rapi. Klik folder kanggo ndeleng isine.",
      tourStep2Title: "Kerep Dibukak",
      tourStep2Desc: "Aplikasi sing paling kerep kokbukak bakal muncul otomatis ing baris iki kanggo akses luwih cepet.",
      tourStep3Title: "Peluncur & Golek Aplikasi",
      tourStep3Desc: "Bukak kabeh dhaptar aplikasi bebarengan lan goleki piranti sing kokbutuhake lewat kolom telusuran.",
      tourStep4Title: "Awan Method Studio",
      tourStep4Desc: "Pintasan kanggo mbukak patcher video TikTok 1080p60 langsung ing njero jendhela AWAN Hub.",
      tourStep5Title: "Tema & Basa",
      tourStep5Desc: "Atur tampilan padhang utawa peteng, gaya Material 3 utawa Neo-Brutalism, warna tema, lan basa hub ing kene."
    },
    su: {
      tourSkip: "Liwat",
      tourBack: "Balik",
      tourNext: "Lanjut",
      tourFinish: "Rengse",
      tourClose: "Tutup tur pituduh",
      tourStep1Title: "Folder Aplikasi",
      tourStep1Desc: "Sadaya parabot sareng proyek dikelompokkeun dina folder sangkan layar tetep rapih. Klik folder pikeun ningali eusina.",
      tourStep2Title: "Sering Dibuka",
      tourStep2Desc: "Aplikasi anu paling sering dianggo bakal otomatis muncul di baris ieu pikeun akses anu langkung gancang.",
      tourStep3Title: "Peluncur & Pilarian",
      tourStep3Desc: "Buka sadaya daptar aplikasi sakaligus pilari parabot anu diperyogikeun ngalangkungan kotak pilarian.",
      tourStep4Title: "Awan Method Studio",
      tourStep4Desc: "Pintasan pikeun muka patcher video TikTok 1080p60 langsung di jero jandela AWAN Hub.",
      tourStep5Title: "Tema & Basa",
      tourStep5Desc: "Atur tampilan caang atawa poek, gaya desain, warna tema, sareng pilihan basa hub di dieu."
    },
    ms: {
      tourSkip: "Langkau",
      tourBack: "Kembali",
      tourNext: "Seterusnya",
      tourFinish: "Selesai",
      tourClose: "Tutup panduan",
      tourStep1Title: "Folder Aplikasi",
      tourStep1Desc: "Semua alat dan projek dikumpulkan dalam folder supaya skrin kekal kemas. Klik mana-mana folder untuk melihat isinya.",
      tourStep2Title: "Kerap Dibuka",
      tourStep2Desc: "Aplikasi yang paling kerap anda guna akan muncul secara automatik di barisan ini untuk capaian pantas.",
      tourStep3Title: "Pelancar & Carian",
      tourStep3Desc: "Buka keseluruhan senarai aplikasi serta cari alat yang anda perlukan melalui ruangan carian.",
      tourStep4Title: "Awan Method Studio",
      tourStep4Desc: "Pintasan pantas untuk membuka patcher video TikTok 1080p60 terus di dalam tetingkap AWAN Hub.",
      tourStep5Title: "Tema & Bahasa",
      tourStep5Desc: "Tukar mod cerah atau gelap, gaya Material 3 atau Neo-Brutalism, warna tema, serta bahasa hub di sini."
    },
    ko: {
      tourSkip: "건너뛰기",
      tourBack: "이전",
      tourNext: "다음",
      tourFinish: "완료",
      tourClose: "가이드 닫기",
      tourStep1Title: "앱 폴더",
      tourStep1Desc: "도구와 프로젝트가 폴더별로 정리되어 화면이 깔끔합니다. 폴더를 클릭해 안에 있는 앱을 확인하세요.",
      tourStep2Title: "자주 여는 앱",
      tourStep2Desc: "자주 사용하는 앱이 이 줄에 자동으로 표시되어 빠르게 다시 열 수 있습니다.",
      tourStep3Title: "런처 및 검색",
      tourStep3Desc: "모든 앱 목록을 한 번에 보고 검색창에서 원하는 도구를 바로 찾아보세요.",
      tourStep4Title: "Awan Method Studio",
      tourStep4Desc: "AWAN Hub 창 안에서 바로 TikTok 1080p60 패처를 여는 빠른 버튼입니다.",
      tourStep5Title: "테마 및 언어 설정",
      tourStep5Desc: "여기에서 라이트/다크 모드, 디자인 스타일, 강조 색상 및 언어를 바꿀 수 있습니다."
    },
    ja: {
      tourSkip: "スキップ",
      tourBack: "戻る",
      tourNext: "次へ",
      tourFinish: "完了",
      tourClose: "ガイドを閉じる",
      tourStep1Title: "アプリフォルダ",
      tourStep1Desc: "ツールやプロジェクトはフォルダごとに整理されています。フォルダをクリックして中身を開けます。",
      tourStep2Title: "よく使うアプリ",
      tourStep2Desc: "よく開くアプリがこの行に自動で表示され、素早くアクセスできます。",
      tourStep3Title: "ランチャーと検索",
      tourStep3Desc: "すべてのアプリ一覧を開き、検索バーから使いたいツールをすぐ見つけられます。",
      tourStep4Title: "Awan Method Studio",
      tourStep4Desc: "AWAN Hub のウィンドウ内で TikTok 1080p60 パッチャーをすぐ開けるショートカットです。",
      tourStep5Title: "テーマと言語設定",
      tourStep5Desc: "ライト/ダーク表示、デザインスタイル、カラー、言語をここから切り替えられます。"
    },
    zh: {
      tourSkip: "跳过",
      tourBack: "上一步",
      tourNext: "下一步",
      tourFinish: "完成",
      tourClose: "关闭引导",
      tourStep1Title: "应用文件夹",
      tourStep1Desc: "工具和项目按文件夹整齐分类。点击任意文件夹即可查看里面的应用。",
      tourStep2Title: "常用应用",
      tourStep2Desc: "你最常使用的应用会自动显示在这里，方便快速打开。",
      tourStep3Title: "启动器与搜索",
      tourStep3Desc: "查看全部应用列表，并通过搜索栏快速找到需要的工具。",
      tourStep4Title: "Awan Method Studio",
      tourStep4Desc: "快捷入口，直接在 AWAN Hub 窗口内打开 TikTok 1080p60 视频处理工具。",
      tourStep5Title: "主题与语言",
      tourStep5Desc: "在这里切换浅色/深色模式、界面风格、主题配色以及显示语言。"
    },
    es: {
      tourSkip: "Omitir",
      tourBack: "Atrás",
      tourNext: "Siguiente",
      tourFinish: "Finalizar",
      tourClose: "Cerrar recorrido",
      tourStep1Title: "Carpetas de apps",
      tourStep1Desc: "Las herramientas y proyectos están agrupados en carpetas para mantener ordenado el escritorio. Haz clic para abrirlas.",
      tourStep2Title: "Abiertos frecuentemente",
      tourStep2Desc: "Las apps que más usas aparecen automáticamente en esta fila para acceder más rápido.",
      tourStep3Title: "Lanzador y búsqueda",
      tourStep3Desc: "Abre la lista completa de apps y encuentra cualquier herramienta usando la barra de búsqueda.",
      tourStep4Title: "Awan Method Studio",
      tourStep4Desc: "Acceso directo para abrir el parcheador de video TikTok 1080p60 dentro de AWAN Hub.",
      tourStep5Title: "Tema e idioma",
      tourStep5Desc: "Cambia entre modo claro u oscuro, estilo Material 3 o Neo-Brutalism, color de acento e idioma aquí."
    },
    th: {
      tourSkip: "ข้าม",
      tourBack: "ย้อนกลับ",
      tourNext: "ถัดไป",
      tourFinish: "เสร็จสิ้น",
      tourClose: "ปิดคำแนะนำ",
      tourStep1Title: "โฟลเดอร์แอป",
      tourStep1Desc: "เครื่องมือและโปรเจกต์ถูกจัดกลุ่มในโฟลเดอร์ให้หน้าจอเป็นระเบียบ คลิกโฟลเดอร์เพื่อดูแอปข้างใน",
      tourStep2Title: "เปิดใช้บ่อย",
      tourStep2Desc: "แอปที่คุณใช้งานบ่อยที่สุดจะแสดงในแถบนี้โดยอัตโนมัติเพื่อให้เข้าถึงได้เร็วขึ้น",
      tourStep3Title: "ตัวเปิดแอปและค้นหา",
      tourStep3Desc: "ดูรายการแอปทั้งหมดพร้อมช่องค้นหาเพื่อหาเครื่องมือที่ต้องการได้ทันที",
      tourStep4Title: "Awan Method Studio",
      tourStep4Desc: "ทางลัดเปิดเครื่องมือแพตช์วิดีโอ TikTok 1080p60 ภายในหน้าต่าง AWAN Hub",
      tourStep5Title: "ธีมและภาษา",
      tourStep5Desc: "เปลี่ยนโหมดสว่าง/มืด สไตล์หน้าตา สีธีม และภาษาของฮับได้ที่นี่"
    },
    ar: {
      tourSkip: "تخطي",
      tourBack: "السابق",
      tourNext: "التالي",
      tourFinish: "إنهاء",
      tourClose: "إغلاق الجولة",
      tourStep1Title: "مجلدات التطبيقات",
      tourStep1Desc: "يتم تجميع الأدوات والمشاريع داخل مجلدات ليبقى سطح المكتب منظما. انقر على أي مجلد لعرض محتواه.",
      tourStep2Title: "المفتوحة كثيرا",
      tourStep2Desc: "تظهر التطبيقات التي تستخدمها أكثر تلقائيا في هذا الشريط للوصول السريع.",
      tourStep3Title: "مشغل التطبيقات والبحث",
      tourStep3Desc: "اعرض جميع التطبيقات وابحث بسرعة عن الأداة التي تحتاجها عبر خانة البحث.",
      tourStep4Title: "Awan Method Studio",
      tourStep4Desc: "اختصار سريع لفتح أداة TikTok 1080p60 مباشرة داخل نافذة AWAN Hub.",
      tourStep5Title: "المظهر واللغة",
      tourStep5Desc: "غيّر بين الوضع الفاتح والداكن ونمط التصميم ولون التمييز واللغة من هنا."
    }
  };

  Object.keys(TOUR_I18N).forEach(function (lc) {
    if (!I18N[lc]) return;
    var src = TOUR_I18N[lc];
    var keys = Object.keys(src);
    for (var i = 0; i < keys.length; i++) {
      I18N[lc][keys[i]] = src[keys[i]];
    }
  });

  function greetingKeyForHour(hour) {
    var h = Number(hour);
    if (!isFinite(h)) return "greetMorning";
    h = ((Math.floor(h) % 24) + 24) % 24;
    if (h >= 4 && h <= 10) return "greetMorning";
    if (h >= 11 && h <= 14) return "greetAfternoon";
    if (h >= 15 && h <= 17) return "greetEvening";
    return "greetNight";
  }

  function loadLang() {
    var saved = null;
    try { saved = localStorage.getItem(LANG_KEY); } catch (e) {}
    if (!saved) return "id";
    if (saved === "auto") return "auto";
    return I18N[saved] ? saved : "id";
  }
  function saveLang(code) { try { localStorage.setItem(LANG_KEY, code); } catch (e) {} }

  function resolveLang(setting, navLangOverride) {
    if (setting && setting !== "auto" && I18N[setting]) return setting;
    var nav = "";
    if (typeof navLangOverride === "string" && navLangOverride) {
      nav = navLangOverride.toLowerCase();
    } else {
      try {
        nav = ((typeof navigator !== "undefined" && ((navigator.languages && navigator.languages[0]) || navigator.language)) || "id").toLowerCase();
      } catch (e) {
        nav = "id";
      }
    }
    var base = nav.split("-")[0];
    if (I18N[base]) return base;
    if (base === "in") return "id";
    if (base === "jw") return "jv";
    if (base === "iw" || base === "he") return "ar";
    return setting === "auto" && base && base !== "id" ? "en" : "id";
  }

  function t(key, langOverride) {
    var lang = resolveLang(langOverride || loadLang());
    var dict = I18N[lang] || I18N.id;
    if (dict[key]) return dict[key];
    return I18N.id[key] || key;
  }

  function applyI18n() {
    var lang = resolveLang(loadLang());
    document.documentElement.setAttribute("lang", lang);
    document.documentElement.setAttribute("dir", lang === "ar" ? "rtl" : "ltr");
    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      var key = el.getAttribute("data-i18n");
      if (I18N.id[key]) el.textContent = t(key, lang);
    });
    document.querySelectorAll("[data-i18n-placeholder]").forEach(function (el) {
      var key = el.getAttribute("data-i18n-placeholder");
      if (I18N.id[key]) el.setAttribute("placeholder", t(key, lang));
    });
    document.querySelectorAll("[data-i18n-aria]").forEach(function (el) {
      var key = el.getAttribute("data-i18n-aria");
      if (I18N.id[key]) el.setAttribute("aria-label", t(key, lang));
    });
  }

  /* ---------- Palet warna tema Material 3 Expressive ----------
     Setiap palet membawa pasangan tonal yang selaras untuk tombol utama,
     widget Jam (titik fokus), dan pil aktif dock di mode terang maupun gelap. */

  var PALETTE_KEY = "awan-palette";
  var PALETTES = {
    coral: {
      name: "Koral",
      swatch: "#D9665E",
      brutalistContainer: "#FFB4AB",
      light: {
        primary: "#8C3B34", onPrimary: "#FFFFFF",
        container: "#FFDAD5", onContainer: "#3B1310",
        clockBg: "#FFDAD5", clockFg: "#3B1310",
        clockPillBg: "#F4BDB6", clockPillFg: "#320E0B",
        dockActiveBg: "#FFB4AB", dockActiveFg: "#2B1210"
      },
      dark: {
        primary: "#FFB4AB", onPrimary: "#2B1210",
        container: "#5C2A26", onContainer: "#FFDAD5",
        clockBg: "#FFB4AB", clockFg: "#2B1210",
        clockPillBg: "#E6958C", clockPillFg: "#240C0A",
        dockActiveBg: "#FFB4AB", dockActiveFg: "#2B1210"
      }
    },
    purple: {
      name: "Ungu",
      swatch: "#6750A4",
      brutalistContainer: "#DFC0FF",
      light: {
        primary: "#5B4396", onPrimary: "#FFFFFF",
        container: "#E8DCFF", onContainer: "#210E4A",
        clockBg: "#E8DCFF", clockFg: "#210E4A",
        clockPillBg: "#D4C0FA", clockPillFg: "#1B093D",
        dockActiveBg: "#DFC0FF", dockActiveFg: "#201133"
      },
      dark: {
        primary: "#DFC0FF", onPrimary: "#24113B",
        container: "#4A3475", onContainer: "#F0E2FF",
        clockBg: "#DFC0FF", clockFg: "#201133",
        clockPillBg: "#C7A2F0", clockPillFg: "#1B0D2B",
        dockActiveBg: "#DFC0FF", dockActiveFg: "#201133"
      }
    },
    pink: {
      name: "Rose",
      swatch: "#B33963",
      brutalistContainer: "#FF9EBC",
      light: {
        primary: "#9C2B54", onPrimary: "#FFFFFF",
        container: "#FFD8E4", onContainer: "#3B0D1F",
        clockBg: "#FFD8E4", clockFg: "#3B0D1F",
        clockPillBg: "#F2B8CB", clockPillFg: "#300918",
        dockActiveBg: "#F2AEC4", dockActiveFg: "#2E0C19"
      },
      dark: {
        primary: "#FFB0C8", onPrimary: "#330D1B",
        container: "#6B2641", onContainer: "#FFD9E4",
        clockBg: "#F7AFC7", clockFg: "#2B0C17",
        clockPillBg: "#DF92AC", clockPillFg: "#230812",
        dockActiveBg: "#F7AFC7", dockActiveFg: "#2B0C17"
      }
    },
    blue: {
      name: "Periwinkle",
      swatch: "#3D55B8",
      brutalistContainer: "#C8D0FF",
      light: {
        primary: "#3149A8", onPrimary: "#FFFFFF",
        container: "#DCE2FF", onContainer: "#141D45",
        clockBg: "#DCE2FF", clockFg: "#141D45",
        clockPillBg: "#C2CCFA", clockPillFg: "#0F1638",
        dockActiveBg: "#C8D0FF", dockActiveFg: "#161B38"
      },
      dark: {
        primary: "#C8D0FF", onPrimary: "#161B38",
        container: "#2C3975", onContainer: "#E2E6FF",
        clockBg: "#C8D0FF", clockFg: "#161B38",
        clockPillBg: "#ABB6F0", clockPillFg: "#10142D",
        dockActiveBg: "#C8D0FF", dockActiveFg: "#161B38"
      }
    },
    cyan: {
      name: "Cyan",
      swatch: "#007380",
      brutalistContainer: "#7CE8F2",
      light: {
        primary: "#006973", onPrimary: "#FFFFFF",
        container: "#C2EEF2", onContainer: "#002326",
        clockBg: "#C2EEF2", clockFg: "#002326",
        clockPillBg: "#9EDCE3", clockPillFg: "#001C1F",
        dockActiveBg: "#9CE0E6", dockActiveFg: "#002124"
      },
      dark: {
        primary: "#8FE0E8", onPrimary: "#00262A",
        container: "#0F4D54", onContainer: "#CBF4F8",
        clockBg: "#9EE3EA", clockFg: "#002326",
        clockPillBg: "#7FCAD2", clockPillFg: "#001B1E",
        dockActiveBg: "#9EE3EA", dockActiveFg: "#002326"
      }
    },
    green: {
      name: "Hijau",
      swatch: "#2F6B3B",
      brutalistContainer: "#C8FF2E",
      light: {
        primary: "#265E32", onPrimary: "#FFFFFF",
        container: "#CDEED3", onContainer: "#0D2B14",
        clockBg: "#CDEED3", clockFg: "#0D2B14",
        clockPillBg: "#AEDDB7", clockPillFg: "#09210F",
        dockActiveBg: "#A8DFB2", dockActiveFg: "#0D2B14"
      },
      dark: {
        primary: "#A8DFB2", onPrimary: "#0E2914",
        container: "#214D2B", onContainer: "#D4F2D9",
        clockBg: "#B2E4BC", clockFg: "#0E2914",
        clockPillBg: "#93CD9F", clockPillFg: "#091F0E",
        dockActiveBg: "#B2E4BC", dockActiveFg: "#0E2914"
      }
    },
    amber: {
      name: "Amber",
      swatch: "#9E5B00",
      brutalistContainer: "#FFD02F",
      light: {
        primary: "#7D4700", onPrimary: "#FFFFFF",
        container: "#FFE0B5", onContainer: "#2E1700",
        clockBg: "#FFE0B5", clockFg: "#2E1700",
        clockPillBg: "#F2C68A", clockPillFg: "#261200",
        dockActiveBg: "#F7C986", dockActiveFg: "#2A1400"
      },
      dark: {
        primary: "#F7C986", onPrimary: "#2B1500",
        container: "#5E3900", onContainer: "#FFE4BE",
        clockBg: "#F7CA88", clockFg: "#2B1500",
        clockPillBg: "#DFB06B", clockPillFg: "#221000",
        dockActiveBg: "#F7CA88", dockActiveFg: "#2B1500"
      }
    },
    violet: {
      name: "Plum",
      swatch: "#7D4664",
      brutalistContainer: "#F0B2D1",
      light: {
        primary: "#6E3A57", onPrimary: "#FFFFFF",
        container: "#F4D5E5", onContainer: "#2E1021",
        clockBg: "#F4D5E5", clockFg: "#2E1021",
        clockPillBg: "#E3B8CE", clockPillFg: "#240B19",
        dockActiveBg: "#DFB2C9", dockActiveFg: "#2A0E1E"
      },
      dark: {
        primary: "#E5B4CE", onPrimary: "#2D1020",
        container: "#592D45", onContainer: "#FADCEB",
        clockBg: "#E5B4CE", clockFg: "#2D1020",
        clockPillBg: "#CC96B3", clockPillFg: "#240B19",
        dockActiveBg: "#E5B4CE", dockActiveFg: "#2D1020"
      }
    }
  };

  function loadPalette() {
    var saved = null;
    try { saved = localStorage.getItem(PALETTE_KEY); } catch (e) {}
    return PALETTES[saved] ? saved : "coral";
  }
  function savePalette(id) { try { localStorage.setItem(PALETTE_KEY, id); } catch (e) {} }

  function applyPalette(id, scheme) {
    var p = PALETTES[id] || PALETTES.coral;
    var set = (scheme === "dark") ? p.dark : p.light;
    var root = document.documentElement;
    root.style.setProperty("--m3-swatch", p.swatch || set.primary);
    root.style.setProperty("--m3-brutalist-container", p.brutalistContainer || set.container);
    root.style.setProperty("--m3-accent", set.primary);
    root.style.setProperty("--m3-primary", set.primary);
    root.style.setProperty("--m3-on-primary", set.onPrimary);
    root.style.setProperty("--m3-primary-container", set.container);
    root.style.setProperty("--m3-on-primary-container", set.onContainer);
    root.style.setProperty("--m3-clock-bg", set.clockBg);
    root.style.setProperty("--m3-clock-fg", set.clockFg);
    root.style.setProperty("--m3-clock-pill-bg", set.clockPillBg);
    root.style.setProperty("--m3-clock-pill-fg", set.clockPillFg);
    root.style.setProperty("--m3-dock-active-bg", set.dockActiveBg);
    root.style.setProperty("--m3-dock-active-fg", set.dockActiveFg);
  }

  /* ---------- Foto profil (localStorage data URL) ---------- */

  var AVATAR_KEY = "awan-avatar-v1";
  function loadAvatar() {
    try {
      var v = localStorage.getItem(AVATAR_KEY);
      if (v && v.indexOf("data:image/") === 0) return v;
    } catch (e) {}
    return "";
  }
  function saveAvatar(dataUrl) {
    if (typeof dataUrl !== "string" || dataUrl.indexOf("data:image/") !== 0) return false;
    try {
      localStorage.setItem(AVATAR_KEY, dataUrl);
      return true;
    } catch (e) {
      return false;
    }
  }
  function clearAvatar() {
    try { localStorage.removeItem(AVATAR_KEY); } catch (e) {}
  }

  /* ---------- Pemetaan kode cuaca WMO (Open-Meteo) ---------- */

  function wmoWeatherInfo(code, isDay, langOverride) {
    var c = Number(code);
    var day = isDay !== 0 && isDay !== false;
    var key = "weatherCloudy";
    var icon = "cloud";
    if (c === 0) { key = day ? "weatherClearDay" : "weatherClearNight"; icon = day ? "sun" : "moon"; }
    else if (c === 1) { key = day ? "weatherMostlyClearDay" : "weatherMostlyClearNight"; icon = day ? "sun" : "moon"; }
    else if (c === 2) { key = "weatherPartlyCloudy"; icon = "partlyCloudy"; }
    else if (c === 3) { key = "weatherCloudy"; icon = "cloud"; }
    else if (c === 45 || c === 48) { key = "weatherFog"; icon = "fog"; }
    else if (c === 51 || c === 53 || c === 55 || c === 56 || c === 57) { key = "weatherDrizzle"; icon = "rain"; }
    else if (c === 61 || c === 63 || c === 80 || c === 81) { key = "weatherLightRain"; icon = "rain"; }
    else if (c === 65 || c === 66 || c === 67 || c === 82) { key = "weatherHeavyRain"; icon = "rain"; }
    else if (c === 71 || c === 73 || c === 75 || c === 77 || c === 85 || c === 86) { key = "weatherSnow"; icon = "snow"; }
    else if (c === 95 || c === 96 || c === 99) { key = "weatherStorm"; icon = "storm"; }
    return { key: key, label: t(key, langOverride), icon: icon };
  }

  /* ---------- Mode Admin Tersembunyi (Verifikasi PIN SHA-256) ----------
     PIN awal adalah "123456" (4 sampai 6 digit angka).
     Pengguna dapat mengganti PIN secara langsung di menu Keamanan Panel Admin;
     hash SHA-256 baru disimpan di localStorage pada kunci ADMIN_PIN_HASH_KEY. */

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

  /* ---------- Utilitas ---------- */

  function esc(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function statusClass(status) {
    if (status === "Aktif") return "badge-aktif";
    if (status === "Selesai") return "badge-selesai";
    if (status === "Prototipe") return "badge-proto";
    return "badge-dijeda";
  }

  function fmtBytes(bytes) {
    if (!isFinite(bytes) || bytes < 0) return "-";
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1048576) return (bytes / 1024).toFixed(1) + " KB";
    return (bytes / 1048576).toFixed(1) + " MB";
  }

  function fmtDuration(sec) {
    sec = Math.round(sec || 0);
    var m = Math.floor(sec / 60);
    var s = sec % 60;
    return m + ":" + (s < 10 ? "0" : "") + s;
  }

  /* Ikon: SVG garis sederhana, digambar sendiri tanpa emoji atau kilau generik. */
  var S = 'stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none"';
  var METHOD_ICON = '<svg viewBox="0 0 24 24" width="24" height="24" ' + S + ' aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M7 4v16M17 4v16M10.5 9.5h3M10.5 14.5h3M12 8v3M12 13v3"/></svg>';
  var ICONS = {
    TikTok: '<svg viewBox="0 0 24 24" width="24" height="24" ' + S + ' aria-hidden="true"><path d="M9 18V6l10-2v11"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="15" r="2.5"/></svg>',
    Bot: '<svg viewBox="0 0 24 24" width="24" height="24" ' + S + ' aria-hidden="true"><path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5c-1.5 0-3-.4-4.2-1.1L3 20l1.1-5.3A8.5 8.5 0 1 1 21 11.5z"/><path d="M8 11h.01M12 11h.01M16 11h.01"/></svg>',
    Video: '<svg viewBox="0 0 24 24" width="24" height="24" ' + S + ' aria-hidden="true"><rect x="3" y="6" width="13" height="12" rx="2"/><path d="M16 10.5l5-3v9l-5-3"/></svg>',
    Keamanan: '<svg viewBox="0 0 24 24" width="24" height="24" ' + S + ' aria-hidden="true"><path d="M12 3l7 3v5c0 4.5-3 8.5-7 10-4-1.5-7-5.5-7-10V6l7-3z"/><path d="M9 12l2 2 4-4"/></svg>',
    Alat: '<svg viewBox="0 0 24 24" width="24" height="24" ' + S + ' aria-hidden="true"><path d="M4 7h9M19 7h1M4 17h3M13 17h7"/><circle cx="16" cy="7" r="2.2"/><circle cx="10" cy="17" r="2.2"/></svg>',
    method: METHOD_ICON,
    spark: METHOD_ICON,
    folder: '<svg viewBox="0 0 24 24" width="24" height="24" ' + S + ' aria-hidden="true"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z"/></svg>',
    tiktok: '<svg viewBox="0 0 24 24" width="24" height="24" ' + S + ' aria-hidden="true"><path d="M9 18V6l10-2v11"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="15" r="2.5"/></svg>',
    video: '<svg viewBox="0 0 24 24" width="24" height="24" ' + S + ' aria-hidden="true"><rect x="3" y="6" width="13" height="12" rx="2"/><path d="M16 10.5l5-3v9l-5-3"/></svg>',
    grid: '<svg viewBox="0 0 24 24" width="24" height="24" ' + S + ' aria-hidden="true"><rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/></svg>',
    download: '<svg viewBox="0 0 24 24" width="24" height="24" ' + S + ' aria-hidden="true"><path d="M12 3v12M6 11l6 6 6-6M4 21h16"/></svg>',
    chart: '<svg viewBox="0 0 24 24" width="24" height="24" ' + S + ' aria-hidden="true"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>',
    compress: '<svg viewBox="0 0 24 24" width="24" height="24" ' + S + ' aria-hidden="true"><path d="M8 3v4a2 2 0 0 1-2 2H3M16 3v4a2 2 0 0 0 2 2h3M8 21v-4a2 2 0 0 0-2-2H3M16 21v-4a2 2 0 0 1 2-2h3M3 12h18"/></svg>',
    upscale: '<svg viewBox="0 0 24 24" width="24" height="24" ' + S + ' aria-hidden="true"><path d="M15 3h6v6M21 3l-7 7M9 21H3v-6M3 21l7-7"/><rect x="9" y="9" width="6" height="6" rx="1"/></svg>',
    fps: '<svg viewBox="0 0 24 24" width="24" height="24" ' + S + ' aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 12h.01M11 12h.01M15 12h.01M7 15.5h10"/></svg>',
    bg: '<svg viewBox="0 0 24 24" width="24" height="24" ' + S + ' aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="3" stroke-dasharray="3.5 3.5"/><circle cx="12" cy="12" r="4"/></svg>',
    audio: '<svg viewBox="0 0 24 24" width="24" height="24" ' + S + ' aria-hidden="true"><path d="M4 10v4M8 7v10M12 4v16M16 7v10M20 10v4"/></svg>',
    slow: '<svg viewBox="0 0 24 24" width="24" height="24" ' + S + ' aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 3"/></svg>',
    frames: '<svg viewBox="0 0 24 24" width="24" height="24" ' + S + ' aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 5v14M17 5v14M3 10h4M3 14h4M17 10h4M17 14h4"/></svg>',
    beat: '<svg viewBox="0 0 24 24" width="24" height="24" ' + S + ' aria-hidden="true"><path d="M3 12h4l2-6 4 12 2-6h6"/></svg>',
    swap: '<svg viewBox="0 0 24 24" width="24" height="24" ' + S + ' aria-hidden="true"><path d="M4 8h13l-3-3M20 16H7l3 3"/></svg>',
    gen: '<svg viewBox="0 0 24 24" width="24" height="24" ' + S + ' aria-hidden="true"><path d="M4 15a8 8 0 0 1 16 0"/><path d="M7.2 15a4.8 4.8 0 0 1 9.6 0"/><path d="M10.4 15a1.6 1.6 0 0 1 3.2 0"/><path d="M18.2 16.2l.8 1.6 1.7.3-1.2 1.2.3 1.7-1.6-.8-1.6.8.3-1.7-1.2-1.2 1.7-.3z"/></svg>',
    flow: '<svg viewBox="0 0 24 24" width="24" height="24" ' + S + ' aria-hidden="true"><rect x="3" y="3" width="7" height="5" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="8" y="16" width="8" height="5" rx="1"/><path d="M6.5 8v3h11V8M12 11v5"/></svg>',
    fogMirror: '<svg viewBox="0 0 24 24" width="24" height="24" ' + S + ' aria-hidden="true"><rect x="5" y="2.8" width="14" height="18.4" rx="7"/><path d="M9.2 8.2l3.4-3.4M10 11.4l4.8-4.8"/><path d="M7.2 15.2c1.4-.9 2.8-.9 4.2 0s2.8.9 4.2 0M8.2 18.2c1.3-.7 2.5-.7 3.8 0s2.5.7 3.8 0"/></svg>',
    flowink: '<svg viewBox="0 0 24 24" width="24" height="24" ' + S + ' aria-hidden="true"><rect x="3" y="3.5" width="6.5" height="5.5" rx="1.6"/><circle cx="17.8" cy="6.2" r="2.7"/><path d="M9.5 6.2h5.6"/><path d="M6.2 9v3.2c0 1.6 1.2 2.8 2.8 2.8h4.5"/><path d="M14.2 19.6l6.2-6.2a1.7 1.7 0 0 0-2.4-2.4l-6.2 6.2-.8 3.2 3.2-.8z"/></svg>',
    fileCompress: '<svg viewBox="0 0 24 24" width="24" height="24" ' + S + ' aria-hidden="true"><path d="M6 3h8l4 4v14a1.5 1.5 0 0 1-1.5 1.5h-10A1.5 1.5 0 0 1 5 21V4.5A1.5 1.5 0 0 1 6.5 3z"/><path d="M14 3v4h4"/><path d="M12 8.5v3.5m0 0-2-2m2 2 2-2"/><path d="M12 19.5V16m0 0-2 2m2-2 2 2"/><path d="M8.5 14h7"/></svg>',
    pdfConvert: '<svg viewBox="0 0 24 24" width="24" height="24" ' + S + ' aria-hidden="true"><path d="M6 3h8l4 4v4.5"/><path d="M14 3v4h4"/><path d="M6 3A1.5 1.5 0 0 0 4.5 4.5v15A1.5 1.5 0 0 0 6 21h10.5A1.5 1.5 0 0 0 18 19.5V18"/><path d="M8 13h10.5l-2.3-2.3"/><path d="M19.5 16.5H9l2.3 2.3"/></svg>',
    cloudDownload: '<svg viewBox="0 0 24 24" width="24" height="24" ' + S + ' aria-hidden="true"><path d="M7.2 16.5H6a3.8 3.8 0 0 1-.5-7.6A5.4 5.4 0 0 1 16 7.4a4.1 4.1 0 0 1 1.8 7.9"/><path d="M12 12v8.5"/><path d="M8.8 17.3 12 20.5l3.2-3.2"/></svg>',
    photoBooth: '<svg viewBox="0 0 24 24" width="24" height="24" ' + S + ' aria-hidden="true"><rect x="3.5" y="2.8" width="11" height="18.4" rx="2"/><path d="M6.2 6.5h5.6v4.2H6.2z"/><path d="M6.2 12.8h5.6v4.2H6.2z"/><rect x="14.5" y="7.5" width="6.2" height="9" rx="1.8"/><circle cx="17.6" cy="12" r="1.6"/></svg>',
    camera: '<svg viewBox="0 0 24 24" width="24" height="24" ' + S + ' aria-hidden="true"><path d="M4 8.5a2 2 0 0 1 2-2h2.2l1.4-2h4.8l1.4 2H18a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-9z"/><circle cx="12" cy="13" r="3.2"/></svg>',
    socialGithub: '<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true"><path d="M12 2.2a9.8 9.8 0 0 0-3.1 19.1c.5.1.7-.2.7-.5v-1.8c-2.8.6-3.4-1.2-3.4-1.2-.5-1.1-1.1-1.4-1.1-1.4-.9-.6.1-.6.1-.6 1 .1 1.5 1 1.5 1 .9 1.5 2.3 1.1 2.9.8.1-.6.3-1.1.6-1.3-2.2-.2-4.6-1.1-4.6-5 0-1.1.4-2 1-2.7-.1-.3-.4-1.3.1-2.7 0 0 .8-.3 2.7 1a9.4 9.4 0 0 1 4.9 0c1.9-1.3 2.7-1 2.7-1 .5 1.4.2 2.4.1 2.7.6.7 1 1.6 1 2.7 0 3.9-2.4 4.7-4.6 5 .4.3.7.9.7 1.9v2.8c0 .3.2.6.7.5A9.8 9.8 0 0 0 12 2.2z"/></svg>',
    socialWhatsapp: '<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true"><path d="M12 2.4a9.4 9.4 0 0 0-8.1 14.1L2.6 21.4l5.1-1.3A9.4 9.4 0 1 0 12 2.4zm0 17.1a7.6 7.6 0 0 1-3.9-1.1l-.3-.2-3 .8.8-2.9-.2-.3a7.7 7.7 0 1 1 6.6 3.7zm4.2-5.7c-.2-.1-1.4-.7-1.6-.8-.2-.1-.4-.1-.5.1l-.7.9c-.1.2-.3.2-.5.1a6.3 6.3 0 0 1-3.1-2.7c-.2-.4.2-.4.6-1.1.1-.2 0-.3 0-.5l-.7-1.7c-.2-.4-.4-.4-.5-.4h-.5c-.2 0-.5.1-.7.3-.3.3-1 1-1 2.4s1 2.7 1.1 2.9c.1.2 2 3.1 4.9 4.3 1.9.8 2.6.8 3.5.7.6-.1 1.4-.6 1.6-1.2.2-.6.2-1.1.1-1.2 0-.1-.2-.2-.4-.3z"/></svg>',
    socialInstagram: '<svg viewBox="0 0 24 24" width="24" height="24" ' + S + ' aria-hidden="true"><rect x="3.2" y="3.2" width="17.6" height="17.6" rx="5"/><circle cx="12" cy="12" r="4.1"/><circle cx="17.2" cy="6.8" r="1" fill="currentColor" stroke="none"/></svg>',
    socialTiktok: '<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true"><path d="M19.4 6.5a5 5 0 0 1-3.6-3.8V2.2h-3.3v13.1a2.9 2.9 0 1 1-2-2.7V9.2a6.2 6.2 0 1 0 5.3 6.1V8.8a8.2 8.2 0 0 0 4.6 1.4V6.9c-.3 0-.7-.1-1-.4z"/></svg>',
    tool: '<svg viewBox="0 0 24 24" width="24" height="24" ' + S + ' aria-hidden="true"><path d="M4 7h9M19 7h1M4 17h3M13 17h7"/><circle cx="16" cy="7" r="2.2"/><circle cx="10" cy="17" r="2.2"/></svg>',
    pen: '<svg viewBox="0 0 24 24" width="24" height="24" ' + S + ' aria-hidden="true"><path d="M15.5 4.5l4 4L8 20H4v-4L15.5 4.5z"/><path d="M13 7l4 4"/></svg>',
    cut: '<svg viewBox="0 0 24 24" width="24" height="24" ' + S + ' aria-hidden="true"><circle cx="6.5" cy="7" r="2.5"/><circle cx="6.5" cy="17" r="2.5"/><path d="M8.6 8.6L19.5 17M8.6 15.4L19.5 7"/></svg>',
    gif: '<svg viewBox="0 0 24 24" width="24" height="24" ' + S + ' aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M7.5 10.5H6v3h1.8v-1.2h-.8M12 10.5v3M16.8 10.5h-2.1v3M14.7 12h1.6"/></svg>',
    image: '<svg viewBox="0 0 24 24" width="24" height="24" ' + S + ' aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2.5"/><circle cx="9" cy="9.5" r="1.6"/><path d="M4 17l5-5 4 4 3-3 4 4"/></svg>',
    chev: '<svg viewBox="0 0 24 24" width="24" height="24" ' + S + ' aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>',
    link: '<svg viewBox="0 0 24 24" width="24" height="24" ' + S + ' aria-hidden="true"><path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1.5 1.5M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1.5-1.5"/></svg>',
    external: '<svg viewBox="0 0 24 24" width="24" height="24" ' + S + ' aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9M9 5H5a1 1 0 0 0-1 1v13a1 1 0 0 0 1 1h13a1 1 0 0 0 1-1v-4"/></svg>',
    settings: '<svg viewBox="0 0 24 24" width="24" height="24" ' + S + ' aria-hidden="true"><circle cx="12" cy="12" r="6.6"/><circle cx="12" cy="12" r="2.8"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M18.5 5.5l-1.7 1.7M7.2 16.8l-1.7 1.7"/></svg>',
    help: '<svg viewBox="0 0 24 24" width="24" height="24" ' + S + ' aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M9.6 9.2a2.5 2.5 0 1 1 3.5 2.3c-.8.4-1.1 1-1.1 1.8"/><path d="M12 16.8h.01"/></svg>',
    home: '<svg viewBox="0 0 24 24" width="24" height="24" ' + S + ' aria-hidden="true"><path d="M3 11l9-7 9 7"/><path d="M5.5 9.5V20h13V9.5"/><path d="M10 20v-6h4v6"/></svg>',
    info: '<svg viewBox="0 0 24 24" width="24" height="24" ' + S + ' aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.5h.01"/></svg>',
    search: '<svg viewBox="0 0 24 24" width="24" height="24" ' + S + ' aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg>',
    cover: '<svg viewBox="0 0 24 24" width="24" height="24" ' + S + ' aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="M3 16l5-5 4 4 3-3 6 6"/></svg>',
    arrowLeft: '<svg viewBox="0 0 24 24" width="24" height="24" ' + S + ' aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>',
    arrowRight: '<svg viewBox="0 0 24 24" width="24" height="24" ' + S + ' aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    default: '<svg viewBox="0 0 24 24" width="24" height="24" ' + S + ' aria-hidden="true"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z"/></svg>',
    close: '<svg viewBox="0 0 24 24" width="24" height="24" ' + S + ' aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>',
    check: '<svg viewBox="0 0 24 24" width="24" height="24" ' + S + ' aria-hidden="true"><path d="M4 12.5l5 5L20 6.5"/></svg>',
    sun: '<svg viewBox="0 0 24 24" width="24" height="24" ' + S + ' aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.2M12 19.3v2.2M4.8 4.8l1.6 1.6M17.6 17.6l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.8 19.2l1.6-1.6M17.6 6.4l1.6-1.6"/></svg>',
    moon: '<svg viewBox="0 0 24 24" width="24" height="24" ' + S + ' aria-hidden="true"><path d="M20.5 13.2A8.5 8.5 0 1 1 10.8 3.5a6.8 6.8 0 0 0 9.7 9.7z"/></svg>',
    partlyCloudy: '<svg viewBox="0 0 24 24" width="24" height="24" ' + S + ' aria-hidden="true"><path d="M12 3v1.8M5.6 5.6l1.3 1.3M18.4 5.6l-1.3 1.3M9.5 11.2a3.5 3.5 0 1 1 5.6-2.4"/><path d="M7.5 19.5h10a3.5 3.5 0 0 0 .6-6.9A4.8 4.8 0 0 0 8.8 11a3.8 3.8 0 0 0-1.3 8.5z"/></svg>',
    cloud: '<svg viewBox="0 0 24 24" width="24" height="24" ' + S + ' aria-hidden="true"><path d="M7 18.5h10.5a4 4 0 0 0 .7-7.9A5.5 5.5 0 0 0 7.6 9.4 4.2 4.2 0 0 0 7 18.5z"/></svg>',
    fog: '<svg viewBox="0 0 24 24" width="24" height="24" ' + S + ' aria-hidden="true"><path d="M7 14h10.5a3.5 3.5 0 0 0 .5-6.9A5 5 0 0 0 8.2 6.2 3.8 3.8 0 0 0 7 14zM4 17.5h16M6 20.5h12"/></svg>',
    rain: '<svg viewBox="0 0 24 24" width="24" height="24" ' + S + ' aria-hidden="true"><path d="M6.8 14.5h10.4a3.6 3.6 0 0 0 .6-7.1A5.2 5.2 0 0 0 7.7 6.3 3.8 3.8 0 0 0 6.8 14.5zM8.5 17.5l-1 3M12.5 17.5l-1 3M16.5 17.5l-1 3"/></svg>',
    storm: '<svg viewBox="0 0 24 24" width="24" height="24" ' + S + ' aria-hidden="true"><path d="M6.8 14h10.4a3.6 3.6 0 0 0 .6-7.1A5.2 5.2 0 0 0 7.7 5.8 3.8 3.8 0 0 0 6.8 14z"/><path d="M12.8 14l-2.3 4.2h2.8L11.2 22"/></svg>',
    snow: '<svg viewBox="0 0 24 24" width="24" height="24" ' + S + ' aria-hidden="true"><path d="M6.8 14h10.4a3.6 3.6 0 0 0 .6-7.1A5.2 5.2 0 0 0 7.7 5.8 3.8 3.8 0 0 0 6.8 14z"/><circle cx="8.5" cy="18.2" r=".9" fill="currentColor"/><circle cx="12" cy="19.5" r=".9" fill="currentColor"/><circle cx="15.5" cy="18.2" r=".9" fill="currentColor"/></svg>',
    pin: '<svg viewBox="0 0 24 24" width="24" height="24" ' + S + ' aria-hidden="true"><path d="M12 21s6-5.2 6-10.5a6 6 0 1 0-12 0C6 15.8 12 21 12 21z"/><circle cx="12" cy="10.5" r="2.2"/></svg>',
    user: '<svg viewBox="0 0 24 24" width="24" height="24" ' + S + ' aria-hidden="true"><circle cx="12" cy="8.5" r="4"/><path d="M4.5 20a7.5 7.5 0 0 1 15 0"/></svg>',
    lock: '<svg viewBox="0 0 24 24" width="24" height="24" ' + S + ' aria-hidden="true"><rect x="4.5" y="11" width="15" height="10" rx="2.5"/><path d="M8 11V7.5a4 4 0 0 1 8 0V11"/></svg>',
    globe: '<svg viewBox="0 0 24 24" width="24" height="24" ' + S + ' aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3.6 9h16.8M3.6 15h16.8M12 3a13.5 13.5 0 0 1 0 18M12 3a13.5 13.5 0 0 0 0 18"/></svg>',
    trash: '<svg viewBox="0 0 24 24" width="24" height="24" ' + S + ' aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M7 7l1 13h8l1-13M10 11v6M14 11v6"/></svg>',
    plus: '<svg viewBox="0 0 24 24" width="24" height="24" ' + S + ' aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
    /* Tambahan ikon galeri SVG Admin (AI, Game, Sosial, Aplikasi, Video/Foto, Folder) */
    aiBrain: '<svg viewBox="0 0 24 24" width="24" height="24" ' + S + ' aria-hidden="true"><path d="M9.5 4.5a3 3 0 0 0-3 3c-1.5.5-2.5 2-2.5 3.6 0 1.3.7 2.5 1.8 3.1a3 3 0 0 0 2.7 4.3H11V4.5H9.5z"/><path d="M14.5 4.5a3 3 0 0 1 3 3c1.5.5 2.5 2 2.5 3.6 0 1.3-.7 2.5-1.8 3.1a3 3 0 0 1-2.7 4.3H13V4.5h1.5z"/></svg>',
    aiChip: '<svg viewBox="0 0 24 24" width="24" height="24" ' + S + ' aria-hidden="true"><rect x="7" y="7" width="10" height="10" rx="2"/><rect x="10" y="10" width="4" height="4" rx=".6"/><path d="M9 3v4M15 3v4M9 17v4M15 17v4M3 9h4M3 15h4M17 9h4M17 15h4"/></svg>',
    aiBot: '<svg viewBox="0 0 24 24" width="24" height="24" ' + S + ' aria-hidden="true"><rect x="4" y="7" width="16" height="12" rx="3"/><path d="M12 3v4M9 12.5h.01M15 12.5h.01M9.5 16h5"/></svg>',
    aiWand: '<svg viewBox="0 0 24 24" width="24" height="24" ' + S + ' aria-hidden="true"><path d="M4 20L15 9"/><path d="M14.5 4.5l1 2.2 2.2 1-2.2 1-1 2.2-1-2.2-2.2-1 2.2-1z"/><path d="M19 14l.6 1.3 1.4.6-1.4.6L19 17.8l-.6-1.3-1.4-.6 1.4-.6z"/></svg>',
    aiNeural: '<svg viewBox="0 0 24 24" width="24" height="24" ' + S + ' aria-hidden="true"><circle cx="5" cy="7" r="2"/><circle cx="5" cy="17" r="2"/><circle cx="12" cy="12" r="2.2"/><circle cx="19" cy="7" r="2"/><circle cx="19" cy="17" r="2"/><path d="M6.8 8.2L10.2 10.8M6.8 15.8L10.2 13.2M13.8 10.8L17.2 8.2M13.8 13.2L17.2 15.8"/></svg>',
    gamepad: '<svg viewBox="0 0 24 24" width="24" height="24" ' + S + ' aria-hidden="true"><rect x="3" y="7" width="18" height="10" rx="5"/><path d="M8 10v4M6 12h4"/><circle cx="15.5" cy="11" r=".8" fill="currentColor"/><circle cx="17.5" cy="13" r=".8" fill="currentColor"/></svg>',
    trophy: '<svg viewBox="0 0 24 24" width="24" height="24" ' + S + ' aria-hidden="true"><path d="M7 4h10v5a5 5 0 0 1-10 0V4z"/><path d="M7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3M12 14v5M8 19h8"/></svg>',
    dice: '<svg viewBox="0 0 24 24" width="24" height="24" ' + S + ' aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="9" cy="9" r="1" fill="currentColor"/><circle cx="15" cy="9" r="1" fill="currentColor"/><circle cx="12" cy="12" r="1" fill="currentColor"/><circle cx="9" cy="15" r="1" fill="currentColor"/><circle cx="15" cy="15" r="1" fill="currentColor"/></svg>',
    puzzle: '<svg viewBox="0 0 24 24" width="24" height="24" ' + S + ' aria-hidden="true"><path d="M10 4a2 2 0 1 1 4 0h3a2 2 0 0 1 2 2v3a2 2 0 1 1 0 4v3a2 2 0 0 1-2 2h-3a2 2 0 1 1-4 0H7a2 2 0 0 1-2-2v-3a2 2 0 1 1 0-4V6a2 2 0 0 1 2-2h3z"/></svg>',
    youtube: '<svg viewBox="0 0 24 24" width="24" height="24" ' + S + ' aria-hidden="true"><rect x="2.8" y="5.5" width="18.4" height="13" rx="3.5"/><polygon points="10,9.2 15.5,12 10,14.8" fill="currentColor" stroke="none"/></svg>',
    telegram: '<svg viewBox="0 0 24 24" width="24" height="24" ' + S + ' aria-hidden="true"><path d="M21 4L3 11.2l6.2 2.2L17.5 7l-6.2 7.8v5.2l3.4-3.4 4 2.8z"/></svg>',
    discord: '<svg viewBox="0 0 24 24" width="24" height="24" ' + S + ' aria-hidden="true"><path d="M6.5 6.5c3.5-1.2 7.5-1.2 11 0 1.4 3.4 1.8 6.8 1.5 10.5-1.6 1.2-3.4 1.8-5.2 2l-.9-1.8a9 9 0 0 1-1.8 0l-.9 1.8c-1.8-.2-3.6-.8-5.2-2-.3-3.7.1-7.1 1.5-10.5z"/><circle cx="9.5" cy="12" r="1.2" fill="currentColor"/><circle cx="14.5" cy="12" r="1.2" fill="currentColor"/></svg>',
    terminal: '<svg viewBox="0 0 24 24" width="24" height="24" ' + S + ' aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M7 9l3.5 3L7 15M12.5 15h4.5"/></svg>',
    code: '<svg viewBox="0 0 24 24" width="24" height="24" ' + S + ' aria-hidden="true"><path d="M8.5 7L3.5 12l5 5M15.5 7l5 5-5 5M13.5 5l-3 14"/></svg>',
    rocket: '<svg viewBox="0 0 24 24" width="24" height="24" ' + S + ' aria-hidden="true"><path d="M14 4c3.5 0 6 2.5 6 6-3 3.5-6.5 6-10 7l-3-3c1-3.5 3.5-7 7-10z"/><circle cx="14.5" cy="9.5" r="1.4"/><path d="M7 14l-3 1 2 2 1-3M10 17l-1 3 2-2"/></svg>',
    calculator: '<svg viewBox="0 0 24 24" width="24" height="24" ' + S + ' aria-hidden="true"><rect x="5" y="3" width="14" height="18" rx="2.5"/><path d="M8 7h8M8.5 11.5h.01M12 11.5h.01M15.5 11.5h.01M8.5 15h.01M12 15h.01M15.5 15h.01"/></svg>',
    note: '<svg viewBox="0 0 24 24" width="24" height="24" ' + S + ' aria-hidden="true"><rect x="5" y="3.5" width="14" height="17" rx="2"/><path d="M8.5 8.5h7M8.5 12.5h7M8.5 16.5h4.5"/></svg>',
    music: '<svg viewBox="0 0 24 24" width="24" height="24" ' + S + ' aria-hidden="true"><path d="M9 18V6l11-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/></svg>',
    palette: '<svg viewBox="0 0 24 24" width="24" height="24" ' + S + ' aria-hidden="true"><path d="M12 3a9 9 0 1 0 0 18h1.5a2.5 2.5 0 0 0 0-5H12a2 2 0 0 1 0-4h4a5 5 0 0 0 5-5 9 9 0 0 0-9-4z"/><circle cx="7.5" cy="10.5" r="1" fill="currentColor"/><circle cx="10.5" cy="7.5" r="1" fill="currentColor"/><circle cx="14.5" cy="7.5" r="1" fill="currentColor"/></svg>',
    folderStar: '<svg viewBox="0 0 24 24" width="24" height="24" ' + S + ' aria-hidden="true"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z"/><path d="M12 10.5l1 2 2.2.3-1.6 1.5.4 2.2-2-1-2 1 .4-2.2-1.6-1.5 2.2-.3z"/></svg>',
    folderMedia: '<svg viewBox="0 0 24 24" width="24" height="24" ' + S + ' aria-hidden="true"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z"/><polygon points="10.5,11 15,13.5 10.5,16" fill="currentColor" stroke="none"/></svg>',
    archive: '<svg viewBox="0 0 24 24" width="24" height="24" ' + S + ' aria-hidden="true"><rect x="3" y="4" width="18" height="4" rx="1"/><path d="M5 8v11a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8M10 12h4"/></svg>',
    briefcase: '<svg viewBox="0 0 24 24" width="24" height="24" ' + S + ' aria-hidden="true"><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18"/></svg>'
  };

  var SVG_GALLERY = [
    /* Aplikasi */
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
    /* Video & Foto */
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
    /* AI */
    { id: "aiBrain", label: "Otak AI", category: "ai", keywords: "kecerdasan neural pintar" },
    { id: "aiChip", label: "Prosesor AI", category: "ai", keywords: "gpu chip model" },
    { id: "aiBot", label: "Robot AI", category: "ai", keywords: "bot otomatis asisten" },
    { id: "aiWand", label: "Sihir AI", category: "ai", keywords: "magic otomatis enhance" },
    { id: "aiNeural", label: "Jaringan Neural", category: "ai", keywords: "node graph model" },
    { id: "gen", label: "AM Premium", category: "ai", keywords: "generator gelombang bintang" },
    /* Game */
    { id: "gamepad", label: "Gamepad", category: "game", keywords: "main kontroler konsol" },
    { id: "trophy", label: "Piala", category: "game", keywords: "juara skor turnamen" },
    { id: "dice", label: "Dadu", category: "game", keywords: "acak permainan" },
    { id: "puzzle", label: "Teka-Teki", category: "game", keywords: "puzzle logika" },
    /* Sosial Media */
    { id: "socialTiktok", label: "TikTok", category: "sosial", keywords: "tiktok musik video" },
    { id: "socialInstagram", label: "Instagram", category: "sosial", keywords: "ig foto story" },
    { id: "socialWhatsapp", label: "WhatsApp", category: "sosial", keywords: "wa chat pesan" },
    { id: "socialGithub", label: "GitHub", category: "sosial", keywords: "repo git kode" },
    { id: "youtube", label: "YouTube", category: "sosial", keywords: "yt video kanal" },
    { id: "telegram", label: "Telegram", category: "sosial", keywords: "pesan kirim" },
    { id: "discord", label: "Discord", category: "sosial", keywords: "komunitas suara" },
    /* Folder */
    { id: "folder", label: "Folder Standar", category: "folder", keywords: "map berkas koleksi" },
    { id: "folderStar", label: "Folder Favorit", category: "folder", keywords: "unggulan bintang" },
    { id: "folderMedia", label: "Folder Media", category: "folder", keywords: "video putar koleksi" },
    { id: "archive", label: "Arsip", category: "folder", keywords: "kotak simpan paket" },
    { id: "briefcase", label: "Tas Proyek", category: "folder", keywords: "kerja kantor portofolio" }
  ];

  var ALLOWED_SVG_TAGS = {
    svg: true, g: true, path: true, circle: true, ellipse: true, rect: true,
    line: true, polyline: true, polygon: true, text: true, tspan: true,
    defs: true, clippath: true, mask: true, title: true
  };

  var ALLOWED_SVG_ATTRS = {
    viewbox: true, width: true, height: true, d: true, cx: true, cy: true,
    r: true, rx: true, ry: true, x: true, y: true, x1: true, y1: true,
    x2: true, y2: true, points: true, transform: true, fill: true,
    stroke: true, "stroke-width": true, "stroke-linecap": true,
    "stroke-linejoin": true, "stroke-dasharray": true, "fill-rule": true,
    "clip-rule": true, opacity: true, "fill-opacity": true,
    "stroke-opacity": true, "text-anchor": true, "dominant-baseline": true,
    "font-size": true, "font-weight": true, "font-family": true,
    "letter-spacing": true
  };

  function normalizeSvgColorAttr(attrName, val) {
    var clean = String(val == null ? "" : val).trim();
    if (!clean) return "";
    if (/javascript:|vbscript:|data:|expression\s*\(/i.test(clean)) return "";
    if (attrName === "fill" || attrName === "stroke") {
      var low = clean.toLowerCase();
      if (low === "none" || low === "transparent" || low === "currentcolor") {
        return low === "currentcolor" ? "currentColor" : low;
      }
      if (/^url\s*\(/i.test(clean)) return "currentColor";
      return "currentColor";
    }
    return clean;
  }

  function sanitizeSvgWithRegexFallback(raw) {
    var src = String(raw == null ? "" : raw).trim();
    if (!src || src.toLowerCase().indexOf("<svg") === -1) return "";
    src = src
      .replace(/<\?xml[\s\S]*?\?>/gi, "")
      .replace(/<!DOCTYPE[\s\S]*?>/gi, "")
      .replace(/<!--[\s\S]*?-->/g, "")
      .replace(/<(script|style|foreignobject|iframe|object|embed|image|use)\b[\s\S]*?<\/\1>/gi, "")
      .replace(/<(script|style|foreignobject|iframe|object|embed|image|use)\b[^>]*\/?>/gi, "");

    var m = src.match(/<svg\b([^>]*)>([\s\S]*?)<\/svg>/i);
    if (!m) return "";
    var rootAttrsRaw = m[1] || "";
    var innerRaw = m[2] || "";

    var vbMatch = rootAttrsRaw.match(/\bviewBox\s*=\s*["']([^"']+)["']/i);
    var viewBox = (vbMatch && /^-?\d+(\.\d+)?(\s+|,)-?\d+(\.\d+)?(\s+|,)\d+(\.\d+)?(\s+|,)\d+(\.\d+)?$/.test(vbMatch[1].trim()))
      ? vbMatch[1].trim()
      : "0 0 24 24";

    var cleanInner = innerRaw.replace(/<(\/?)([a-zA-Z][a-zA-Z0-9:-]*)([^>]*)>/g, function (_, slash, tag, attrs) {
      var lowTag = String(tag || "").toLowerCase();
      if (!ALLOWED_SVG_TAGS[lowTag] || lowTag === "svg") return "";
      if (slash) return "</" + lowTag + ">";
      var selfClose = /\/\s*$/.test(attrs);
      var outAttrs = [];
      var attrRe = /([a-zA-Z_:][a-zA-Z0-9_.:-]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
      var am;
      while ((am = attrRe.exec(attrs)) !== null) {
        var an = am[1].toLowerCase();
        var av = am[2] != null ? am[2] : (am[3] != null ? am[3] : "");
        if (an.indexOf("on") === 0 || an === "href" || an === "xlink:href" || an === "src" || an === "style") continue;
        if (!ALLOWED_SVG_ATTRS[an]) continue;
        var normVal = normalizeSvgColorAttr(an, av);
        if (!normVal) continue;
        outAttrs.push(an + '="' + esc(normVal) + '"');
      }
      return "<" + lowTag + (outAttrs.length ? " " + outAttrs.join(" ") : "") + (selfClose ? "/>" : ">");
    }).trim();

    if (!cleanInner) return "";
    var fillAttr = /fill\s*=\s*["']none["']/i.test(rootAttrsRaw) ? ' fill="none"' : ' fill="currentColor"';
    var strokeAttr = /stroke\s*=/i.test(rootAttrsRaw) ? ' stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"' : "";
    return '<svg viewBox="' + esc(viewBox) + '" width="24" height="24"' + fillAttr + strokeAttr + ' aria-hidden="true">' + cleanInner + "</svg>";
  }

  function sanitizeCustomSvg(rawSvg) {
    var src = String(rawSvg == null ? "" : rawSvg).trim();
    if (!src || src.toLowerCase().indexOf("<svg") === -1) return "";
    if (typeof DOMParser === "undefined") {
      return sanitizeSvgWithRegexFallback(src);
    }
    try {
      var parser = new DOMParser();
      var doc = parser.parseFromString(src, "image/svg+xml");
      if (doc.querySelector("parsererror")) {
        return sanitizeSvgWithRegexFallback(src);
      }
      var svgEl = doc.documentElement;
      if (!svgEl || String(svgEl.tagName || "").toLowerCase() !== "svg") {
        return "";
      }

      var vb = svgEl.getAttribute("viewBox");
      if (!vb || !/^-?\d+(\.\d+)?(\s+|,)-?\d+(\.\d+)?(\s+|,)\d+(\.\d+)?(\s+|,)\d+(\.\d+)?$/.test(vb.trim())) {
        var rw = parseFloat(svgEl.getAttribute("width") || "24");
        var rh = parseFloat(svgEl.getAttribute("height") || "24");
        vb = (isFinite(rw) && rw > 0 && isFinite(rh) && rh > 0) ? ("0 0 " + rw + " " + rh) : "0 0 24 24";
      } else {
        vb = vb.trim();
      }

      function serializeNode(node) {
        if (node.nodeType === 3) {
          var txt = node.nodeValue || "";
          return txt.trim() ? esc(txt) : "";
        }
        if (node.nodeType !== 1) return "";
        var tag = String(node.tagName || "").toLowerCase();
        if (!ALLOWED_SVG_TAGS[tag] || tag === "svg") return "";
        var attrs = [];
        for (var i = 0; i < node.attributes.length; i++) {
          var a = node.attributes[i];
          var an = String(a.name || "").toLowerCase();
          if (an.indexOf("on") === 0 || an === "href" || an === "xlink:href" || an === "src" || an === "style") continue;
          if (!ALLOWED_SVG_ATTRS[an]) continue;
          var norm = normalizeSvgColorAttr(an, a.value);
          if (!norm) continue;
          attrs.push(an + '="' + esc(norm) + '"');
        }
        var kids = "";
        for (var k = 0; k < node.childNodes.length; k++) {
          kids += serializeNode(node.childNodes[k]);
        }
        if (!kids && (tag === "path" || tag === "circle" || tag === "ellipse" || tag === "rect" || tag === "line" || tag === "polyline" || tag === "polygon")) {
          return "<" + tag + (attrs.length ? " " + attrs.join(" ") : "") + "/>";
        }
        return "<" + tag + (attrs.length ? " " + attrs.join(" ") : "") + ">" + kids + "</" + tag + ">";
      }

      var body = "";
      for (var c = 0; c < svgEl.childNodes.length; c++) {
        body += serializeNode(svgEl.childNodes[c]);
      }
      if (!body.trim()) return "";

      var rootFill = normalizeSvgColorAttr("fill", svgEl.getAttribute("fill") || "");
      var rootStroke = normalizeSvgColorAttr("stroke", svgEl.getAttribute("stroke") || "");
      var rootStrokeW = svgEl.getAttribute("stroke-width");
      var rootAttrs = ['viewBox="' + esc(vb) + '"', 'width="24"', 'height="24"', 'aria-hidden="true"'];
      rootAttrs.push('fill="' + (rootFill || (rootStroke ? "none" : "currentColor")) + '"');
      if (rootStroke) {
        rootAttrs.push('stroke="' + rootStroke + '"');
        if (rootStrokeW && /^\d+(\.\d+)?$/.test(rootStrokeW.trim())) {
          rootAttrs.push('stroke-width="' + rootStrokeW.trim() + '"');
        }
        rootAttrs.push('stroke-linecap="round"');
        rootAttrs.push('stroke-linejoin="round"');
      }
      return "<svg " + rootAttrs.join(" ") + ">" + body + "</svg>";
    } catch (e) {
      return sanitizeSvgWithRegexFallback(src);
    }
  }

  function generateMonogramSvg(text, shape) {
    var clean = String(text == null ? "" : text).trim().toUpperCase().replace(/[^A-Z0-9+&]/g, "").slice(0, 3);
    if (!clean) clean = "AW";
    var sh = shape === "circle" || shape === "rounded" ? shape : "squircle";
    var bgShape = "";
    if (sh === "circle") {
      bgShape = '<circle cx="12" cy="12" r="9.5" fill="none" stroke="currentColor" stroke-width="1.9"/>';
    } else if (sh === "rounded") {
      bgShape = '<rect x="3" y="3" width="18" height="18" rx="4" fill="none" stroke="currentColor" stroke-width="1.9"/>';
    } else {
      bgShape = '<rect x="2.8" y="2.8" width="18.4" height="18.4" rx="6.8" fill="none" stroke="currentColor" stroke-width="1.9"/>';
    }
    var fontSize = clean.length === 1 ? "11.5" : (clean.length === 2 ? "9.2" : "7.2");
    return '<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true">' +
      bgShape +
      '<text x="12" y="12.5" text-anchor="middle" dominant-baseline="central" font-family="Archivo, Plus Jakarta Sans, sans-serif" font-weight="800" font-size="' + fontSize + '" fill="currentColor">' + esc(clean) + "</text>" +
      "</svg>";
  }

  function isCustomSvgString(val) {
    return typeof val === "string" && val.trim().toLowerCase().indexOf("<svg") === 0;
  }

  function iconFor(name) {
    if (isCustomSvgString(name)) {
      var safe = sanitizeCustomSvg(name);
      return safe || ICONS.default;
    }
    return ICONS[name] || ICONS.default;
  }

  window.AwanStore = {
    DATA_KEY: DATA_KEY, TOOLS_KEY: TOOLS_KEY, SITE_KEY: SITE_KEY, LOCAL_HTML_KEY: LOCAL_HTML_KEY,
    THEME_KEY: THEME_KEY, SCHEME_KEY: SCHEME_KEY,
    AVATAR_KEY: AVATAR_KEY, ADMIN_SESSION_KEY: ADMIN_SESSION_KEY,
    ADMIN_PIN_HASH_KEY: ADMIN_PIN_HASH_KEY, DEFAULT_ADMIN_PIN_HASH: DEFAULT_ADMIN_PIN_HASH,
    ADMIN_PIN_HASH: ADMIN_PIN_HASH,
    CATEGORIES: CATEGORIES, STATUSES: STATUSES,
    FALLBACK_PROJECTS: FALLBACK_PROJECTS, FALLBACK_FOLDERS: FALLBACK_FOLDERS, FALLBACK_SITE: FALLBACK_SITE,
    loadProjects: loadProjects, loadFolders: loadFolders, loadSite: loadSite, usedFallback: usedFallback,
    waitForSupabase: waitForSupabase, loadRemoteConfigBundle: loadRemoteConfigBundle, saveCloudConfig: saveCloudConfig,
    saveProjects: saveProjects, saveFolders: saveFolders, saveSite: saveSite,
    normalizeProjects: normalizeProjects, normalizeFolders: normalizeFolders, normalizeSite: normalizeSite,
    clearSavedProjects: clearSavedProjects, clearSavedFolders: clearSavedFolders, clearSavedSite: clearSavedSite,
    loadLocalHtmlMap: loadLocalHtmlMap, saveLocalHtmlMap: saveLocalHtmlMap,
    getLocalHtml: getLocalHtml, setLocalHtml: setLocalHtml,
    removeLocalHtml: removeLocalHtml, clearLocalHtml: clearLocalHtml,
    moveItem: moveItem, sortFoldersAuto: sortFoldersAuto,
    loadTheme: loadTheme, saveTheme: saveTheme, loadScheme: loadScheme, saveScheme: saveScheme,
    applyTheme: applyTheme, runViewTransition: runViewTransition, esc: esc, slugify: slugify, safeUrl: safeUrl, safeMediaUrl: safeMediaUrl,
    isLocalToolHtmlUrl: isLocalToolHtmlUrl, resolveBuiltinToolUrl: resolveBuiltinToolUrl,
    BUILTIN_LOCAL_TOOLS: BUILTIN_LOCAL_TOOLS,
    statusClass: statusClass, fmtBytes: fmtBytes, fmtDuration: fmtDuration,
    iconFor: iconFor, ICONS: ICONS, SVG_GALLERY: SVG_GALLERY,
    sanitizeCustomSvg: sanitizeCustomSvg, generateMonogramSvg: generateMonogramSvg,
    isCustomSvgString: isCustomSvgString,
    LANGS: LANGS, TRANSLATION_LANG_CODES: TRANSLATION_LANG_CODES, HELLO_GREETINGS: HELLO_GREETINGS, I18N: I18N,
    loadLang: loadLang, saveLang: saveLang, resolveLang: resolveLang,
    greetingKeyForHour: greetingKeyForHour,
    t: t, applyI18n: applyI18n,
    safeFetch: safeFetch,
    isDefaultLockHint: isDefaultLockHint, isDefaultFrequentTitle: isDefaultFrequentTitle,
    isDefaultAbout: isDefaultAbout, isDefaultHelp: isDefaultHelp,
    getLocalizedFolderName: getLocalizedFolderName, getLocalizedFolderDesc: getLocalizedFolderDesc,
    normalizeTranslations: normalizeTranslations, parseHelpItemsText: parseHelpItemsText,
    getLocalizedAbout: getLocalizedAbout, getLocalizedHelp: getLocalizedHelp,
    mapLangForGtx: mapLangForGtx, mapLangForMyMemory: mapLangForMyMemory,
    translateTextClient: translateTextClient, autoTranslateContentBatch: autoTranslateContentBatch,
    PALETTES: PALETTES, PALETTE_KEY: PALETTE_KEY, loadPalette: loadPalette, savePalette: savePalette,
    applyPalette: applyPalette,
    loadAvatar: loadAvatar, saveAvatar: saveAvatar, clearAvatar: clearAvatar,
    wmoWeatherInfo: wmoWeatherInfo,
    sha256Hex: sha256Hex, isValidAdminPinFormat: isValidAdminPinFormat,
    getStoredAdminPinHash: getStoredAdminPinHash, isUsingDefaultAdminPin: isUsingDefaultAdminPin,
    verifyAdminPin: verifyAdminPin, changeAdminPin: changeAdminPin,
    resetAdminPinToDefault: resetAdminPinToDefault,
    isAdminUnlocked: isAdminUnlocked, setAdminUnlocked: setAdminUnlocked
  };
})();
