# AGENTS.md - Panduan Resmi AI Coding Agent AWAN Hub

Panduan arsitektur, standar performa, aturan UI/anti-glitch, SEO, integrasi Supabase/Vercel, dan keamanan untuk repositori **AWAN Hub** (`AWAN Hub | Studio Editing & Web Tools`, **v2.1.6**, URL produksi `https://awanhub.vercel.app/`, lisensi **CC BY 4.0**).

---

## 1. Stack Inti & Filosofi Arsitektur

- **Vite 8 + Vanilla HTML, CSS, dan JavaScript:** Seluruh antarmuka utama (`index.html`, `admin.html`, `scripts/*.js`, `styles/main.css`, `styles/admin.css`) dan 17 halaman alat (`tools/*.html`) wajib tetap Vanilla tanpa migrasi ke React/Vue/SPA berat. `src/App.tsx` dan `src/main.tsx` hanyalah sisa template yang tidak dimuat oleh entry HTML (`vite.config.ts` mem-bundle `index.html` dengan `src/supabase-public.ts`, serta `admin.html` dengan `src/supabase-bridge.ts` dan `styles/admin.css`).
- **Tanpa CDN Eksternal:** Semua pustaka vendor dan binary WASM (FFmpeg, ONNX Runtime, TensorFlow.js, pdf-lib/pdf.js, UPNG/pako, patcher TikTok) wajib self-hosted di `assets/vendor/`. Jangan menambah `<script>` atau `<link>` dari CDN pihak ketiga.
- **Gaya Teks:** Dilarang memakai karakter em dash (`U+2014`) di UI, dokumentasi, maupun komentar kode. Gunakan koma, titik dua, tanda kurung, atau tanda hubung biasa (`-`).

---

## 2. Aturan UI, Performa & Anti-Glitch (Wajib Dijaga)

### A. Zero-Flash Boot Sequence
- Pertahankan inline `<script>` sinkron dan blok `<style id="awan-boot-critical">` di `<head>` (sebelum `<link rel="stylesheet">`) pada `index.html` dan `admin.html`.
- Script boot wajib langsung membaca `localStorage` (`awan-theme`, `awan-scheme`, `awan-palette`) dan status lockscreen, lalu memasang `data-theme`, `data-style`, `data-scheme`, `data-locked="true"`, warna palet awal, serta class `is-booting` pada `<html>` sebelum `<body>` di-parse.
- Critical CSS wajib mencakup: warna latar awal per tema/skema, `[hidden] { display: none !important; }`, penyembunyian `.desktop` & `.shelf` selama `html[data-locked="true"]`, dan `html.is-booting *, html.is-booting *::before, html.is-booting *::after { transition: none !important; animation: none !important; }`.
- `scripts/app.js` dan `scripts/admin.js` melepas class `is-booting` setelah double `requestAnimationFrame` sesudah tema, jam, dan status lockscreen selesai diterapkan.

### B. Latar Belakang Terkunci (`.bg-landscape`)
- `.bg-landscape` wajib selalu menjadi **anak langsung `<body>`** tanpa ancestor yang memiliki `transform`, `filter`, `perspective`, atau `contain: paint/layout`.
- Pertahankan aturan fixed penuh: `position: fixed; top: 0; left: 0; width: 100vw; max-width: 100%; height: 100vh; height: 100lvh; overflow: hidden; pointer-events: none; z-index: 0;`.
- Semua warna/pattern/gradient/halftone tema (Material 3 maupun Neo-Brutalism, Light & Dark) menempel di `.bg-landscape` (`background-image: var(--wallpaper-image); background-size: var(--wallpaper-size);`), bukan di `body` (`body { background-image: none; }`).
- Set `html, body { background-color: var(--sky-top); }` agar overscroll bounce atas/bawah tidak pernah memunculkan celah putih/hitam.
- Semua layer internal `.bg-landscape` memakai `position: absolute; inset: 0; width: 100%; height: 100%;`, dan `<svg class="bg-landscape-svg">` wajib memakai `width="100%" height="100%" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMax slice"`.

