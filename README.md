<div align="center">

<img src="./favicon.svg" width="96" alt="AWAN Hub Logo" />

# AWAN Hub

All-in-one browser-based creative web utility platform for photo, video, document, and social media workflows with fast local processing and Supabase cloud sync.

[![Version](https://img.shields.io/badge/version-2.1.6-22c55e)](./package.json)
[![Site](https://img.shields.io/badge/site-awanhub.my.id-0f172a)](https://awanhub.my.id/)
[![Category](https://img.shields.io/badge/category-Web%20App-2563eb)](#english)
[![License](https://img.shields.io/badge/License-CC%20BY%204.0-64748b)](./LICENSE)

**[English](#english) | [Bahasa Indonesia](#bahasa-indonesia)**

</div>

---

## English

### Overview

**AWAN Hub** delivers a browser-based desktop interface inspired by **Google Book OS / ChromeOS**, complete with a floating dock, interactive widgets, clean app folders, and floating application windows (supporting **Material 3 Expressive** and **Neo-Brutalism** themes, a minimalist lock screen, a batik clock widget, and an authenticated Admin CMS panel) alongside 17 ready-to-use creative browser utilities. The core application and every built-in tool are crafted with pure **Vanilla HTML, CSS, and JavaScript**, bundled with **Vite 8**, synced globally through **Supabase (PostgreSQL, Auth, Storage)**, and deployed on **Vercel** with Serverless Functions, while heavy media processing runs locally on the client without loading external font or script CDNs.

### Changelog & What's New (v2.1.6)

- **Performance Optimization & Initial Homepage Payload Reduction**: Replaced the full `@supabase/supabase-js` SDK on the public homepage with a lightweight read-only PostgREST `fetch` bridge (`src/supabase-public.ts`) paired with a Stale-While-Revalidate (SWR) loading pattern in `scripts/store.js` and `scripts/app.js` (loading the full SDK only on `admin.html`), added automatic `esbuild` minification for `scripts/*.js` during production builds in `vite.config.ts`, and split Admin-only JavaScript (`scripts/store-admin.js`) and CSS (`styles/admin.css`) out of the public homepage bundle.
- **CPU, GPU & Network Efficiency**: Paused the clock interval and auto-typing greeting timer whenever the lock screen, modal, folder, or tour covers the dashboard or the tab is hidden (with cached DOM refs and `Intl.DateTimeFormat` instances); added a 20-minute cache for lockscreen weather API lookups; removed orphaned FFmpeg multi-thread files (`ffmpeg-core-mt.*`), duplicate hashed favicons in `dist/assets/`, and unused npm packages; replaced render-blocking `@import` Google Fonts in `tools/awan-method-studio.html` with non-blocking `<link>` loading; and replaced `filter: brightness()`, always-on `will-change`, and `width`-based progress animations with lighter GPU-friendly properties (`color-mix()`, transition-scoped `will-change`, and `transform: scaleX()`).
- **Cross-Device UI Animations & Visual Stability**: Added a lightweight GPU-only FLIP folder morph animation modeled after mobile launchers with smart auto-close on accidental wheel/touch scroll, added a 90-degree rotate micro-interaction on close (`x`) buttons across modals and Spotlight Tour, and locked the `.bg-landscape` background layer with `100lvh` and `preserveAspectRatio="xMidYMax slice"` so it stays fixed without jumping or gaps on every device and viewport ratio.
- **SEO & Google Search Indexing**: Updated the primary site title to `AWAN Hub | Studio Editing & Web Tools`, added meta descriptions, canonical URLs, Open Graph tags, JSON-LD `WebSite` schema, `robots.txt`, `sitemap.xml`, and 5 stable root square favicon assets (`favicon.ico`, `favicon.svg`, `favicon-96x96.png`, `favicon-192x192.png`, `apple-touch-icon.png`).

### Previous Release Highlights (v2.1.5)

- **Zero-Flash Boot Sequence**: Added a synchronous inline initialization script and critical CSS block in `<head>` (`index.html`, `admin.html`) to apply the saved theme, style, color palette, and lockscreen state from frame 0, eliminating dark/light flashes and overlapping dashboard elements on fresh loads or hard refreshes across desktop and mobile.
- **Mobile Touch Button Fixes**: Scoped `:hover` rules on shelf and scheme toggle buttons inside `@media (hover: hover) and (pointer: fine)`, limited focus highlights strictly to `:focus-visible`, disabled default mobile tap flash (`-webkit-tap-highlight-color: transparent`), and cleared touch focus on theme toggle so the Dark Mode and bottom shelf buttons never stick after a tap on touchscreens.
- **Cross-Device Visual Stability**: Applied `100dvh` viewport units (with `100vh` fallback) and safe-area shelf offsets so the bottom dock does not jump when mobile browser address bars show or hide, reserved fixed minimum dimensions on clock, date, weather, and greeting widgets to prevent layout shift (CLS), synchronized theme switching attributes, and organized the `z-index` hierarchy cleanly across modals, lockscreen, and Spotlight Tour.

### Previous Release Highlights (v2.1.0)

- **Interactive Spotlight Tour (Replaces Static Help Modal)**: Clicking the Help (`?`) button on the bottom shelf now starts a step-by-step interactive walkthrough that highlights each core part of the hub directly on screen, with keyboard navigation (`Escape`, left/right arrows) and full 11-language i18n synchronization.
- **Material 3 Rendering & Animation Optimizations**:
  - Replaced the oversized `box-shadow` spotlight cutout technique with an SVG `<mask>` overlay and GPU-composited ring movement (`transform: translate3d`).
  - Deferred setting `src` on modal `<iframe>` elements until the modal open animation finishes so initial frame drops do not collide with tool parsing.
  - Removed the fullscreen procedural SVG `feTurbulence` noise filter in Material 3 and heavy blur animations in modal tools (`tools/awan-method-studio.html`, `tools/photo-booth.html`), and paused background sky animations, typing caret blink, and the gallery auto-scroll timer whenever a modal, folder, or tour is active or the tab is hidden.
  - Standardized modal, dialog, and folder sheet transitions to Material 3 Emphasized easing curves, replaced forced layout reflow (`offsetWidth`) on folder open with double `requestAnimationFrame`, kept Material 3 folder hover strictly GPU-only (`transform` and `opacity`), and throttled window drag/resize handlers with `requestAnimationFrame` (`translate3d` during drag).
- **Interface Fixes & Code Cleanup**:
  - Fixed the double vertical scrollbar on the right edge of tool modals when opening utilities inside the hub.
  - Removed unused legacy static Help text settings from the Admin panel and main hub (`help-dialog`, `helpTitle`, `helpIntro`, `helpItems`) after migrating to the i18n Spotlight Tour, while keeping legacy `localStorage` data safely ignored.
  - Locked `<textarea>` resizing (`resize: vertical; max-width: 100%; box-sizing: border-box;`) across the project so text areas cannot be dragged horizontally past their card containers.

### Previous Release Highlights (v2.0.5)

- **Cloud GPU Mode (Google Colab) on 3 Media Tools**: Added a `Local` and `Cloud (Recommended)` mode switcher to **Media Upscaler**, **Interpolation**, and **Remove BG** (`scripts/cloud-mode-ui.js`), complete with a privacy and 24-hour history notice dialog plus direct links to each Google Colab notebook without manual import.
- **AWAN Cloud Studio (3 Dedicated Colab Notebooks)**:
  - `colab/media-upscaler.ipynb`: Supports 4 photo upscale models (`Nomos8k SCHAT-L`, `4x-Nomos8kSC`, `RealWebPhoto v4 DAT2`, `UltraSharp`), `2x` and `4x` scale options, and a Before/After comparison preview with `50%` to `400%` zoom controls.
  - `colab/interpolation.ipynb`: Video frame interpolation at `2x FPS` and `4x FPS` using Practical-RIFE v4.25.
  - `colab/remove-bg.ipynb`: Background separation powered by BiRefNet with instant background color switching (`Transparent`, `White`, `Red`, `Blue`, `Green`, and custom colors) without re-running segmentation.
  - **Runtime & Auto-History Management**: Automatic GPU profile detection (adjusting tile size and compute precision for L4/A100 and T4 GPUs), hidden-code Colab Form interface, optional 24-hour temporary history saved to Google Drive (`AWAN_Cloud_Studio/history_24h`), and automatic termination of previous Colab sessions when starting a new run.
- **Language & Interface Fixes**:
  - Full multi-language synchronization across all new components on the main hub and inside tool modals (`<iframe>`), including dynamic labels and counters across all 11 supported languages (`scripts/tools-i18n.js`).
  - Simplified labels, descriptions, and settings in Media Upscaler, Interpolation, and Remove BG so everyday users can focus on choosing a mode, uploading media, and processing without wading through technical jargon.
  - Fixed modal layout in Interpolation so the top title is no longer clipped, and compacted the Cloud card height so the primary Cloud launch button stays visible without scrolling on both laptops and phones.

### Previous Release Highlights (v1.7.0)

- **Media / File Compressor Engine Overhaul (`tools/file-compressor.html`, `scripts/file-compressor-core.js`)**: Rebuilt the entire compression pipeline to run 100% locally in the browser using self-hosted vendor libraries (`UPNG.js`, `pako`, `pdf-lib`, `pdf.js`, and `FFmpeg.wasm 0.12.6`) with real, distinct savings across **Light (20-30%)**, **Balanced (~45-60%)**, **Extreme (70-85%)**, and **Custom / Target Size**:
  - **Photo Engine (JPG, PNG, WebP)**: Combines smart downscaling and quality profiles, adds lossy **PNG-8 palette quantization** (`UPNG.js`) plus automatic WebP/JPG conversion when no transparency is present, and runs a 6-iteration binary search from the user's quality slider upper bound to land right below any Target Size (KB/MB).
  - **Video Engine (MP4, WebM, MOV)**: Local `FFmpeg.wasm` profiles (`Light`: CRF 24 original res / 128k audio; `Balanced`: CRF 28 max 1080p / 96k; `Extreme`: CRF 33 max 720p / 64k), live FFmpeg progress bar, a **Cancel** button to abort long jobs, and automatic duration-based bitrate calculation for Target Size (MB) without over-crushing quality.
  - **PDF Smart Hybrid Engine (Safe for 80-100+ MB Documents)**:
    - **Recursive XObject & Predictor Decoder**: Scans `/XObject` streams recursively (including nested `/Subtype /Form` objects) and decodes `/FlateDecode` images with **PNG Predictors (10-15)**, **TIFF Predictor (2)**, `/ICCBased`, `/CalRGB`, `/CalGray`, and `/Indexed` palettes while preserving `/SMask` transparency.
    - **Smart Tiering**: **Light** (`1800px`, `q 0.82`) preserves selectable text at high sharpness; **Balanced** (`1100px`, `q 0.58`) automatically triggers a **High-DPI Rasterize Fallback (`150 DPI`, `q 0.72`)** when internal image compression saves under `30%`; **Extreme** rasterizes at `100 DPI` (`q 0.45`) for 70-85% reduction.
    - **Custom Mode & Target Calibration**: Strictly obeys user quality/resolution sliders when Target Size is empty, adds a **"Keep selectable text"** toggle for PDFs, and runs 3-page sample binary-search calibration when Target Size is filled so output lands just under the requested MB limit (displaying exact DPI, quality, or bitrate used).
    - **Sequential Memory Management & Output Safeguard**: Processes pages one by one while clearing canvas buffers (`width = 0; height = 0`) after each page, and preserves the original file with actionable guidance if output would not shrink.
- **Framed Photo Lightbox & High-Contrast Hub Cards**: Added a responsive 60fps Photo Lightbox for the 4 gallery slots preserving each slot's exact Material 3 / Neo-Brutalism frame shape with swipe/keyboard navigation, plus improved tonal contrast on the greeting and gallery cards.
- **All-in-One Downloader Reliability & GPU Hover Polish**: Upgraded `/api/universal-resolve` with active multi-provider fallbacks and real HTTP status diagnostics, refined `280ms` GPU-only hover transitions across folders/modals/dock, and added `AGENTS.md`.

### Previous Release Highlights (v1.5.5)

- **60fps Rendering & Zero Heavy Repaints**: Removed GPU-intensive `backdrop-filter: blur` and global `* { transition: all ... }` / mass `box-shadow`, `border-radius`, and color transitions that caused frame drops during theme switching. Interactive hover/press feedback is limited strictly to lightweight GPU-composited properties (`transform`, `opacity`).
- **Crisp, High-Readability Floating Surfaces**: Updated the floating dock (`.shelf`), sticky header, and modal/folder popup containers (`.sheet`, `.launcher-panel`, `.dialog`, `.method-window`) to near-solid surfaces (`rgba(255, 255, 255, 0.96–0.98)` in Light Mode, `rgba(28, 25, 32, 0.96–0.98)` in Dark Mode) with a rich `rgba(0, 0, 0, 0.65)` modal backdrop so text never clashes with background cards.
- **View Transitions API (Telegram-Style Circular Reveal & Theme Morphing)**:
  - **Dark/Light Mode Circular Reveal**: Uses `document.startViewTransition` with click-origin coordinates (`event.clientX`, `event.clientY`) and `Math.hypot` corner distance to animate `::view-transition-new(root)` via `clip-path: circle(...)` (`550ms cubic-bezier(0.22, 1, 0.36, 1)`), with default View Transition animations disabled (`animation: none; mix-blend-mode: normal`) for flicker-free expansion and safe fallback when unsupported or under `prefers-reduced-motion`.
  - **Live Celestial Sunrise & Sunset**: Keeps explicit `transform` (`750ms`) and `opacity` (`600ms`) transitions on the sun, moon, clouds, and stars so the day/night sky animation continues moving smoothly without mass card repaints.
  - **Material 3 <-> Neo-Brutalism Morphing**: Smooth `420ms` View Transition when switching design systems or color palettes.
- **Cinematic Lock Screen Choreography**: Refined the lock screen unlock exit to `800ms cubic-bezier(0.22, 1, 0.36, 1)` combining fade-out, `translateY(-24px)`, and `scale(1.03)`, paired with staggered reveals for desktop widgets, app folders, and the bottom dock.
- **Supabase Cloud CMS Migration**: Moved Admin authentication to **Supabase Auth**, site/profile/folder/tool configuration sync to PostgreSQL (`site_config`), and avatar/gallery photo uploads to **Supabase Storage** (`media` bucket).

### Tech Stack

- **Frontend Core**: Pure **Vanilla HTML, CSS, and JavaScript** (Material 3 Expressive & Neo-Brutalism themes, View Transitions API, HTML5 Canvas 2D, WebCodecs)
- **Bundler & Dev Tooling**: **Vite 8**, **Tailwind CSS v4**, **esbuild** (production `scripts/*.js` minification), TypeScript (`src/supabase-public.ts`, `src/supabase-bridge.ts`, plus local `/api/*` middleware in `vite.config.ts`)
- **Cloud Database, Auth & Storage**: **Supabase** (lightweight PostgREST `fetch` on the public hub; full `@supabase/supabase-js` on `admin.html` for PostgreSQL `site_config`, Email/Password Auth, and `media` public bucket)
- **Hosting & Serverless API**: **Vercel** (COOP/COEP headers, immutable `/assets/vendor/*` cache, and Serverless Functions in `api/`)
- **Local AI, Cloud GPU & Media Engines**: ONNX Runtime Web (`assets/vendor/ort/`), TensorFlow.js (`assets/vendor/upscale/`), Local FFmpeg WASM (`assets/vendor/ffmpeg/`), `pdf-lib` + `pdf.js` (`assets/vendor/pdf/`), `UPNG.js` + `pako` (`assets/vendor/upng/`), plus optional Google Colab GPU notebooks (`colab/`)

### Features (`tools/` & `data/`)

#### Projects Folder & Showcase
- **Projects Folder (`data/projects.json`)**: Curated desktop folder showcasing featured web projects built by Awan (**Awan Method Studio**, **Fog Mirror**, **Flowink**, and **Photo Booth**) with status badges, descriptions, external or in-window launch support, and full management through `admin.html`.

#### Photo & Creative
- **Photo Studio / Photo Booth (`tools/photo-booth.html`)**: Interactive browser photo strip studio with live webcam or gallery upload, 3 modes (Classic Studio, Vintage Strip Machine, and **Couple Mode** locally or remotely via `/api/photobooth-pair`), 9 slot clipping shapes, 14 frames, 16 vector stickers/decorations, 20 real-time pixel filters, retro envelope cards, HD PNG/JPG export, and tablet/laptop viewport gating.
- **Remove BG (`tools/remove-bg.html`, `colab/remove-bg.ipynb`)**: Remove or replace photo and video backgrounds directly in the browser (plus a pure HTML5 Canvas **Manual Brush Editor** with Erase, Restore, Brush Size, Feather, 12-step Undo/Redo, Zoom/Pan, and full-resolution PNG export), or switch to **Cloud GPU** mode (BiRefNet with instant background color replacement in Google Colab).
- **Media Upscaler (`tools/media-upscaler.html`, `colab/media-upscaler.ipynb`)**: Upscale and sharpen photos or videos locally with simplified Fast (Photos & Videos) and High Detail (Photos Only) quality options and a Before/After comparison slider, or switch to **Cloud GPU** mode (`Nomos8k SCHAT-L`, `4x-Nomos8kSC`, `RealWebPhoto v4 DAT2`, `UltraSharp` at `2x`/`4x` with `50%`-`400%` comparison zoom).

#### Video, Audio & Documents
- **Video Compressor (`tools/video-compressor.html`)**: HandBrake-style video compression with 4 CRF presets (High, Light, Extreme, and Custom) powered by local FFmpeg WASM.
- **File Compressor (`tools/file-compressor.html`)**: 100% local in-browser compressor for **Photos** (JPG, PNG-8 UPNG quantization, WebP), **Videos** (MP4, WebM, MOV via local FFmpeg WASM with real-time progress & cancel), and **PDFs** (Smart Hybrid recursive XObject + High-DPI/Extreme rasterize engine safe for 80-100+ MB files), featuring distinct Light/Balanced/Extreme presets, accurate Custom slider & Target Size calibration, a selectable-text toggle for PDFs, and an output bloat safeguard.
- **Interpolation (`tools/interpolation.html`, `colab/interpolation.ipynb`)**: Smooth video motion (`2x`, `4x`, `8x`) directly in the browser with optional MP4 timescale patching for TikTok uploads, or switch to **Cloud GPU** mode (`2x FPS` and `4x FPS` via Practical-RIFE v4.25 in Google Colab).
- **SlowTime (`tools/slowtime.html`)**: Preview and export smooth slow-motion videos (0.25x, 0.5x, 0.75x) from local files or video links.
- **MP4 to MP3 (`tools/mp4-to-mp3.html`)**: Extract MP3, M4A, or WAV audio tracks from video files with a built-in audio preview player.
- **PDF Converter (`tools/pdf-converter.html`)**: Two-way in-browser PDF conversion (Images/Documents to PDF and PDF to Images or Text).
- **Sequence to Vid (`tools/sequence-to-vid.html`)**: Combine an image sequence inside a ZIP archive into an MP4 video with configurable FPS and bitrate.

#### Social Media & Downloaders
- **All-in-One / Universal Downloader (`tools/universal-downloader.html`)**: Download watermark-free HD videos, MP3 audio, and thumbnails from TikTok, Instagram, YouTube, X, Facebook, and Pinterest via `/api/universal-resolve` with parallel server failover.
- **TikTok Downloader (`tools/tiktok-downloader.html`)**: Download watermark-free HD TikTok videos, standard videos, or MP3 audio through `/api/tiktok-resolve`.
- **TikTok Analyzer (`tools/tiktok-analyzer.html`)**: Inspect engagement rate, resolution, duration, bitrate, true MP4 atom FPS (`/api/tiktok-fps`), and patch method detection.

#### Alight Motion & Patching
- **Awan Method Studio (`tools/awan-method-studio.html`)**: Awan Method Studio (tools/awan-method-studio.html): run your video through this before uploading to TikTok, so it stays 1080p60 and the sound still gets detected. It runs inside the AWAN Hub desktop window, it is free, and your video never gets sent anywhere. Everything happens in your own browser.
  There are only two options left now, V2 and V3. Just try V3 first. If it does not come out HD, switch to V2.
  Using it is simple. Pick an MP4, pick V3 or V2, hit process, download the result, then upload it manually through TikTok Studio. I do not touch your video or re-compress it, I only mess with the sound. That is enough to make TikTok show it in HD, and the sound still gets picked up.
  Keep the file under 100 MB and the resolution at 1080p or lower. If the audio already fits, it processes right away, no internet needed. If the audio is different, it may need internet once to download a helper of about 32 MB. After that it works offline again.
  One thing, if you open the HTML file straight from your computer or phone, the browser sometimes blocks that helper. Safer to open it from the deployed site, or run a local server.
  Also, keep in mind this is really a TikTok bug. They can close it whenever they want. HD today does not mean HD tomorrow. I cannot promise it will last, which is why the Studio is free.
  Here is how the methods went, roughly:
  | Method | Status | What happened |
  |---|---|---|
  | OBX | Getting patched, removed | Used to work fine, 1080p60 with the sound detected. After TikTok's big patch wave on 22-23 December 2026, the public methods started going down one by one. When I tested it again on the night of 24 December on a throwaway account, it was still HD. But on the afternoon of 25 December, my friend's video made with the old method dropped to 540p, even though it had been HD all night. So it did not die right away, it just got compressed later. |
  | Awan LFE | Getting patched, removed | This one was mine, and it used to work. It is in the same family as OBX, so the patch caught it too. |
  | Nova | Getting patched, removed | Used to work as well. Still HD when I tested it on the night of 24 December, but the old methods have started dropping after the fact. |
  | Awan LFE V2 | Getting patched, removed | Same story. It worked, and it was still HD when I retested it on the night of 24 December. I replaced it anyway because the signs were already there. |
  | V1 | HD, but laggy. Removed | Came out of my dissection on the afternoon of 25 December. HD, sound detected, but playback felt heavy and laggy. That is why I dropped it. |
  | V2 | Still works, I use this one | My own structure, lightweight, HD, sound detected. On the night of 25 December my friend re-uploaded with V2 on his active account and it showed HD. If V3 does not give you HD, use this. |
  | V3 | Still works, this is the default | The newest recipe, made on the night of 25 December. Two layers of sound, lightweight like V2, HD, sound detected. Try this one first. |
- **AM 5MB (`tools/am-5mb.html`)**: Swap media layers in Alight Motion XML projects with lightweight placeholders for 5 MB import readiness.
- **Beat Mark (`tools/beat-mark.html`)**: Convert After Effects beat markers (`.xml` / `.aepx`) into Alight Motion XML projects.
- **Pre-Gen (`tools/pre-gen.html`)**: **AM (Alight Motion) Premium Generator** *(Coming Soon)*.

#### Multilingual (`i18n` / Auto Mode) & Local Architecture
- **11 Languages + Auto Mode**: Supports Indonesian (`id`), English (`en`), Javanese (`jv`), Sundanese (`su`), Korean (`ko`), Japanese (`ja`), Thai (`th`), Arabic (`ar`), Chinese (`zh`), Spanish (`es`), and Malay (`ms`), with real-time synchronization between the main hub (`scripts/store.js`) and all tool pages (`scripts/tools-i18n.js`).
- **Zero External CDNs**: All vendor libraries are self-hosted inside `assets/vendor/` with immutable browser caching in `vercel.json`. Optional AI model weights are fetched on demand from `https://raw.githubusercontent.com/gueawan/ai-models/main/`.

### Supabase Setup & Usage Guide

#### 1. Create a Supabase Project
1. Sign in at [supabase.com](https://supabase.com) and create a new project.
2. Open **Project Settings -> Data API / API Keys** and note your **Project URL** (`VITE_SUPABASE_URL`) and **Publishable / Anon Key** (`VITE_SUPABASE_ANON_KEY`).

#### 2. Create the `site_config` Table, RLS Policies, and `GRANT` Rules
Open **SQL Editor** in your Supabase dashboard and run:

```sql
-- 1. Create site_config table
create table if not exists public.site_config (
  id text primary key,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- 2. Enable Row Level Security (RLS)
alter table public.site_config enable row level security;

-- 3. Explicit schema and table GRANT permissions for anon & authenticated roles
grant usage on schema public to anon, authenticated;
grant select on table public.site_config to anon, authenticated;
grant insert, update, delete on table public.site_config to authenticated;

-- 4. RLS Policies: public read, authenticated admin write
drop policy if exists "Public can read site_config" on public.site_config;
create policy "Public can read site_config"
  on public.site_config
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Authenticated can insert site_config" on public.site_config;
create policy "Authenticated can insert site_config"
  on public.site_config
  for insert
  to authenticated
  with check (id = 'main');

drop policy if exists "Authenticated can update site_config" on public.site_config;
create policy "Authenticated can update site_config"
  on public.site_config
  for update
  to authenticated
  using (id = 'main')
  with check (id = 'main');

drop policy if exists "Authenticated can delete site_config" on public.site_config;
create policy "Authenticated can delete site_config"
  on public.site_config
  for delete
  to authenticated
  using (id = 'main');
```

#### 3. Create the `media` Storage Bucket & Policies
1. In Supabase Dashboard, go to **Storage -> New bucket**.
2. Name the bucket **`media`** and enable **Public bucket** so uploaded avatars and gallery photos can be served via public URLs.
3. Run the following SQL in **SQL Editor** to allow public image viewing and authenticated admin uploads:

```sql
drop policy if exists "Public can view media bucket" on storage.objects;
create policy "Public can view media bucket"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'media');

drop policy if exists "Authenticated can upload to media bucket" on storage.objects;
create policy "Authenticated can upload to media bucket"
  on storage.objects
  for insert
  to authenticated
  with check (bucket_id = 'media');

drop policy if exists "Authenticated can update media bucket" on storage.objects;
create policy "Authenticated can update media bucket"
  on storage.objects
  for update
  to authenticated
  using (bucket_id = 'media')
  with check (bucket_id = 'media');

drop policy if exists "Authenticated can delete media bucket" on storage.objects;
create policy "Authenticated can delete media bucket"
  on storage.objects
  for delete
  to authenticated
  using (bucket_id = 'media');
```

#### 4. Create an Admin Account in Supabase Auth
1. Go to **Authentication -> Users -> Add user -> Create new user**.
2. Enter the admin **Email** and strong **Password**, check **Auto Confirm User**, and save.
3. Optional: disable public signups under **Authentication -> Sign In / Providers** so only manually created admin accounts exist.

#### 5. Configure Environment Variables (Local & Vercel)
- **Local Development**: Copy `.env.example` to `.env.local` (ignored by Git) and fill in:
  ```env
  VITE_SUPABASE_URL="https://YOUR_PROJECT.supabase.co"
  VITE_SUPABASE_ANON_KEY="YOUR_SUPABASE_PUBLISHABLE_OR_ANON_KEY"
  ```
- **Vercel Deployment**: Open **Project Settings -> Environment Variables** and add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` with type **Config** (non-sensitive public build-time variable, required by Vite `import.meta.env.VITE_*` bundling). Redeploy after adding or changing variables.

#### 6. Managing Content & Uploading Images in the Admin Panel
1. Open `/admin.html` and sign in using your Supabase Auth email and password.
2. Upload your lock screen avatar (with built-in crop/zoom editor) or add gallery photos; files upload directly to the Supabase Storage `media` bucket and store their `publicUrl`.
3. Edit folders, tools, projects, social links, and site texts (`About Awan` + 10-language translations).
4. Click **Save** to upsert the entire configuration into `site_config` (`id = 'main'`) and update the local browser cache so all visitors receive the latest content automatically.

### Project Structure

```text
awan-hub/
|-- api/                           # Vercel Serverless Functions (ESM) for resolvers & session sync
|   |-- photobooth-pair.js         # Remote Couple Mode session sync for Photo Booth
|   |-- tiktok-fps.js              # MP4 atom FPS & patch method inspector via HTTP Range
|   |-- tiktok-resolve.js          # Watermark-free TikTok metadata & video resolver
|   `-- universal-resolve.js       # Multi-platform media resolver with parallel provider failover
|-- assets/                        # Self-hosted vendor libraries & WASM binaries (no external CDNs)
|   `-- vendor/
|       |-- ffmpeg/                # Local FFmpeg WASM core (0.12.6) & client wrapper
|       |-- ort/                   # ONNX Runtime Web & SIMD WASM for local AI tools
|       |-- pdf/                   # Local pdf-lib & pdf.js + worker for Smart Hybrid PDF compression
|       |-- tiktok-method/         # Offline 1080p60 TikTok patcher engine modules
|       |-- upng/                  # Local UPNG.js & pako for PNG-8 quantization & PDF FlateDecode
|       `-- upscale/               # TensorFlow.js & GPU upscaler enhancer modules
|-- colab/                         # AWAN Cloud Studio Google Colab GPU notebooks
|   |-- interpolation.ipynb        # 2x/4x FPS video interpolation using Practical-RIFE v4.25
|   |-- media-upscaler.ipynb       # 2x/4x photo upscaling (4 models) + 50%-400% Before/After zoom
|   `-- remove-bg.ipynb            # BiRefNet background removal + instant background color switching
|-- data/                          # Fallback JSON configuration & default app datasets
|   |-- folders.json               # Default desktop folder definitions
|   |-- profile.json               # Default bio, socials, gallery, and profile text
|   |-- projects.json              # Highlighted project catalog (Projects Folder)
|   |-- site.json                  # Default site metadata, multilingual text, and API endpoints
|   `-- tools.json                 # Folder & utility catalog definitions
|-- scripts/                       # Core Vanilla JS modules (hub UI, CMS, i18n, and tool engines)
|   |-- admin.js                   # Admin CMS logic (Supabase Auth, Storage uploads, content editor)
|   |-- alight-tools-core.js       # Alight Motion XML utilities (AM 5MB, Beat Mark)
|   |-- app.js                     # Desktop shell, lock screen, folders, dock, Spotlight Tour, & tool modals
|   |-- cloud-mode-ui.js           # Local/Cloud GPU mode switcher & privacy/24h Drive history dialog
|   |-- ffmpeg-engine.js           # Local FFmpeg WASM worker wrapper
|   |-- file-compressor-core.js    # Local Photo (UPNG/WebP), Video (FFmpeg), & Smart Hybrid PDF engine
|   |-- media-tools-core.js        # Shared media helpers and filter presets
|   |-- photo-cropper-core.js      # Avatar & gallery crop/zoom editor for admin.html
|   |-- photobooth-core.js         # Camera, frames, stickers, filters, & export engine for Photo Booth
|   |-- store-admin.js             # Admin-only store extensions (batch auto-translate, SVG gallery, SHA-256 PIN)
|   |-- store.js                   # State, 11-language i18n, View Transitions API, & SWR Supabase sync
|   |-- tiktok-tools-core.js       # TikTok analyzer & downloader helpers
|   |-- tools-i18n.js              # Real-time 11-language translator for all tools/*.html pages
|   |-- tools-tiktok.js            # Additional TikTok tool bindings
|   `-- video-export-core.js       # In-browser MP4/WebM CFR video encoder & muxer
|-- src/                           # TypeScript entry & bridge modules bundled by Vite
|   |-- supabase-bridge.ts         # Full Supabase client (Auth, site_config, media Storage) for admin.html
|   |-- supabase-public.ts         # Lightweight read-only PostgREST bridge for index.html
|   |-- index.css                  # Tailwind CSS v4 entry stylesheet
|   |-- App.tsx                    # Unused starter template file (not loaded by main HTML entries)
|   `-- main.tsx                   # Unused starter template file (not loaded by main HTML entries)
|-- styles/
|   |-- admin.css                  # Admin panel stylesheet (loaded exclusively by admin.html)
|   `-- main.css                   # Main stylesheet (Material 3, Neo-Brutalism, lock screen, FLIP folder, & tour)
|-- tools/                         # 17 standalone creative & editing web utilities
|   |-- am-5mb.html                # Alight Motion XML media placeholder swapper (5 MB ready)
|   |-- awan-method-studio.html    # Offline TikTok 1080p60 video patcher (OBX, LFE, Nova)
|   |-- beat-mark.html             # After Effects beat markers to Alight Motion XML converter
|   |-- file-compressor.html       # Local Photo, Video, & Smart Hybrid PDF compressor
|   |-- interpolation.html         # Video FPS interpolation (Local & Cloud GPU mode)
|   |-- media-upscaler.html        # Photo & video 4x upscaler (Local & Cloud GPU mode)
|   |-- mp4-to-mp3.html            # Video to MP3/M4A/WAV audio extractor
|   |-- pdf-converter.html         # Two-way Images/Documents <-> PDF converter
|   |-- photo-booth.html           # Interactive Photo Studio / Photo Booth (Classic, Vintage, Couple)
|   |-- pre-gen.html               # AM Premium Generator (Coming Soon)
|   |-- remove-bg.html             # Photo & video background remover (Local, Manual Brush, & Cloud GPU)
|   |-- sequence-to-vid.html       # ZIP image sequence to MP4 video builder
|   |-- slowtime.html              # Smooth slow-motion video tool (0.25x, 0.5x, 0.75x)
|   |-- tiktok-analyzer.html       # TikTok engagement, bitrate, & true MP4 atom FPS inspector
|   |-- tiktok-downloader.html     # Watermark-free TikTok HD video & MP3 downloader
|   |-- universal-downloader.html  # All-in-One multi-platform media downloader
|   `-- video-compressor.html      # HandBrake-style CRF video compressor (local FFmpeg WASM)
|-- .env.example                   # Environment variable template (Supabase, APP_URL, GEMINI_API_KEY)
|-- .gitignore                     # Git ignore rules (.env*, node_modules, dist, .vercel)
|-- .npmrc                         # Package install configuration for clean Vercel builds
|-- admin.html                     # Supabase-authenticated Admin CMS panel (noindex, nofollow)
|-- AGENTS.md                      # Architecture, performance, and coding guide for AI agents
|-- apple-touch-icon.png           # 180x180 Apple Touch icon
|-- favicon.ico                    # Multi-size favicon (32x32 + 48x48)
|-- favicon.svg                    # AWAN Hub vector icon
|-- favicon-96x96.png              # 96x96 PNG favicon (Google Search standard)
|-- favicon-192x192.png            # 192x192 high-resolution PNG favicon
|-- googlefefed728b30e036c.html    # Google Search Console verification file
|-- index.html                     # Main AWAN Hub desktop & lock screen entry page
|-- LICENSE                        # CC BY 4.0 International legal text
|-- package.json                   # Project metadata (v2.1.6), scripts, overrides, and dependencies
|-- package-lock.json              # Locked npm dependency tree
|-- README.md                      # Bilingual project documentation (English & Bahasa Indonesia)
|-- robots.txt                     # Search crawler rules & sitemap pointer
|-- sitemap.xml                    # Public URL sitemap for homepage and active tools
|-- tsconfig.json                  # TypeScript compiler configuration
|-- vercel.json                    # Vercel COOP/COEP headers, API limits, & vendor cache rules
`-- vite.config.ts                 # Vite 8 bundler config, esbuild script minifier, & /api/* dev middleware
```

### Running Locally & Deploying to Vercel

1. **Install dependencies** (Node.js 20+ required):
   ```bash
   npm install
   ```
2. **Environment setup**: Copy `.env.example` to `.env.local` and enter your `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
3. **Start the development server**:
   ```bash
   npm run dev
   ```
   Vite runs on `http://localhost:3000` with all `/api/*` endpoints served directly via the local middleware in `vite.config.ts`.
4. **Lint & build for production**:
   ```bash
   npm run lint
   npm run build
   ```
5. **Deploy to Vercel**: Import your GitHub repository in Vercel (Build Command: `npm run build`, Output Directory: `dist`), configure `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` as **Config** environment variables, and click **Deploy**.

### Usage Rules & License (CC BY 4.0)

**AWAN Hub** is licensed under **Creative Commons Attribution 4.0 International (CC BY 4.0)**, Copyright (c) 2026 **Awan / AWAN Hub**. This codebase is **100% free** to use, share, remix, and modify by anyone. See [LICENSE](./LICENSE) for the full legal text.

#### You Are Free To
- **Use & Share**: Use all features, code, and tools in AWAN Hub for free and redistribute the project in any medium or format, for personal, educational, creative, **but not for commercial use**.
- **Remix & Modify**: Adapt, customize, remix, transform, and build upon the source code and interface for your own projects.

#### Required Condition
- **Attribution (Credit / IB)**: You must give appropriate credit / IB to **Awan / AWAN Hub**, provide a link to the [CC BY 4.0 license](./LICENSE), and indicate if changes were made. Do not claim the original work as solely yours or imply official endorsement without permission.

---

## Bahasa Indonesia

### Ringkasan

**AWAN Hub** menghadirkan antarmuka desktop berbasis browser yang terinspirasi dari **Google Book OS / ChromeOS**, lengkap dengan floating dock, widget interaktif, folder aplikasi yang rapi, dan jendela aplikasi mengambang (mendukung gaya desain **Material 3 Expressive** dan **Neo-Brutalism**, layar kunci minimalis, widget jam bermotif batik, serta panel Admin CMS terautentikasi) bersama 17 utilitas kreatif siap pakai langsung di browser. Inti aplikasi dan seluruh utilitas dibangun dengan **Vanilla HTML, CSS, dan JavaScript**, di-bundle memakai **Vite 8**, disinkronkan secara cloud melalui **Supabase (PostgreSQL, Auth, Storage)**, dan di-deploy di **Vercel** dengan Serverless Functions, sementara pemrosesan media berat tetap berjalan lokal di sisi klien tanpa CDN eksternal.

### Changelog & Pembaruan Utama (v2.1.6)

- **Optimasi Performa & Pengurangan Payload Beranda**: Mengganti SDK penuh `@supabase/supabase-js` di halaman publik dengan bridge baca-publik ringan (PostgREST `fetch` di `src/supabase-public.ts`) ditambah pola Stale-While-Revalidate (SWR) pada `scripts/store.js` dan `scripts/app.js` (SDK penuh hanya dimuat di `admin.html`), menambahkan minifikasi otomatis `scripts/*.js` via esbuild saat build di `vite.config.ts`, serta memisahkan kode JS (`scripts/store-admin.js`) dan CSS khusus Admin (`styles/admin.css`) agar tidak membebani beranda.
- **Efisiensi CPU, GPU & Jaringan**: Menjeda timer jam dan teks sapaan otomatis saat layar terkunci, tertutup modal/folder/tour, atau tab berada di background (dengan cache referensi DOM dan instance `Intl.DateTimeFormat`); menambahkan cache 20 menit untuk API cuaca lockscreen; membersihkan aset yatim (`ffmpeg-core-mt.*`), duplikat favicon ber-hash di `dist/assets/`, dan paket npm tak terpakai; menghilangkan `@import` Google Fonts render-blocking di `tools/awan-method-studio.html`; serta mengganti `filter: brightness()`, `will-change` statis, dan animasi progress bar `width` ke properti GPU yang lebih ringan (`color-mix()`, `will-change` khusus transisi, dan `transform: scaleX()`).
- **Animasi & Stabilitas UI Lintas Device**: Menambahkan animasi buka-tutup folder bergaya launcher (FLIP murni GPU) lengkap dengan auto-close saat tidak sengaja ter-scroll, mikro-animasi putar 90 derajat pada tombol tutup (`×`) di modal dan Spotlight Tour, serta mengunci layer latar belakang (`.bg-landscape`) dengan `100lvh` dan `preserveAspectRatio="xMidYMax slice"` agar tetap diam di semua device dan ukuran layar.
- **SEO & Pengindeksan Google Search**: Memperbarui title utama menjadi `AWAN Hub | Studio Editing & Web Tools`, melengkapi meta tags, canonical URL, Open Graph, JSON-LD `WebSite`, `robots.txt`, `sitemap.xml`, serta 5 aset favicon persegi stabil di root (`favicon.ico`, `favicon.svg`, `favicon-96x96.png`, `favicon-192x192.png`, `apple-touch-icon.png`).

### Ringkasan Rilis Sebelumnya (v2.1.5)

- **Zero-Flash Boot Sequence**: Menambahkan script inisialisasi sinkron dan critical CSS di `<head>` (`index.html`, `admin.html`) untuk menerapkan tema, gaya tampilan, palet warna, dan status lockscreen sejak frame pertama sehingga tidak ada lagi glitch atau elemen bertumpuk saat halaman baru dibuka maupun di-refresh di desktop dan mobile.
- **Perbaikan Tombol Sentuh di Mobile**: Memisahkan aturan `:hover` hanya untuk perangkat pointer/mouse (`@media (hover: hover) and (pointer: fine)`), mengalihkan highlight fokus ke `:focus-visible`, menghilangkan kotak biru bawaan sentuhan (`-webkit-tap-highlight-color: transparent`), serta membersihkan fokus sentuh saat ganti tema agar tombol Dark Mode dan tombol shelf bawah tidak lagi nyangkut setelah ditekan di HP.
- **Stabilitas Tampilan Lintas Perangkat**: Menerapkan viewport `100dvh` (dengan fallback `100vh`) dan offset safe-area agar posisi shelf bawah tidak bergeser saat address bar mobile muncul/hilang, menjaga ruang tetap pada widget jam, tanggal, cuaca, dan sapaan untuk mencegah layout shift, menyinkronkan atribut transisi ganti tema, serta merapikan urutan `z-index` antar layer modal, lockscreen, dan Spotlight Tour.

### Ringkasan Rilis Sebelumnya (v2.1.0)

- **Interactive Spotlight Tour (Pengganti Modal Bantuan)**: Tombol bantuan (`?`) di shelf bawah kini menjalankan panduan interaktif langkah demi langkah yang menyorot langsung tiap bagian utama hub, lengkap dengan navigasi keyboard (`Escape`, panah kiri/kanan) dan sinkronisasi multi-bahasa.
- **Optimasi Performa Rendering & Animasi Material 3**:
  - Mengganti teknik cutout `box-shadow` besar di Spotlight Tour menjadi overlay SVG `<mask>` dan pergerakan sorotan berbasis compositor GPU (`transform: translate3d`).
  - Menunda pemuatan `src` pada `<iframe>` hingga animasi buka modal selesai agar tidak terjadi frame drop di awal.
  - Menghilangkan filter SVG `feTurbulence` prosedural fullscreen dan efek blur berat di alat modal (`tools/awan-method-studio.html`, `tools/photo-booth.html`), serta menjeda animasi langit, kursor ketik, dan timer galeri saat modal, folder, atau tur sedang aktif maupun saat tab tersembunyi.
  - Menstandarkan kurva animasi modal, dialog, dan folder ke Material 3 Emphasized, menghapus forced reflow saat buka folder dengan double `requestAnimationFrame`, menjaga hover folder Material 3 tetap murni GPU (`transform` dan `opacity`), serta membungkus drag/resize jendela dengan `requestAnimationFrame` (`translate3d` selama drag).
- **Perbaikan Antarmuka & Pembersihan Kode**:
  - Memperbaiki bug double scrollbar di sisi kanan modal saat membuka alat.
  - Menghapus form pengaturan teks bantuan lama yang sudah tidak terpakai setelah migrasi ke Spotlight Tour, sambil tetap mengabaikan data lama di `localStorage` dengan aman.
  - Mengunci perilaku resize elemen `<textarea>` (`resize: vertical; max-width: 100%; box-sizing: border-box;`) agar tidak bisa ditarik melebar keluar dari kontainer kartu.

### Ringkasan Rilis Sebelumnya (v2.0.5)

- **Mode Cloud GPU (Google Colab) di 3 Alat Media**: Menambahkan pilihan mode `Lokal` dan `Cloud (Rekomendasi)` pada **Media Upscaler**, **Interpolation**, dan **Remove BG** (`scripts/cloud-mode-ui.js`), lengkap dengan dialog informasi privasi serta tautan langsung ke notebook Google Colab tanpa perlu impor manual.
- **AWAN Cloud Studio (3 Notebook Colab Terpisah)**:
  - `colab/media-upscaler.ipynb`: Mendukung 4 model upscale foto (`Nomos8k SCHAT-L`, `4x-Nomos8kSC`, `RealWebPhoto v4 DAT2`, `UltraSharp`), pilihan skala `2x` dan `4x`, serta preview perbandingan Before/After dengan kontrol zoom (`50%` sampai `400%`).
  - `colab/interpolation.ipynb`: Interpolasi frame video `2x FPS` dan `4x FPS` menggunakan Practical-RIFE v4.25.
  - `colab/remove-bg.ipynb`: Pemisahan latar belakang menggunakan BiRefNet dengan opsi ganti warna latar instan (`Transparan`, `Putih`, `Merah`, `Biru`, `Hijau`, dan warna custom) tanpa menjalankan ulang proses segmentasi.
  - **Manajemen Runtime & Riwayat Otomatis**: Deteksi profil GPU otomatis (penyesuaian ukuran tile dan presisi komputasi untuk L4/A100 maupun T4), tampilan Colab Form dengan kode tersembunyi, opsi simpan riwayat sementara 24 jam ke Google Drive (`AWAN_Cloud_Studio/history_24h`), dan penutupan sesi Colab lama secara otomatis saat sesi baru dijalankan.
- **Perbaikan Bahasa & Antarmuka**:
  - Sinkronisasi penuh multi-bahasa pada seluruh komponen baru di halaman utama maupun di dalam modal alat (`<iframe>`), termasuk label dan penghitung dinamis untuk 11 bahasa (`scripts/tools-i18n.js`).
  - Penyederhanaan teks dan pengaturan pada Media Upscaler, Interpolation, dan Remove BG agar lebih mudah dipahami pengguna sehari-hari.
  - Perbaikan tata letak modal Interpolation agar judul tidak terpotong di bagian atas dan tinggi kartu Cloud dipadatkan sehingga tombol akses Cloud langsung terlihat tanpa scroll di laptop maupun HP.

### Ringkasan Rilis Sebelumnya (v1.7.0)

- **Upgrade Total Mesin Media / File Compressor (`tools/file-compressor.html`, `scripts/file-compressor-core.js`)**: Memperbarui seluruh mesin kompresi agar berjalan 100% lokal di browser memakai aset vendor mandiri (`UPNG.js`, `pako`, `pdf-lib`, `pdf.js`, dan `FFmpeg.wasm 0.12.6`) dengan hasil yang benar-benar berbeda nyata di preset **Ringan (20-30%)**, **Seimbang (~45-60%)**, **Ekstrem (70-85%)**, dan **Kustom / Target Ukuran**:
  - **Engine Foto (JPG, PNG, WebP)**: Menggabungkan profil kualitas + smart downscaling, menambahkan **kuantisasi palet PNG-8 lossy** (`UPNG.js`) serta konversi otomatis ke WebP/JPG bila foto tidak transparan, dan binary search 6 iterasi dari batas atas slider pengguna agar ukuran akhir mendarat tepat di bawah Target Ukuran (KB/MB).
  - **Engine Video (MP4, WebM, MOV)**: Profil `FFmpeg.wasm` lokal (`Ringan`: CRF 24 resolusi asli / audio 128k; `Seimbang`: CRF 28 maks 1080p / 96k; `Ekstrem`: CRF 33 maks 720p / 64k), progress bar real-time, tombol **Batalkan** untuk menghentikan proses panjang, serta perhitungan bitrate otomatis dari durasi video untuk Target Ukuran (MB) tanpa over-compress.
  - **Engine PDF Smart Hybrid (Aman untuk Berkas 80-100+ MB)**:
    - **Pemindai XObject Rekursif & Dekoder Predictor**: Memindai gambar internal secara rekursif hingga ke dalam **Form XObject bersarang** (`/Subtype /Form`), mendekode stream `/FlateDecode` dengan **PNG Predictor (10-15)**, **TIFF Predictor (2)**, `/ICCBased`, `/CalRGB`, `/CalGray`, dan `/Indexed` sambil mempertahankan transparansi `/SMask`.
    - **Smart Tiering Preset**: **Ringan** (`1800px`, `q 0.82`) mempertahankan teks bisa diseleksi dengan ketajaman tinggi; **Seimbang** (`1100px`, `q 0.58`) otomatis menjalankan **High-DPI Rasterize Fallback (`150 DPI`, `q 0.72`)** jika penghematan gambar internal di bawah `30%`; **Ekstrem** melakukan rasterize agresif (`100 DPI`, `q 0.45`) untuk hemat 70-85%.
    - **Mode Kustom & Kalibrasi Target Ukuran**: Patuh penuh terhadap slider kualitas & resolusi saat Target Ukuran kosong, dilengkapi toggle **"Pertahankan teks bisa diseleksi"** khusus PDF, dan menjalankan kalibrasi binary search sampel 3 halaman saat Target Ukuran diisi agar hasil pas di bawah batas MB yang diminta (menampilkan parameter DPI, kualitas, atau bitrate aktual pada ringkasan hasil).
    - **Manajemen Memori Sekuensial & Pengaman Hasil**: Memproses halaman satu per satu dengan pembersihan buffer canvas (`width = 0; height = 0`) tiap halaman, serta menjaga agar hasil tidak pernah membengkak melebihi berkas asli.
- **Photo Lightbox Berbingkai Asli & Kontras Kartu Hub**: Menambahkan modal pratinjau foto 60fps untuk 4 slot galeri yang mempertahankan bentuk bingkai asli Material 3 maupun Neo-Brutalism (dukungan swipe/keyboard), serta peningkatan kontras permukaan kartu ucapan dan kartu galeri.
- **Keandalan All-in-One Downloader & Hover GPU Halus**: Memperbarui `/api/universal-resolve` dengan fallback multi-provider aktif dan tampilan status error HTTP asli, memperhalus transisi hover GPU `280ms` pada folder/modal/dock, serta menambahkan panduan resmi `AGENTS.md`.

### Ringkasan Rilis Sebelumnya (v1.5.5)

- **Performa 60fps & Bebas Repaint Berat**: Menghapus properti `backdrop-filter: blur` dan transisi global `* { transition: all ... }` maupun transisi massal `box-shadow`, `border-radius`, dan warna yang membebani CPU saat ganti tema. Transisi interaksi hover/klik dibatasi khusus pada properti ringan GPU (`transform`, `opacity`).
- **Surface Floating Solid & Mudah Dibaca**: Mengubah background floating dock (`.shelf`), header, dan modal/popup folder (`.sheet`, `.launcher-panel`, `.dialog`, `.method-window`) menjadi hampir solid (`rgba(255, 255, 255, 0.96–0.98)` di Light Mode, `rgba(28, 25, 32, 0.96–0.98)` di Dark Mode) lengkap dengan backdrop modal `rgba(0, 0, 0, 0.65)` agar tulisan tidak pernah bertabrakan dengan kartu di belakangnya.
- **View Transitions API (Circular Reveal ala Telegram & Morphing Gaya Desain)**:
  - **Circular Reveal Dark/Light Mode**: Menggunakan `document.startViewTransition` dengan koordinat klik tombol (`event.clientX`, `event.clientY`) serta radius maksimum `Math.hypot` untuk menganimasikan `::view-transition-new(root)` lewat `clip-path: circle(...)` (`550ms cubic-bezier(0.22, 1, 0.36, 1)`). Animasi bawaan View Transition dimatikan (`animation: none; mix-blend-mode: normal`) agar efek lingkaran menyebar bersih tanpa kedip, lengkap dengan fallback aman untuk browser yang belum mendukung dan dukungan `prefers-reduced-motion`.
  - **Animasi Terbit/Terbenam Matahari & Bulan Tetap Mulus**: Mempertahankan transisi eksplisit `transform` (`750ms`) dan `opacity` (`600ms`) pada matahari, bulan, awan, dan bintang agar pergerakan langit tetap hidup tanpa membebani kartu di bawahnya.
  - **Morphing Material 3 <-> Neo-Brutalism**: Transisi View Transition halus `420ms` saat berpindah antara gaya desain Material 3 Expressive, Neo-Brutalism, maupun palet warna.
- **Animasi Lock Screen Sinematik**: Memperlambat dan menghaluskan animasi keluar layar kunci saat klik **Masuk** menjadi `800ms cubic-bezier(0.22, 1, 0.36, 1)` dengan kombinasi fade-out, `translateY(-24px)`, dan `scale(1.03)`, diikuti kemunculan konten utama (widget, folder aplikasi, dan floating dock) secara berurutan (stagger).
- **Migrasi Cloud CMS ke Supabase**: Memindahkan login admin dari password hardcoded ke **Supabase Auth**, sinkronisasi konfigurasi situs dan teks ke tabel PostgreSQL (`site_config`), serta unggah foto avatar/galeri ke **Supabase Storage** (bucket `media`).

### Tech Stack

- **Frontend Inti**: **Vanilla HTML, CSS, dan JavaScript** murni (tema Material 3 Expressive & Neo-Brutalism, View Transitions API, HTML5 Canvas 2D, WebCodecs)
- **Bundler & Dev Server**: **Vite 8**, **Tailwind CSS v4**, **esbuild** (minifikasi otomatis `scripts/*.js` saat build), TypeScript (`src/supabase-public.ts`, `src/supabase-bridge.ts`, lengkap dengan middleware `/api/*` lokal di `vite.config.ts`)
- **Database, Auth & Storage Cloud**: **Supabase** (PostgREST `fetch` ringan di beranda publik; `@supabase/supabase-js` penuh khusus `admin.html` untuk PostgreSQL `site_config`, Auth Email & Password, serta bucket publik `media`)
- **Hosting & Backend Serverless**: **Vercel** (header COOP/COEP, caching `/assets/vendor/*`, dan Vercel Serverless Functions di folder `api/`)
- **AI, Cloud GPU & Media Engine Lokal**: ONNX Runtime Web (`assets/vendor/ort/`), TensorFlow.js (`assets/vendor/upscale/`), FFmpeg WASM lokal (`assets/vendor/ffmpeg/`), `pdf-lib` + `pdf.js` (`assets/vendor/pdf/`), `UPNG.js` + `pako` (`assets/vendor/upng/`), serta notebook GPU Google Colab opsional (`colab/`)

### Daftar Fitur (`tools/` & `data/`)

#### Folder Proyek & Portofolio
- **Folder Proyek (`data/projects.json`)**: Folder khusus di desktop yang menampilkan koleksi proyek web unggulan buatan Awan (**Awan Method Studio**, **Fog Mirror**, **Flowink**, dan **Photo Booth**) lengkap dengan lencana status, deskripsi, dukungan buka di dalam jendela maupun tab eksternal, serta pengelolaan penuh melalui `admin.html`.

#### Foto & Kreatif
- **Foto Studio / Photo Booth (`tools/photo-booth.html`)**: Studio photo strip interaktif berbasis browser dengan dukungan kamera webcam maupun unggah galeri, 3 mode (Studio Klasik, Mesin Strip Vintage, dan **Bersama Pasangan** lokal maupun jarak jauh via `/api/photobooth-pair`), 9 bentuk potongan slot foto, 14 bingkai, 16 stiker/hiasan vektor, 20 filter piksel real-time, kartu amplop retro, ekspor PNG/JPG HD, serta pembatasan akses khusus layar tablet/laptop.
- **Remove BG (`tools/remove-bg.html`, `colab/remove-bg.ipynb`)**: Hapus atau ganti latar belakang foto dan video langsung di browser (dilengkapi **Editor Kuas Manual** berbasis HTML5 Canvas dengan Erase, Restore, Ukuran Kuas, Feather, Undo/Redo 12 langkah, Zoom/Pan, dan unduh PNG resolusi penuh), atau beralih ke mode **Cloud GPU** (BiRefNet + ganti warna latar instan di Google Colab).
- **Media Upscaler (`tools/media-upscaler.html`, `colab/media-upscaler.ipynb`)**: Perbesar dan pertajam foto maupun video secara lokal dengan pilihan kualitas sederhana Cepat (Foto & Video) atau Detail Tinggi (Khusus Foto) serta slider perbandingan Before/After, atau beralih ke mode **Cloud GPU** (`Nomos8k SCHAT-L`, `4x-Nomos8kSC`, `RealWebPhoto v4 DAT2`, `UltraSharp` skala `2x`/`4x` dengan zoom preview `50%`-`400%`).

#### Video, Audio & Dokumen
- **Video Compressor (`tools/video-compressor.html`)**: Kompres ukuran video dengan 4 preset bergaya HandBrake (CRF 22 High, Ringan, Ekstrem, dan Kustom) menggunakan FFmpeg WASM lokal.
- **File Compressor (`tools/file-compressor.html`)**: Kompresor 100% lokal di browser untuk **Foto** (JPG, kuantisasi PNG-8 UPNG, WebP), **Video** (MP4, WebM, MOV via FFmpeg WASM lokal dengan progres real-time & tombol batalkan), dan **PDF** (mesin Smart Hybrid rekursif XObject + High-DPI/Ekstrem rasterize aman untuk berkas 80-100+ MB), dilengkapi preset Ringan/Seimbang/Ekstrem yang beda nyata, mode Kustom patuh slider & kalibrasi Target Ukuran, toggle pertahankan teks PDF, serta pengaman hasil agar ukuran tidak membengkak.
- **Interpolation (`tools/interpolation.html`, `colab/interpolation.ipynb`)**: Haluskan gerakan video (`2x`, `4x`, `8x`) langsung di browser lengkap dengan opsi trik timescale MP4 untuk unggahan TikTok, atau beralih ke mode **Cloud GPU** (`2x FPS` dan `4x FPS` memakai Practical-RIFE v4.25 di Google Colab).
- **SlowTime (`tools/slowtime.html`)**: Putar pratinjau dan buat video slow motion halus (0.25x, 0.5x, 0.75x) dari berkas lokal atau tautan video.
- **MP4 to MP3 (`tools/mp4-to-mp3.html`)**: Ekstrak audio MP3, M4A, atau WAV dari berkas video lengkap dengan pemutar pratinjau bawaan.
- **PDF Converter (`tools/pdf-converter.html`)**: Konversi dua arah langsung di browser dari Foto/Dokumen ke PDF serta dari PDF ke Gambar atau Teks.
- **Sequence to Vid (`tools/sequence-to-vid.html`)**: Gabungkan urutan gambar di dalam arsip ZIP menjadi video MP4 dengan kontrol FPS dan bitrate.

#### Media Sosial & Pengunduh
- **All-in-One / Universal Downloader (`tools/universal-downloader.html`)**: Unduh video HD tanpa watermark, audio MP3, dan thumbnail dari TikTok, Instagram, YouTube, X, Facebook, serta Pinterest melalui `/api/universal-resolve` dengan failover server paralel otomatis.
- **TikTok Downloader (`tools/tiktok-downloader.html`)**: Unduh video TikTok HD tanpa watermark, versi standar, atau audio MP3 lewat `/api/tiktok-resolve`.
- **TikTok Analyzer (`tools/tiktok-analyzer.html`)**: Inspeksi statistik video, engagement rate, resolusi, durasi, bitrate, FPS asli atom MP4 (`/api/tiktok-fps`), dan deteksi metode patch.

#### Alight Motion & Patching
- **Awan Method Studio (`tools/awan-method-studio.html`)**: buat proses video sebelum upload ke TikTok, biar tampilnya tetap 1080p60 dan suaranya kedetek. Jalan di dalam jendela desktop AWAN Hub, gratis, dan video lu nggak dikirim ke mana-mana. Semua prosesnya di browser lu sendiri.
  Sekarang pilihannya tinggal V2 sama V3. Coba V3 dulu aja. Kalau hasilnya nggak HD, baru pakai V2.
  Cara pakainya gampang. Pilih video MP4, pilih V3 atau V2, tekan proses, download hasilnya, terus upload manual lewat TikTok Studio. Videonya sendiri nggak gw ubah dan nggak dikompres ulang, yang kuutak-atik cuma suaranya. Dari situ TikTok mau nampilin HD, suaranya juga tetap kedetek.
  Batasnya file maksimal 100 MB dan resolusi maksimal 1080p. Kalau audionya sudah cocok, prosesnya langsung jalan tanpa internet. Kalau audionya beda, kadang perlu internet sekali buat download alat bantu sekitar 32 MB. Habis itu bisa offline lagi.
  Oh iya, kalau file HTML-nya lu buka langsung dari komputer atau HP, browser kadang ngeblokir alat bantu tadi. Lebih aman buka lewat situs yang sudah online, atau lewat server lokal.
  Satu hal lagi, ini aslinya bug TikTok. Jadi bisa ditutup kapan aja. Hari ini HD, besok belum tentu. gw nggak bisa jamin awet, makanya Studio ini kubikin gratis.
  Riwayat method-nya kira-kira begini:
  | Method | Status | Ceritanya |
  |---|---|---|
  | OBX | Mulai kefiks, sudah kuhapus | Dulu aman, 1080p60 dan suara kedetek. Habis TikTok patch besar-besaran tanggal 22-23 Desember 2026, method yang tersebar publik mulai tumbang satu-satu. Pas kutes lagi malam 24 Desember di akun tumbal sih masih HD. Tapi siang 25 Desember, video temanku yang pakai method lama turun jadi 540p, padahal semalaman masih HD. Jadi nggak langsung mati, cuma belakangan kekompres sendiri. |
  | Awan LFE | Mulai kefiks, sudah kuhapus | Ini buatan gw sendiri, dulu terbukti jalan. Masih satu keluarga sama OBX, jadi ikut kena imbas patch kemarin. |
  | Nova | Mulai kefiks, sudah kuhapus | Dulu aman juga. Malam 24 Desember kutes masih HD, tapi ya itu, keluarga method lama ini mulai turun belakangan. |
  | Awan LFE V2 | Mulai kefiks, sudah kuhapus | Sama, dulu aman dan malam 24 Desember masih HD pas kutes ulang. Tetap kuganti, soalnya tanda-tanda kekompresnya sudah kelihatan. |
  | V1 | HD sih, tapi lag. Sudah kuhapus | Ini hasil bedahku siang 25 Desember. HD dan suara kedetek, cuma putarannya berat, lag. Makanya kubuang. |
  | V2 | Masih jalan, kupakai | Strukturnya buatan gw sendiri, ringan, HD, suara kedetek. Malam 25 Desember temanku upload ulang pakai V2 di akun aktifnya dan tampil HD. Kalau V3 nggak HD di akunmu, pakai ini. |
  | V3 | Masih jalan, ini default-nya | Resep paling baru, kubikin malam 25 Desember. Suaranya dua lapis, hasilnya ringan kayak V2, HD, suara kedetek. Coba ini dulu. |
  
- **AM 5MB (`tools/am-5mb.html`)**: Ganti aset media proyek XML Alight Motion dengan placeholder ringan agar siap impor 5 MB.
- **Beat Mark (`tools/beat-mark.html`)**: Konversi marker beat dari After Effects (`.xml` / `.aepx`) ke format proyek XML Alight Motion.
- **Pre-Gen (`tools/pre-gen.html`)**: **Generator AM (Alight Motion) Premium** *(Segera Hadir)*.

#### Multibahasa (`i18n` / Mode Auto) & Arsitektur Lokal
- **11 Bahasa + Mode Auto**: Mendukung Bahasa Indonesia (`id`), Inggris (`en`), Jawa (`jv`), Sunda (`su`), Korea (`ko`), Jepang (`ja`), Thailand (`th`), Arab (`ar`), Mandarin (`zh`), Spanyol (`es`), dan Melayu (`ms`), dengan sinkronisasi real-time antara beranda (`scripts/store.js`) dan seluruh halaman alat (`scripts/tools-i18n.js`).
- **Tanpa CDN Eksternal**: Seluruh pustaka vendor disimpan secara lokal di `assets/vendor/` dengan kebijakan caching agresif di `vercel.json`. Berkas bobot model AI opsional hanya diunduh sesuai kebutuhan dari `https://raw.githubusercontent.com/gueawan/ai-models/main/`.

### Panduan Setup & Penggunaan Supabase

#### 1. Membuat Project Supabase
1. Masuk ke [supabase.com](https://supabase.com) lalu klik **New Project**.
2. Buka **Project Settings -> Data API / API Keys** dan salin **Project URL** (`VITE_SUPABASE_URL`) serta **Publishable / Anon Key** (`VITE_SUPABASE_ANON_KEY`).

#### 2. Membuat Tabel `site_config`, Aturan RLS, dan `GRANT`
Buka menu **SQL Editor** di dashboard Supabase lalu jalankan query berikut:

```sql
-- 1. Buat tabel site_config
create table if not exists public.site_config (
  id text primary key,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- 2. Aktifkan Row Level Security (RLS)
alter table public.site_config enable row level security;

-- 3. Aturan GRANT eksplisit untuk role anon & authenticated
grant usage on schema public to anon, authenticated;
grant select on table public.site_config to anon, authenticated;
grant insert, update, delete on table public.site_config to authenticated;

-- 4. Policy RLS: pengunjung publik bisa membaca, admin terautentikasi bisa menulis
drop policy if exists "Public can read site_config" on public.site_config;
create policy "Public can read site_config"
  on public.site_config
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Authenticated can insert site_config" on public.site_config;
create policy "Authenticated can insert site_config"
  on public.site_config
  for insert
  to authenticated
  with check (id = 'main');

drop policy if exists "Authenticated can update site_config" on public.site_config;
create policy "Authenticated can update site_config"
  on public.site_config
  for update
  to authenticated
  using (id = 'main')
  with check (id = 'main');

drop policy if exists "Authenticated can delete site_config" on public.site_config;
create policy "Authenticated can delete site_config"
  on public.site_config
  for delete
  to authenticated
  using (id = 'main');
```

#### 3. Membuat Bucket Storage `media` & Policy Akses
1. Buka menu **Storage -> New bucket** di dashboard Supabase.
2. Isi nama bucket dengan **`media`** dan aktifkan opsi **Public bucket** agar URL foto profil dan galeri bisa ditampilkan ke semua pengunjung.
3. Jalankan SQL berikut di **SQL Editor** agar gambar bisa dibaca publik dan diunggah oleh admin yang login:

```sql
drop policy if exists "Public can view media bucket" on storage.objects;
create policy "Public can view media bucket"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'media');

drop policy if exists "Authenticated can upload to media bucket" on storage.objects;
create policy "Authenticated can upload to media bucket"
  on storage.objects
  for insert
  to authenticated
  with check (bucket_id = 'media');

drop policy if exists "Authenticated can update media bucket" on storage.objects;
create policy "Authenticated can update media bucket"
  on storage.objects
  for update
  to authenticated
  using (bucket_id = 'media')
  with check (bucket_id = 'media');

drop policy if exists "Authenticated can delete media bucket" on storage.objects;
create policy "Authenticated can delete media bucket"
  on storage.objects
  for delete
  to authenticated
  using (bucket_id = 'media');
```

#### 4. Setup Akun Admin di Supabase Auth
1. Buka **Authentication -> Users -> Add user -> Create new user**.
2. Masukkan **Email** dan **Password** admin, centang **Auto Confirm User**, lalu simpan.
3. Opsional: matikan pendaftaran publik di **Authentication -> Sign In / Providers** agar tidak ada pihak luar yang bisa membuat akun baru.

#### 5. Konfigurasi Environment Variables (Lokal & Vercel)
- **Pengembangan Lokal**: Salin `.env.example` menjadi `.env.local` (otomatis diabaikan oleh Git melalui `.gitignore`) lalu isi:
  ```env
  VITE_SUPABASE_URL="https://YOUR_PROJECT.supabase.co"
  VITE_SUPABASE_ANON_KEY="YOUR_SUPABASE_PUBLISHABLE_OR_ANON_KEY"
  ```
- **Deploy di Vercel**: Buka **Project Settings -> Environment Variables**, lalu tambahkan `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY` dengan tipe **Config** (variabel publik saat build, bukan Secret) agar Vite dapat menyuntikkan nilai `import.meta.env.VITE_*` ke bundle produksi. Lakukan **Redeploy** setelah menyimpan variabel.

#### 6. Mengelola Konten & Upload Gambar lewat Panel Admin
1. Buka halaman `/admin.html` lalu login dengan Email dan Password akun Supabase Auth.
2. Unggah foto profil layar kunci (dilengkapi editor crop & zoom) maupun foto galeri; berkas otomatis diunggah ke Supabase Storage bucket `media` dan menyimpan `publicUrl`-nya.
3. Ubah teks profil (`Tentang Awan` beserta terjemahan 10 bahasa), tautan sosial media, folder, proyek, dan katalog aplikasi.
4. Klik **Simpan** untuk melakukan `upsert` seluruh konfigurasi ke tabel `site_config` (`id = 'main'`) sekaligus memperbarui cache lokal sehingga perubahan langsung tersinkron di semua perangkat dan pengunjung.

### Struktur Proyek

```text
awan-hub/
|-- api/                           # Vercel Serverless Functions (ESM) untuk resolver & sinkronisasi sesi
|   |-- photobooth-pair.js         # Sinkronisasi sesi jarak jauh Mode Pasangan Photo Booth
|   |-- tiktok-fps.js              # Inspeksi FPS asli atom MP4 & metode patch via HTTP Range
|   |-- tiktok-resolve.js          # Resolver metadata & video TikTok tanpa watermark
|   `-- universal-resolve.js       # Resolver media multi-platform dengan failover provider paralel
|-- assets/                        # Pustaka vendor lokal & binary WASM (tanpa CDN eksternal)
|   `-- vendor/
|       |-- ffmpeg/                # Inti FFmpeg WASM lokal (0.12.6) & wrapper klien
|       |-- ort/                   # ONNX Runtime Web & SIMD WASM untuk alat AI lokal
|       |-- pdf/                   # Pustaka pdf-lib & pdf.js + worker lokal untuk kompresor PDF
|       |-- tiktok-method/         # Modul engine patcher TikTok 1080p60 offline
|       |-- upng/                  # Pustaka UPNG.js & pako lokal untuk PNG-8 & FlateDecode PDF
|       `-- upscale/               # Modul TensorFlow.js & enhancer GPU upscaler
|-- colab/                         # Notebook Google Colab (AWAN Cloud Studio GPU)
|   |-- interpolation.ipynb        # Interpolasi frame video 2x/4x FPS dengan Practical-RIFE v4.25
|   |-- media-upscaler.ipynb       # Upscale foto 2x/4x (4 model) + preview Before/After zoom 50%-400%
|   `-- remove-bg.ipynb            # Pemisahan latar BiRefNet + ganti warna latar instan
|-- data/                          # Konfigurasi & data bawaan fallback dalam format JSON
|   |-- folders.json               # Definisi folder desktop bawaan
|   |-- profile.json               # Bio profil bawaan, tautan sosial, galeri, & teks antarmuka
|   |-- projects.json              # Katalog proyek unggulan di Folder Proyek
|   |-- site.json                  # Metadata situs bawaan, teks multibahasa, & endpoint API
|   `-- tools.json                 # Definisi katalog folder & utilitas
|-- scripts/                       # Modul inti Vanilla JavaScript (hub, CMS, i18n, & mesin alat)
|   |-- admin.js                   # Logika CMS admin.html (Auth Supabase, Storage, editor konten)
|   |-- alight-tools-core.js       # Utilitas XML Alight Motion (AM 5MB, Beat Mark)
|   |-- app.js                     # Antarmuka desktop, layar kunci, folder, dock, Spotlight Tour, & modal alat
|   |-- cloud-mode-ui.js           # Switcher Lokal/Cloud GPU (Colab) & modal info privasi/riwayat 24 jam
|   |-- ffmpeg-engine.js           # Wrapper worker FFmpeg WASM lokal
|   |-- file-compressor-core.js    # Mesin kompresor lokal Foto (UPNG/WebP), Video (FFmpeg), & PDF
|   |-- media-tools-core.js        # Helper pengolahan media umum & preset filter
|   |-- photo-cropper-core.js      # Editor crop & zoom avatar/galeri untuk admin.html
|   |-- photobooth-core.js         # Mesin kamera, bingkai, stiker, filter, & ekspor Photo Booth
|   |-- store-admin.js             # Ekstensi eksklusif admin.html (auto-translate batch, galeri SVG, PIN SHA-256)
|   |-- store.js                   # State, i18n 11 bahasa, View Transitions API, & sinkronisasi SWR Supabase
|   |-- tiktok-tools-core.js       # Helper utilitas TikTok (analyzer & downloader)
|   |-- tools-i18n.js              # Penerjemah real-time 11 bahasa untuk seluruh halaman tools/*.html
|   |-- tools-tiktok.js            # Integrasi fitur TikTok tambahan
|   `-- video-export-core.js       # Encoder & muxer ekspor video MP4/WebM CFR di browser
|-- src/                           # Modul TypeScript yang di-bundle Vite
|   |-- supabase-bridge.ts         # Klien penuh Supabase (Auth, site_config, Storage media) khusus admin.html
|   |-- supabase-public.ts         # Bridge baca-publik PostgREST ringan khusus index.html
|   |-- index.css                  # Entry stylesheet Tailwind CSS v4
|   |-- App.tsx                    # Sisa berkas template awal (tidak dimuat oleh entry HTML utama)
|   `-- main.tsx                   # Sisa berkas template awal (tidak dimuat oleh entry HTML utama)
|-- styles/
|   |-- admin.css                  # Stylesheet khusus Panel Admin (dimuat eksklusif oleh admin.html)
|   `-- main.css                   # Stylesheet utama (Material 3, Neo-Brutalism, lock screen, FLIP folder, & tour)
|-- tools/                         # 17 halaman utilitas kreatif & editing mandiri
|   |-- am-5mb.html                # Pengganti aset media XML Alight Motion (siap impor 5 MB)
|   |-- awan-method-studio.html    # Patcher video TikTok 1080p60 offline (OBX, LFE, Nova)
|   |-- beat-mark.html             # Konverter beat marker After Effects ke XML Alight Motion
|   |-- file-compressor.html       # Kompresor lokal Foto, Video, & PDF Smart Hybrid
|   |-- interpolation.html         # Interpolasi FPS video (mode Lokal & Cloud GPU)
|   |-- media-upscaler.html        # Upscaler foto & video 4x (mode Lokal & Cloud GPU)
|   |-- mp4-to-mp3.html            # Ekstraktor audio MP3/M4A/WAV dari berkas video
|   |-- pdf-converter.html         # Konverter dua arah Gambar/Dokumen <-> PDF
|   |-- photo-booth.html           # Studio Photo Booth interaktif (Klasik, Vintage, Pasangan)
|   |-- pre-gen.html               # Generator AM Premium (Segera Hadir)
|   |-- remove-bg.html             # Hapus latar foto & video (Lokal, Kuas Manual, & Cloud GPU)
|   |-- sequence-to-vid.html       # Penggabung urutan gambar ZIP menjadi video MP4
|   |-- slowtime.html              # Pembuat video slow-motion halus (0.25x, 0.5x, 0.75x)
|   |-- tiktok-analyzer.html       # Inspektor engagement, bitrate, & FPS asli atom MP4 TikTok
|   |-- tiktok-downloader.html     # Pengunduh video TikTok HD tanpa watermark & MP3
|   |-- universal-downloader.html  # Pengunduh media multi-platform All-in-One
|   `-- video-compressor.html      # Kompresor video CRF bergaya HandBrake (FFmpeg WASM lokal)
|-- .env.example                   # Template variabel lingkungan (Supabase, APP_URL, GEMINI_API_KEY)
|-- .gitignore                     # Aturan pengabaian Git (.env*, node_modules, dist, .vercel)
|-- .npmrc                         # Konfigurasi install paket agar bersih saat build di Vercel
|-- admin.html                     # Panel CMS Admin dengan login Supabase Auth (noindex, nofollow)
|-- AGENTS.md                      # Panduan arsitektur, performa, & kode bagi AI coding agent
|-- apple-touch-icon.png           # Ikon Apple Touch 180x180
|-- favicon.ico                    # Favicon multi-ukuran (32x32 + 48x48)
|-- favicon.svg                    # Ikon vektor situs AWAN Hub
|-- favicon-96x96.png              # Favicon PNG 96x96 (standar Google Search)
|-- favicon-192x192.png            # Favicon PNG 192x192 resolusi tinggi
|-- googlefefed728b30e036c.html    # Berkas verifikasi Google Search Console
|-- index.html                     # Halaman utama antarmuka desktop & layar kunci AWAN Hub
|-- LICENSE                        # Teks resmi lisensi CC BY 4.0 International
|-- package.json                   # Metadata proyek (v2.1.6), skrip, overrides, & daftar dependensi
|-- package-lock.json              # Lockfile dependensi npm
|-- README.md                      # Dokumentasi dwibahasa proyek (English & Bahasa Indonesia)
|-- robots.txt                     # Aturan crawler pencarian & tautan sitemap.xml
|-- sitemap.xml                    # Peta URL publik beranda dan seluruh alat aktif
|-- tsconfig.json                  # Konfigurasi kompiler TypeScript
|-- vercel.json                    # Header COOP/COEP Vercel, batas API, & aturan cache vendor
`-- vite.config.ts                 # Konfigurasi bundler Vite 8, minifier esbuild scripts/, & middleware /api/*
```

### Menjalankan Secara Lokal & Deploy ke Vercel

1. **Instal dependensi** (memerlukan Node.js 20+):
   ```bash
   npm install
   ```
2. **Konfigurasi environment**: Salin `.env.example` menjadi `.env.local` lalu isi `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY`.
3. **Jalankan server pengembangan**:
   ```bash
   npm run dev
   ```
   Vite berjalan di `http://localhost:3000` dengan seluruh endpoint `/api/*` aktif otomatis melalui middleware lokal di `vite.config.ts`.
4. **Lint & build produksi**:
   ```bash
   npm run lint
   npm run build
   ```
5. **Deploy ke Vercel**: Impor repositori GitHub di dashboard Vercel (Build Command: `npm run build`, Output Directory: `dist`), tambahkan `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY` bertipe **Config**, lalu klik **Deploy**.

### Aturan Penggunaan & Lisensi (CC BY 4.0)

Proyek **AWAN Hub** dilisensikan di bawah **Creative Commons Attribution 4.0 International (CC BY 4.0)**, Hak Cipta (c) 2026 **Awan / AWAN Hub**. Kode proyek ini **100% gratis**, bebas dipakai, dibagikan, di-remix, dan dimodifikasi oleh siapa saja. Detail lengkap lisensi tersedia di berkas [LICENSE](./LICENSE).

#### Kebebasan Penggunaan
- **Bebas Dipakai & Dibagikan**: Gunakan seluruh fitur, kode, dan alat di AWAN Hub secara gratis serta bagikan ulang dalam media atau format apa pun, baik untuk kebutuhan pribadi, edukasi, kreatif, **tapi tidak untuk komersial**.
- **Bebas Di-remix & Dimodifikasi**: Ubah, sesuaikan, kembangkan, dan bangun versi turunan dari kode sumber maupun tampilannya untuk proyekmu sendiri.

#### Syarat Wajib
- **Atribusi (Credit / IB)**: Wajib mencantumkan credit atau IB ke **Awan / AWAN Hub**, menyertakan tautan ke [lisensi CC BY 4.0](./LICENSE), dan memberi keterangan apabila dilakukan perubahan. Jangan mengklaim karya asli sepenuhnya sebagai buatan sendiri atau menyiratkan dukungan resmi tanpa izin.
