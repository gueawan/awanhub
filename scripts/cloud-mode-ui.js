/* ============================================================
   cloud-mode-ui.js - Switcher mode Lokal / Cloud (Google Colab)
   dan modal informasi privasi & riwayat untuk alat GPU AWAN Hub
   (Media Upscaler, Interpolation, Remove BG).
   Mematuhi standar AWAN Hub: tanpa backdrop-filter: blur(),
   transisi GPU ringan, kontras WCAG AA, dan dukungan penuh
   tema Material 3 & Neo-Brutalism (Light & Dark).
   ============================================================ */
(function (root) {
  "use strict";

  var STORAGE_KEY = "awanhub_hide_cloud_info";
  var STYLE_ID = "awan-cloud-mode-styles";

  function readHidePref() {
    try {
      return localStorage.getItem(STORAGE_KEY) === "1";
    } catch (_) {
      return false;
    }
  }

  function writeHidePref(hide) {
    try {
      if (hide) {
        localStorage.setItem(STORAGE_KEY, "1");
      } else {
        localStorage.removeItem(STORAGE_KEY);
      }
    } catch (_) {}
  }

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    var style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = [
      ".awan-cloud-mount { display: grid; grid-template-columns: minmax(0, 1fr); gap: 10px; min-width: 0; width: 100%; }",
      ".awan-local-workspace { display: grid; grid-template-columns: minmax(0, 1fr); gap: inherit; min-width: 0; width: 100%; }",

      /* Segmented Switcher */
      ".awan-mode-switcher {",
      "  display: grid;",
      "  grid-template-columns: repeat(2, minmax(0, 1fr));",
      "  gap: 6px;",
      "  padding: 5px;",
      "  border-radius: var(--r-md, 18px);",
      "  background: var(--surface, #1C1A21);",
      "  border: 1.5px solid color-mix(in srgb, var(--border, #484252) 72%, transparent);",
      "  min-width: 0;",
      "}",
      "[data-theme=\"brutalist\"] .awan-mode-switcher {",
      "  border: 2.5px solid var(--border);",
      "  border-radius: var(--r-sm, 8px);",
      "  box-shadow: 3px 3px 0 var(--border);",
      "}",
      ".awan-mode-tab {",
      "  min-height: 44px;",
      "  padding: 8px 12px;",
      "  border: 0;",
      "  border-radius: calc(var(--r-md, 18px) - 5px);",
      "  background: transparent;",
      "  color: var(--text, #F2EDF5);",
      "  font-family: inherit;",
      "  font-size: 14px;",
      "  font-weight: 800;",
      "  cursor: pointer;",
      "  display: inline-flex;",
      "  align-items: center;",
      "  justify-content: center;",
      "  flex-wrap: wrap;",
      "  gap: 6px 8px;",
      "  min-width: 0;",
      "  text-align: center;",
      "  transition: transform 220ms cubic-bezier(0.22, 1, 0.36, 1), opacity 180ms ease;",
      "}",
      "[data-theme=\"brutalist\"] .awan-mode-tab { border-radius: 5px; }",
      ".awan-mode-tab:hover:not([aria-selected=\"true\"]) {",
      "  background: var(--surface-2, #25222C);",
      "}",
      ".awan-mode-tab:active { transform: scale(0.985); }",
      ".awan-mode-tab[aria-selected=\"true\"] {",
      "  background: var(--primary);",
      "  color: var(--on-primary);",
      "}",
      ".awan-mode-tab:focus-visible {",
      "  outline: 2.5px solid var(--primary);",
      "  outline-offset: 2px;",
      "}",
      ".awan-mode-rec {",
      "  display: inline-flex;",
      "  align-items: center;",
      "  padding: 2px 8px;",
      "  border-radius: var(--r-pill, 999px);",
      "  font-size: 11px;",
      "  font-weight: 800;",
      "  line-height: 1.35;",
      "  letter-spacing: 0.01em;",
      "  background: var(--primary-container);",
      "  color: var(--on-primary-container);",
      "  white-space: nowrap;",
      "}",
      ".awan-mode-tab[aria-selected=\"true\"] .awan-mode-rec {",
      "  background: var(--on-primary);",
      "  color: var(--primary);",
      "}",
      "[data-theme=\"brutalist\"] .awan-mode-rec {",
      "  border-radius: 4px;",
      "  border: 1.5px solid currentColor;",
      "}",

      /* Cloud Card (Padat agar CTA langsung terlihat tanpa scroll di modal laptop & HP) */
      ".awan-cloud-card {",
      "  background: var(--surface, #1C1A21);",
      "  border: 1.5px solid color-mix(in srgb, var(--border, #484252) 65%, transparent);",
      "  border-radius: var(--r-lg, 22px);",
      "  padding: clamp(13px, 2vw, 18px);",
      "  display: grid;",
      "  grid-template-columns: minmax(0, 1fr);",
      "  gap: 11px;",
      "  min-width: 0;",
      "}",
      "[data-theme=\"brutalist\"] .awan-cloud-card {",
      "  border: 2.5px solid var(--border);",
      "  box-shadow: 4px 4px 0 var(--border);",
      "}",
      ".awan-cloud-head {",
      "  display: flex;",
      "  align-items: flex-start;",
      "  gap: 11px;",
      "  min-width: 0;",
      "}",
      ".awan-cloud-icon {",
      "  width: 40px;",
      "  height: 40px;",
      "  border-radius: 12px;",
      "  background: var(--primary-container);",
      "  color: var(--on-primary-container);",
      "  display: grid;",
      "  place-items: center;",
      "  flex: none;",
      "}",
      "[data-theme=\"brutalist\"] .awan-cloud-icon {",
      "  border: 2px solid var(--border);",
      "  border-radius: 8px;",
      "}",
      ".awan-cloud-icon svg { width: 20px; height: 20px; }",
      ".awan-cloud-head-copy { display: grid; gap: 3px; min-width: 0; flex: 1; }",
      ".awan-cloud-title {",
      "  margin: 0;",
      "  font-family: var(--font-display, inherit);",
      "  font-size: clamp(16px, 2.2vw, 18.5px);",
      "  font-weight: 800;",
      "  line-height: 1.25;",
      "  letter-spacing: -0.015em;",
      "  color: var(--text);",
      "}",
      ".awan-cloud-desc {",
      "  margin: 0;",
      "  font-size: 13px;",
      "  line-height: 1.45;",
      "  color: var(--text-2);",
      "}",
      ".awan-cloud-points {",
      "  list-style: none;",
      "  margin: 0;",
      "  padding: 9px 12px;",
      "  border-radius: var(--r-md, 14px);",
      "  background: var(--surface-2, #25222C);",
      "  border: 1px solid color-mix(in srgb, var(--border, #484252) 50%, transparent);",
      "  display: grid;",
      "  gap: 6px;",
      "}",
      "[data-theme=\"brutalist\"] .awan-cloud-points {",
      "  border: 2px solid var(--border);",
      "  border-radius: var(--r-sm, 8px);",
      "}",
      ".awan-cloud-points li {",
      "  display: flex;",
      "  align-items: flex-start;",
      "  gap: 8px;",
      "  font-size: 12.5px;",
      "  line-height: 1.38;",
      "  color: var(--text);",
      "}",
      ".awan-cloud-points li svg {",
      "  width: 16px;",
      "  height: 16px;",
      "  flex: none;",
      "  margin-top: 1px;",
      "  color: var(--primary);",
      "}",
      ".awan-cloud-actions {",
      "  display: flex;",
      "  align-items: center;",
      "  justify-content: space-between;",
      "  flex-wrap: wrap;",
      "  gap: 8px 12px;",
      "  min-width: 0;",
      "}",
      ".awan-cloud-cta {",
      "  display: inline-flex;",
      "  align-items: center;",
      "  justify-content: center;",
      "  gap: 8px;",
      "  min-height: 44px;",
      "  padding: 9px 20px;",
      "  border-radius: var(--r-pill, 999px);",
      "  background: var(--primary);",
      "  color: var(--on-primary);",
      "  border: 1.5px solid transparent;",
      "  font-family: inherit;",
      "  font-size: 14px;",
      "  font-weight: 800;",
      "  text-decoration: none;",
      "  cursor: pointer;",
      "  transition: transform 240ms cubic-bezier(0.22, 1, 0.36, 1), opacity 180ms ease;",
      "}",
      ".awan-cloud-cta:hover { transform: translateY(-1px); opacity: 0.94; }",
      ".awan-cloud-cta:active { transform: scale(0.98); }",
      ".awan-cloud-cta:focus-visible { outline: 2.5px solid var(--primary); outline-offset: 3px; }",
      "[data-theme=\"brutalist\"] .awan-cloud-cta {",
      "  border-radius: var(--r-sm, 8px);",
      "  border: 2px solid var(--border);",
      "  box-shadow: 3px 3px 0 var(--border);",
      "}",
      ".awan-cloud-cta svg { width: 16px; height: 16px; flex: none; }",
      ".awan-cloud-info-link {",
      "  display: inline-flex;",
      "  align-items: center;",
      "  gap: 6px;",
      "  min-height: 44px;",
      "  padding: 8px 10px;",
      "  border: 0;",
      "  border-radius: var(--r-sm, 10px);",
      "  background: transparent;",
      "  color: var(--primary);",
      "  font-family: inherit;",
      "  font-size: 13px;",
      "  font-weight: 700;",
      "  text-decoration: underline;",
      "  text-underline-offset: 3px;",
      "  cursor: pointer;",
      "  transition: opacity 180ms ease, transform 220ms cubic-bezier(0.22, 1, 0.36, 1);",
      "}",
      ".awan-cloud-info-link:hover { opacity: 0.85; }",
      ".awan-cloud-info-link:focus-visible { outline: 2.5px solid var(--primary); outline-offset: 2px; }",

      /* Kunci scroll halaman belakang saat popup info Cloud aktif */
      "html.awan-cloud-modal-open, body.awan-cloud-modal-open {",
      "  overflow: hidden !important;",
      "}",

      /* Modal Informasi Mode Cloud (Solid Surface, Zero blur) */
      ".awan-cloud-modal-backdrop {",
      "  position: fixed;",
      "  inset: 0;",
      "  z-index: 9500;",
      "  background: rgba(0, 0, 0, 0.72);",
      "  display: grid;",
      "  place-items: center;",
      "  padding: 16px;",
      "  overflow: hidden;",
      "}",
      ".awan-cloud-modal {",
      "  width: min(490px, 100%);",
      "  max-height: calc(100dvh - 32px);",
      "  overflow-y: auto;",
      "  overscroll-behavior: contain;",
      "  background: var(--surface, #1C1A21);",
      "  color: var(--text, #F2EDF5);",
      "  border: 1.5px solid var(--border, #484252);",
      "  border-radius: var(--r-lg, 24px);",
      "  padding: clamp(18px, 3vw, 24px);",
      "  box-shadow: 0 20px 50px rgba(0, 0, 0, 0.45);",
      "  display: grid;",
      "  gap: 16px;",
      "  min-width: 0;",
      "  animation: awanCloudPop 220ms cubic-bezier(0.22, 1, 0.36, 1);",
      "}",
      "[data-theme=\"brutalist\"] .awan-cloud-modal {",
      "  border: 2.5px solid var(--border);",
      "  border-radius: var(--r-md, 10px);",
      "  box-shadow: 6px 6px 0 var(--border);",
      "}",
      "@keyframes awanCloudPop {",
      "  from { opacity: 0; transform: scale(0.96) translateY(8px); }",
      "  to { opacity: 1; transform: scale(1) translateY(0); }",
      "}",
      ".awan-cloud-modal-head {",
      "  display: flex;",
      "  align-items: center;",
      "  justify-content: space-between;",
      "  gap: 12px;",
      "}",
      ".awan-cloud-modal-title {",
      "  margin: 0;",
      "  font-family: var(--font-display, inherit);",
      "  font-size: 18px;",
      "  font-weight: 800;",
      "  line-height: 1.3;",
      "  color: var(--text);",
      "}",
      ".awan-cloud-modal-close {",
      "  width: 44px;",
      "  height: 44px;",
      "  min-width: 44px;",
      "  min-height: 44px;",
      "  border-radius: var(--r-pill, 999px);",
      "  border: 1.5px solid color-mix(in srgb, var(--border, #484252) 70%, transparent);",
      "  background: var(--surface-2, #25222C);",
      "  color: var(--text);",
      "  display: grid;",
      "  place-items: center;",
      "  cursor: pointer;",
      "  flex: none;",
      "  transition: transform 240ms cubic-bezier(0.2, 0, 0, 1), opacity 180ms ease;",
      "  -webkit-tap-highlight-color: transparent;",
      "}",
      ".awan-cloud-modal-close svg { transition: transform 240ms cubic-bezier(0.2, 0, 0, 1); }",
      "[data-theme=\"brutalist\"] .awan-cloud-modal-close { border: 2px solid var(--border); border-radius: 8px; }",
      "@media (hover: hover) and (pointer: fine) {",
      "  .awan-cloud-modal-close:hover { transform: scale(1.06); }",
      "  .awan-cloud-modal-close:hover svg { transform: rotate(90deg); }",
      "}",
      ".awan-cloud-modal-close:active { transform: scale(0.94); }",
      ".awan-cloud-modal-close:active svg { transform: rotate(90deg) scale(0.92); }",
      ".awan-cloud-modal-close:focus-visible { outline: 2.5px solid var(--primary); outline-offset: 2px; }",
      ".awan-cloud-modal-list {",
      "  list-style: none;",
      "  margin: 0;",
      "  padding: 0;",
      "  display: grid;",
      "  gap: 10px;",
      "}",
      ".awan-cloud-modal-list li {",
      "  display: flex;",
      "  align-items: flex-start;",
      "  gap: 10px;",
      "  padding: 11px 13px;",
      "  border-radius: var(--r-sm, 12px);",
      "  background: var(--surface-2, #25222C);",
      "  font-size: 13.5px;",
      "  line-height: 1.5;",
      "  color: var(--text);",
      "}",
      "[data-theme=\"brutalist\"] .awan-cloud-modal-list li { border: 1.5px solid var(--border); }",
      ".awan-cloud-modal-list li svg {",
      "  width: 18px;",
      "  height: 18px;",
      "  flex: none;",
      "  margin-top: 2px;",
      "  color: var(--primary);",
      "}",
      ".awan-cloud-modal-foot {",
      "  display: flex;",
      "  align-items: center;",
      "  justify-content: space-between;",
      "  flex-wrap: wrap;",
      "  gap: 12px;",
      "  padding-top: 4px;",
      "}",
      ".awan-cloud-check-label {",
      "  display: inline-flex;",
      "  align-items: center;",
      "  gap: 10px;",
      "  min-height: 44px;",
      "  font-size: 13px;",
      "  font-weight: 600;",
      "  color: var(--text);",
      "  cursor: pointer;",
      "  user-select: none;",
      "}",
      ".awan-cloud-check-label input[type=\"checkbox\"] {",
      "  width: 19px;",
      "  height: 19px;",
      "  margin: 0;",
      "  flex: none;",
      "  accent-color: var(--primary);",
      "  cursor: pointer;",
      "}",
      ".awan-cloud-ok-btn {",
      "  min-height: 44px;",
      "  min-width: 96px;",
      "  padding: 10px 22px;",
      "  border-radius: var(--r-pill, 999px);",
      "  border: 1.5px solid transparent;",
      "  background: var(--primary);",
      "  color: var(--on-primary);",
      "  font-family: inherit;",
      "  font-size: 14px;",
      "  font-weight: 800;",
      "  cursor: pointer;",
      "  transition: transform 220ms cubic-bezier(0.22, 1, 0.36, 1), opacity 180ms ease;",
      "}",
      "[data-theme=\"brutalist\"] .awan-cloud-ok-btn {",
      "  border-radius: var(--r-sm, 8px);",
      "  border: 2px solid var(--border);",
      "  box-shadow: 3px 3px 0 var(--border);",
      "}",
      ".awan-cloud-ok-btn:hover { transform: translateY(-1px); opacity: 0.94; }",
      ".awan-cloud-ok-btn:active { transform: scale(0.98); }",
      ".awan-cloud-ok-btn:focus-visible { outline: 2.5px solid var(--primary); outline-offset: 2px; }",

      "@media (max-width: 520px) {",
      "  .awan-cloud-actions { flex-direction: column; align-items: stretch; }",
      "  .awan-cloud-cta { width: 100%; }",
      "  .awan-cloud-info-link { justify-content: center; }",
      "  .awan-cloud-modal-foot { flex-direction: column; align-items: stretch; }",
      "  .awan-cloud-ok-btn { width: 100%; }",
      "}",
      "@media (max-width: 340px) {",
      "  .awan-mode-switcher { grid-template-columns: 1fr; }",
      "}",
      "@media (prefers-reduced-motion: reduce) {",
      "  .awan-cloud-modal { animation: none !important; }",
      "  .awan-mode-tab, .awan-cloud-cta, .awan-cloud-ok-btn, .awan-cloud-modal-close, .awan-cloud-modal-close svg { transition: none !important; }",
      "  .awan-cloud-modal-close:hover svg, .awan-cloud-modal-close:active svg { transform: none !important; }",
      "}"
    ].join("\n");
    document.head.appendChild(style);
  }

  function createSvg(paths) {
    var ns = "http://www.w3.org/2000/svg";
    var svg = document.createElementNS(ns, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "2");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");
    svg.innerHTML = paths;
    return svg;
  }

  function init(opts) {
    if (!opts || !opts.mountEl || !opts.localWorkspaceEl || !opts.colabUrl) return null;
    injectStyles();

    var mountEl = opts.mountEl;
    var localWorkspaceEl = opts.localWorkspaceEl;
    var activeMode = "local";
    var lastTriggerEl = null;

    mountEl.classList.add("awan-cloud-mount");
    localWorkspaceEl.classList.add("awan-local-workspace");

    /* 1. Segmented Switcher: Lokal vs Cloud (Rekomendasi) */
    var switcher = document.createElement("div");
    switcher.className = "awan-mode-switcher";
    switcher.setAttribute("role", "tablist");
    switcher.setAttribute("aria-label", "Pilih mode pemrosesan");

    var btnLocal = document.createElement("button");
    btnLocal.type = "button";
    btnLocal.className = "awan-mode-tab";
    btnLocal.id = "awan-tab-local";
    btnLocal.setAttribute("role", "tab");
    btnLocal.setAttribute("aria-selected", "true");
    btnLocal.setAttribute("aria-controls", localWorkspaceEl.id || "local-workspace");
    btnLocal.textContent = "Lokal";

    var btnCloud = document.createElement("button");
    btnCloud.type = "button";
    btnCloud.className = "awan-mode-tab";
    btnCloud.id = "awan-tab-cloud";
    btnCloud.setAttribute("role", "tab");
    btnCloud.setAttribute("aria-selected", "false");
    btnCloud.setAttribute("aria-controls", "awan-cloud-panel");

    var cloudText = document.createElement("span");
    cloudText.textContent = "Cloud";
    var recTag = document.createElement("span");
    recTag.className = "awan-mode-rec";
    recTag.textContent = "Rekomendasi";
    btnCloud.appendChild(cloudText);
    btnCloud.appendChild(recTag);

    switcher.appendChild(btnLocal);
    switcher.appendChild(btnCloud);

    /* 2. Kartu Mode Cloud */
    var cloudCard = document.createElement("section");
    cloudCard.className = "awan-cloud-card";
    cloudCard.id = "awan-cloud-panel";
    cloudCard.setAttribute("role", "tabpanel");
    cloudCard.setAttribute("aria-labelledby", "awan-tab-cloud");
    cloudCard.hidden = true;

    var head = document.createElement("div");
    head.className = "awan-cloud-head";

    var iconWrap = document.createElement("span");
    iconWrap.className = "awan-cloud-icon";
    iconWrap.appendChild(createSvg('<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/>'));

    var headCopy = document.createElement("div");
    headCopy.className = "awan-cloud-head-copy";
    var titleEl = document.createElement("h2");
    titleEl.className = "awan-cloud-title";
    titleEl.textContent = opts.title || "Proses Lebih Cepat di Cloud GPU";
    var descEl = document.createElement("p");
    descEl.className = "awan-cloud-desc";
    descEl.textContent = opts.description || "Jalankan proses di GPU Google Colab agar lebih cepat dan tidak membebani perangkatmu.";
    headCopy.appendChild(titleEl);
    headCopy.appendChild(descEl);
    head.appendChild(iconWrap);
    head.appendChild(headCopy);

    var pointsList = document.createElement("ul");
    pointsList.className = "awan-cloud-points";
    var highlights = Array.isArray(opts.highlights) && opts.highlights.length ? opts.highlights : [
      "Menggunakan GPU Google Colab agar proses jauh lebih cepat dan detail",
      "Berjalan di akun Google milikmu sendiri tanpa mengirim berkas ke server AWAN Hub",
      "Mendukung simpan riwayat otomatis 24 jam ke Google Drive"
    ];
    for (var i = 0; i < highlights.length; i++) {
      var li = document.createElement("li");
      li.appendChild(createSvg('<polyline points="20 6 9 17 4 12"/>'));
      var span = document.createElement("span");
      span.textContent = highlights[i];
      li.appendChild(span);
      pointsList.appendChild(li);
    }

    var actionsRow = document.createElement("div");
    actionsRow.className = "awan-cloud-actions";

    var ctaLink = document.createElement("a");
    ctaLink.className = "awan-cloud-cta";
    ctaLink.id = "awan-cloud-open-btn";
    ctaLink.href = opts.colabUrl;
    ctaLink.target = "_blank";
    ctaLink.rel = "noopener noreferrer";
    var ctaText = document.createElement("span");
    ctaText.textContent = "Arahkan ke Cloud";
    ctaLink.appendChild(ctaText);
    ctaLink.appendChild(createSvg('<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>'));

    var infoBtn = document.createElement("button");
    infoBtn.type = "button";
    infoBtn.className = "awan-cloud-info-link";
    infoBtn.id = "awan-cloud-info-btn";
    infoBtn.textContent = "Lihat info privasi & riwayat";

    actionsRow.appendChild(ctaLink);
    actionsRow.appendChild(infoBtn);

    cloudCard.appendChild(head);
    cloudCard.appendChild(pointsList);
    cloudCard.appendChild(actionsRow);

    mountEl.innerHTML = "";
    mountEl.appendChild(switcher);
    mountEl.appendChild(cloudCard);

    /* 3. Modal Informasi Mode Cloud */
    var modalBackdrop = document.createElement("div");
    modalBackdrop.className = "awan-cloud-modal-backdrop";
    modalBackdrop.id = "awan-cloud-modal";
    modalBackdrop.hidden = true;

    var modalDialog = document.createElement("div");
    modalDialog.className = "awan-cloud-modal";
    modalDialog.setAttribute("role", "dialog");
    modalDialog.setAttribute("aria-modal", "true");
    modalDialog.setAttribute("aria-labelledby", "awan-cloud-modal-title");

    var modalHead = document.createElement("div");
    modalHead.className = "awan-cloud-modal-head";

    var modalTitle = document.createElement("h3");
    modalTitle.className = "awan-cloud-modal-title";
    modalTitle.id = "awan-cloud-modal-title";
    modalTitle.textContent = "Info Mode Cloud (Google Colab)";

    var modalCloseBtn = document.createElement("button");
    modalCloseBtn.type = "button";
    modalCloseBtn.className = "awan-cloud-modal-close";
    modalCloseBtn.setAttribute("aria-label", "Tutup informasi mode Cloud");
    modalCloseBtn.appendChild(createSvg('<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>'));

    modalHead.appendChild(modalTitle);
    modalHead.appendChild(modalCloseBtn);

    var modalList = document.createElement("ul");
    modalList.className = "awan-cloud-modal-list";

    var infoItems = [
      {
        icon: '<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/>',
        text: "Media akan diproses di server Google Colab, bukan di perangkat kamu."
      },
      {
        icon: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
        text: "Tetap privat karena notebook berjalan di akun Google milik kamu sendiri (tidak ada file yang dikirim ke server AWAN Hub)."
      },
      {
        icon: '<circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 15"/>',
        text: 'Tersedia fitur riwayat otomatis 24 jam agar hasil aman kalau sesi terputus. Pastikan mencentang opsi "simpan riwayat Drive" sebelum menekan tombol Play di Colab.'
      }
    ];

    for (var j = 0; j < infoItems.length; j++) {
      var mli = document.createElement("li");
      mli.appendChild(createSvg(infoItems[j].icon));
      var mspan = document.createElement("span");
      mspan.textContent = infoItems[j].text;
      mli.appendChild(mspan);
      modalList.appendChild(mli);
    }

    var modalFoot = document.createElement("div");
    modalFoot.className = "awan-cloud-modal-foot";

    var checkLabel = document.createElement("label");
    checkLabel.className = "awan-cloud-check-label";
    checkLabel.setAttribute("for", "awan-cloud-dont-show");

    var checkInput = document.createElement("input");
    checkInput.type = "checkbox";
    checkInput.id = "awan-cloud-dont-show";
    checkInput.checked = readHidePref();

    var checkText = document.createElement("span");
    checkText.textContent = "Jangan tampilkan informasi ini lagi";
    checkLabel.appendChild(checkInput);
    checkLabel.appendChild(checkText);

    var okBtn = document.createElement("button");
    okBtn.type = "button";
    okBtn.className = "awan-cloud-ok-btn";
    okBtn.id = "awan-cloud-modal-ok";
    okBtn.textContent = "Oke";

    modalFoot.appendChild(checkLabel);
    modalFoot.appendChild(okBtn);

    modalDialog.appendChild(modalHead);
    modalDialog.appendChild(modalList);
    modalDialog.appendChild(modalFoot);
    modalBackdrop.appendChild(modalDialog);
    document.body.appendChild(modalBackdrop);

    function syncI18nNow() {
      if (root.AwanToolsI18n && typeof root.AwanToolsI18n.applyToDocument === "function") {
        try { root.AwanToolsI18n.applyToDocument(); } catch (_) {}
      }
    }

    function notifyParentModalState(isOpen) {
      try {
        if (window.parent && window.parent !== window) {
          window.parent.postMessage({ type: "awan-inner-modal-state", open: Boolean(isOpen) }, "*");
        }
      } catch (_) {}
    }

    function lockPageScroll(locked) {
      if (document.documentElement) {
        document.documentElement.classList.toggle("awan-cloud-modal-open", Boolean(locked));
      }
      if (document.body) {
        document.body.classList.toggle("awan-cloud-modal-open", Boolean(locked));
      }
    }

    function openInfoModal(triggerEl) {
      lastTriggerEl = triggerEl || document.activeElement;
      checkInput.checked = readHidePref();
      modalBackdrop.hidden = false;
      lockPageScroll(true);
      notifyParentModalState(true);
      syncI18nNow();
      setTimeout(function () {
        try { okBtn.focus(); } catch (_) {}
      }, 10);
    }

    function closeInfoModal(savePref) {
      if (savePref) {
        writeHidePref(Boolean(checkInput.checked));
      }
      modalBackdrop.hidden = true;
      lockPageScroll(false);
      notifyParentModalState(false);
      var targetFocus = (activeMode === "cloud" && lastTriggerEl === btnCloud) ? ctaLink : lastTriggerEl;
      if (targetFocus && typeof targetFocus.focus === "function") {
        try { targetFocus.focus(); } catch (_) {}
      }
    }

    function setMode(mode, triggeredByClick) {
      var isCloud = mode === "cloud";
      activeMode = isCloud ? "cloud" : "local";

      btnLocal.setAttribute("aria-selected", isCloud ? "false" : "true");
      btnCloud.setAttribute("aria-selected", isCloud ? "true" : "false");

      localWorkspaceEl.hidden = isCloud;
      cloudCard.hidden = !isCloud;

      if (typeof opts.onModeChange === "function") {
        try { opts.onModeChange(activeMode); } catch (_) {}
      }
      syncI18nNow();

      if (isCloud && triggeredByClick && !readHidePref()) {
        openInfoModal(btnCloud);
      }
    }

    btnLocal.addEventListener("click", function () {
      setMode("local", true);
    });

    btnCloud.addEventListener("click", function () {
      setMode("cloud", true);
    });

    switcher.addEventListener("keydown", function (ev) {
      if (ev.key === "ArrowRight" || ev.key === "ArrowLeft") {
        ev.preventDefault();
        if (document.activeElement === btnLocal) {
          btnCloud.focus();
          setMode("cloud", true);
        } else {
          btnLocal.focus();
          setMode("local", true);
        }
      }
    });

    infoBtn.addEventListener("click", function () {
      openInfoModal(infoBtn);
    });

    okBtn.addEventListener("click", function () {
      closeInfoModal(true);
    });

    modalCloseBtn.addEventListener("click", function () {
      closeInfoModal(false);
    });

    modalBackdrop.addEventListener("click", function (ev) {
      if (ev.target === modalBackdrop) {
        closeInfoModal(false);
      }
    });

    window.addEventListener("message", function (ev) {
      if (ev && ev.data && ev.data.type === "awan-close-inner-modal" && !modalBackdrop.hidden) {
        closeInfoModal(false);
      }
    });

    window.addEventListener("keydown", function (ev) {
      if (modalBackdrop.hidden) return;
      if (ev.key === "Escape") {
        ev.preventDefault();
        ev.stopPropagation();
        ev.stopImmediatePropagation();
        closeInfoModal(false);
        return;
      }
      if (ev.key === "Tab") {
        var focusables = [modalCloseBtn, checkInput, okBtn];
        var first = focusables[0];
        var last = focusables[focusables.length - 1];
        if (ev.shiftKey && document.activeElement === first) {
          ev.preventDefault();
          last.focus();
        } else if (!ev.shiftKey && document.activeElement === last) {
          ev.preventDefault();
          first.focus();
        }
      }
    }, true);

    setMode("local", false);

    return {
      setMode: setMode,
      getMode: function () { return activeMode; },
      openInfoModal: openInfoModal,
      closeInfoModal: closeInfoModal
    };
  }

  root.AwanCloudMode = {
    STORAGE_KEY: STORAGE_KEY,
    init: init
  };
})(window);
