<div align="center">

<img src="./favicon.svg" width="96" alt="AWAN Hub Logo" />

# AWAN Hub

All-in-one browser-based creative web utility platform for photo, video, document, and social media workflows with fast local processing.

[![Version](https://img.shields.io/badge/version-1.0.5-22c55e)](./package.json)
[![Site](https://img.shields.io/badge/site-awan--hub.vercel.app-0f172a)](https://awan-hub.vercel.app)
[![Category](https://img.shields.io/badge/category-Web%20App-2563eb)](#english)
[![License](https://img.shields.io/badge/License-CC%20BY%204.0-64748b)](./LICENSE)

**[English](#english) | [Bahasa Indonesia](#bahasa-indonesia)**

</div>

---

## English

### Overview

**AWAN Hub** delivers a browser-based desktop interface inspired by **Google Book OS / ChromeOS**, complete with a floating dock, interactive widgets, clean app folders, and floating application windows (supporting **Material 3 Expressive** and **Neo-Brutalism** themes, a minimalist lock screen, a batik clock widget, and a hidden Admin panel) alongside 17 ready-to-use creative browser utilities. The core application and every built-in tool are crafted with pure **Vanilla HTML, CSS, and JavaScript** without heavy UI frameworks, supported by **Vite**, **Tailwind CSS v4**, and **Vercel Serverless Functions**, while heavy media processing runs locally on the client without loading external font or script CDNs.

### Features (`tools/` & `data/`)

#### Projects Folder & Showcase
- **Projects Folder (`data/projects.json`)**: Curated desktop folder showcasing featured web projects built by Awan (**Awan Method Studio**, **Fog Mirror**, **Flowink**, and **Photo Booth**) with status badges, descriptions, external or in-window launch support, and full management through `admin.html`.

#### Photo & Creative
- **Photo Studio / Photo Booth (`tools/photo-booth.html`)**: Interactive browser photo strip studio with live webcam or gallery upload, 3 modes (Classic Studio, Vintage Strip Machine, and **Couple Mode** locally or remotely via `/api/photobooth-pair`), 9 slot clipping shapes, 14 frames, 16 vector stickers/decorations, 20 real-time pixel filters, retro envelope cards, HD PNG/JPG export, and tablet/laptop viewport gating.
- **AI Remove BG (`tools/remove-bg.html`)**: Remove or replace photo and video backgrounds directly in the browser using ONNX Runtime, plus a pure HTML5 Canvas **Manual Brush Editor** (Erase, Restore, Brush Size, Feather/Softness, 12-step Undo/Redo, Zoom/Pan, checkerboard preview, and full-resolution transparent PNG export).
- **Media Upscaler (`tools/media-upscaler.html`)**: Upscale and enhance images or videos locally with selectable AI models (SPAN 4x, ESRGAN Medium 4x, and GPU enhancer) and a Before vs After comparison slider.

#### Video, Audio & Documents
- **Video Compressor (`tools/video-compressor.html`)**: HandBrake-style video compression with 4 CRF presets (High, Light, Extreme, and Custom) powered by local FFmpeg WASM.
- **File Compressor (`tools/file-compressor.html`)**: Compress photos, videos, and PDF documents directly in the browser with quality presets or a custom target size.
- **Interpolation (`tools/interpolation.html`)**: Multiply video frame rates (2x, 4x, 8x) smoothly with optional MP4 timescale patching for TikTok uploads.
- **SlowTime (`tools/slowtime.html`)**: Preview and export smooth slow-motion videos (0.25x, 0.5x, 0.75x) from local files or video links.
- **MP4 to MP3 (`tools/mp4-to-mp3.html`)**: Extract MP3, M4A, or WAV audio tracks from video files with a built-in audio preview player.
- **PDF Converter (`tools/pdf-converter.html`)**: Two-way in-browser PDF conversion (Images/Documents to PDF and PDF to Images or Text).
- **Sequence to Vid (`tools/sequence-to-vid.html`)**: Combine an image sequence inside a ZIP archive into an MP4 video with configurable FPS and bitrate.

#### Social Media & Downloaders
- **All-in-One / Universal Downloader (`tools/universal-downloader.html`)**: Download watermark-free HD videos, MP3 audio, and thumbnails from TikTok, Instagram, YouTube, X, Facebook, and Pinterest via `/api/universal-resolve` with parallel server failover.
- **TikTok Downloader (`tools/tiktok-downloader.html`)**: Download watermark-free HD TikTok videos, standard videos, or MP3 audio through `/api/tiktok-resolve`.
- **TikTok Analyzer (`tools/tiktok-analyzer.html`)**: Inspect engagement rate, resolution, duration, bitrate, true MP4 atom FPS (`/api/tiktok-fps`), and patch method detection.

#### Alight Motion & Patching
- **Awan Method Studio (`tools/awan-method-studio.html`)**: Offline 1080p60 TikTok video patcher (OBX and Awan LFE methods) running inside the AWAN Hub desktop window.
- **AM 5MB (`tools/am-5mb.html`)**: Swap media layers in Alight Motion XML projects with lightweight placeholders for 5 MB import readiness.
- **Beat Mark (`tools/beat-mark.html`)**: Convert After Effects beat markers (`.xml` / `.aepx`) into Alight Motion XML projects.
- **Pre-Gen (`tools/pre-gen.html`)**: **AM (Alight Motion) Premium Generator** *(Coming Soon)*.

#### Multilingual (`i18n` / Auto Mode) & Local Architecture
- **11 Languages + Auto Mode**: Supports Indonesian (`id`), English (`en`), Javanese (`jv`), Sundanese (`su`), Korean (`ko`), Japanese (`ja`), Thai (`th`), Arabic (`ar`), Chinese (`zh`), Spanish (`es`), and Malay (`ms`), with real-time synchronization between the main hub (`scripts/store.js`) and all tool pages (`scripts/tools-i18n.js`).
- **Zero External CDNs**: All vendor libraries are self-hosted inside `assets/vendor/` with immutable browser caching in `vercel.json`. Optional AI model weights are fetched on demand from `https://raw.githubusercontent.com/gueawan/ai-models/main/`.

### Tech Stack

- **Core Architecture & Frontend**: Pure **Vanilla HTML, CSS, and JavaScript** with no heavy UI frameworks (Material 3 Expressive & Neo-Brutalism themes, HTML5 Canvas 2D, WebCodecs)
- **Build, Styling & Dev Server**: **Vite 8**, **Tailwind CSS v4**, TypeScript (with built-in local `/api/*` middleware in `vite.config.ts` so every API endpoint works directly during `npm run dev`)
- **Local AI & Media Engines**: ONNX Runtime Web (`assets/vendor/ort/`), TensorFlow.js (`assets/vendor/upscale/`), Local FFmpeg WASM (`assets/vendor/ffmpeg/`)
- **Serverless Backend**: **Vercel Serverless Functions** (`api/universal-resolve.js`, `api/tiktok-resolve.js`, `api/tiktok-fps.js`, `api/photobooth-pair.js`)

### Project Structure

```text
awan-hub/
|-- api/                      # Vercel Serverless Functions for media resolvers & session sync
|   |-- universal-resolve.js  # Multi-platform media resolver with parallel server failover
|   |-- tiktok-resolve.js     # Watermark-free TikTok metadata & video resolver
|   |-- tiktok-fps.js         # MP4 atom FPS & method inspector via HTTP Range
|   `-- photobooth-pair.js    # Remote Couple Mode session storage for Photo Booth
|-- assets/                   # Self-hosted vendor libraries & WASM binaries (no external CDNs)
|   `-- vendor/
|       |-- ort/              # ONNX Runtime Web & SIMD WASM for AI Remove BG
|       |-- ffmpeg/           # Local FFmpeg WASM core & client wrapper
|       |-- upscale/          # TensorFlow.js & GPU upscaler enhancer modules
|       `-- tiktok-method/    # Offline 1080p60 TikTok patcher engine modules
|-- data/                     # Default JSON configuration & app datasets
|   |-- profile.json          # Profile bio, socials, and default UI text
|   |-- site.json             # Site metadata, text settings, and API endpoints
|   |-- tools.json            # Folder & utility catalog definitions
|   |-- folders.json          # Desktop folder definitions
|   `-- projects.json         # Highlighted project catalog
|-- scripts/                  # Core Vanilla JS modules (state, desktop UI, i18n, tool engines)
|-- styles/                   # Main stylesheet (main.css) inspired by Google Book OS / ChromeOS
|-- tools/                    # Standalone HTML pages for each creative & editing utility
|-- index.html                # Main AWAN Hub desktop & lock screen entry page
|-- admin.html                # Hidden admin panel for managing content, folders & settings
|-- vite.config.ts            # Vite bundler config & local /api/* dev server middleware
|-- vercel.json               # Vercel COOP/COEP headers & /assets/vendor/* caching rules
|-- package.json              # Project metadata (v1.0.5), scripts, and dependencies
|-- LICENSE                   # CC BY 4.0 International legal text
`-- README.md                 # Bilingual project documentation (English & Bahasa Indonesia)
```

### Running Locally

1. **Install dependencies** (Node.js 20+ required):
   ```bash
   npm install --legacy-peer-deps
   ```
2. **Optional environment setup**: Copy `.env.example` to `.env.local` and fill in any needed keys (such as `APP_URL` or `GEMINI_API_KEY`).
3. **Start the development server**:
   ```bash
   npm run dev
   ```
   Vite starts on `http://localhost:3000` (or `3001` if `3000` is in use), with all `/api/*` routes executed directly by the Vite middleware.
4. **Build for production**:
   ```bash
   npm run build
   ```

### Deploying to Vercel

`vercel.json` is preconfigured with `Cross-Origin-Opener-Policy: same-origin`, `Cross-Origin-Embedder-Policy: credentialless` (for multithreaded FFmpeg WASM and ONNX Runtime), and `Cache-Control` for `/assets/vendor/*`.

1. Push the repository to GitHub and import it in **Vercel**.
2. Use the following project settings:
   - **Install Command**: `npm install --legacy-peer-deps`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
3. Configure Environment Variables in Vercel based on `.env.example` (`GEMINI_API_KEY`, `APP_URL`, and optional comma-separated `COBALT_INSTANCES`).
4. Click **Deploy** (or run `npx vercel --prod`).

### Usage Rules & License (CC BY 4.0)

**AWAN Hub** is licensed under **Creative Commons Attribution 4.0 International (CC BY 4.0)**, Copyright (c) 2026 **Awan / AWAN Hub**. This codebase is **100% free** to use, share, remix, and modify by anyone. See [LICENSE](./LICENSE) for the full legal text.

#### You Are Free To
- **Use & Share**: Use all features, code, and tools in AWAN Hub for free and redistribute the project in any medium or format, for personal, educational, creative, or commercial purposes.
- **Remix & Modify**: Adapt, customize, remix, transform, and build upon the source code and interface for your own projects.

#### Required Condition
- **Attribution (Credit / IB)**: You must give appropriate credit / IB to **Awan / AWAN Hub**, provide a link to the [CC BY 4.0 license](./LICENSE), and indicate if changes were made. Do not claim the original work as solely yours or imply official endorsement without permission.

---

## Bahasa Indonesia

### Ringkasan

**AWAN Hub** menghadirkan antarmuka desktop berbasis browser yang terinspirasi dari desain **Google Book OS / ChromeOS** dengan tampilan dock mengambang, widget interaktif, folder aplikasi yang rapi, dan jendela aplikasi (mendukung tema **Material 3 Expressive** dan **Neo-Brutalism**, layar kunci minimalis, widget jam bermotif batik, serta panel Admin tersembunyi) bersama 17 utilitas kreatif siap pakai langsung di browser. Arsitektur inti aplikasi dan seluruh alat di dalamnya dibangun menggunakan **Vanilla HTML, CSS, dan JavaScript** murni tanpa framework UI berat, dengan dukungan **Vite**, **Tailwind CSS v4**, serta **Vercel Serverless Functions**, sementara pemrosesan media berat berjalan secara lokal di sisi klien tanpa memuat skrip atau font dari CDN eksternal.

### Daftar Fitur (`tools/` & `data/`)

#### Folder Proyek & Portofolio
- **Folder Proyek (`data/projects.json`)**: Folder khusus di desktop yang menampilkan koleksi proyek web unggulan buatan Awan (**Awan Method Studio**, **Fog Mirror**, **Flowink**, dan **Photo Booth**) lengkap dengan lencana status, deskripsi, dukungan buka di dalam jendela maupun tab eksternal, serta pengelolaan penuh melalui `admin.html`.

#### Foto & Kreatif
- **Foto Studio / Photo Booth (`tools/photo-booth.html`)**: Studio photo strip interaktif berbasis browser dengan dukungan kamera webcam maupun unggah galeri, 3 mode (Studio Klasik, Mesin Strip Vintage, dan **Bersama Pasangan** lokal maupun jarak jauh via `/api/photobooth-pair`), 9 bentuk potongan slot foto, 14 bingkai, 16 stiker/hiasan vektor, 20 filter piksel real-time, kartu amplop retro, ekspor PNG/JPG HD, serta pembatasan akses khusus layar tablet/laptop.
- **AI Remove BG (`tools/remove-bg.html`)**: Hapus atau ganti latar belakang foto dan video langsung di browser menggunakan ONNX Runtime, dilengkapi **Editor Kuas Manual** berbasis HTML5 Canvas murni (Erase, Restore, Ukuran Kuas, Kelembutan Pinggiran/Feather, Undo/Redo hingga 12 langkah, Zoom/Pan, latar papan catur, dan unduh PNG transparan resolusi penuh).
- **Media Upscaler (`tools/media-upscaler.html`)**: Tingkatkan resolusi dan ketajaman gambar maupun video dengan pilihan model AI lokal (SPAN 4x, ESRGAN Medium 4x, serta peningkatan GPU) lengkap dengan pratinjau perbandingan Asli vs Enhanced.

#### Video, Audio & Dokumen
- **Video Compressor (`tools/video-compressor.html`)**: Kompres ukuran video dengan 4 preset bergaya HandBrake (CRF 22 High, Ringan, Ekstrem, dan Kustom) menggunakan FFmpeg WASM lokal.
- **File Compressor (`tools/file-compressor.html`)**: Kompres ukuran foto, video, dan dokumen PDF langsung di browser dengan preset kualitas maupun target ukuran file kustom.
- **Interpolation (`tools/interpolation.html`)**: Gandakan FPS video (2x, 4x, 8x) agar lebih mulus lengkap dengan opsi trik timescale MP4 untuk unggahan TikTok.
- **SlowTime (`tools/slowtime.html`)**: Putar pratinjau dan buat video slow motion halus (0.25x, 0.5x, 0.75x) dari berkas lokal atau tautan video.
- **MP4 to MP3 (`tools/mp4-to-mp3.html`)**: Ekstrak audio MP3, M4A, atau WAV dari berkas video lengkap dengan pemutar pratinjau bawaan.
- **PDF Converter (`tools/pdf-converter.html`)**: Konversi dua arah langsung di browser dari Foto/Dokumen ke PDF serta dari PDF ke Gambar atau Teks.
- **Sequence to Vid (`tools/sequence-to-vid.html`)**: Gabungkan urutan gambar di dalam arsip ZIP menjadi video MP4 dengan kontrol FPS dan bitrate.

#### Media Sosial & Pengunduh
- **All-in-One / Universal Downloader (`tools/universal-downloader.html`)**: Unduh video HD tanpa watermark, audio MP3, dan thumbnail dari TikTok, Instagram, YouTube, X, Facebook, serta Pinterest melalui `/api/universal-resolve` dengan failover server paralel otomatis.
- **TikTok Downloader (`tools/tiktok-downloader.html`)**: Unduh video TikTok HD tanpa watermark, versi standar, atau audio MP3 lewat `/api/tiktok-resolve`.
- **TikTok Analyzer (`tools/tiktok-analyzer.html`)**: Inspeksi statistik video, engagement rate, resolusi, durasi, bitrate, FPS asli atom MP4 (`/api/tiktok-fps`), dan deteksi metode patch.

#### Alight Motion & Patching
- **Awan Method Studio (`tools/awan-method-studio.html`)**: Patcher video TikTok 1080p60 offline (metode OBX dan Awan LFE) yang berjalan di dalam jendela desktop AWAN Hub.
- **AM 5MB (`tools/am-5mb.html`)**: Ganti aset media proyek XML Alight Motion dengan placeholder ringan agar siap impor 5 MB.
- **Beat Mark (`tools/beat-mark.html`)**: Konversi marker beat dari After Effects (`.xml` / `.aepx`) ke format proyek XML Alight Motion.
- **Pre-Gen (`tools/pre-gen.html`)**: **Generator AM (Alight Motion) Premium** *(Segera Hadir)*.

#### Multibahasa (`i18n` / Mode Auto) & Arsitektur Lokal
- **11 Bahasa + Mode Auto**: Mendukung Bahasa Indonesia (`id`), Inggris (`en`), Jawa (`jv`), Sunda (`su`), Korea (`ko`), Jepang (`ja`), Thailand (`th`), Arab (`ar`), Mandarin (`zh`), Spanyol (`es`), dan Melayu (`ms`), dengan sinkronisasi real-time antara beranda (`scripts/store.js`) dan seluruh halaman alat (`scripts/tools-i18n.js`).
- **Tanpa CDN Eksternal**: Seluruh pustaka vendor disimpan secara lokal di `assets/vendor/` dengan kebijakan caching agresif di `vercel.json`. Berkas bobot model AI opsional hanya diunduh sesuai kebutuhan dari `https://raw.githubusercontent.com/gueawan/ai-models/main/`.

### Tech Stack

- **Arsitektur Inti & Frontend**: **Vanilla HTML, CSS, dan JavaScript** murni tanpa framework UI berat (tema Material 3 Expressive & Neo-Brutalism, HTML5 Canvas 2D, WebCodecs)
- **Build, Styling & Dev Server**: **Vite 8**, **Tailwind CSS v4**, TypeScript (dilengkapi middleware dev lokal di `vite.config.ts` untuk mengeksekusi `api/*.js` langsung saat `npm run dev`)
- **AI & Media Engine Lokal**: ONNX Runtime Web (`assets/vendor/ort/`), TensorFlow.js (`assets/vendor/upscale/`), FFmpeg WASM lokal (`assets/vendor/ffmpeg/`)
- **Backend Serverless**: **Vercel Serverless Functions** (`api/universal-resolve.js`, `api/tiktok-resolve.js`, `api/tiktok-fps.js`, `api/photobooth-pair.js`)

### Struktur Proyek

```text
awan-hub/
|-- api/                      # Vercel Serverless Functions untuk resolver media & sinkronisasi sesi
|   |-- universal-resolve.js  # Resolver media multi-platform dengan failover server paralel
|   |-- tiktok-resolve.js     # Resolver metadata & video TikTok tanpa watermark
|   |-- tiktok-fps.js         # Inspeksi FPS & metode atom MP4 melalui HTTP Range
|   `-- photobooth-pair.js    # Penyimpanan sesi jarak jauh Mode Bersama Pasangan Photo Booth
|-- assets/                   # Pustaka vendor lokal & binary WASM (tanpa CDN eksternal)
|   `-- vendor/
|       |-- ort/              # ONNX Runtime Web & SIMD WASM untuk AI Remove BG
|       |-- ffmpeg/           # Inti FFmpeg WASM lokal & wrapper klien
|       |-- upscale/          # Modul TensorFlow.js & enhancer GPU upscaler
|       `-- tiktok-method/    # Modul engine patcher TikTok 1080p60 offline
|-- data/                     # Konfigurasi & data bawaan aplikasi dalam format JSON
|   |-- profile.json          # Bio profil, tautan sosial, dan teks antarmuka bawaan
|   |-- site.json             # Metadata situs, pengaturan teks, dan endpoint API
|   |-- tools.json            # Definisi katalog folder & utilitas
|   |-- folders.json          # Definisi folder desktop
|   `-- projects.json         # Katalog proyek unggulan
|-- scripts/                  # Modul inti Vanilla JavaScript (state, UI desktop, i18n, logika alat)
|-- styles/                   # Stylesheet utama (main.css) bergaya Google Book OS / ChromeOS
|-- tools/                    # Halaman mandiri untuk masing-masing utilitas kreatif & editing
|-- index.html                # Halaman utama antarmuka desktop & layar kunci AWAN Hub
|-- admin.html                # Panel pengaturan admin tersembunyi untuk konten, folder & situs
|-- vite.config.ts            # Konfigurasi bundler Vite & middleware API lokal dev server
|-- vercel.json               # Header COOP/COEP Vercel & aturan caching /assets/vendor/*
|-- package.json              # Metadata proyek (v1.0.5), skrip, dan daftar dependensi
|-- LICENSE                   # Teks resmi lisensi CC BY 4.0 International
`-- README.md                 # Dokumentasi dwibahasa proyek (English & Bahasa Indonesia)
```

### Menjalankan Secara Lokal

1. **Instal dependensi** (memerlukan Node.js 20+):
   ```bash
   npm install --legacy-peer-deps
   ```
2. **Konfigurasi variabel lingkungan (opsional)**: Salin `.env.example` menjadi `.env.local`, lalu isi variabel yang dibutuhkan (misalnya `APP_URL` atau `GEMINI_API_KEY`).
3. **Jalankan server pengembangan**:
   ```bash
   npm run dev
   ```
   Vite berjalan di `http://localhost:3000` (atau `3001` jika port `3000` terpakai) dengan seluruh endpoint `/api/*` aktif otomatis melalui middleware lokal di `vite.config.ts`.
4. **Build untuk produksi**:
   ```bash
   npm run build
   ```

### Panduan Deploy ke Vercel

Berkas `vercel.json` sudah dilengkapi header `Cross-Origin-Opener-Policy: same-origin`, `Cross-Origin-Embedder-Policy: credentialless` (untuk FFmpeg WASM dan ONNX Runtime multithread), serta header `Cache-Control` untuk `/assets/vendor/*`.

1. Push repositori proyek ke GitHub lalu impor di dashboard **Vercel**.
2. Gunakan konfigurasi build berikut:
   - **Install Command**: `npm install --legacy-peer-deps`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
3. Tambahkan Environment Variables di Vercel mengacu pada `.env.example` (`GEMINI_API_KEY`, `APP_URL`, serta opsional `COBALT_INSTANCES` yang dipisahkan koma).
4. Klik **Deploy** (atau jalankan `npx vercel --prod`).

### Aturan Penggunaan & Lisensi (CC BY 4.0)

Proyek **AWAN Hub** dilisensikan di bawah **Creative Commons Attribution 4.0 International (CC BY 4.0)**, Hak Cipta (c) 2026 **Awan / AWAN Hub**. Kode proyek ini **100% gratis**, bebas dipakai, dibagikan, di-remix, dan dimodifikasi oleh siapa saja. Detail lengkap lisensi tersedia di berkas [LICENSE](./LICENSE).

#### Kebebasan Penggunaan
- **Bebas Dipakai & Dibagikan**: Gunakan seluruh fitur, kode, dan alat di AWAN Hub secara gratis serta bagikan ulang dalam media atau format apa pun, baik untuk kebutuhan pribadi, edukasi, kreatif, maupun komersial.
- **Bebas Di-remix & Dimodifikasi**: Ubah, sesuaikan, kembangkan, dan bangun versi turunan dari kode sumber maupun tampilannya untuk proyekmu sendiri.

#### Syarat Wajib
- **Atribusi (Credit / IB)**: Wajib mencantumkan credit atau IB ke **Awan / AWAN Hub**, menyertakan tautan ke [lisensi CC BY 4.0](./LICENSE), dan memberi keterangan apabila dilakukan perubahan. Jangan mengklaim karya asli sepenuhnya sebagai buatan sendiri atau menyiratkan dukungan resmi tanpa izin.