### C. Performa 60fps & Kurva Animasi Material 3
- **DILARANG:** `backdrop-filter: blur(...)`, filter SVG prosedural `feTurbulence` fullscreen, universal selector `* { transition: all ... }`, transisi massal `box-shadow`/`border-radius`/`width`/`height`/`filter`, serta forced reflow (`void el.offsetWidth`) saat membuka folder.
- **Material 3 Emphasized Easing:** Gunakan token `--ease-emphasized: cubic-bezier(0.2, 0, 0, 1)`, `--ease-enter: cubic-bezier(0.05, 0.7, 0.1, 1)` (`280-290ms`), dan `--ease-exit: cubic-bezier(0.3, 0, 0.8, 0.15)` (`180-190ms`) pada modal, dialog, launcher, dan folder sheet.
- **Animasi Murni GPU:** Hover folder Material 3 hanya mengubah `transform` dan `opacity` (bayangan hover di pseudo-element `::after`). Spotlight Tour menggunakan SVG `<mask>` (`#tour-mask-svg`) dan `transform: translate3d(...)` lewat `requestAnimationFrame`.
- **Optimasi Runtime:** Tunda pemasangan `src` pada `#method-iframe` sampai animasi buka `.method-window` selesai (`animationend` + fallback `240ms`), bungkus drag (`translate3d` saat geser, commit `left`/`top` di `pointerup`), resize, dan scroll strip dengan `requestAnimationFrame`, serta jeda animasi langit, kursor ketik, dan timer galeri saat modal/folder/tour aktif atau `document.hidden`.
- **View Transitions API & Langit Live:** Pertahankan Circular Reveal ala Telegram (`550ms`) di `AwanStore.runViewTransition` untuk Dark/Light Mode, morphing `420ms` untuk Material 3 <-> Neo-Brutalism, dan transisi eksplisit matahari/bulan/awan/bintang (`750ms`/`600ms`).

### D. Interaksi Sentuh, Form, Anti-CLS & Hierarki `z-index`
- **Anti-Hover Nyangkut di HP:** Bungkus aturan `:hover` tombol shelf, tombol Dark Mode, tombol utama, dan tombol tutup (`×`) di dalam `@media (hover: hover) and (pointer: fine)`. Gunakan `:focus-visible` (bukan `:focus`) untuk indikator fokus, terapkan `-webkit-tap-highlight-color: transparent;`, dan blur tombol toggle Dark Mode pada klik pointer agar tidak ada highlight tertinggal.
- **Tombol Tutup (`×`) & Aksesibilitas:** Pertahankan mikro-animasi putar `90deg` (`transition: transform 240ms cubic-bezier(0.2, 0, 0, 1)`) pada ikon SVG di `.tour-close-btn`, `.dialog-close`, `#sheet-close`, `#launcher-close`, `#method-close`, `.photo-lightbox-close`, dan `.awan-cloud-modal-close` (`:hover` di pointer/mouse, `:active` `rotate(90deg) scale(0.92)` di semua device), serta nonaktifkan saat `@media (prefers-reduced-motion: reduce)`.
- **Textarea & Viewport:** Kunci semua `<textarea>` dengan `width: 100%; max-width: 100%; resize: vertical; box-sizing: border-box;`. Gunakan `100dvh` (dengan fallback `100vh`) untuk `body`, `.cover`, modal, dan `bottom: max(16px, env(safe-area-inset-bottom, 0px))` untuk `.shelf`.
- **Anti-CLS:** Pertahankan `min-height`/`min-width` tetap pada `.lock-greeting`, `.lock-time`, `.lock-date`, `.lock-weather`, `.widget-clock`, `.widget-time`, `.widget-date`, `.widget-zone`, dan `.hello-auto-lang`.
- **Surface Solid:** Floating dock & header memakai `rgba(255, 255, 255, 0.96)` (Light) / `rgba(28, 25, 32, 0.96)` (Dark); modal/sheet memakai `0.98` (atau `var(--surface)`/`var(--bg)` di Neo-Brutalism) dengan backdrop gelap `rgba(0, 0, 0, 0.65-0.68)`.
- **Urutan `z-index` Baku (Jangan Diacak):**
  `.bg-landscape` (`0`) < `.desktop` / `.wrap` (`1`) < `.site-header` (`40`) < `.shelf` (`50`) < `.admin-sidebar` (`60`) < `.skip-link` (`200`) < `.launcher` (`700`) < `.folder-overlay` / `.sheet` (`800` / `801`) < `.dialog` (`850`) < `.backdrop` / `.method-window` (`900` / `910`) < `.redirect-overlay` (`960`) < `.photo-lightbox` (`1000`) < `.cover` (`1100`) < `.tour-layer` (`1200`) < `.toast` (`1300`) < `#admin-gate` (`9999`).

