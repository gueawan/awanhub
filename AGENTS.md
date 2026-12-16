# AGENTS.md - Panduan Resmi AI Coding Agent AWAN Hub

Dokumen ini adalah panduan arsitektur, standar performa, aturan desain, integrasi Supabase/Vercel, dan keamanan bagi setiap AI coding agent (maupun kontributor) yang mengerjakan repositori **AWAN Hub** (saat ini **v2.1.5**, lisensi **CC BY 4.0**).

---

## 1. Filosofi & Aturan Performa (Wajib Dipatuhi)

1. **Stack Ringan Tanpa Framework UI Berat**:
   - Pertahankan arsitektur inti **Vite 8 + Vanilla HTML, CSS, dan JavaScript** pada `index.html`, `admin.html`, `scripts/*.js`, `styles/main.css`, dan seluruh utilitas di `tools/*.html`.
   - Jangan memigrasikan antarmuka desktop atau halaman alat ke React/Vue/SPA berat. Berkas `src/App.tsx` dan `src/main.tsx` hanyalah sisa template awal yang tidak dimuat oleh entry HTML (`vite.config.ts` hanya mem-bundle `index.html` dan `admin.html`, plus `src/supabase-bridge.ts`).
   - **Tanpa CDN Eksternal**: Seluruh pustaka vendor dan WASM (FFmpeg, ONNX Runtime, TensorFlow.js, patcher TikTok) wajib self-hosted di `assets/vendor/`. Jangan menambahkan `<script>` atau `<link>` font/CSS dari CDN pihak ketiga.

2. **Larangan Keras Repaint Berat (Target 60fps Desktop & Mobile)**:
   - **DILARANG** menggunakan `backdrop-filter: blur(...)` atau `-webkit-backdrop-filter: blur(...)` pada elemen mana pun (cover, dock, kartu, maupun modal).
   - **DILARANG** menggunakan universal selector `* { transition: all ... }` maupun transisi massal pada properti pemicu repaint/layout (`box-shadow`, `border-radius`, `width`, `height`, `background-color`, `border-color`, `filter`) yang memicu lag saat berpindah tema.
   - **Transisi Hover/Interaksi Khusus GPU**: Semua animasi `:hover` dan `:active` pada folder, ikon mini, item aplikasi di modal, strip **Sering dibuka**, tombol dock, dan tombol tutup (X) modal hanya boleh menganimasikan properti kompositor ringan (`transform`, `opacity`) dengan standar `transition: transform 280ms cubic-bezier(0.22, 1, 0.36, 1), opacity 220ms ease;`.

3. **Standar Motion & View Transitions API**:
   - **Dark/Light Mode (Circular Reveal ala Telegram)**:
     - Wajib mempertahankan helper `AwanStore.runViewTransition(mutateFn, { type: "circle", event, originEl, duration: 550 })` di `scripts/store.js` yang memanfaatkan `document.startViewTransition` dan animasi WAAPI `clipPath` (`circle(0px at x y)` -> `circle(maxRadius at x y)` dengan `Math.hypot`) pada `::view-transition-new(root)` berdurasi `550ms` dan easing `cubic-bezier(0.22, 1, 0.36, 1)`.
     - Wajib mempertahankan fallback langsung jika browser tidak mendukung View Transitions API atau saat `prefers-reduced-motion: reduce` aktif.
     - Matikan animasi bawaan di `styles/main.css`: `::view-transition-old(root), ::view-transition-new(root) { animation: none; mix-blend-mode: normal; }` (`z-index: 1` untuk old, `z-index: 2` untuk new) agar bebas kedip.
   - **Animasi Langit Live (Terbit/Terbenam Matahari & Bulan)**:
     - Pertahankan aturan transisi eksplisit pada `.celestial-sun, .celestial-moon` dan `.sky-clouds` (`transition: transform 750ms cubic-bezier(0.22, 1, 0.36, 1), opacity 600ms ease;`) serta `.night-stars` (`transition: opacity 600ms ease;`). Jangan pernah menonaktifkan transisi langit saat toggle Dark/Light Mode.
   - **Morphing Gaya Desain (Material 3 <-> Neo-Brutalism) & Palet**:
     - Gunakan `AwanStore.runViewTransition(...)` mode fade `420ms cubic-bezier(0.22, 1, 0.36, 1)`.
   - **Animasi Keluar Lock Screen**:
     - Pertahankan transisi keluar `.cover.unlocking` (`800ms cubic-bezier(0.22, 1, 0.36, 1)` dengan `translateY(-24px) scale(1.03)` + `opacity: 0`) dan stagger kemunculan `.desktop`, `.widgets`, `.apps-area`, serta `.shelf` (timeout `enterHub()` di `scripts/app.js` disinkronkan `820ms`).

