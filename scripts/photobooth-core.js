/* ============================================================
   photobooth-core.js - Mesin Inti Photo Booth AWAN Hub
   Berisi katalog 3 mode studio, 9 bentuk slot foto (clipping path),
   14 bingkai, 20 filter piksel Canvas 2D real-time, 16 hiasan/stiker
   vektor, warna amplop & perangko, kunci layar laptop/tablet,
   serta pengkodean tautan pasangan.
   Tanpa CDN eksternal dan tanpa tanda em dash.
   ============================================================ */
(function (root) {
  "use strict";

  var MIN_VIEWPORT_WIDTH = 768;
  var MIN_SCREEN_SHORTEST_SIDE = 600;

  var STUDIO_MODES = [
    {
      id: "classic",
      label: "Studio Klasik",
      shortLabel: "Studio Klasik",
      desc: "Ruang foto ringkas dengan pilihan Kolase Grid, Strip, atau Kartu Amplop Surat Retro."
    },
    {
      id: "vintage",
      label: "Mesin Strip Vintage",
      shortLabel: "Strip Vintage",
      desc: "Tata letak mesin photobooth 3 kolom lengkap dengan animasi strip tercetak keluar."
    },
    {
      id: "couple",
      label: "Bersama Pasangan",
      shortLabel: "Berdua",
      desc: "Strip 4 baris terbagi 2 sisi (Kamu & Pasangan) di 1 perangkat atau lewat tautan jarak jauh."
    }
  ];

  var CLASSIC_OUTPUTS = [
    { id: "grid", label: "Kolase Grid", desc: "Susunan foto kotak modern rapi" },
    { id: "strip", label: "Strip Vertikal", desc: "Strip foto memanjang klasik" },
    { id: "envelope", label: "Amplop Surat Retro", desc: "Kartu amplop bisa dibuka-tutup" }
  ];

  var ENVELOPE_COLORS = [
    { id: "cream", label: "Krem Hangat", body: "#F5EAD6", flap: "#EAD7B7", inner: "#DFC7A0", ink: "#4A321F" },
    { id: "blush", label: "Merah Muda", body: "#FCE4EC", flap: "#F7C8D8", inner: "#F1AEC6", ink: "#6B1F3B" },
    { id: "sky", label: "Biru Langit", body: "#E3F2FD", flap: "#C5E1FA", inner: "#A4CEF5", ink: "#163B63" },
    { id: "sage", label: "Hijau Sage", body: "#E5EFE6", flap: "#CBE0CD", inner: "#B0CFB3", ink: "#1E3B25" },
    { id: "kraft", label: "Cokelat Kraft", body: "#DEC19B", flap: "#CFA97B", inner: "#BE915E", ink: "#3A220F" }
  ];

  var STAMP_STICKERS = [
    { id: "flower", label: "Perangko Bunga", code: "BUNGA" },
    { id: "heart", label: "Perangko Hati", code: "CINTA" },
    { id: "star", label: "Perangko Bintang", code: "KILAU" },
    { id: "plane", label: "Pos Udara", code: "POS" }
  ];

  var COUPLE_MODES = [
    { id: "local", label: "Foto Bergantian (1 Perangkat)", desc: "Kamu foto sisi kiri lalu pasangan lanjut sisi kanan." },
    { id: "remote", label: "Kirim Tautan Pasangan (Jarak Jauh)", desc: "Bagikan tautan sesi agar pasangan memotret sisi kanan." }
  ];

  var POSE_PROMPTS = [
    "Senyum lebar ke arah kamera!",
    "Angkat dua jari atau gaya bebas paling santai!",
    "Miringkan kepala sedikit dan tatap lensa!",
    "Tunjukkan ekspresi paling seru atau konyol!",
    "Gaya tangan di pipi atau pose elegan!",
    "Senyum tipis dengan tatapan santai!",
    "Buat bentuk hati dengan tanganmu!",
    "Pose penutup terbaik untuk kenangan!"
  ];

  /* 9 Bentuk Potongan Slot Foto (Clipping Path Kanvas) */
  var SLOT_SHAPES = [
    { id: "rounded", label: "Persegi Tumpul", desc: "Potongan kotak lembut klasik" },
    { id: "circle", label: "Lingkaran", desc: "Potongan bulat rapi di tengah" },
    { id: "heart", label: "Hati", desc: "Bentuk hati manis penuh gaya" },
    { id: "star", label: "Bintang", desc: "Bintang lima sudut membulat lucu" },
    { id: "cloud", label: "Awan", desc: "Siluet awan mengembang lembut" },
    { id: "flower", label: "Bunga", desc: "Kelopak bunga mekar estetik" },
    { id: "pill", label: "Kapsul", desc: "Bentuk kapsul pill modern" },
    { id: "stamp", label: "Perangko Bergigi", desc: "Pinggiran bergigi ala perangko pos" },
    { id: "arch", label: "Jendela Lengkungan", desc: "Lengkungan atas ala jendela klasik" }
  ];

  /* 20 Filter & Efek Pemrosesan Piksel Canvas 2D Real-Time */
  var FILTERS = [
    { id: "normal", label: "Normal", desc: "Warna asli bersih", swatch: "linear-gradient(135deg,#f8fafc,#94a3b8)", grain: 0 },
    { id: "bwClassic", label: "Hitam Putih Klasik", desc: "Monokrom halus bergaya film", swatch: "linear-gradient(135deg,#e4e4e7,#3f3f46)", grain: 10 },
    { id: "bwContrast", label: "Hitam Putih Kontras Tinggi", desc: "Hitam pekat dan sorotan tajam", swatch: "linear-gradient(135deg,#ffffff,#09090b)", grain: 12 },
    { id: "sepia", label: "Sepia Hangat", desc: "Cokelat arsip tempo dulu", swatch: "linear-gradient(135deg,#e9cfa6,#6b4423)", grain: 9 },
    { id: "vintage90", label: "Film Vintage 90-an", desc: "Kuning hangat dan bayangan pudar", swatch: "linear-gradient(135deg,#f5d08a,#7c5838)", grain: 11 },
    { id: "softGlow", label: "Cahaya Lembut", desc: "Terang halus bernuansa studio", swatch: "linear-gradient(135deg,#fff7ed,#fed7aa)", grain: 4 },
    { id: "golden", label: "Rona Emas", desc: "Cahaya sore keemasan hangat", swatch: "linear-gradient(135deg,#fde047,#ea580c)", grain: 5 },
    { id: "coolTone", label: "Nuansa Dingin", desc: "Biru sejuk segar dan bersih", swatch: "linear-gradient(135deg,#bae6fd,#1d4ed8)", grain: 6 },
    { id: "fadedRetro", label: "Retro Pudar", desc: "Warna redup matte klasik", swatch: "linear-gradient(135deg,#d6d3d1,#78716c)", grain: 8 },
    { id: "softPink", label: "Merah Muda Lembut", desc: "Sentuhan merah muda manis", swatch: "linear-gradient(135deg,#fbcfe8,#be185d)", grain: 5 },
    { id: "dreamyGlow", label: "Soft Glow / Dreamy", desc: "Kilau halation lembut bernuansa mimpi", swatch: "linear-gradient(135deg,#fff1f2,#fde68a,#ddd6fe)", grain: 3 },
    { id: "y2kCyber", label: "Y2K Cyber", desc: "Kontras krom sian dan magenta futuristik", swatch: "linear-gradient(135deg,#22d3ee,#a855f7,#ec4899)", grain: 6 },
    { id: "ccd2000s", label: "CCD Digital 2000s", desc: "Warna kamera saku digital 2000-an", swatch: "linear-gradient(135deg,#a7f3d0,#38bdf8,#1e293b)", grain: 11 },
    { id: "fisheye", label: "Fisheye / Cembung", desc: "Distorsi lensa cembung sudut lebar", swatch: "radial-gradient(circle,#f8fafc 18%,#64748b 62%,#0f172a 100%)", grain: 0 },
    { id: "kaleidoscope", label: "Kaleidoskop / Cermin", desc: "Cermin simetris kaleidoskop artistik", swatch: "conic-gradient(#f472b6,#60a5fa,#34d399,#fbbf24,#f472b6)", grain: 0 },
    { id: "vhsGlitch", label: "VHS / Glitch Ringan", desc: "Pergeseran warna RGB dan garis scan VHS", swatch: "linear-gradient(135deg,#ef4444,#1e1b4b,#06b6d4)", grain: 10 },
    { id: "duotonePastel", label: "Duo-Tone Pastel", desc: "Gradasi lavender lembut dan persik pastel", swatch: "linear-gradient(135deg,#c4b5fd,#fbcfe8,#fed7aa)", grain: 4 },
    { id: "halftoneComic", label: "Halftone / Komik", desc: "Pola titik halftone pop-art bergaya komik", swatch: "radial-gradient(circle,#facc15 24%,#ec4899 58%,#1e1b4b 100%)", grain: 0 },
    { id: "warmKodak", label: "Warm Kodak", desc: "Tone kulit hangat keemasan ala film Kodak", swatch: "linear-gradient(135deg,#fef08a,#f59e0b,#78350f)", grain: 8 },
    { id: "coolFuji", label: "Cool Fuji", desc: "Bayangan hijau-biru segar ala film Fuji", swatch: "linear-gradient(135deg,#a5f3fc,#10b981,#1e3a5f)", grain: 7 }
  ];

  /* 14 Pilihan Gaya Bingkai */
  var FRAMES = [
    {
      id: "minimal",
      label: "Polos Minimalis",
      bg: "#FFFFFF",
      text: "#18181B",
      sub: "#64748B",
      border: "#E2E8F0",
      accent: "#94A3B8",
      dark: false,
      pattern: "solid"
    },
    {
      id: "polaroid",
      label: "Polaroid Klasik",
      bg: "#FAFAF7",
      text: "#1F2937",
      sub: "#6B7280",
      border: "#D6D3D1",
      accent: "#A8A29E",
      dark: false,
      pattern: "polaroid"
    },
    {
      id: "lace",
      label: "Renda Vintage",
      bg: "#FDF7F4",
      text: "#5C374C",
      sub: "#8D5B74",
      border: "#E8CCD8",
      accent: "#D99AB4",
      dark: false,
      pattern: "lace"
    },
    {
      id: "filmstrip",
      label: "Strip Film Hitam",
      bg: "#121216",
      text: "#F59E0B",
      sub: "#E5E7EB",
      border: "#2E2E36",
      accent: "#F59E0B",
      dark: true,
      pattern: "filmstrip"
    },
    {
      id: "kraft",
      label: "Karton Retro Krem",
      bg: "#F3E5CE",
      text: "#432917",
      sub: "#7B5334",
      border: "#D6BC96",
      accent: "#A67C52",
      dark: false,
      pattern: "kraft"
    },
    {
      id: "pastel",
      label: "Pastel Lembut",
      bg: "#F2ECF9",
      text: "#352254",
      sub: "#6B4E9B",
      border: "#D8C8F0",
      accent: "#F2B6CE",
      dark: false,
      pattern: "pastel"
    },
    {
      id: "neon",
      label: "Neon Glow",
      bg: "#121324",
      text: "#67E8F9",
      sub: "#F0ABFC",
      border: "#38BDF8",
      accent: "#E879F9",
      dark: true,
      pattern: "neon"
    },
    {
      id: "letter",
      label: "Kertas Surat & Perangko",
      bg: "#FBF7EE",
      text: "#2A344B",
      sub: "#697386",
      border: "#D9CCB8",
      accent: "#C84B4B",
      dark: false,
      pattern: "letter"
    },
    {
      id: "grid",
      label: "Grid Modern",
      bg: "#F8FAFC",
      text: "#0F172A",
      sub: "#475569",
      border: "#CBD5E1",
      accent: "#3B82F6",
      dark: false,
      pattern: "grid"
    },
    {
      id: "ribbon",
      label: "Bingkai Pita Lucu",
      bg: "#FFF5F8",
      text: "#7B2446",
      sub: "#B24C72",
      border: "#F6C2D5",
      accent: "#E76F9A",
      dark: false,
      pattern: "ribbon"
    },
    {
      id: "cloudSky",
      label: "Awan Langit",
      bg: "#E8F4FD",
      text: "#1E3A5F",
      sub: "#4E749E",
      border: "#B7DCFA",
      accent: "#60A5FA",
      dark: false,
      pattern: "cloudSky"
    },
    {
      id: "daisyGarden",
      label: "Taman Daisy",
      bg: "#FEFCE8",
      text: "#4D3B0A",
      sub: "#856B24",
      border: "#FDE047",
      accent: "#FACC15",
      dark: false,
      pattern: "daisyGarden"
    },
    {
      id: "y2kChrome",
      label: "Krom Y2K",
      bg: "#1B1A2E",
      text: "#E0E7FF",
      sub: "#A5B4FC",
      border: "#818CF8",
      accent: "#38BDF8",
      dark: true,
      pattern: "y2kChrome"
    },
    {
      id: "strawberryMilk",
      label: "Susu Stroberi",
      bg: "#FFF0F5",
      text: "#831843",
      sub: "#BE185D",
      border: "#FBCFE8",
      accent: "#F472B6",
      dark: false,
      pattern: "strawberryMilk"
    }
  ];

  /* 16 Pilihan Hiasan & Stiker Vektor Kanvas */
  var DECORATIONS = [
    { id: "none", label: "Tanpa Hiasan", desc: "Tampilan foto bersih tanpa stiker" },
    { id: "sparkles", label: "Kilau Bintang", desc: "Taburan bintang kilau di sudut foto" },
    { id: "ribbonHearts", label: "Pita & Hati", desc: "Pita manis dan hati lembut" },
    { id: "starsSnow", label: "Bintang & Salju", desc: "Butiran salju halus dan bintang kecil" },
    { id: "retroStickers", label: "Stiker Retro Lucu", desc: "Stiker pelangi, senyum, dan kilat retro" },
    { id: "autoDate", label: "Cap Tanggal Otomatis", desc: "Cap tanggal kamera film di sudut foto" },
    { id: "greeting", label: "Teks Ucapan (\"Untukmu\")", desc: "Tulisan tangan hangat Untukmu di bingkai" },
    { id: "poseGuide", label: "Panduan Pose di Layar", desc: "Tampilkan panduan pose langsung saat memotret" },
    { id: "catBunnyEars", label: "Telinga Kucing & Kelinci", desc: "Telinga kucing dan kelinci lucu di atas foto" },
    { id: "coquetteBow", label: "Pita Coquette", desc: "Pita satin berlapis dengan aksen mutiara manis" },
    { id: "cloudsRainbow", label: "Awan & Pelangi", desc: "Pelangi pastel dan awan empuk di sudut foto" },
    { id: "daisyCherry", label: "Bunga Daisy & Cherry", desc: "Bunga daisy putih dan buah cherry segar" },
    { id: "kawaiiSparkle", label: "Sparkle Kawaii", desc: "Kilau kawaii pastel, hati mini, dan titik cahaya" },
    { id: "crownStars", label: "Mahkota & Bintang", desc: "Mahkota emas kecil dan bintang berkilau" },
    { id: "retroGlasses", label: "Kacamata Retro", desc: "Stiker kacamata retro lucu dan not musik" },
    { id: "comicBubbles", label: "Gelembung Komik", desc: "Gelembung teks komik CUTE, YAY, SNAP pop-art" }
  ];

  function clampByte(v) {
    if (v <= 0) return 0;
    if (v >= 255) return 255;
    return v | 0;
  }

  function hashGrain(idx) {
    var x = ((idx + 1) * 374761393) | 0;
    x = ((x ^ (x >> 13)) * 1274126177) | 0;
    x = x ^ (x >> 16);
    return ((x & 255) / 127.5) - 1;
  }

  function applyContrast(v, factor) {
    return (v - 128) * factor + 128;
  }

  function applyLiftGamma(v, lift, gain) {
    return v * gain + lift;
  }

  function applySaturation(r, g, b, sat) {
    var luma = 0.299 * r + 0.587 * g + 0.114 * b;
    return [
      luma + (r - luma) * sat,
      luma + (g - luma) * sat,
      luma + (b - luma) * sat
    ];
  }

  function applySplitTone(r, g, b, shR, shG, shB, hiR, hiG, hiB) {
    var luma = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    var shW = (1 - luma) * (1 - luma);
    var hiW = luma * luma;
    return [
      r + shR * shW + hiR * hiW,
      g + shG * shW + hiG * hiW,
      b + shB * shW + hiB * hiW
    ];
  }

  /* Pembuat path potongan (clipping path) untuk 9 bentuk slot foto */
  function traceSlotShapePath(ctx, shapeId, x, y, w, h) {
    var id = shapeId || "rounded";
    var cx = x + w / 2;
    var cy = y + h / 2;
    var minDim = Math.min(w, h);
    ctx.beginPath();

    if (id === "circle") {
      var cr = minDim * 0.49;
      ctx.arc(cx, cy, cr, 0, Math.PI * 2);
      ctx.closePath();
      return;
    }

    if (id === "pill") {
      var pr = minDim * 0.49;
      if (typeof ctx.roundRect === "function") {
        ctx.roundRect(x, y, w, h, pr);
      } else {
        ctx.moveTo(x + pr, y);
        ctx.arcTo(x + w, y, x + w, y + h, pr);
        ctx.arcTo(x + w, y + h, x, y + h, pr);
        ctx.arcTo(x, y + h, x, y, pr);
        ctx.arcTo(x, y, x + w, y, pr);
      }
      ctx.closePath();
      return;
    }

    if (id === "heart") {
      var hw = w * 0.96;
      var hh = h * 0.94;
      var hx = cx;
      var hy = y + (h - hh) / 2;
      ctx.moveTo(hx, hy + hh * 0.25);
      ctx.bezierCurveTo(
        hx - hw * 0.16, hy - hh * 0.04,
        hx - hw * 0.54, hy + hh * 0.04,
        hx - hw * 0.49, hy + hh * 0.41
      );
      ctx.bezierCurveTo(
        hx - hw * 0.45, hy + hh * 0.69,
        hx - hw * 0.16, hy + hh * 0.85,
        hx, hy + hh
      );
      ctx.bezierCurveTo(
        hx + hw * 0.16, hy + hh * 0.85,
        hx + hw * 0.45, hy + hh * 0.69,
        hx + hw * 0.49, hy + hh * 0.41
      );
      ctx.bezierCurveTo(
        hx + hw * 0.54, hy + hh * 0.04,
        hx + hw * 0.16, hy - hh * 0.04,
        hx, hy + hh * 0.25
      );
      ctx.closePath();
      return;
    }

    if (id === "star") {
      var spikes = 5;
      var outerR = minDim * 0.49;
      var innerR = outerR * 0.58;
      var pts = [];
      for (var s = 0; s < spikes * 2; s++) {
        var r = s % 2 === 0 ? outerR : innerR;
        var ang = -Math.PI / 2 + (s * Math.PI) / spikes;
        pts.push({ x: cx + Math.cos(ang) * r, y: cy + Math.sin(ang) * r });
      }
      for (var k = 0; k < pts.length; k++) {
        var curr = pts[k];
        var next = pts[(k + 1) % pts.length];
        var prev = pts[(k - 1 + pts.length) % pts.length];
        var sx = curr.x + (prev.x - curr.x) * 0.22;
        var sy = curr.y + (prev.y - curr.y) * 0.22;
        var ex = curr.x + (next.x - curr.x) * 0.22;
        var ey = curr.y + (next.y - curr.y) * 0.22;
        if (k === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
        ctx.quadraticCurveTo(curr.x, curr.y, ex, ey);
      }
      ctx.closePath();
      return;
    }

    if (id === "cloud") {
      /* Siluet awan mengembang 8 lekukan lembut */
      var stepsC = 96;
      var rxC = w * 0.44;
      var ryC = h * 0.41;
      for (var ci = 0; ci <= stepsC; ci++) {
        var t = (ci / stepsC) * Math.PI * 2;
        var lobe = 1 + 0.11 * Math.cos(6 * t - Math.PI / 2) + 0.04 * Math.sin(3 * t);
        var px = cx + Math.cos(t) * rxC * lobe;
        var py = cy + Math.sin(t) * ryC * lobe;
        if (ci === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      return;
    }

    if (id === "flower") {
      /* Kelopak bunga 8 kelopak simetris */
      var stepsF = 112;
      var baseR = minDim * 0.43;
      for (var fi = 0; fi <= stepsF; fi++) {
        var tf = (fi / stepsF) * Math.PI * 2;
        var petal = 1 + 0.13 * Math.cos(8 * tf);
        var fx = cx + Math.cos(tf) * baseR * petal;
        var fy = cy + Math.sin(tf) * baseR * petal;
        if (fi === 0) ctx.moveTo(fx, fy); else ctx.lineTo(fx, fy);
      }
      ctx.closePath();
      return;
    }

    if (id === "stamp") {
      /* Perangko pos dengan lekukan gigi teratur di keempat sisi */
      var toothR = Math.max(5, Math.min(13, minDim * 0.032));
      var pitch = toothR * 2.6;
      var nx = Math.max(4, Math.floor((w - toothR * 2) / pitch));
      var ny = Math.max(4, Math.floor((h - toothR * 2) / pitch));
      var stepX = (w - toothR * 2) / nx;
      var stepY = (h - toothR * 2) / ny;
      var inset = toothR * 0.35;
      var left = x + inset;
      var right = x + w - inset;
      var top = y + inset;
      var bottom = y + h - inset;

      ctx.moveTo(left, top);
      for (var tx = 0; tx < nx; tx++) {
        var tcx = x + toothR + (tx + 0.5) * stepX;
        ctx.lineTo(tcx - toothR * 0.72, top);
        ctx.arc(tcx, top, toothR * 0.72, Math.PI, 0, true);
      }
      ctx.lineTo(right, top);
      for (var ty = 0; ty < ny; ty++) {
        var tcy = y + toothR + (ty + 0.5) * stepY;
        ctx.lineTo(right, tcy - toothR * 0.72);
        ctx.arc(right, tcy, toothR * 0.72, -Math.PI / 2, Math.PI / 2, true);
      }
      ctx.lineTo(right, bottom);
      for (var bx = nx - 1; bx >= 0; bx--) {
        var bcx = x + toothR + (bx + 0.5) * stepX;
        ctx.lineTo(bcx + toothR * 0.72, bottom);
        ctx.arc(bcx, bottom, toothR * 0.72, 0, Math.PI, true);
      }
      ctx.lineTo(left, bottom);
      for (var by = ny - 1; by >= 0; by--) {
        var bcy = y + toothR + (by + 0.5) * stepY;
        ctx.lineTo(left, bcy + toothR * 0.72);
        ctx.arc(left, bcy, toothR * 0.72, Math.PI / 2, -Math.PI / 2, true);
      }
      ctx.closePath();
      return;
    }

    if (id === "arch") {
      /* Jendela lengkungan (Arch) */
      var domeH = Math.min(w * 0.5, h * 0.48);
      var botR = Math.min(14, minDim * 0.04);
      ctx.moveTo(x, y + domeH);
      ctx.ellipse(cx, y + domeH, w / 2, domeH, 0, Math.PI, 0, false);
      ctx.lineTo(x + w, y + h - botR);
      ctx.quadraticCurveTo(x + w, y + h, x + w - botR, y + h);
      ctx.lineTo(x + botR, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - botR);
      ctx.closePath();
      return;
    }

    /* Default: persegi tumpul */
    var rr = Math.min(12, minDim * 0.04);
    if (typeof ctx.roundRect === "function") {
      ctx.roundRect(x, y, w, h, rr);
    } else {
      ctx.rect(x, y, w, h);
    }
    ctx.closePath();
  }

  /* Pemrosesan piksel RGBA nyata untuk seluruh 20 filter & efek kamera */
  function applyPixelFilter(rgbaData, width, height, filterId) {
    if (!rgbaData || !rgbaData.length) return rgbaData;
    var id = filterId || "normal";
    if (id === "normal") return rgbaData;

    /* Alias kompatibilitas jika ID lama masih tersimpan */
    if (id === "ilford") id = "bwClassic";
    else if (id === "noir") id = "bwContrast";
    else if (id === "retro") id = "vintage90";
    else if (id === "pastel") id = "softGlow";
    else if (id === "y2k") id = "coolTone";
    else if (id === "rose") id = "softPink";

    var w = Math.max(1, Number(width) || 1);
    var h = Math.max(1, Number(height) || 1);
    var len = rgbaData.length;

    /* Efek spasial berbasis pemetaan koordinat piksel (Fisheye, Kaleidoskop, VHS, Dreamy Glow) */
    if (id === "fisheye") {
      var srcFish = new Uint8ClampedArray(rgbaData);
      var cxF = (w - 1) * 0.5;
      var cyF = (h - 1) * 0.5;
      var invRx = w > 1 ? 1 / (w * 0.5) : 1;
      var invRy = h > 1 ? 1 / (h * 0.5) : 1;
      var kStrength = 0.52;
      for (var fy = 0; fy < h; fy++) {
        var ny = (fy - cyF) * invRy;
        var ny2 = ny * ny;
        for (var fx = 0; fx < w; fx++) {
          var nx = (fx - cxF) * invRx;
          var r2 = nx * nx + ny2;
          var dist = Math.sqrt(r2);
          var factor = dist > 0.0001 ? Math.pow(dist, kStrength) / dist : 1;
          var sx = Math.round(cxF + nx * factor * (w * 0.5));
          var sy = Math.round(cyF + ny * factor * (h * 0.5));
          if (sx < 0) sx = 0; else if (sx >= w) sx = w - 1;
          if (sy < 0) sy = 0; else if (sy >= h) sy = h - 1;
          var si = (sy * w + sx) * 4;
          var di = (fy * w + fx) * 4;
          var vig = Math.max(0.55, 1 - r2 * 0.24);
          rgbaData[di] = clampByte(srcFish[si] * vig + 4);
          rgbaData[di + 1] = clampByte(srcFish[si + 1] * vig + 2);
          rgbaData[di + 2] = clampByte(srcFish[si + 2] * vig + 6);
        }
      }
      return rgbaData;
    }

    if (id === "kaleidoscope") {
      var srcKal = new Uint8ClampedArray(rgbaData);
      var halfW = w * 0.5;
      var halfH = h * 0.5;
      for (var ky = 0; ky < h; ky++) {
        var syK = ky < halfH ? ky : (h - 1 - ky);
        for (var kx = 0; kx < w; kx++) {
          var sxK = kx < halfW ? kx : (w - 1 - kx);
          if (w <= 2) sxK = w - 1 - kx;
          var siK = (syK * w + sxK) * 4;
          var diK = (ky * w + kx) * 4;
          var rK = srcKal[siK] * 1.06 + 5;
          var gK = srcKal[siK + 1] * 1.02 + 2;
          var bK = srcKal[siK + 2] * 1.1 + 8;
          rgbaData[diK] = clampByte(rK);
          rgbaData[diK + 1] = clampByte(gK);
          rgbaData[diK + 2] = clampByte(bK);
        }
      }
      return rgbaData;
    }

    if (id === "vhsGlitch") {
      var srcVhs = new Uint8ClampedArray(rgbaData);
      var shift = Math.max(1, Math.round(w * 0.012));
      for (var vy = 0; vy < h; vy++) {
        var scan = (vy % 3 === 0) ? 0.86 : 1.04;
        var bandJitter = ((vy >> 4) % 5 === 0) ? shift : 0;
        for (var vx = 0; vx < w; vx++) {
          var rx = Math.min(w - 1, Math.max(0, vx + shift + bandJitter));
          var gx = Math.min(w - 1, Math.max(0, vx + bandJitter));
          var bx = Math.min(w - 1, Math.max(0, vx - shift + bandJitter));
          var diV = (vy * w + vx) * 4;
          var riV = (vy * w + rx) * 4;
          var giV = (vy * w + gx) * 4;
          var biV = (vy * w + bx) * 4;
          var noiseV = hashGrain(vy * w + vx) * 10;
          rgbaData[diV] = clampByte(applyContrast(srcVhs[riV], 1.12) * scan + 8 + noiseV);
          rgbaData[diV + 1] = clampByte(applyContrast(srcVhs[giV + 1], 1.04) * scan + 2 + noiseV);
          rgbaData[diV + 2] = clampByte(applyContrast(srcVhs[biV + 2], 1.16) * scan + 12 + noiseV);
        }
      }
      return rgbaData;
    }

    if (id === "dreamyGlow") {
      var srcDr = new Uint8ClampedArray(rgbaData);
      var rad = Math.max(1, Math.min(4, Math.round(w / 140)));
      for (var dy = 0; dy < h; dy++) {
        var yUp = Math.max(0, dy - rad);
        var yDn = Math.min(h - 1, dy + rad);
        for (var dx = 0; dx < w; dx++) {
          var xLt = Math.max(0, dx - rad);
          var xRt = Math.min(w - 1, dx + rad);
          var iC = (dy * w + dx) * 4;
          var i1 = (yUp * w + dx) * 4;
          var i2 = (yDn * w + dx) * 4;
          var i3 = (dy * w + xLt) * 4;
          var i4 = (dy * w + xRt) * 4;
          var bR = (srcDr[iC] + srcDr[i1] + srcDr[i2] + srcDr[i3] + srcDr[i4]) * 0.2;
          var bG = (srcDr[iC + 1] + srcDr[i1 + 1] + srcDr[i2 + 1] + srcDr[i3 + 1] + srcDr[i4 + 1]) * 0.2;
          var bB = (srcDr[iC + 2] + srcDr[i1 + 2] + srcDr[i2 + 2] + srcDr[i3 + 2] + srcDr[i4 + 2]) * 0.2;
          /* Halation bloom lembut + highlight hangat pastel */
          var rD = srcDr[iC] * 0.66 + bR * 0.34;
          var gD = srcDr[iC + 1] * 0.66 + bG * 0.34;
          var bD = srcDr[iC + 2] * 0.66 + bB * 0.34;
          var lumD = (0.299 * bR + 0.587 * bG + 0.114 * bB) / 255;
          var bloom = lumD * lumD * 34;
          rgbaData[iC] = clampByte(rD * 0.96 + 14 + bloom * 1.15);
          rgbaData[iC + 1] = clampByte(gD * 0.95 + 11 + bloom * 1.0);
          rgbaData[iC + 2] = clampByte(bD * 0.96 + 16 + bloom * 1.08);
        }
      }
      return rgbaData;
    }

    var r, g, b, luma, out, grainAmt, gNoise, px;

    for (var i = 0; i < len; i += 4) {
      r = rgbaData[i];
      g = rgbaData[i + 1];
      b = rgbaData[i + 2];
      px = i >> 2;
      grainAmt = 0;

      if (id === "bwClassic") {
        luma = 0.27 * r + 0.61 * g + 0.12 * b;
        luma = applyContrast(luma, 1.22);
        luma = applyLiftGamma(luma, 5, 0.99);
        r = luma; g = luma; b = luma;
        grainAmt = 10;
      } else if (id === "bwContrast") {
        luma = 0.32 * r + 0.56 * g + 0.12 * b;
        luma = applyContrast(luma, 1.62);
        luma = applyLiftGamma(luma, -6, 1.03);
        r = luma; g = luma; b = luma;
        grainAmt = 12;
      } else if (id === "sepia") {
        var sr = r * 0.393 + g * 0.769 + b * 0.189;
        var sg = r * 0.349 + g * 0.686 + b * 0.168;
        var sb = r * 0.272 + g * 0.534 + b * 0.131;
        r = applyContrast(sr, 1.06) + 8;
        g = applyContrast(sg, 1.03) + 4;
        b = applyContrast(sb, 0.96) - 2;
        grainAmt = 9;
      } else if (id === "vintage90") {
        r = applyContrast(r, 1.04);
        g = applyContrast(g, 1.01);
        b = applyContrast(b, 0.93);
        out = applySaturation(r, g, b, 0.92);
        out = applySplitTone(out[0], out[1], out[2], 14, 9, -8, 22, 12, -18);
        r = applyLiftGamma(out[0], 13, 1.02);
        g = applyLiftGamma(out[1], 8, 0.99);
        b = applyLiftGamma(out[2], 3, 0.9);
        grainAmt = 11;
      } else if (id === "softGlow") {
        r = applyContrast(r, 0.86);
        g = applyContrast(g, 0.86);
        b = applyContrast(b, 0.87);
        out = applySaturation(r, g, b, 0.94);
        out = applySplitTone(out[0], out[1], out[2], 14, 10, 14, 16, 12, 8);
        r = applyLiftGamma(out[0], 17, 1.01);
        g = applyLiftGamma(out[1], 15, 1.0);
        b = applyLiftGamma(out[2], 14, 0.99);
        grainAmt = 4;
      } else if (id === "golden") {
        r = applyContrast(r, 1.08);
        g = applyContrast(g, 1.04);
        b = applyContrast(b, 0.95);
        out = applySaturation(r, g, b, 1.18);
        out = applySplitTone(out[0], out[1], out[2], 10, 3, -6, 28, 15, -20);
        r = applyLiftGamma(out[0], 8, 1.04);
        g = applyLiftGamma(out[1], 4, 1.0);
        b = applyLiftGamma(out[2], -5, 0.91);
        grainAmt = 5;
      } else if (id === "coolTone") {
        r = applyContrast(r, 1.08);
        g = applyContrast(g, 1.09);
        b = applyContrast(b, 1.14);
        out = applySaturation(r, g, b, 1.1);
        out = applySplitTone(out[0], out[1], out[2], -14, 6, 24, -8, 10, 18);
        r = applyLiftGamma(out[0], -2, 0.95);
        g = applyLiftGamma(out[1], 6, 1.01);
        b = applyLiftGamma(out[2], 15, 1.06);
        grainAmt = 6;
      } else if (id === "fadedRetro") {
        r = applyContrast(r, 0.84);
        g = applyContrast(g, 0.84);
        b = applyContrast(b, 0.84);
        out = applySaturation(r, g, b, 0.68);
        out = applySplitTone(out[0], out[1], out[2], 12, 10, 6, 10, 8, 2);
        r = applyLiftGamma(out[0], 20, 0.92);
        g = applyLiftGamma(out[1], 19, 0.91);
        b = applyLiftGamma(out[2], 16, 0.89);
        grainAmt = 8;
      } else if (id === "softPink") {
        r = applyContrast(r, 0.92);
        g = applyContrast(g, 0.89);
        b = applyContrast(b, 0.91);
        out = applySaturation(r, g, b, 0.92);
        out = applySplitTone(out[0], out[1], out[2], 18, 4, 14, 18, 6, 12);
        r = applyLiftGamma(out[0], 14, 0.98);
        g = applyLiftGamma(out[1], 7, 0.93);
        b = applyLiftGamma(out[2], 13, 0.96);
        grainAmt = 5;
      } else if (id === "y2kCyber") {
        r = applyContrast(r, 1.24);
        g = applyContrast(g, 1.18);
        b = applyContrast(b, 1.28);
        out = applySaturation(r, g, b, 1.28);
        out = applySplitTone(out[0], out[1], out[2], -18, 14, 34, 24, -6, 28);
        r = applyLiftGamma(out[0], 4, 1.02);
        g = applyLiftGamma(out[1], 2, 0.98);
        b = applyLiftGamma(out[2], 16, 1.08);
        grainAmt = 6;
      } else if (id === "ccd2000s") {
        r = applyContrast(r, 1.14);
        g = applyContrast(g, 1.12);
        b = applyContrast(b, 1.06);
        out = applySaturation(r, g, b, 1.08);
        out = applySplitTone(out[0], out[1], out[2], -10, 14, 10, 18, 14, -6);
        r = applyLiftGamma(out[0], 6, 1.02);
        g = applyLiftGamma(out[1], 10, 1.03);
        b = applyLiftGamma(out[2], 4, 0.97);
        grainAmt = 11;
      } else if (id === "duotonePastel") {
        var tDuo = Math.max(0, Math.min(1, (0.299 * r + 0.587 * g + 0.114 * b) / 255));
        /* Shadow lavender (#5B4B8A) -> Highlight pastel peach-pink (#FFE1D6) */
        r = 91 + (255 - 91) * tDuo;
        g = 75 + (225 - 75) * tDuo;
        b = 138 + (214 - 138) * tDuo;
        grainAmt = 4;
      } else if (id === "halftoneComic") {
        var xH = px % w;
        var yH = (px / w) | 0;
        var cell = 6;
        var oxH = ((xH % cell) - cell * 0.5) / (cell * 0.5);
        var oyH = ((yH % cell) - cell * 0.5) / (cell * 0.5);
        var d2H = oxH * oxH + oyH * oyH;
        var lumH = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
        /* Kuantisasi pop-art + titik halftone */
        var qR = Math.round(r / 64) * 64;
        var qG = Math.round(g / 64) * 64;
        var qB = Math.round(b / 64) * 64;
        out = applySaturation(qR, qG, qB, 1.35);
        var dotThresh = (1 - lumH) * 1.15;
        var isDot = d2H < dotThresh * dotThresh;
        var shade = isDot ? 0.72 : 1.08;
        r = out[0] * shade + 6;
        g = out[1] * shade + 4;
        b = out[2] * shade + 8;
      } else if (id === "warmKodak") {
        r = applyContrast(r, 1.07);
        g = applyContrast(g, 1.04);
        b = applyContrast(b, 0.96);
        out = applySaturation(r, g, b, 1.12);
        out = applySplitTone(out[0], out[1], out[2], 12, 6, -4, 24, 16, -12);
        r = applyLiftGamma(out[0], 10, 1.03);
        g = applyLiftGamma(out[1], 7, 1.01);
        b = applyLiftGamma(out[2], 2, 0.94);
        grainAmt = 8;
      } else if (id === "coolFuji") {
        r = applyContrast(r, 1.06);
        g = applyContrast(g, 1.09);
        b = applyContrast(b, 1.11);
        out = applySaturation(r, g, b, 1.06);
        out = applySplitTone(out[0], out[1], out[2], -12, 14, 16, -4, 6, 10);
        r = applyLiftGamma(out[0], 2, 0.97);
        g = applyLiftGamma(out[1], 8, 1.02);
        b = applyLiftGamma(out[2], 10, 1.03);
        grainAmt = 7;
      }

      if (grainAmt > 0) {
        gNoise = hashGrain(px) * grainAmt;
        r += gNoise;
        g += gNoise;
        b += gNoise;
      }

      rgbaData[i] = clampByte(r);
      rgbaData[i + 1] = clampByte(g);
      rgbaData[i + 2] = clampByte(b);
    }

    return rgbaData;
  }

  function isViewportEligible(topWidth, screenWidth, screenHeight) {
    var w = Number(topWidth) || 0;
    var sw = Number(screenWidth) || 0;
    var sh = screenHeight === undefined ? sw : (Number(screenHeight) || 0);
    var shortestSide = Math.min(sw, sh);
    return w >= MIN_VIEWPORT_WIDTH && shortestSide >= MIN_SCREEN_SHORTEST_SIDE;
  }

  function findById(list, id) {
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id) return list[i];
    }
    return list[0];
  }

  function getModeById(id) { return findById(STUDIO_MODES, id); }
  function getFilterById(id) { return findById(FILTERS, id); }
  function getFrameById(id) { return findById(FRAMES, id); }
  function getSlotShapeById(id) { return findById(SLOT_SHAPES, id); }
  function getDecorById(id) { return findById(DECORATIONS, id); }
  function getEnvelopeColorById(id) { return findById(ENVELOPE_COLORS, id); }
  function getStampById(id) { return findById(STAMP_STICKERS, id); }

  function getAllowedCountsForMode(modeId) {
    if (modeId === "vintage") return [4, 8];
    if (modeId === "couple") return [8];
    return [4, 6];
  }

  function getDefaultCountForMode(modeId) {
    if (modeId === "couple") return 8;
    return 4;
  }

  function formatSettingsSummary(state) {
    var s = state || {};
    var m = getModeById(s.mode);
    var f = getFrameById(s.frame);
    var e = getFilterById(s.filter);
    return m.label + " - " + f.label + " - " + e.label;
  }

  function formatFilmDate(dateObj) {
    var d = dateObj instanceof Date ? dateObj : new Date();
    var dd = String(d.getDate()).padStart(2, "0");
    var mm = String(d.getMonth() + 1).padStart(2, "0");
    var yy = String(d.getFullYear()).slice(-2);
    return "'" + yy + " " + mm + " " + dd;
  }

  /* Pengkodean cadangan URL (Base64URL UTF-8) untuk tautan pasangan saat offline/lokal */
  function encodePairFallbackPayload(payload) {
    var json = JSON.stringify({
      v: 1,
      p: Array.isArray(payload && payload.photos) ? payload.photos.slice(0, 4) : [],
      fr: (payload && payload.frame) || "polaroid",
      sh: (payload && payload.slotShape) || "rounded",
      fl: (payload && payload.filter) || "normal",
      dc: (payload && payload.decor) || "none",
      rt: (payload && payload.ratio) || "4:3",
      cp: typeof (payload && payload.caption) === "string" ? payload.caption.slice(0, 60) : ""
    });
    var bytes;
    if (typeof TextEncoder !== "undefined") {
      bytes = new TextEncoder().encode(json);
    } else {
      bytes = [];
      for (var i = 0; i < json.length; i++) bytes.push(json.charCodeAt(i) & 0xff);
    }
    var bin = "";
    for (var j = 0; j < bytes.length; j++) bin += String.fromCharCode(bytes[j]);
    var b64 = typeof btoa === "function"
      ? btoa(bin)
      : (typeof Buffer !== "undefined" ? Buffer.from(bytes).toString("base64") : "");
    return b64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }

  function decodePairFallbackPayload(encoded) {
    if (typeof encoded !== "string" || !encoded.trim() || encoded.length > 520000) return null;
    try {
      var b64 = encoded.replace(/-/g, "+").replace(/_/g, "/");
      while (b64.length % 4 !== 0) b64 += "=";
      var bin = typeof atob === "function"
        ? atob(b64)
        : (typeof Buffer !== "undefined" ? Buffer.from(b64, "base64").toString("binary") : "");
      var bytes = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i) & 0xff;
      var json = typeof TextDecoder !== "undefined"
        ? new TextDecoder().decode(bytes)
        : bin;
      var parsed = JSON.parse(json);
      if (!parsed || !Array.isArray(parsed.p) || parsed.p.length < 1 || parsed.p.length > 4) return null;
      var safePhotoRx = /^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/=]+$/;
      var photos = [];
      for (var k = 0; k < parsed.p.length; k++) {
        if (typeof parsed.p[k] !== "string" || !safePhotoRx.test(parsed.p[k])) return null;
        photos.push(parsed.p[k]);
      }
      return {
        photos: photos,
        frame: getFrameById(parsed.fr).id,
        slotShape: getSlotShapeById(parsed.sh).id,
        filter: getFilterById(parsed.fl).id,
        decor: getDecorById(parsed.dc).id,
        ratio: parsed.rt === "1:1" || parsed.rt === "3:4" ? parsed.rt : "4:3",
        caption: typeof parsed.cp === "string" ? parsed.cp.replace(/[\u0000-\u001F\u007F<>]/g, "").trim().slice(0, 60) : ""
      };
    } catch (e) {
      return null;
    }
  }

  /* Utilitas manajemen memori kamera & ekspor ObjectURL */
  function stopMediaStreamTracks(mediaStream) {
    if (!mediaStream || typeof mediaStream.getTracks !== "function") return;
    var tracks = mediaStream.getTracks();
    for (var i = 0; i < tracks.length; i++) {
      try { tracks[i].stop(); } catch (e) {}
    }
  }

  function exportCanvasToDownload(canvas, mime, quality, filename, onDone) {
    if (!canvas) return;
    function triggerHref(href, isObjectUrl) {
      var a = document.createElement("a");
      a.href = href;
      a.download = filename;
      document.body.appendChild(a);
      try {
        a.click();
      } finally {
        a.remove();
        if (isObjectUrl && typeof URL !== "undefined" && typeof URL.revokeObjectURL === "function") {
          setTimeout(function () {
            try { URL.revokeObjectURL(href); } catch (e) {}
          }, 1000);
        }
      }
      if (typeof onDone === "function") onDone();
    }
    if (typeof canvas.toBlob === "function" && typeof URL !== "undefined" && typeof URL.createObjectURL === "function") {
      canvas.toBlob(function (blob) {
        if (blob) {
          triggerHref(URL.createObjectURL(blob), true);
        } else {
          triggerHref(canvas.toDataURL(mime, quality), false);
        }
      }, mime, quality);
    } else {
      triggerHref(canvas.toDataURL(mime, quality), false);
    }
  }

  var api = {
    MIN_VIEWPORT_WIDTH: MIN_VIEWPORT_WIDTH,
    MIN_SCREEN_SHORTEST_SIDE: MIN_SCREEN_SHORTEST_SIDE,
    STUDIO_MODES: STUDIO_MODES,
    CLASSIC_OUTPUTS: CLASSIC_OUTPUTS,
    ENVELOPE_COLORS: ENVELOPE_COLORS,
    STAMP_STICKERS: STAMP_STICKERS,
    COUPLE_MODES: COUPLE_MODES,
    POSE_PROMPTS: POSE_PROMPTS,
    SLOT_SHAPES: SLOT_SHAPES,
    FILTERS: FILTERS,
    FRAMES: FRAMES,
    DECORATIONS: DECORATIONS,
    STICKERS: DECORATIONS,
    traceSlotShapePath: traceSlotShapePath,
    applyPixelFilter: applyPixelFilter,
    isViewportEligible: isViewportEligible,
    getModeById: getModeById,
    getFilterById: getFilterById,
    getFrameById: getFrameById,
    getSlotShapeById: getSlotShapeById,
    getDecorById: getDecorById,
    getStickerById: getDecorById,
    getEnvelopeColorById: getEnvelopeColorById,
    getStampById: getStampById,
    getAllowedCountsForMode: getAllowedCountsForMode,
    getDefaultCountForMode: getDefaultCountForMode,
    formatSettingsSummary: formatSettingsSummary,
    formatFilmDate: formatFilmDate,
    encodePairFallbackPayload: encodePairFallbackPayload,
    decodePairFallbackPayload: decodePairFallbackPayload,
    stopMediaStreamTracks: stopMediaStreamTracks,
    exportCanvasToDownload: exportCanvasToDownload
  };

  if (root) root.AwanPhotoBoothCore = api;
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
})(typeof window !== "undefined" ? window : globalThis);