### E. Sistem Multi-Bahasa (`i18n`) & Spotlight Tour
- Mendukung **11 bahasa + Auto** (`id`, `en`, `jv`, `su`, `ko`, `ja`, `th`, `ar`, `zh`, `es`, `ms`). Teks utama hub didaftarkan di `scripts/store.js` (`I18N`), sedangkan teks halaman alat di `scripts/tools-i18n.js`.
- Tombol bantuan (`?`) menjalankan **Interactive Spotlight Tour** berbasis i18n. Jangan mengembalikan dialog bantuan statis lama maupun field input `helpTitle`/`helpIntro`/`helpItems` di `admin.html`.

---

## 3. Aturan SEO, Build & File Terlarang Dihapus

### A. File Publik Kritis (DILARANG DIHAPUS)
- `googlefefed728b30e036c.html` (verifikasi kepemilikan Google Search Console)
- `robots.txt` (`User-agent: *`, `Allow: /`, `Sitemap: https://awanhub.vercel.app/sitemap.xml`)
- `sitemap.xml` (daftar URL publik beranda + seluruh alat aktif di `tools/`)
- 5 aset favicon 1:1 di root: `favicon.ico` (`32x32` + `48x48`), `favicon.svg`, `favicon-96x96.png`, `favicon-192x192.png`, `apple-touch-icon.png` (`180x180`)

### B. Checklist Wajib Saat Menambah Halaman Alat Baru (`tools/*.html`)
1. `<title>[Nama Alat] - AWAN Hub</title>` yang unik.
2. `<meta name="description" content="...">` spesifik dan jelas.
3. `<link rel="canonical" href="https://awanhub.vercel.app/tools/<nama-file>.html">`.
4. 5 tag favicon ber-path absolut dimulai dengan `/` (`/favicon.ico`, `/favicon.svg`, `/favicon-96x96.png`, `/favicon-192x192.png`, `/apple-touch-icon.png`).
5. Daftarkan URL alat baru tersebut ke `sitemap.xml` (kecuali halaman Coming Soon).

### C. Konfigurasi Build `vite.config.ts` & Metadata Utama
- Pertahankan daftar `filesToCopy` di plugin `copy-vanilla-hub-assets` (`vite.config.ts`) agar semua 5 aset favicon, `robots.txt`, `sitemap.xml`, dan `googlefefed728b30e036c.html` selalu tersalin ke root `dist/`.
- Pertahankan rewrite `href` favicon di `closeBundle` (`vite.config.ts`) agar `dist/index.html` dan `dist/admin.html` selalu memakai URL root stabil tanpa hash (`/favicon.ico`, `/favicon.svg`, `/favicon-96x96.png`, `/favicon-192x192.png`, `/apple-touch-icon.png`), konsisten dengan semua halaman di `tools/*.html`.
- Pertahankan JSON-LD `WebSite` + `WebApplication` di `index.html` (`"name": "AWAN Hub"`, `"url": "https://awanhub.vercel.app/"`), komentar `<!-- Google Search Console Verification -->`, judul `AWAN Hub | Studio Editing & Web Tools` (juga dijaga di `scripts/app.js`), serta `<meta name="robots" content="noindex, nofollow">` di `admin.html`.