---

## 2. Sistem Desain & Multi-Bahasa (`i18n`)

1. **Dua Tema Visual Resmi**:
   - Setiap komponen UI baru wajib mendukung penuh atribut `data-theme="material"` (**Material 3 Expressive**) dan `data-theme="brutalist"` (**Neo-Brutalism**), serta kedua skema `data-scheme="light"` dan `data-scheme="dark"`.
   - **Kontras Tinggi & Surface Solid pada Elemen Floating**:
     - Floating dock (`.shelf`) dan header sticky (`.site-header`) wajib menggunakan surface hampir solid: `rgba(255, 255, 255, 0.96)` (Light) dan `rgba(28, 25, 32, 0.96)` (Dark).
     - Badan modal/popup folder (`.sheet`, `.launcher-panel`, `.dialog`, `.method-window`, `.redirect-card`, `.admin-gate-card`) wajib menggunakan surface hampir solid `rgba(255, 255, 255, 0.98)` (Light) dan `rgba(28, 25, 32, 0.98)` (Dark) di Material 3, atau warna solid `var(--surface)` / `var(--bg)` di Neo-Brutalism.
     - Backdrop gelap di luar modal wajib cukup pekat (`rgba(0, 0, 0, 0.65)` hingga `0.68`) agar konten di belakang modal tidak mengganggu keterbacaan.
   - **Gaya Teks**: Hindari penggunaan karakter em dash (`U+2014`) di teks UI, dokumentasi, dan komentar kode. Gunakan koma, titik dua, tanda kurung, atau tanda hubung biasa (`-`).

2. **Standar Multi-Bahasa & Sinkronisasi Supabase**:
   - AWAN Hub mendukung **Bahasa Indonesia (`id`) + 10 bahasa terjemahan** (`en`, `jv`, `su`, `ko`, `ja`, `th`, `ar`, `zh`, `es`, `ms`) serta mode **Auto** (total 11 bahasa).
   - Semua teks antarmuka utama harus memiliki key i18n di `scripts/store.js` (`I18N`) dan atribut `data-i18n` / `data-i18n-aria` di HTML.
   - Semua teks di halaman `tools/*.html` harus terdaftarkan di kamus terjemahan `scripts/tools-i18n.js`.
   - Konten dinamis yang dapat diedit dari Admin (profil, **Tentang Awan**, bantuan, nama/deskripsi folder, dll.) wajib mempertahankan struktur terjemahan 10 bahasa (`translations`) agar tetap sinkron dengan skema JSON `site_config` di Supabase dan fallback bawaan di `data/site.json` / `data/profile.json`.

---

## 3. Arsitektur Backend, Storage & Serverless API

### A. Supabase (PostgreSQL, Auth, Storage)
Integrasi klien berada di `src/supabase-bridge.ts` yang mengekspos `window.AwanSupabase` untuk `scripts/store.js`, `scripts/app.js`, dan `scripts/admin.js`:
- **PostgreSQL (`public.site_config`)**:
  - Menyimpan konfigurasi situs global pada baris `id = 'main'`, kolom `data` (`jsonb`).
  - Pengunjung publik (`anon`) memuat konfigurasi via `fetchSiteConfig()` saat halaman dibuka (dengan fallback aman ke cache lokal dan `data/*.json`).
  - Admin terautentikasi menyimpan perubahan via `upsertSiteConfig(payload)` yang melakukan `upsert({ id: 'main', data: payload }, { onConflict: 'id' })` sekaligus memperbarui cache lokal.
  - Aturan database wajib mencakup RLS aktif serta `GRANT SELECT` untuk `anon, authenticated` dan `GRANT INSERT, UPDATE, DELETE` hanya untuk `authenticated`.
- **Supabase Auth**:
  - Login Panel Admin (`admin.html`) menggunakan Email & Password via `signInWithPassword()`, pengecekan sesi `getSession()`, listener `onAuthStateChange()`, dan logout `signOut()`. Jangan pernah mengembalikan password/PIN hardcoded di sisi klien.
- **Supabase Storage (Bucket `media`)**:
  - Semua unggahan gambar dari Panel Admin (avatar layar kunci dan foto galeri) diunggah lewat `uploadMedia(fileOrBlob, folder, fileName)` ke bucket publik `media`.
  - Hanya `publicUrl` yang disimpan ke dalam `site_config` (jangan menyimpan base64/blob besar di database maupun `localStorage`).

### B. Vercel Serverless Functions (`api/`)
- Semua endpoint backend berada di folder `api/` di root proyek agar otomatis di-deploy oleh Vercel (format ESM `export default async function handler(req, res)` sesuai `"type": "module"` di `package.json`).
- Saat pengembangan lokal (`npm run dev`), middleware `serve-local-api-routes` di `vite.config.ts` otomatis mengeksekusi berkas `api/*.js` pada jalur `/api/*`.
- Konfigurasi Vercel di `vercel.json` menetapkan `maxDuration: 25` untuk `api/*.js`, header `COOP`/`COEP` untuk FFmpeg WASM & ONNX Runtime multithread, serta caching immutable untuk `/assets/vendor/*`.
- **Standar Penanganan Error API**: Endpoint seperti `api/universal-resolve.js` wajib mengembalikan status HTTP asli dan rincian diagnostik per provider (`httpStatus`, `error.code`, `error.message`, `error.detail`, `attempted[]`), dan UI frontend (`tools/universal-downloader.html`) wajib menampilkan kode status asli (`404`, `403 Blocked`, `429 Rate Limit`, `504 Timeout`, dll.) agar masalah pemblokiran IP Vercel mudah dilacak.

---

## 4. Struktur Folder & Fungsi File Utama