---

## 4. Backend Supabase, Cloud GPU & Serverless API

- **Supabase (`src/supabase-public.ts` & `src/supabase-bridge.ts` -> `window.AwanSupabase`):**
  - **Pemisahan Klien Publik vs Admin:** Beranda (`index.html`) memuat bridge baca-publik ringan `src/supabase-public.ts` (PostgREST `fetch`) + pola Stale-While-Revalidate di `scripts/store.js`, sedangkan SDK penuh `@supabase/supabase-js` (`src/supabase-bridge.ts`) hanya dimuat di `admin.html`.
  - **PostgreSQL `public.site_config`:** Baris `id = 'main'`, kolom `data` (`jsonb`). Publik (`anon`) hanya boleh `SELECT`; admin terautentikasi melakukan `upsert` sekaligus memperbarui cache lokal.
  - **Auth:** Login `admin.html` memakai Email & Password (`signInWithPassword`, `getSession`, `onAuthStateChange`, `signOut`). Dilarang mengembalikan PIN/password hardcoded.
  - **Storage (`media` bucket):** Unggahan avatar dan galeri disimpan ke bucket publik `media`; hanya `publicUrl` yang disimpan ke `site_config`.
- **Cloud GPU (`colab/`):** 3 alat media (`media-upscaler.html`, `interpolation.html`, `remove-bg.html`) terhubung ke notebook Google Colab via `scripts/cloud-mode-ui.js`.
- **Vercel Serverless Functions (`api/*.js`):** Format ESM (`export default async function handler(req, res)`), `maxDuration: 25`, header COOP/COEP dan cache immutable `/assets/vendor/*` di `vercel.json`, serta middleware dev lokal `/api/*` di `vite.config.ts`. Endpoint resolver wajib mengembalikan status HTTP asli dan diagnostik provider.

---

## 5. Struktur Folder & File Aktual (v2.1.6)