```text
awan-hub/
|-- api/                           # Vercel Serverless Functions (ESM)
|   |-- universal-resolve.js       # Resolver All-in-One (TikWM, FxTwitter, Piped, Invidious, parser HTML, Cobalt)
|   |-- tiktok-resolve.js          # Resolver metadata & video TikTok tanpa watermark
|   |-- tiktok-fps.js              # Inspeksi atom MP4 FPS & metode patch via HTTP Range
|   `-- photobooth-pair.js         # Sinkronisasi sesi jarak jauh Mode Pasangan Photo Booth
|-- assets/
|   `-- vendor/                    # Pustaka lokal tanpa CDN eksternal (cached immutable)
|       |-- ffmpeg/                # Core & wrapper FFmpeg WASM lokal (0.12.6)
|       |-- ort/                   # ONNX Runtime Web & binary WASM untuk AI Remove BG
|       |-- pdf/                   # pdf-lib & pdf.js lokal (worker offline) untuk File Compressor PDF
|       |-- tiktok-method/         # Modul engine patcher TikTok 1080p60 offline
|       |-- upng/                  # UPNG.js & pako lokal untuk kuantisasi PNG-8 & dekode FlateDecode PDF
|       `-- upscale/               # Modul TensorFlow.js & GPU enhancer Media Upscaler
|-- colab/                         # Notebook Google Colab (AWAN Cloud Studio GPU)
|   |-- interpolation.ipynb        # Interpolasi frame 2x/4x FPS (Practical-RIFE v4.25)
|   |-- media-upscaler.ipynb       # Upscale foto 2x/4x (Nomos8k, RealWebPhoto, UltraSharp) + Before/After zoom
|   `-- remove-bg.ipynb            # Pemisahan latar BiRefNet + ganti warna latar instan
|-- data/                          # Dataset fallback JSON bawaan (dipakai jika Supabase kosong/offline)
|   |-- folders.json               # Daftar folder desktop bawaan
|   |-- profile.json               # Profil bawaan, tautan sosial, galeri, & teks Tentang Awan
|   |-- projects.json              # Katalog proyek unggulan di Folder Proyek
|   |-- site.json                  # Metadata situs, teks UI, & konfigurasi endpoint bawaan
|   `-- tools.json                 # Katalog seluruh utilitas per folder
|-- src/                           # Modul TypeScript yang di-bundle Vite
|   |-- supabase-bridge.ts         # Klien Supabase tunggal (Auth, site_config, Storage media)
|   |-- index.css                  # Entry CSS Tailwind v4
|   |-- App.tsx                    # Sisa template awal (tidak dipakai entry utama)
|   `-- main.tsx                   # Sisa template awal (tidak dipakai entry utama)
|-- scripts/                       # Modul Vanilla JavaScript inti
|   |-- store.js                   # State, i18n 11 bahasa, View Transitions API, sinkronisasi Supabase/cache
|   |-- app.js                     # Interaksi desktop, lock screen, folder popup, dock, tema, & iframe tool
|   |-- admin.js                   # Logika CMS admin.html (Auth Supabase, upload Storage, editor konten)
|   |-- cloud-mode-ui.js           # Switcher Lokal/Cloud GPU (Colab) & modal info privasi/riwayat 24 jam
|   |-- tools-i18n.js              # Mesin terjemahan real-time untuk seluruh halaman tools/*.html
|   |-- photo-cropper-core.js      # Editor crop & zoom avatar/galeri di admin.html
|   |-- photobooth-core.js         # Mesin kamera, filter, bingkai, stiker, & ekspor Photo Booth
|   |-- ffmpeg-engine.js           # Wrapper worker FFmpeg WASM lokal
|   |-- file-compressor-core.js    # Mesin kompresi lokal Foto (UPNG/WebP), Video (FFmpeg), & PDF Smart Hybrid
|   |-- media-tools-core.js        # Helper pengolahan media umum
|   |-- video-export-core.js       # Encoder/muxer ekspor video MP4/WebM di browser
|   |-- alight-tools-core.js       # Utilitas XML Alight Motion (AM 5MB, Beat Mark)
|   |-- tiktok-tools-core.js       # Helper utilitas TikTok (analyzer & downloader)
|   `-- tools-tiktok.js            # Integrasi fitur TikTok tambahan
|-- styles/
|   `-- main.css                   # Stylesheet utama (Material 3, Neo-Brutalism, lock screen, modal, dock)
|-- tools/                         # 17 halaman utilitas kreatif mandiri (Vanilla HTML/CSS/JS)
|   |-- am-5mb.html                # Pengganti aset XML Alight Motion agar ringan 5 MB
|   |-- awan-method-studio.html    # Patcher TikTok 1080p60 offline (OBX & Awan LFE)
|   |-- beat-mark.html             # Konverter beat marker After Effects ke XML Alight Motion
|   |-- file-compressor.html       # Kompresor foto, video, dan PDF lokal
|   |-- interpolation.html         # Pengganda FPS video (2x/4x/8x) + timescale patch
|   |-- media-upscaler.html        # Peningkat resolusi gambar/video lokal (SPAN/ESRGAN/GPU)
|   |-- mp4-to-mp3.html            # Ekstraktor audio MP3/M4A/WAV dari video
|   |-- pdf-converter.html         # Konverter dua arah Gambar/Dokumen <-> PDF
|   |-- photo-booth.html           # Foto Studio / Photo Booth (Klasik, Vintage, Pasangan)
|   |-- pre-gen.html               # Generator AM Premium (Segera Hadir)
|   |-- remove-bg.html             # AI Remove BG (ONNX) + Manual Brush Editor Canvas
|   |-- sequence-to-vid.html       # Penggabung urutan gambar ZIP ke video MP4
|   |-- slowtime.html              # Pembuat slow-motion halus (0.25x/0.5x/0.75x)
|   |-- tiktok-analyzer.html       # Inspektor statistik, resolusi, bitrate, & FPS asli MP4
|   |-- tiktok-downloader.html     # Pengunduh TikTok HD tanpa watermark & MP3
|   |-- universal-downloader.html  # All-in-One Downloader multi-platform (/api/universal-resolve)
|   `-- video-compressor.html      # Kompresor video bergaya HandBrake berbasis FFmpeg WASM
|-- index.html                     # Entry utama: Lock Screen, Desktop Hub, Dock, Modal & Pengaturan
|-- admin.html                     # Panel CMS Admin terproteksi Supabase Auth
|-- favicon.svg                    # Ikon vektor situs AWAN Hub
|-- vite.config.ts                 # Konfigurasi Vite 8, middleware /api/* lokal, & salin aset vanilla ke dist/
|-- vercel.json                    # Konfigurasi fungsi serverless, header COOP/COEP, & cache vendor
|-- package.json                   # Metadata v2.1.5, skrip, dependensi, & overrides esbuild
|-- .npmrc                         # Konfigurasi legacy-peer-deps=true agar install bersih di Vercel
|-- .env.example                   # Template variabel lingkungan (Supabase, APP_URL, GEMINI_API_KEY)
|-- .gitignore                     # Aturan pengabaian Git (.env*, node_modules, dist, .vercel)
|-- AGENTS.md                      # Panduan resmi AI coding agent (file ini)
|-- README.md                      # Dokumentasi pengguna dwibahasa (English & Bahasa Indonesia)
`-- LICENSE                        # Lisensi Creative Commons Attribution 4.0 International (CC BY 4.0)
```