```text
awan-hub/
|-- api/                           # Vercel Serverless Functions (ESM)
|   |-- photobooth-pair.js         # Sinkronisasi sesi jarak jauh Mode Pasangan Photo Booth
|   |-- tiktok-fps.js              # Inspeksi FPS asli atom MP4 & metode patch via HTTP Range
|   |-- tiktok-resolve.js          # Resolver metadata & video TikTok tanpa watermark
|   `-- universal-resolve.js       # Resolver All-in-One multi-platform dengan failover & diagnostik HTTP
|-- assets/
|   `-- vendor/                    # Pustaka lokal tanpa CDN eksternal (cached immutable)
|       |-- ffmpeg/                # Core & wrapper FFmpeg WASM lokal (0.12.6)
|       |-- ort/                   # ONNX Runtime Web & WASM untuk AI Remove BG
|       |-- pdf/                   # pdf-lib & pdf.js + worker lokal untuk File Compressor PDF
|       |-- tiktok-method/         # Modul engine patcher TikTok 1080p60 offline
|       |-- upng/                  # UPNG.js & pako lokal untuk PNG-8 & FlateDecode PDF
|       `-- upscale/               # TensorFlow.js & GPU enhancer Media Upscaler
|-- colab/                         # Notebook Google Colab (AWAN Cloud Studio GPU)
|   |-- interpolation.ipynb        # Interpolasi frame video 2x/4x FPS (Practical-RIFE v4.25)
|   |-- media-upscaler.ipynb       # Upscale foto 2x/4x (4 model) + preview Before/After zoom
|   `-- remove-bg.ipynb            # Pemisahan latar BiRefNet + ganti warna latar instan
|-- data/                          # Dataset fallback JSON bawaan (dipakai jika Supabase kosong/offline)
|   |-- folders.json               # Daftar folder desktop bawaan
|   |-- profile.json               # Profil bawaan, tautan sosial, galeri, & teks Tentang Awan
|   |-- projects.json              # Katalog proyek unggulan di Folder Proyek
|   |-- site.json                  # Metadata situs, teks UI, & konfigurasi endpoint bawaan
|   `-- tools.json                 # Katalog seluruh utilitas per folder
|-- scripts/                       # Modul Vanilla JavaScript inti
|   |-- admin.js                   # Logika CMS admin.html (Supabase Auth, Storage, editor Tentang Awan)
|   |-- alight-tools-core.js       # Utilitas XML Alight Motion (AM 5MB, Beat Mark)
|   |-- app.js                     # Shell desktop, lock screen, folder, dock, Spotlight Tour, & iframe modal
|   |-- cloud-mode-ui.js           # Switcher Lokal/Cloud GPU (Colab) & modal privasi/riwayat 24 jam
|   |-- ffmpeg-engine.js           # Wrapper worker FFmpeg WASM lokal
|   |-- file-compressor-core.js    # Mesin kompresor lokal Foto (UPNG/WebP), Video (FFmpeg), & PDF Hybrid
|   |-- media-tools-core.js        # Helper pengolahan media umum
|   |-- photo-cropper-core.js      # Editor crop & zoom avatar/galeri untuk admin.html
|   |-- photobooth-core.js         # Mesin kamera, filter, bingkai, stiker, & ekspor Photo Booth
|   |-- store-admin.js             # Ekstensi eksklusif admin.html (auto-translate batch, galeri SVG, PIN SHA-256)
|   |-- store.js                   # State, i18n 11 bahasa, View Transitions API, & sinkronisasi SWR Supabase
|   |-- tiktok-tools-core.js       # Helper utilitas TikTok (analyzer & downloader)
|   |-- tools-i18n.js              # Mesin terjemahan real-time 11 bahasa untuk tools/*.html
|   |-- tools-tiktok.js            # Integrasi fitur TikTok tambahan
|   `-- video-export-core.js       # Encoder/muxer ekspor video MP4/WebM CFR di browser
|-- src/                           # Modul TypeScript yang di-bundle Vite
|   |-- supabase-bridge.ts         # Klien penuh Supabase (Auth, site_config, Storage media) khusus admin.html
|   |-- supabase-public.ts         # Bridge baca-publik PostgREST ringan khusus index.html
|   |-- index.css                  # Entry CSS Tailwind v4
|   |-- App.tsx                    # Sisa template awal (tidak dipakai entry utama)
|   `-- main.tsx                   # Sisa template awal (tidak dipakai entry utama)
|-- styles/
|   |-- admin.css                  # Stylesheet khusus Panel Admin (dimuat eksklusif oleh admin.html)
|   `-- main.css                   # Stylesheet utama (Material 3, Neo-Brutalism, lock screen, tour, modal)
|-- tools/                         # 17 halaman utilitas kreatif mandiri (masing-masing lengkap tag SEO)
|   |-- am-5mb.html                # Pengganti aset media XML Alight Motion (siap impor 5 MB)
|   |-- awan-method-studio.html    # Patcher TikTok 1080p60 offline (OBX, Awan LFE, Nova, LFE V2)
|   |-- beat-mark.html             # Konverter beat marker After Effects ke XML Alight Motion
|   |-- file-compressor.html       # Kompresor lokal Foto, Video, dan PDF Smart Hybrid
|   |-- interpolation.html         # Pengganda FPS video (mode Lokal & Cloud GPU)
|   |-- media-upscaler.html        # Peningkat resolusi foto/video 4x (mode Lokal & Cloud GPU)
|   |-- mp4-to-mp3.html            # Ekstraktor audio MP3/M4A/WAV dari video
|   |-- pdf-converter.html         # Konverter dua arah Gambar/Dokumen <-> PDF
|   |-- photo-booth.html           # Studio Photo Booth (Klasik, Vintage, Pasangan)
|   |-- pre-gen.html               # Generator AM Premium (Segera Hadir)
|   |-- remove-bg.html             # Hapus latar foto/video (Lokal, Kuas Manual, & Cloud GPU)
|   |-- sequence-to-vid.html       # Penggabung urutan gambar ZIP ke video MP4
|   |-- slowtime.html              # Pembuat slow-motion halus (0.25x/0.5x/0.75x)
|   |-- tiktok-analyzer.html       # Inspektor engagement, resolusi, bitrate, & FPS asli MP4
|   |-- tiktok-downloader.html     # Pengunduh TikTok HD tanpa watermark & MP3
|   |-- universal-downloader.html  # All-in-One Downloader multi-platform (/api/universal-resolve)
|   `-- video-compressor.html      # Kompresor video CRF bergaya HandBrake (FFmpeg WASM lokal)
|-- index.html                     # Entry utama: boot script, SEO/JSON-LD, lock screen, desktop, & tour
|-- admin.html                     # Panel CMS Admin terproteksi Supabase Auth (noindex, nofollow)
|-- apple-touch-icon.png           # Ikon Apple Touch 180x180
|-- favicon.ico                    # Favicon multi-ukuran (32x32 + 48x48)
|-- favicon.svg                    # Favicon vektor SVG AWAN Hub
|-- favicon-96x96.png              # Favicon PNG 96x96 (standar Google Search)
|-- favicon-192x192.png            # Favicon PNG 192x192 resolusi tinggi
|-- googlefefed728b30e036c.html    # Verifikasi Google Search Console (DILARANG DIHAPUS)
|-- robots.txt                     # Aturan crawler & penunjuk sitemap.xml (DILARANG DIHAPUS)
|-- sitemap.xml                    # Peta URL beranda & 16 alat publik aktif (DILARANG DIHAPUS)
|-- vite.config.ts                 # Vite 8 config, middleware /api/*, minifikasi esbuild scripts/, & stabilisasi URL favicon
|-- vercel.json                    # Konfigurasi fungsi serverless, header COOP/COEP, & cache vendor
|-- tsconfig.json                  # Konfigurasi TypeScript
|-- package.json                   # Metadata v2.1.6, skrip, dependensi, & overrides esbuild
|-- package-lock.json              # Lockfile npm (v2.1.6)
|-- .npmrc                         # Konfigurasi legacy-peer-deps=true untuk build Vercel
|-- .env.example                   # Template variabel lingkungan tanpa secret asli
|-- .gitignore                     # Aturan pengabaian Git (.env*, node_modules, dist, .vercel)
|-- AGENTS.md                      # Panduan resmi AI coding agent (file ini)
|-- README.md                      # Dokumentasi dwibahasa (English & Bahasa Indonesia)
`-- LICENSE                        # Lisensi Creative Commons Attribution 4.0 International (CC BY 4.0)
```