---

## 5. Aturan Keamanan & Checklist Sebelum Push

1. **Perlindungan Rahasia & Environment Variables**:
   - **DILARANG KERAS** meng-commit `.env`, `.env.local`, atau kredensial rahasia apa pun ke Git. Pastikan `.gitignore` selalu mencakup `.env*` dengan pengecualian `!.env.example`.
   - Di Vercel, `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY` (publishable key) dipasang sebagai Environment Variable bertipe **Config** (bukan Service Role Key!). Jangan pernah menaruh `SUPABASE_SERVICE_ROLE_KEY` di kode frontend atau variabel berawalan `VITE_`.
   - Setiap endpoint server di `api/` wajib memvalidasi URL publik (`isAllowedPublicUrl`) untuk mencegah SSRF ke `localhost`, IP privat (`10.x`, `127.x`, `169.254.x`, `172.16-31.x`, `192.168.x`), atau metadata cloud.
2. **Keamanan DOM & Rendering**:
   - Selalu sanitasi input dinamis dengan helper escape (`esc()`) sebelum menyisipkan ke `innerHTML`, dan validasi tautan dengan `safeUrl()` / `safeHttpUrl()` agar hanya mengizinkan protokol `http:` atau `https:`.
3. **Verifikasi Wajib Sebelum Commit & Push**:
   - Jalankan pengecekan sintaks untuk berkas JS/API yang diubah (`node --check ...`).
   - Jalankan typecheck:
     ```bash
     npm run lint
     ```
   - Jalankan production build dan pastikan keluar dengan status `0`:
     ```bash
     npm run build
     ```
   - Periksa `git status -s` untuk memastikan tidak ada berkas `.env*`, berkas sementara, atau artefak build (`dist/`) yang ikut ter-stage sebelum `git commit` dan `git push origin main`.