---

## 6. Keamanan & Git Hygiene (Wajib Sebelum Push)

1. **Rahasia & Environment Variables:**
   - **DILARANG KERAS** menaruh API key/secret asli ke `.env.example`, kode sumber, atau commit Git. Pastikan `.gitignore` selalu mengabaikan `.env*` dengan pengecualian `!.env.example`.
   - Di Vercel, hanya `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY` (publishable key) yang dipasang sebagai Environment Variable bertipe **Config**. Dilarang menaruh `SUPABASE_SERVICE_ROLE_KEY` di frontend atau variabel `VITE_*`.
2. **Keamanan Server & DOM:**
   - Endpoint di `api/` wajib memvalidasi URL publik (`isAllowedPublicUrl`) untuk mencegah SSRF ke `localhost`, IP privat, atau metadata cloud.
   - Selalu sanitasi string dinamis dengan `esc()` sebelum dimasukkan ke `innerHTML` dan validasi tautan lewat `safeUrl()` / `safeHttpUrl()`.
3. **Verifikasi Wajib Sebelum Commit & Push:**
   - Jalankan `node --check` pada berkas JS/API yang diubah.
   - Jalankan `npm run lint` dan `npm run build` (pastikan exit code `0` dan file publik di `dist/` lengkap).
   - Cek `git status -s` agar tidak ada `.env*`, file sementara, atau folder `dist/` yang ikut ter-stage sebelum `git commit` dan `git push origin main`.
