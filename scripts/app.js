/* ============================================================
   app.js - logika hub (index.html):
   layar kunci ala Windows 11, desktop ala ChromeOS (jam, kartu
   sapaan Halo mengetik otomatis, 4+ bingkai foto Material 3
   geser otomatis & swipe + sosial media, 4 folder, sering dibuka),
   popup pengalihan web eksternal (blur tipis), jendela iframe
   lokal/Awan Method, launcher vertikal, pengaturan publik, dan
   pintu akses Admin tersembunyi (PIN SHA-256).
   Script klasik (bukan module) supaya jalan lewat file:// juga.
   ============================================================ */
(function () {
  var S = window.AwanStore;

  /* ---------- Elemen ---------- */

  var cover = document.getElementById("cover");
  var lockShell = document.getElementById("lock-shell");
  var coverOpen = document.getElementById("cover-open");
  var lockWeather = document.getElementById("lock-weather");
  var lockWeatherIcon = document.getElementById("lock-weather-icon");
  var lockWeatherText = document.getElementById("lock-weather-text");
  var weatherGpsBtn = document.getElementById("weather-gps-btn");
  var weatherGpsLabel = document.getElementById("weather-gps-label");
  var lockAvatar = document.getElementById("lock-avatar");
  var lockWordmarkTitle = document.getElementById("cover-wordmark-title");
  var lockWordmarkSr = document.getElementById("lock-wordmark-sr");
  var lockAvatarImg = document.getElementById("lock-avatar-img");
  var lockAvatarFallback = document.getElementById("lock-avatar-fallback");
  var lockAvatarMonogram = document.getElementById("lock-avatar-monogram");
  var lockHintEl = document.getElementById("lock-hint");
  var lockLangSelect = document.getElementById("lock-lang-select");
  var lockSchemeToggle = document.getElementById("lock-scheme-toggle");
  var desktop = document.getElementById("desktop");
  var desktopSiteH1 = document.getElementById("desktop-site-h1");
  var shelf = document.querySelector(".shelf");
  var shelfAdminBtn = document.getElementById("shelf-admin");
  var folderTiles = document.getElementById("folder-tiles");
  var frequentTitleEl = document.getElementById("frequent-title");
  var frequentRow = document.getElementById("frequent-row");
  var helloAutoText = document.getElementById("hello-auto-text");
  var helloAutoCursor = document.getElementById("hello-auto-cursor");
  var helloAutoLang = document.getElementById("hello-auto-lang");
  var framesTrack = document.getElementById("m3-frames-track");
  var socialIconBar = document.getElementById("social-icon-bar");
  var fallbackNote = document.getElementById("fallback-note");
  var backdrop = document.getElementById("backdrop");
  var folderOverlay = document.getElementById("folder-overlay");
  var sheet = document.getElementById("sheet");
  var sheetIcon = document.getElementById("sheet-icon");
  var sheetTitle = document.getElementById("sheet-title");
  var sheetSub = document.getElementById("sheet-sub");
  var sheetBody = document.getElementById("sheet-body");
  var sheetClose = document.getElementById("sheet-close");
  var dialog = document.getElementById("project-dialog");
  var dialogBody = document.getElementById("dialog-body");
  var dialogClose = document.getElementById("dialog-close");
  var launcher = document.getElementById("launcher");
  var launcherBackdrop = document.getElementById("launcher-backdrop");
  var launcherSearch = document.getElementById("launcher-search");
  var launcherGrid = document.getElementById("launcher-grid");
  var launcherEmpty = document.getElementById("launcher-empty");
  var launcherOpenBtn = document.getElementById("launcher-open");
  var launcherCloseBtn = document.getElementById("launcher-close");
  var settingsDialog = document.getElementById("settings-dialog");
  var settingsOpenBtn = document.getElementById("settings-open");
  var settingsCloseBtn = document.getElementById("settings-close");
  var settingsDialogCloseBtn = document.getElementById("settings-dialog-close");
  var langSelect = document.getElementById("lang-select");
  var paletteGrid = document.getElementById("palette-grid");
  var methodWindow = document.getElementById("method-window");
  var methodBackdrop = document.getElementById("method-backdrop");
  var methodIconEl = document.getElementById("method-icon");
  var methodTitleEl = document.getElementById("method-title");
  var methodOpenNewTab = document.getElementById("method-open-newtab");
  var methodFallbackLink = document.getElementById("method-fallback-link");
  var methodIframe = document.getElementById("method-iframe");
  var methodLoading = document.getElementById("method-loading");
  var methodLoadingText = document.getElementById("method-loading-text");
  var methodFallback = document.getElementById("method-fallback");
  var methodClose = document.getElementById("method-close");
  var shelfMethodBtn = document.getElementById("shelf-method");
  var coverOpenBtn = document.getElementById("cover-open-btn");
  var aboutOpenBtn = document.getElementById("about-open");
  var helpOpenBtn = document.getElementById("help-open");
  var tourLayer = document.getElementById("tour-layer");
  var tourBlocker = document.getElementById("tour-blocker");
  var tourCutoutRect = document.getElementById("tour-cutout-rect");
  var tourSpotlight = document.getElementById("tour-spotlight");
  var tourCard = document.getElementById("tour-card");
  var tourStepBadge = document.getElementById("tour-step-badge");
  var tourCloseBtn = document.getElementById("tour-close");
  var tourTitle = document.getElementById("tour-title");
  var tourDesc = document.getElementById("tour-desc");
  var tourSkipBtn = document.getElementById("tour-skip");
  var tourBackBtn = document.getElementById("tour-back");
  var tourNextBtn = document.getElementById("tour-next");
  var redirectOverlay = document.getElementById("redirect-overlay");
  var redirectIcon = document.getElementById("redirect-icon");
  var redirectMessage = document.getElementById("redirect-message");
  var redirectHost = document.getElementById("redirect-host");
  var redirectBarFill = document.getElementById("redirect-bar-fill");
  var redirectNow = document.getElementById("redirect-now");
  var redirectCancel = document.getElementById("redirect-cancel");
  var photoLightbox = document.getElementById("photo-lightbox");
  var photoLightboxStage = document.getElementById("photo-lightbox-stage");
  var photoLightboxClose = document.getElementById("photo-lightbox-close");
  var photoLightboxPrev = document.getElementById("photo-lightbox-prev");
  var photoLightboxNext = document.getElementById("photo-lightbox-next");
  var photoLightboxFrame = document.getElementById("photo-lightbox-frame");
  var photoLightboxImg = document.getElementById("photo-lightbox-img");
  var photoLightboxCaption = document.getElementById("photo-lightbox-caption");
  var photoLightboxCounter = document.getElementById("photo-lightbox-counter");
  var adminPinDialog = document.getElementById("admin-pin-dialog");
  var adminPinForm = document.getElementById("admin-pin-form");
  var adminPinInput = document.getElementById("admin-pin-input");
  var adminPinError = document.getElementById("admin-pin-error");
  var adminPinClose = document.getElementById("admin-pin-close");
  var adminPinCancel = document.getElementById("admin-pin-cancel");

  var projects = [];
  var folders = [];
  var siteConfig = S.normalizeSite(S.FALLBACK_SITE);
  var currentFolder = null;
  var dialogMode = "";
  var focusReturn = {
    cover: null,
    launcher: null,
    sheet: null,
    method: null,
    dialog: null,
    settings: null,
    help: null,
    redirect: null,
    lightbox: null,
    adminPin: null
  };

  var reducedMotion = false;
  try { reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}

  function isDesktop() {
    try {
      return window.matchMedia("(pointer: fine) and (min-width: 721px)").matches;
    } catch (e) { return window.innerWidth > 720; }
  }

  /* ---------- Focus trap & manajemen inert latar belakang ---------- */

  var FOCUSABLE_SELECTOR =
    'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), iframe, [tabindex]:not([tabindex="-1"])';

  function getFocusable(container) {
    if (!container) return [];
    var nodes = container.querySelectorAll(FOCUSABLE_SELECTOR);
    var list = [];
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      if (n.hidden || n.offsetParent === null) continue;
      list.push(n);
    }
    return list;
  }

  function activeTrapContainer() {
    if (tourLayer && !tourLayer.hidden) return tourCard;
    if (adminPinDialog && adminPinDialog.open) return adminPinDialog;
    if (photoLightbox && !photoLightbox.hidden) return photoLightbox;
    if (redirectOverlay && !redirectOverlay.hidden) return redirectOverlay;
    if (cover && !cover.hidden) return cover;
    if (settingsDialog && settingsDialog.open) return settingsDialog;
    if (dialog && dialog.open) return dialog;
    if (methodWindow && !methodWindow.hidden) return methodWindow;
    if (launcher && !launcher.hidden) return launcher.querySelector(".launcher-panel") || launcher;
    if (sheet && !sheet.hidden) return sheet;
    return null;
  }

  function syncBackgroundInert() {
    var modalOpen =
      (cover && !cover.hidden) ||
      (photoLightbox && !photoLightbox.hidden) ||
      (redirectOverlay && !redirectOverlay.hidden) ||
      (launcher && !launcher.hidden) ||
      (sheet && !sheet.hidden) ||
      (methodWindow && !methodWindow.hidden);
    var anyDialogOpen =
      (dialog && dialog.open) ||
      (settingsDialog && settingsDialog.open) ||
      (adminPinDialog && adminPinDialog.open);
    var modalDialogOpen =
      (adminPinDialog && adminPinDialog.open) ||
      (!isDesktop() && anyDialogOpen);
    var isTourOpen = Boolean(tourLayer && !tourLayer.hidden);
    if (desktop) desktop.inert = !!(modalOpen || isTourOpen);
    if (shelf) shelf.inert = !!(modalOpen || isTourOpen);
    var lockScroll = Boolean(modalOpen || modalDialogOpen);
    document.documentElement.classList.toggle("modal-open", lockScroll);
    document.body.classList.toggle("modal-open", lockScroll);
    document.documentElement.classList.toggle("tour-open", isTourOpen);
    document.body.style.overflow = lockScroll ? "hidden" : "";
    document.documentElement.style.overflow = lockScroll ? "hidden" : "";
    if (typeof syncHelloAutoPlayback === "function") syncHelloAutoPlayback();
  }

  document.addEventListener("visibilitychange", function () {
    var hidden = Boolean(document.hidden);
    document.documentElement.classList.toggle("is-page-hidden", hidden);
    if (typeof syncClockTimer === "function") syncClockTimer();
    if (typeof syncHelloAutoPlayback === "function") syncHelloAutoPlayback();
  });

  function restoreFocus(elRef) {
    if (elRef && typeof elRef.focus === "function" && document.contains(elRef)) {
      elRef.focus();
    }
  }

  document.addEventListener("keydown", function (ev) {
    if (ev.key !== "Tab") return;
    var trap = activeTrapContainer();
    if (!trap) return;
    var focusables = getFocusable(trap);
    if (!focusables.length) {
      ev.preventDefault();
      return;
    }
    var first = focusables[0];
    var last = focusables[focusables.length - 1];
    var active = document.activeElement;
    if (!trap.contains(active)) {
      ev.preventDefault();
      (ev.shiftKey ? last : first).focus();
      return;
    }
    if (ev.shiftKey && active === first) {
      ev.preventDefault();
      last.focus();
    } else if (!ev.shiftKey && active === last) {
      ev.preventDefault();
      first.focus();
    }
  });

  /* ---------- Status tombol aktif di dock (Material 3 Expressive) ---------- */

  function setBtnActive(btn, isActive) {
    if (!btn) return;
    btn.classList.toggle("active", !!isActive);
  }

  function syncShelfActive() {
    var isLauncherOpen = !!(launcher && !launcher.hidden);
    var isMethodOpen = !!(methodWindow && !methodWindow.hidden);
    var isSettingsOpen = !!(settingsDialog && settingsDialog.open);
    var isHelpOpen = !!(tourLayer && !tourLayer.hidden);
    var isAboutOpen = !!(dialog && dialog.open && dialogMode === "about");
    var isCoverOpen = !!(cover && !cover.hidden);

    setBtnActive(launcherOpenBtn, isLauncherOpen);
    if (launcherOpenBtn) launcherOpenBtn.setAttribute("aria-expanded", isLauncherOpen ? "true" : "false");
    setBtnActive(shelfMethodBtn, isMethodOpen);
    setBtnActive(settingsOpenBtn, isSettingsOpen);
    setBtnActive(helpOpenBtn, isHelpOpen);
    setBtnActive(aboutOpenBtn, isAboutOpen);
    setBtnActive(coverOpenBtn, isCoverOpen);
  }

  /* ---------- Tema, skema, palet, bahasa ---------- */

  var theme = S.loadTheme();
  var scheme = S.loadScheme();
  var palette = S.loadPalette();
  S.applyTheme(theme, scheme);
  S.applyPalette(palette, scheme);
  S.applyI18n();

  function syncLockSchemeButton() {
    if (!lockSchemeToggle) return;
    lockSchemeToggle.setAttribute("aria-pressed", scheme === "dark" ? "true" : "false");
    var lbl = scheme === "dark" ? S.t("lightMode") : S.t("darkMode");
    lockSchemeToggle.setAttribute("aria-label", lbl);
    lockSchemeToggle.setAttribute("title", lbl);
  }

  function setScheme(next, ev, originEl) {
    if (!next || next === scheme) return;
    if (originEl && ev && ev.detail > 0 && typeof originEl.blur === "function") {
      originEl.blur();
    }
    S.runViewTransition(function () {
      scheme = next;
      S.saveScheme(scheme);
      S.applyTheme(theme, scheme);
      S.applyPalette(palette, scheme);
      syncLockSchemeButton();
      if (originEl) originEl.classList.remove("active");
      document.querySelectorAll("[data-scheme-btn]").forEach(function (btn) {
        btn.setAttribute("aria-pressed", btn.getAttribute("data-scheme-btn") === scheme ? "true" : "false");
      });
      syncIframeTheme();
    }, {
      type: "circle",
      event: ev,
      originEl: originEl,
      duration: 550
    });
  }

  function setTheme(next) {
    if (!next || next === theme) return;
    S.runViewTransition(function () {
      theme = next;
      S.saveTheme(theme);
      S.applyTheme(theme, scheme);
      S.applyPalette(palette, scheme);
      syncIframeTheme();
    });
  }

  document.querySelectorAll("[data-theme-btn]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      setTheme(btn.getAttribute("data-theme-btn"));
    });
  });
  document.querySelectorAll("[data-scheme-btn]").forEach(function (btn) {
    btn.setAttribute("aria-pressed", btn.getAttribute("data-scheme-btn") === scheme ? "true" : "false");
    btn.addEventListener("click", function (ev) {
      setScheme(btn.getAttribute("data-scheme-btn"), ev, btn);
    });
  });
  var schemeToggle = document.getElementById("scheme-toggle");
  if (schemeToggle) {
    schemeToggle.addEventListener("click", function (ev) {
      setScheme(scheme === "dark" ? "light" : "dark", ev, schemeToggle);
    });
  }
  if (lockSchemeToggle) {
    lockSchemeToggle.addEventListener("click", function (ev) {
      setScheme(scheme === "dark" ? "light" : "dark", ev, lockSchemeToggle);
    });
  }
  syncLockSchemeButton();

  function renderPaletteSwatches() {
    if (!paletteGrid) return;
    paletteGrid.innerHTML = "";
    Object.keys(S.PALETTES).forEach(function (id) {
      var p = S.PALETTES[id];
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "swatch";
      btn.setAttribute("data-palette", id);
      btn.setAttribute("aria-label", p.name);
      btn.setAttribute("aria-pressed", id === palette ? "true" : "false");
      btn.style.setProperty("--sw", p.swatch || p.light.primary);
      btn.innerHTML = id === palette ? S.iconFor("check") : "";
      btn.addEventListener("click", function () {
        if (id === palette) return;
        S.runViewTransition(function () {
          palette = id;
          S.savePalette(palette);
          S.applyPalette(palette, scheme);
          renderPaletteSwatches();
          syncIframeTheme();
        });
      });
      paletteGrid.appendChild(btn);
    });
  }

  function populateLangSelect(selectEl) {
    if (!selectEl) return;
    selectEl.innerHTML = "";
    S.LANGS.forEach(function (l) {
      var o = document.createElement("option");
      o.value = l.code;
      o.textContent = l.label;
      selectEl.appendChild(o);
    });
  }

  function applySiteTexts() {
    var tx = (siteConfig && siteConfig.texts) || S.FALLBACK_SITE.texts;
    var activeLang = S.resolveLang(S.loadLang());
    if (tx.siteTitle) {
      var trimmedTitle = tx.siteTitle.trim();
      document.title = /^awan\s+hub$/i.test(trimmedTitle)
        ? "AWAN Hub | Studio Editing & Web Tools"
        : trimmedTitle;
    }
    if (desktopSiteH1 && tx.siteTitle) desktopSiteH1.textContent = tx.siteTitle;
    var wm = (tx.wordmark || "AWAN").trim() || "AWAN";
    var isDefaultAwan = wm.toUpperCase() === "AWAN";
    if (lockWordmarkSr) lockWordmarkSr.textContent = wm;
    document.querySelectorAll("[data-wordmark-awan]").forEach(function (node) {
      node.hidden = !isDefaultAwan;
      node.style.display = isDefaultAwan ? "" : "none";
    });
    document.querySelectorAll("[data-wordmark-frame]").forEach(function (node) {
      var showFrame = isDefaultAwan || wm.length <= 6;
      node.hidden = !showFrame;
      node.style.display = showFrame ? "" : "none";
    });
    document.querySelectorAll("[data-wordmark-text]").forEach(function (node) {
      node.textContent = wm.toUpperCase();
      node.hidden = isDefaultAwan;
      node.style.display = isDefaultAwan ? "none" : "";
      node.style.fontSize = wm.length > 10 ? "18px" : (wm.length > 6 ? "21px" : "24px");
      node.style.letterSpacing = wm.length > 10 ? "0.14em" : "0.24em";
    });
    if (lockAvatarMonogram) lockAvatarMonogram.textContent = wm.charAt(0).toUpperCase() || "A";
    /* Terapkan teks kustom admin jika benar-benar diubah; nilai bawaan selalu mengikuti kamus i18n aktif (termasuk mode Auto) */
    if (lockHintEl) {
      var useCustomHint = tx.lockHint && (activeLang === "id" || (typeof S.isDefaultLockHint === "function" && !S.isDefaultLockHint(tx.lockHint)));
      lockHintEl.textContent = useCustomHint ? tx.lockHint : S.t("lockHint");
    }
    if (frequentTitleEl) {
      var useCustomFreq = tx.frequentTitle && (activeLang === "id" || (typeof S.isDefaultFrequentTitle === "function" && !S.isDefaultFrequentTitle(tx.frequentTitle)));
      frequentTitleEl.textContent = useCustomFreq ? tx.frequentTitle : S.t("frequent");
    }
    if (dialog && dialog.open && dialogMode === "about") {
      renderAboutDialogContent();
    }
  }

  function setLanguage(code) {
    S.saveLang(code);
    if (langSelect) langSelect.value = code;
    if (lockLangSelect) lockLangSelect.value = code;
    S.applyI18n();
    applySiteTexts();
    S.applyTheme(theme, scheme);
    syncLockSchemeButton();
    renderAll();
    if (sheet && !sheet.hidden && currentFolder) {
      renderFolderBody(currentFolder);
    }
    renderWeatherState();
    updateFallbackNotice();
    if (typeof updateTourCopy === "function") updateTourCopy();
    syncIframeTheme();
  }

  populateLangSelect(langSelect);
  populateLangSelect(lockLangSelect);
  var initialLang = S.loadLang();
  if (langSelect) {
    langSelect.value = initialLang;
    langSelect.addEventListener("change", function () { setLanguage(langSelect.value); });
  }
  if (lockLangSelect) {
    lockLangSelect.value = initialLang;
    lockLangSelect.addEventListener("change", function () { setLanguage(lockLangSelect.value); });
  }

  /* ---------- Ikon statis (tanpa sparkle generik) ---------- */

  function setIcon(id, name) {
    var elNode = document.getElementById(id);
    if (elNode) elNode.innerHTML = S.iconFor(name);
  }
  setIcon("cover-open-btn-icon", "arrowRight");
  setIcon("weather-gps-icon", "pin");
  setIcon("lock-lang-icon", "globe");
  setIcon("launcher-open-icon", "grid");
  setIcon("shelf-method-icon", "method");
  setIcon("shelf-admin-icon", "Alat");
  setIcon("cover-open-icon", "home");
  setIcon("settings-open-icon", "settings");
  setIcon("about-open-icon", "info");
  setIcon("help-open-icon", "help");
  setIcon("method-icon", "method");

  /* ---------- Jam WIB ---------- */

  var LOCALES = { id: "id-ID", en: "en-US", jv: "jv-ID", su: "su-ID", ko: "ko-KR", ja: "ja-JP", th: "th-TH", ar: "ar-EG", zh: "zh-CN", es: "es-ES", ms: "ms-MY" };
  var clockNodes = {
    greet: document.getElementById("lock-greeting"),
    coverTime: document.getElementById("cover-clock-time"),
    coverDate: document.getElementById("cover-clock-date"),
    widgetTime: document.getElementById("widget-clock-time"),
    widgetDate: document.getElementById("widget-clock-date")
  };
  var timeFmtCache = {};
  var dateFmtCache = {};
  var wibHourFmt = null;
  var lastClockState = { time: "", dateLong: "", greet: "" };
  var clockTimerId = null;

  function localeNow() {
    var lang = S.resolveLang(S.loadLang());
    return LOCALES[lang] || "id-ID";
  }

  function fmtTime(now, loc) {
    try {
      if (!timeFmtCache[loc]) {
        timeFmtCache[loc] = new Intl.DateTimeFormat(loc, { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Jakarta" });
      }
      return timeFmtCache[loc].format(now);
    } catch (e) {
      return now.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", hour12: false });
    }
  }
  function fmtDate(now, loc) {
    try {
      if (!dateFmtCache[loc]) {
        dateFmtCache[loc] = new Intl.DateTimeFormat(loc, { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta" });
      }
      return dateFmtCache[loc].format(now);
    } catch (e) {
      return now.toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
    }
  }

  function wibHour(now) {
    try {
      if (!wibHourFmt) {
        wibHourFmt = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hour12: false, timeZone: "Asia/Jakarta" });
      }
      var parts = wibHourFmt.formatToParts(now);
      for (var i = 0; i < parts.length; i++) {
        if (parts[i].type === "hour") return parseInt(parts[i].value, 10) % 24;
      }
    } catch (e) {}
    return now.getHours();
  }

  function tickClock(force) {
    if (document.hidden && !force) return;
    var now = new Date();
    var loc = localeNow();
    var time = fmtTime(now, loc);
    var dateLong = fmtDate(now, loc);
    var greetKey = typeof S.greetingKeyForHour === "function" ? S.greetingKeyForHour(wibHour(now)) : "greetMorning";
    var greetText = S.t(greetKey);
    if (force || greetText !== lastClockState.greet) {
      lastClockState.greet = greetText;
      if (clockNodes.greet) clockNodes.greet.textContent = greetText;
    }
    if (force || time !== lastClockState.time) {
      lastClockState.time = time;
      if (clockNodes.coverTime) clockNodes.coverTime.textContent = time;
      if (clockNodes.widgetTime) clockNodes.widgetTime.textContent = time;
    }
    if (force || dateLong !== lastClockState.dateLong) {
      lastClockState.dateLong = dateLong;
      if (clockNodes.coverDate) clockNodes.coverDate.textContent = dateLong;
      if (clockNodes.widgetDate) clockNodes.widgetDate.textContent = dateLong;
    }
  }

  function syncClockTimer() {
    if (document.hidden) {
      if (clockTimerId) {
        window.clearInterval(clockTimerId);
        clockTimerId = null;
      }
      return;
    }
    tickClock(true);
    if (!clockTimerId) {
      clockTimerId = window.setInterval(tickClock, 1000);
    }
  }

  syncClockTimer();

  /* ---------- Kartu Sapaan Halo Mengetik Otomatis ---------- */

  var helloAutoTimer = null;
  var helloIdx = 0;
  var helloChars = 0;
  var helloDeleting = false;
  var helloPaused = false;
  var helloStepFn = null;

  function isHelloDashboardVisible() {
    if (document.hidden) return false;
    if (cover && !cover.hidden) return false;
    if (methodWindow && !methodWindow.hidden) return false;
    if (sheet && !sheet.hidden) return false;
    if (launcher && !launcher.hidden) return false;
    if (tourLayer && !tourLayer.hidden) return false;
    if (photoLightbox && !photoLightbox.hidden) return false;
    if (redirectOverlay && !redirectOverlay.hidden) return false;
    if (dialog && dialog.open) return false;
    if (settingsDialog && settingsDialog.open) return false;
    if (adminPinDialog && adminPinDialog.open) return false;
    return true;
  }

  function stopHelloAuto() {
    if (helloAutoTimer) {
      window.clearTimeout(helloAutoTimer);
      helloAutoTimer = null;
    }
  }

  function syncHelloAutoPlayback() {
    if (reducedMotion || !helloStepFn) return;
    if (!isHelloDashboardVisible()) {
      stopHelloAuto();
      helloPaused = true;
      return;
    }
    if (helloPaused && !helloAutoTimer) {
      helloPaused = false;
      helloAutoTimer = window.setTimeout(helloStepFn, 450);
    }
  }

  function applyHelloVisual(entry, sliceLen) {
    if (!helloAutoText || !entry) return;
    var chars = Array.from(entry.text);
    var nextText = sliceLen == null ? entry.text : chars.slice(0, sliceLen).join("");
    if (helloAutoText.textContent !== nextText) {
      helloAutoText.textContent = nextText;
    }
    helloAutoText.classList.toggle("hello-auto-text--nonlatin", !entry.hand);
    if (helloAutoLang && helloAutoLang.textContent !== entry.lang) {
      helloAutoLang.textContent = entry.lang;
    }
  }

  function startHelloAuto() {
    if (!helloAutoText || !S.HELLO_GREETINGS || !S.HELLO_GREETINGS.length) return;
    stopHelloAuto();
    var list = S.HELLO_GREETINGS;
    if (reducedMotion) {
      helloStepFn = null;
      helloPaused = false;
      if (helloAutoCursor) helloAutoCursor.hidden = true;
      applyHelloVisual(list[0], null);
      return;
    }
    if (helloAutoCursor) helloAutoCursor.hidden = false;
    helloIdx = 0;
    helloChars = Array.from(list[0].text).length;
    helloDeleting = false;
    applyHelloVisual(list[0], helloChars);

    function step() {
      helloAutoTimer = null;
      if (!isHelloDashboardVisible()) {
        helloPaused = true;
        return;
      }
      helloPaused = false;
      var entry = list[helloIdx];
      var chars = Array.from(entry.text);
      if (!helloDeleting) {
        if (helloChars < chars.length) {
          helloChars++;
          applyHelloVisual(entry, helloChars);
          helloAutoTimer = window.setTimeout(step, 78);
        } else {
          helloDeleting = true;
          helloAutoTimer = window.setTimeout(step, 2200);
        }
      } else {
        if (helloChars > 0) {
          helloChars--;
          applyHelloVisual(entry, helloChars);
          helloAutoTimer = window.setTimeout(step, 44);
        } else {
          helloDeleting = false;
          helloIdx = (helloIdx + 1) % list.length;
          applyHelloVisual(list[helloIdx], 0);
          helloAutoTimer = window.setTimeout(step, 260);
        }
      }
    }
    helloStepFn = step;
    if (isHelloDashboardVisible()) {
      helloPaused = false;
      helloAutoTimer = window.setTimeout(step, 2000);
    } else {
      helloPaused = true;
    }
  }

  startHelloAuto();

  /* ---------- Kartu 4 Bingkai Foto Material 3 (Auto-Geser + Swipe + Lightbox) & Sosial Media ---------- */

  var M3_SHAPES = ["m3-frame--scallop", "m3-frame--arch", "m3-frame--squircle", "m3-frame--clover"];
  var framesAutoTimer = null;
  var framesPaused = false;
  var framesDragBound = false;
  var framesDragged = false;
  var galleryLightboxItems = [];
  var lightboxIndex = 0;
  var lightboxCloseTimer = null;

  function renderLightboxItem(animateSwap) {
    if (!photoLightbox || !galleryLightboxItems.length) return;
    var item = galleryLightboxItems[lightboxIndex];
    if (!item) return;
    if (photoLightboxFrame) {
      for (var s = 0; s < M3_SHAPES.length; s++) {
        photoLightboxFrame.classList.remove(M3_SHAPES[s]);
      }
      photoLightboxFrame.classList.add(item.shapeCls);
      if (animateSwap && !reducedMotion) {
        photoLightboxFrame.classList.remove("is-switching");
        window.requestAnimationFrame(function () {
          if (photoLightboxFrame && photoLightbox && !photoLightbox.hidden) {
            photoLightboxFrame.classList.add("is-switching");
          }
        });
      }
    }
    if (photoLightboxImg) {
      photoLightboxImg.src = item.src;
      photoLightboxImg.alt = item.alt || (S.t("photoPreview") + " " + (lightboxIndex + 1));
    }
    if (photoLightboxCaption) {
      var cleanAlt = String(item.alt || "").trim();
      if (cleanAlt) {
        photoLightboxCaption.textContent = cleanAlt;
        photoLightboxCaption.hidden = false;
      } else {
        photoLightboxCaption.textContent = "";
        photoLightboxCaption.hidden = true;
      }
    }
    if (photoLightboxCounter) {
      photoLightboxCounter.textContent = (lightboxIndex + 1) + " / " + galleryLightboxItems.length;
    }
    var hasMulti = galleryLightboxItems.length > 1;
    if (photoLightboxPrev) photoLightboxPrev.hidden = !hasMulti;
    if (photoLightboxNext) photoLightboxNext.hidden = !hasMulti;
  }

  function openPhotoLightbox(idx, triggerEl) {
    if (!photoLightbox || !galleryLightboxItems.length) return;
    if (lightboxCloseTimer) {
      window.clearTimeout(lightboxCloseTimer);
      lightboxCloseTimer = null;
    }
    lightboxIndex = ((idx % galleryLightboxItems.length) + galleryLightboxItems.length) % galleryLightboxItems.length;
    focusReturn.lightbox = triggerEl || document.activeElement;
    framesPaused = true;
    renderLightboxItem(false);
    photoLightbox.hidden = false;
    photoLightbox.classList.remove("is-open");
    syncBackgroundInert();
    window.requestAnimationFrame(function () {
      if (tourLayer && !tourLayer.hidden) {
      if (ev.key === "Escape") { ev.preventDefault(); stopSpotlightTour(true); return; }
      if (ev.key === "ArrowRight") { ev.preventDefault(); goToTourStep(tourIndex + 1); return; }
      if (ev.key === "ArrowLeft") { ev.preventDefault(); goToTourStep(tourIndex - 1); return; }
      return;
    }
    if (photoLightbox && !photoLightbox.hidden) {
        photoLightbox.classList.add("is-open");
      }
    });
    if (photoLightboxClose) photoLightboxClose.focus();
  }

  function closePhotoLightbox(shouldRestoreFocus) {
    if (!photoLightbox || photoLightbox.hidden) return;
    photoLightbox.classList.remove("is-open");
    if (lightboxCloseTimer) window.clearTimeout(lightboxCloseTimer);
    lightboxCloseTimer = window.setTimeout(function () {
      lightboxCloseTimer = null;
      photoLightbox.hidden = true;
      if (photoLightboxFrame) photoLightboxFrame.classList.remove("is-switching");
      framesPaused = false;
      syncBackgroundInert();
      if (shouldRestoreFocus !== false) {
        restoreFocus(focusReturn.lightbox);
      }
      focusReturn.lightbox = null;
    }, reducedMotion ? 10 : 250);
  }

  function stepPhotoLightbox(delta) {
    if (!photoLightbox || photoLightbox.hidden || galleryLightboxItems.length <= 1) return;
    var len = galleryLightboxItems.length;
    lightboxIndex = (lightboxIndex + delta + len) % len;
    renderLightboxItem(true);
  }

  if (photoLightboxClose) {
    photoLightboxClose.addEventListener("click", function () { closePhotoLightbox(true); });
  }
  if (photoLightboxPrev) {
    photoLightboxPrev.addEventListener("click", function () { stepPhotoLightbox(-1); });
  }
  if (photoLightboxNext) {
    photoLightboxNext.addEventListener("click", function () { stepPhotoLightbox(1); });
  }
  if (photoLightbox) {
    photoLightbox.addEventListener("click", function (ev) {
      if (ev.target === photoLightbox || ev.target === photoLightboxStage) {
        closePhotoLightbox(true);
      }
    });
  }
  if (photoLightboxStage) {
    var lbTouchStartX = 0;
    var lbTouchStartY = 0;
    var lbTouchActive = false;
    photoLightboxStage.addEventListener("touchstart", function (ev) {
      if (!ev.touches || ev.touches.length !== 1) { lbTouchActive = false; return; }
      lbTouchActive = true;
      lbTouchStartX = ev.touches[0].clientX;
      lbTouchStartY = ev.touches[0].clientY;
    }, { passive: true });
    photoLightboxStage.addEventListener("touchend", function (ev) {
      if (!lbTouchActive || !ev.changedTouches || !ev.changedTouches.length) return;
      lbTouchActive = false;
      var dx = ev.changedTouches[0].clientX - lbTouchStartX;
      var dy = ev.changedTouches[0].clientY - lbTouchStartY;
      if (Math.abs(dx) >= 42 && Math.abs(dx) > Math.abs(dy) * 1.15) {
        stepPhotoLightbox(dx < 0 ? 1 : -1);
      }
    }, { passive: true });
  }

  function renderMediaSocial() {
    if (framesTrack) {
      framesTrack.innerHTML = "";
      galleryLightboxItems = [];
      var gallery = (siteConfig && Array.isArray(siteConfig.gallery)) ? siteConfig.gallery : [];
      var totalSlots = Math.max(4, gallery.length);
      framesTrack.classList.toggle("m3-frames-track--fit", totalSlots <= 4);
      for (var i = 0; i < totalSlots; i++) {
        var item = gallery[i];
        var shapeCls = M3_SHAPES[i % M3_SHAPES.length];
        if (item && item.src) {
          var lbPos = galleryLightboxItems.length;
          var altText = String(item.alt || "").trim();
          galleryLightboxItems.push({
            src: item.src,
            alt: altText,
            shapeCls: shapeCls
          });
          var frameBtn = document.createElement("button");
          frameBtn.type = "button";
          frameBtn.className = "m3-frame m3-frame--interactive " + shapeCls;
          frameBtn.setAttribute("aria-label", altText ? (S.t("photoPreview") + ": " + altText) : (S.t("photoPreview") + " " + (i + 1)));
          var img = document.createElement("img");
          img.src = item.src;
          img.alt = altText || ("Foto galeri " + (i + 1));
          img.loading = "lazy";
          frameBtn.appendChild(img);
          (function (photoIdx, btnEl) {
            btnEl.addEventListener("click", function () {
              if (framesDragged) return;
              openPhotoLightbox(photoIdx, btnEl);
            });
          })(lbPos, frameBtn);
          framesTrack.appendChild(frameBtn);
        } else {
          var frame = document.createElement("div");
          frame.className = "m3-frame " + shapeCls;
          frame.setAttribute("aria-label", "Slot foto " + (i + 1));
          frame.innerHTML = S.iconFor("camera");
          framesTrack.appendChild(frame);
        }
      }
      setupFramesInteraction();
    }

    if (socialIconBar) {
      socialIconBar.innerHTML = "";
      var socials = (siteConfig && siteConfig.socials) || S.FALLBACK_SITE.socials;
      var items = [
        { key: "github", label: "GitHub", icon: "socialGithub", url: socials.github },
        { key: "whatsapp", label: "WhatsApp", icon: "socialWhatsapp", url: socials.whatsapp },
        { key: "instagram", label: "Instagram", icon: "socialInstagram", url: socials.instagram },
        { key: "tiktok", label: "TikTok", icon: "socialTiktok", url: socials.tiktok }
      ];
      items.forEach(function (soc) {
        if (!soc.url) return;
        var a = document.createElement("a");
        a.className = "social-icon-link";
        a.href = soc.url;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        a.setAttribute("aria-label", soc.label);
        a.setAttribute("title", soc.label);
        a.innerHTML = S.iconFor(soc.icon);
        socialIconBar.appendChild(a);
      });
    }
  }

  function setupFramesInteraction() {
    if (!framesTrack || framesDragBound) return;
    framesDragBound = true;
    var pointerDown = false;
    var capturedId = null;
    var startX = 0;
    var startScroll = 0;

    framesTrack.addEventListener("mouseenter", function () { framesPaused = true; });
    framesTrack.addEventListener("mouseleave", function () {
      if (!pointerDown && (!photoLightbox || photoLightbox.hidden)) framesPaused = false;
    });
    framesTrack.addEventListener("touchstart", function () { framesPaused = true; }, { passive: true });
    framesTrack.addEventListener("touchend", function () {
      window.setTimeout(function () {
        if (!photoLightbox || photoLightbox.hidden) framesPaused = false;
      }, 1800);
    }, { passive: true });

    var framesDragRaf = 0;
    var framesPendingScroll = 0;
    framesTrack.addEventListener("pointerdown", function (ev) {
      if (ev.pointerType === "touch") return;
      if (framesTrack.scrollWidth <= framesTrack.clientWidth + 2) return;
      pointerDown = true;
      framesDragged = false;
      capturedId = null;
      framesPaused = true;
      startX = ev.clientX;
      startScroll = framesTrack.scrollLeft;
    });
    framesTrack.addEventListener("pointermove", function (ev) {
      if (!pointerDown) return;
      var dx = ev.clientX - startX;
      if (!framesDragged && Math.abs(dx) > 6) {
        framesDragged = true;
        framesTrack.classList.add("is-dragging");
        capturedId = ev.pointerId;
        try { framesTrack.setPointerCapture(ev.pointerId); } catch (e) {}
      }
      if (framesDragged) {
        framesPendingScroll = startScroll - dx;
        if (!framesDragRaf) {
          framesDragRaf = window.requestAnimationFrame(function () {
            framesDragRaf = 0;
            framesTrack.scrollLeft = framesPendingScroll;
          });
        }
      }
    });
    function endDrag() {
      if (!pointerDown) return;
      pointerDown = false;
      if (framesDragRaf) {
        window.cancelAnimationFrame(framesDragRaf);
        framesDragRaf = 0;
      }
      if (capturedId !== null) {
        try { framesTrack.releasePointerCapture(capturedId); } catch (e) {}
        capturedId = null;
      }
      framesTrack.classList.remove("is-dragging");
      if (framesDragged) {
        window.setTimeout(function () { framesDragged = false; }, 80);
      }
      window.setTimeout(function () {
        if (!photoLightbox || photoLightbox.hidden) framesPaused = false;
      }, 1500);
    }
    framesTrack.addEventListener("pointerup", endDrag);
    framesTrack.addEventListener("pointercancel", endDrag);

    if (!reducedMotion && !framesAutoTimer) {
      framesAutoTimer = window.setInterval(function () {
        if (
          document.hidden ||
          framesPaused ||
          !framesTrack ||
          (cover && !cover.hidden) ||
          (methodWindow && !methodWindow.hidden) ||
          (sheet && !sheet.hidden) ||
          (launcher && !launcher.hidden) ||
          (tourLayer && !tourLayer.hidden) ||
          (photoLightbox && !photoLightbox.hidden) ||
          (dialog && dialog.open) ||
          (settingsDialog && settingsDialog.open)
        ) return;
        var maxScroll = framesTrack.scrollWidth - framesTrack.clientWidth;
        if (maxScroll <= 4) return;
        var next = framesTrack.scrollLeft + 78;
        if (next >= maxScroll - 2) {
          framesTrack.scrollTo({ left: 0, behavior: "smooth" });
        } else {
          framesTrack.scrollTo({ left: next, behavior: "smooth" });
        }
      }, 3200);
    }
  }

  /* ---------- Skeleton Loading & Catatan Fallback ---------- */

  function renderLoadingSkeletons() {
    if (folderTiles) {
      folderTiles.setAttribute("aria-busy", "true");
      folderTiles.innerHTML =
        '<div class="skeleton skeleton-folder" aria-hidden="true"></div>' +
        '<div class="skeleton skeleton-folder" aria-hidden="true"></div>' +
        '<div class="skeleton skeleton-folder" aria-hidden="true"></div>' +
        '<div class="skeleton skeleton-folder" aria-hidden="true"></div>';
    }
    if (frequentRow) {
      frequentRow.setAttribute("aria-busy", "true");
      frequentRow.innerHTML =
        '<div class="skeleton skeleton-tile" aria-hidden="true"></div>' +
        '<div class="skeleton skeleton-tile" aria-hidden="true"></div>' +
        '<div class="skeleton skeleton-tile" aria-hidden="true"></div>' +
        '<div class="skeleton skeleton-tile" aria-hidden="true"></div>' +
        '<div class="skeleton skeleton-tile" aria-hidden="true"></div>';
    }
  }

  function updateFallbackNotice() {
    if (!fallbackNote) return;
    var isFallback = typeof S.usedFallback === "function" && S.usedFallback();
    fallbackNote.textContent = S.t("fallbackNotice");
    fallbackNote.hidden = !isFallback;
  }

  /* ---------- Util ---------- */

  function el(html) {
    var div = document.createElement("div");
    div.innerHTML = html;
    return div.firstElementChild;
  }

  /* ---------- Foto profil lockscreen (dikelola eksklusif lewat Admin / site.json) ---------- */

  function renderAvatar() {
    var src = (siteConfig && siteConfig.avatar) || (typeof S.loadAvatar === "function" ? S.loadAvatar() : "");
    var hasImg = !!src;
    if (lockAvatarImg && lockAvatarFallback) {
      if (hasImg) {
        lockAvatarImg.src = src;
        lockAvatarImg.hidden = false;
        lockAvatarFallback.hidden = true;
      } else {
        lockAvatarImg.removeAttribute("src");
        lockAvatarImg.hidden = true;
        lockAvatarFallback.hidden = false;
      }
    }
  }

  /* ---------- Cuaca real-time (Open-Meteo + IP / GPS tanpa API key) ---------- */

  var WEATHER_CACHE_KEY = "awan-weather-cache-v1";
  var WEATHER_CACHE_TTL_MS = 20 * 60 * 1000;
  var weatherState = { status: "loading", temp: null, code: null, isDay: 1, label: "", icon: "cloud", city: "", busyGps: false };
  var weatherInitialized = false;

  function readWeatherCache() {
    var raw = "";
    try { raw = localStorage.getItem(WEATHER_CACHE_KEY) || ""; } catch (e) {}
    if (!raw) {
      try { raw = sessionStorage.getItem(WEATHER_CACHE_KEY) || ""; } catch (e) {}
    }
    if (!raw) return null;
    try {
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") return null;
      if (!isFinite(Number(parsed.ts)) || (Date.now() - Number(parsed.ts)) >= WEATHER_CACHE_TTL_MS) return null;
      if (!isFinite(Number(parsed.temp))) return null;
      return parsed;
    } catch (e) {
      return null;
    }
  }

  function writeWeatherCache(payload) {
    var serialized = "";
    try { serialized = JSON.stringify(payload); } catch (e) { return; }
    try { localStorage.setItem(WEATHER_CACHE_KEY, serialized); return; } catch (e) {}
    try { sessionStorage.setItem(WEATHER_CACHE_KEY, serialized); } catch (e) {}
  }

  function renderWeatherState() {
    if (!lockWeather || !lockWeatherText || !lockWeatherIcon) return;
    lockWeather.setAttribute("data-state", weatherState.status);
    if (weatherState.status === "loading") {
      lockWeatherIcon.innerHTML = S.iconFor("cloud");
      lockWeatherText.textContent = S.t("weatherLoading");
    } else if (weatherState.status === "ready") {
      var wInfo = weatherState.code != null
        ? S.wmoWeatherInfo(weatherState.code, weatherState.isDay)
        : { label: weatherState.label, icon: weatherState.icon || "cloud" };
      lockWeatherIcon.innerHTML = S.iconFor(wInfo.icon || weatherState.icon || "cloud");
      var parts = [Math.round(weatherState.temp) + "\u00B0C", wInfo.label];
      var cityLabel = weatherState.city || S.t("gpsLocation");
      if (cityLabel) parts.push(cityLabel);
      lockWeatherText.textContent = parts.join(" \u00B7 ");
    } else {
      lockWeatherIcon.innerHTML = S.iconFor("cloud");
      lockWeatherText.textContent = S.t("weatherUnavailable");
    }
    if (weatherGpsBtn && weatherGpsLabel) {
      weatherGpsBtn.disabled = !!weatherState.busyGps;
      weatherGpsLabel.textContent = weatherState.busyGps ? S.t("gpsLocating") : S.t("useGps");
    }
  }

  function fetchJsonWithTimeout(url, ms) {
    var fetcher = typeof S.safeFetch === "function" ? S.safeFetch : function (u, opts) { return fetch(u, opts); };
    return fetcher(url, { timeoutMs: ms || 6000 }).then(function (res) {
      if (!res.ok) throw new Error("HTTP " + res.status);
      return res.json();
    });
  }

  function fetchIpLocation() {
    return fetchJsonWithTimeout("https://ipwho.is/", 5500).then(function (data) {
      if (data && data.success !== false && isFinite(Number(data.latitude)) && isFinite(Number(data.longitude))) {
        return {
          lat: Number(data.latitude),
          lon: Number(data.longitude),
          city: data.city || data.region || data.country || ""
        };
      }
      throw new Error("ipwho.is invalid");
    }).catch(function () {
      return fetchJsonWithTimeout("https://ipapi.co/json/", 5500).then(function (data) {
        if (data && isFinite(Number(data.latitude)) && isFinite(Number(data.longitude))) {
          return {
            lat: Number(data.latitude),
            lon: Number(data.longitude),
            city: data.city || data.region || data.country_name || ""
          };
        }
        throw new Error("ipapi.co invalid");
      });
    });
  }

  function reverseGeocodeCity(lat, lon) {
    var url = "https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=" +
      encodeURIComponent(lat) + "&longitude=" + encodeURIComponent(lon) + "&localityLanguage=id";
    return fetchJsonWithTimeout(url, 4500).then(function (data) {
      if (!data) return "";
      return data.city || data.locality || data.principalSubdivision || "";
    }).catch(function () { return ""; });
  }

  function loadWeatherByCoords(lat, lon, city) {
    var url = "https://api.open-meteo.com/v1/forecast?latitude=" +
      encodeURIComponent(lat) + "&longitude=" + encodeURIComponent(lon) +
      "&current=temperature_2m,weather_code,is_day&timezone=auto";
    return fetchJsonWithTimeout(url, 6500).then(function (data) {
      var cur = data && data.current;
      if (!cur || !isFinite(Number(cur.temperature_2m))) throw new Error("Open-Meteo empty");
      var info = S.wmoWeatherInfo(cur.weather_code, cur.is_day);
      weatherState.status = "ready";
      weatherState.temp = Number(cur.temperature_2m);
      weatherState.code = cur.weather_code;
      weatherState.isDay = cur.is_day;
      weatherState.label = info.label;
      weatherState.icon = info.icon;
      weatherState.city = city || "";
      writeWeatherCache({
        lat: Number(lat),
        lon: Number(lon),
        city: weatherState.city,
        temp: weatherState.temp,
        code: weatherState.code,
        isDay: weatherState.isDay,
        ts: Date.now()
      });
      renderWeatherState();
    });
  }

  function loadWeatherAuto(forceRefresh) {
    if (!forceRefresh) {
      var cached = readWeatherCache();
      if (cached) {
        var info = cached.code != null ? S.wmoWeatherInfo(cached.code, cached.isDay) : { label: "", icon: "cloud" };
        weatherState.status = "ready";
        weatherState.temp = Number(cached.temp);
        weatherState.code = cached.code;
        weatherState.isDay = cached.isDay;
        weatherState.label = info.label;
        weatherState.icon = info.icon;
        weatherState.city = cached.city || "";
        renderWeatherState();
        return;
      }
    }
    weatherState.status = "loading";
    renderWeatherState();
    fetchIpLocation().then(function (loc) {
      return loadWeatherByCoords(loc.lat, loc.lon, loc.city);
    }).catch(function () {
      weatherState.status = "error";
      renderWeatherState();
    });
  }

  function requestGpsWeather() {
    if (!navigator.geolocation) {
      weatherState.status = "error";
      renderWeatherState();
      return;
    }
    weatherState.busyGps = true;
    weatherState.status = "loading";
    renderWeatherState();
    navigator.geolocation.getCurrentPosition(function (pos) {
      var lat = pos.coords.latitude;
      var lon = pos.coords.longitude;
      reverseGeocodeCity(lat, lon).then(function (city) {
        return loadWeatherByCoords(lat, lon, city);
      }).catch(function () {
        weatherState.status = "error";
        renderWeatherState();
      }).finally(function () {
        weatherState.busyGps = false;
        renderWeatherState();
      });
    }, function () {
      weatherState.busyGps = false;
      if (weatherState.temp == null) weatherState.status = "error";
      else weatherState.status = "ready";
      renderWeatherState();
    }, { enableHighAccuracy: false, timeout: 8000, maximumAge: 300000 });
  }

  if (weatherGpsBtn) {
    weatherGpsBtn.addEventListener("click", requestGpsWeather);
  }
  renderWeatherState();

  /* ---------- Layar kunci ala Windows 11 ---------- */

  var unlocking = false;

  function showCover(isInitialBoot) {
    unlocking = false;
    focusReturn.cover = document.activeElement;
    cover.hidden = false;
    cover.classList.remove("unlocking");
    document.documentElement.setAttribute("data-locked", "true");
    document.body.classList.add("is-locked");
    document.body.style.overflow = "hidden";
    renderAvatar();
    if (!isInitialBoot && lockShell) {
      lockShell.style.animation = "none";
      window.requestAnimationFrame(function () {
        if (lockShell) lockShell.style.animation = "";
      });
    }
    syncBackgroundInert();
    syncShelfActive();
    if (!weatherInitialized) {
      weatherInitialized = true;
      loadWeatherAuto();
    }
    if (!isInitialBoot && coverOpen) coverOpen.focus();
  }

  function enterHub() {
    if (cover.hidden || unlocking) return;
    unlocking = true;
    cover.classList.add("unlocking");
    document.documentElement.removeAttribute("data-locked");
    document.body.classList.remove("is-locked");
    setBtnActive(coverOpenBtn, false);
    document.body.style.overflow = "";
    window.setTimeout(function () {
      cover.hidden = true;
      cover.classList.remove("unlocking");
      unlocking = false;
      syncBackgroundInert();
      syncShelfActive();
      if (desktop && desktop.focus) {
        if (!desktop.hasAttribute("tabindex")) desktop.setAttribute("tabindex", "-1");
        desktop.focus({ preventScroll: true });
      }
    }, reducedMotion ? 10 : 820);
  }

  if (coverOpen) coverOpen.addEventListener("click", enterHub);
  if (coverOpenBtn) coverOpenBtn.addEventListener("click", function () { showCover(false); });
  document.addEventListener("keydown", function (ev) {
    if (cover.hidden || unlocking) return;
    if (adminPinDialog && adminPinDialog.open) return;
    if (ev.key === "Enter" || ev.key === " ") {
      if (ev.target && ev.target.closest && ev.target.closest("#weather-gps-btn, .lock-utils")) return;
      ev.preventDefault();
      enterHub();
    }
  });

  /* ---------- Popup Pengalihan Web Eksternal (Blur Tipis, tanpa window.open) ---------- */

  var redirectTimer = null;

  function triggerNewTabNavigation(url) {
    var safe = S.safeUrl(url);
    if (!safe) return;
    var a = document.createElement("a");
    a.href = safe;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    a.style.display = "none";
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  function closeRedirectOverlay(skipFocus) {
    if (redirectTimer) {
      window.clearTimeout(redirectTimer);
      redirectTimer = null;
    }
    if (redirectBarFill) redirectBarFill.classList.remove("is-running");
    if (redirectOverlay) redirectOverlay.hidden = true;
    syncBackgroundInert();
    if (!skipFocus) restoreFocus(focusReturn.redirect);
  }

  function openExternalRedirect(name, url, iconKey) {
    var safe = S.safeUrl(url);
    if (!safe || !redirectOverlay) return;
    focusReturn.redirect = document.activeElement;
    if (redirectTimer) {
      window.clearTimeout(redirectTimer);
      redirectTimer = null;
    }
    if (redirectIcon) redirectIcon.innerHTML = S.iconFor(iconKey || "globe");
    if (redirectMessage) redirectMessage.textContent = "Mengarahkan ke web " + name + "...";
    var hostLabel = safe;
    try { hostLabel = new URL(safe).host; } catch (e) {}
    if (redirectHost) redirectHost.textContent = hostLabel;
    if (redirectNow) redirectNow.href = safe;
    redirectOverlay.hidden = false;
    syncBackgroundInert();
    if (redirectBarFill) {
      redirectBarFill.classList.remove("is-running");
      window.requestAnimationFrame(function () {
        if (redirectBarFill && redirectOverlay && !redirectOverlay.hidden) {
          redirectBarFill.classList.add("is-running");
        }
      });
    }
    if (redirectCancel) redirectCancel.focus();
    redirectTimer = window.setTimeout(function () {
      redirectTimer = null;
      triggerNewTabNavigation(safe);
      closeRedirectOverlay(false);
    }, 1200);
  }

  if (redirectCancel) {
    redirectCancel.addEventListener("click", function () { closeRedirectOverlay(false); });
  }
  if (redirectNow) {
    redirectNow.addEventListener("click", function () { closeRedirectOverlay(true); });
  }
  if (redirectOverlay) {
    redirectOverlay.addEventListener("click", function (ev) {
      if (ev.target === redirectOverlay) closeRedirectOverlay(false);
    });
  }

  /* ---------- Tile aplikasi dan folder ---------- */

  var CATEGORY_COLOR = { TikTok: "pink", Bot: "violet", Video: "amber", Keamanan: "green", Alat: "violet" };

  function projectIconKey(p) {
    if (p.icon) return p.icon === "spark" ? "method" : p.icon;
    if (p.id === "awan-method-studio") return "method";
    if (p.id === "fog-mirror") return "fogMirror";
    if (p.id === "flowink") return "flowink";
    return p.category || "tool";
  }

  function projectExternalUrl(p) {
    if (p.url && /^https?:\/\//i.test(p.url)) return p.url;
    if (Array.isArray(p.links)) {
      for (var i = 0; i < p.links.length; i++) {
        if (p.links[i] && p.links[i].url && /^https?:\/\//i.test(p.links[i].url)) {
          return p.links[i].url;
        }
      }
    }
    return "";
  }

  function isItemComingSoon(item) {
    return !!(item && (item.comingSoon === true || item.type === "soon"));
  }

  function isNewTabAllowed(item) {
    if (!item) return true;
    if (typeof item.allowNewTab === "boolean") return item.allowNewTab;
    return !(item.id === "awan-method-studio" || item.id === "tiktok-method" || item.type === "method");
  }

  function resolveMethodAllowNewTab() {
    for (var i = 0; i < projects.length; i++) {
      if (projects[i].id === "awan-method-studio" || projects[i].type === "method") {
        return isNewTabAllowed(projects[i]);
      }
    }
    return false;
  }

  function resolveLocalToolUrl(item) {
    if (!item || typeof item !== "object") return "";
    if (typeof item.url === "string" && item.url.trim()) {
      var trimmed = item.url.trim();
      if (typeof S.isLocalToolHtmlUrl === "function" && S.isLocalToolHtmlUrl(trimmed)) {
        return trimmed.replace(/^\.\//, "");
      }
      if (typeof S.getLocalHtml === "function" && S.getLocalHtml(trimmed)) {
        return trimmed;
      }
    }
    if (typeof S.resolveBuiltinToolUrl === "function") {
      return S.resolveBuiltinToolUrl(item);
    }
    return "";
  }

  function openProjectItem(p) {
    if (isItemComingSoon(p)) return;
    if (p.id === "awan-method-studio" || p.type === "method") {
      openLocalWindow(p.name || "Awan Method", p.url || "tools/awan-method-studio.html", projectIconKey(p), isNewTabAllowed(p));
      return;
    }
    var localUrl = resolveLocalToolUrl(p);
    if (localUrl) {
      openLocalWindow(p.name, localUrl, projectIconKey(p), isNewTabAllowed(p));
      return;
    }
    if (p.type === "local" && p.url) {
      openLocalWindow(p.name, p.url, projectIconKey(p), isNewTabAllowed(p));
      return;
    }
    var extUrl = projectExternalUrl(p);
    if (extUrl && (p.type === "external" || p.type === "link" || p.id === "fog-mirror" || p.id === "flowink")) {
      if (!sheet.hidden) closeSheet(true);
      openExternalRedirect(p.name, extUrl, projectIconKey(p));
      return;
    }
    openProjectDialog(p);
  }

  var toolLaunchLockUntil = 0;

  function acquireToolLaunchLock() {
    var now = Date.now();
    if (now < toolLaunchLockUntil) return false;
    toolLaunchLockUntil = now + 260;
    return true;
  }

  function projectTile(p, tone, onOpen) {
    var iconKey = projectIconKey(p);
    var color = p.id === "awan-method-studio" ? "pink" : (CATEGORY_COLOR[p.category] || "violet");
    var hasBadge = isItemComingSoon(p);
    var tile = el(
      '<button type="button" class="app-tile' + (hasBadge ? " has-badge is-soon" : "") + '" data-item-id="' + S.esc(p.id) + '" data-color="' + color + '" data-tone="' + ((tone == null ? 0 : tone) % 3) + '">' +
      (hasBadge ? '<span class="tile-badge">' + S.esc(S.t("comingSoon")) + "</span>" : "") +
      '<span class="app-icon" aria-hidden="true">' + S.iconFor(iconKey) + "</span>" +
      '<span class="app-label">' + S.esc(p.name) + "</span>" +
      "</button>"
    );
    tile.setAttribute("aria-label", hasBadge ? (p.name + " (" + S.t("comingSoon") + ")") : p.name);
    if (hasBadge) tile.setAttribute("aria-disabled", "true");
    tile.addEventListener("click", function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
      if (hasBadge || !acquireToolLaunchLock()) return;
      recordOpen("p:" + p.id);
      if (typeof onOpen === "function") onOpen();
      else openProjectItem(p);
    });
    return tile;
  }

  function toolTile(folder, t, tone, onOpen) {
    var iconName = t.icon === "spark" ? "method" : (t.id === "flowink" ? "flowink" : t.icon);
    var hasBadge = isItemComingSoon(t);
    var tile = el(
      '<button type="button" class="app-tile' + (hasBadge ? " has-badge is-soon" : "") + '" data-item-id="' + S.esc(t.id) + '" data-color="' + S.esc(folder.color) + '" data-tone="' + ((tone == null ? 0 : tone) % 3) + '">' +
      (hasBadge ? '<span class="tile-badge">' + S.esc(S.t("comingSoon")) + "</span>" : "") +
      '<span class="app-icon" aria-hidden="true">' + S.iconFor(iconName) + "</span>" +
      '<span class="app-label">' + S.esc(t.name) + "</span>" +
      "</button>"
    );
    tile.setAttribute("aria-label", hasBadge ? (t.name + " (" + S.t("comingSoon") + ")") : t.name);
    if (hasBadge) tile.setAttribute("aria-disabled", "true");
    tile.addEventListener("click", function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
      if (hasBadge || !acquireToolLaunchLock()) return;
      recordOpen("t:" + t.id);
      if (typeof onOpen === "function") onOpen();
      else openTool(folder, t);
    });
    return tile;
  }

  function folderTile(f) {
    var allItems = f.kind === "projects" ? projects : (f.tools || []);
    var count = allItems.length;
    var items = allItems.slice(0, 4);
    var minis = "";
    items.forEach(function (item) {
      var iconKey = f.kind === "projects"
        ? projectIconKey(item)
        : (item.icon === "spark" ? "method" : (item.id === "flowink" ? "flowink" : item.icon));
      minis += '<span class="folder-mini-item">' + S.iconFor(iconKey) + "</span>";
    });
    var single = items.length === 1 ? " folder-mini--single" : "";
    var folderName = typeof S.getLocalizedFolderName === "function" ? S.getLocalizedFolderName(f) : f.name;
    var tile = el(
      '<button type="button" class="folder-tile" data-folder-id="' + S.esc(f.id) + '" data-color="' + S.esc(f.color) + '">' +
      '<span class="folder-card">' +
      '<span class="folder-card-head">' +
      '<span class="folder-card-title">' + S.esc(folderName) + "</span>" +
      '<span class="folder-card-count">\u00B7 ' + count + "</span>" +
      "</span>" +
      '<span class="folder-mini' + single + '" aria-hidden="true">' + minis + "</span>" +
      "</span>" +
      "</button>"
    );
    tile.setAttribute("aria-label", folderName + " (" + count + ")");
    tile.addEventListener("click", function () { openSheet(f, tile); });
    return tile;
  }

  function renderFolderTiles() {
    if (!folderTiles) return;
    folderTiles.innerHTML = "";
    folderTiles.setAttribute("aria-busy", "false");
    folders.forEach(function (f) { folderTiles.appendChild(folderTile(f)); });
  }

  /* ---------- Strip Sering dibuka ---------- */

  var FREQUENT_KEY = "awan-frequent-v1";
  var FREQUENT_DEFAULTS = ["awan-method-studio", "fog-mirror", "flowink", "tiktok-downloader", "video-compressor"];

  function readFrequent() {
    var raw = {};
    try {
      var saved = JSON.parse(localStorage.getItem(FREQUENT_KEY) || "null");
      if (saved && typeof saved === "object") raw = saved;
    } catch (e) {}
    var data = {};
    var changed = false;
    Object.keys(raw).forEach(function (k) {
      var c = canonicalFrequentKey(k);
      if (c !== k) changed = true;
      var old = raw[k] || {};
      var entry = data[c] || { count: 0, last: 0 };
      entry.count = (entry.count || 0) + (old.count || 0);
      entry.last = Math.max(entry.last || 0, old.last || 0);
      data[c] = entry;
    });
    if (projects.length || folders.length) {
      Object.keys(data).forEach(function (k) {
        if (!entryForKey(k)) { delete data[k]; changed = true; }
      });
    }
    if (changed) {
      try { localStorage.setItem(FREQUENT_KEY, JSON.stringify(data)); } catch (e) {}
    }
    return data;
  }

  var METHOD_KEYS = {
    "method": 1, "p:awan-method-studio": 1, "t:tiktok-method": 1,
    "t:awan-method-studio": 1, "p:tiktok-method": 1,
    "t:tiktok-enhancer": 1, "p:tiktok-enhancer": 1,
    "tiktok-enhancer": 1, "enhancer": 1, "awan-method-studio": 1,
    "tiktok-method": 1
  };
  var FLOWINK_KEYS = { "flowink": 1, "p:flowink": 1, "t:flowink": 1 };

  function canonicalFrequentKey(key) {
    if (METHOD_KEYS[key]) return "method";
    if (FLOWINK_KEYS[key]) return "p:flowink";
    var e = entryForKey(key);
    if (!e) return key;
    if (e.kind === "project" && e.project.id === "awan-method-studio") return "method";
    if (e.kind === "tool" && (e.tool.id === "tiktok-method" || e.tool.type === "method")) return "method";
    return key;
  }

  function recordOpen(key) {
    key = canonicalFrequentKey(key);
    var data = readFrequent();
    var entry = data[key] || { count: 0, last: 0 };
    entry.count = (entry.count || 0) + 1;
    entry.last = Date.now();
    data[key] = entry;
    try { localStorage.setItem(FREQUENT_KEY, JSON.stringify(data)); } catch (e) {}
    renderFrequent();
  }

  function entryForKey(key) {
    if (key === "method") {
      var found = null;
      projects.forEach(function (p) { if (p.id === "awan-method-studio") found = { kind: "project", project: p }; });
      return found;
    }
    var parts = key.split(":");
    if (parts[0] === "p") {
      var pFound = null;
      projects.forEach(function (p) { if (p.id === parts[1]) pFound = { kind: "project", project: p }; });
      return pFound;
    }
    var hit = null;
    folders.forEach(function (f) {
      (f.tools || []).forEach(function (t) { if (t.id === parts[1]) hit = { kind: "tool", folder: f, tool: t }; });
    });
    return hit;
  }

  function renderFrequent() {
    if (!frequentRow) return;
    frequentRow.innerHTML = "";
    frequentRow.setAttribute("aria-busy", "false");
    var picked = [];
    var seen = {};
    var customOrder = siteConfig && Array.isArray(siteConfig.frequentOrder) ? siteConfig.frequentOrder : [];
    if (customOrder.length) {
      customOrder.forEach(function (k) {
        var ck = canonicalFrequentKey(k);
        if (seen[ck]) return;
        var e = entryForKey(k) || entryForKey(ck);
        if (e) {
          seen[ck] = true;
          picked.push(e);
        }
      });
    }
    if (!picked.length) {
      var data = readFrequent();
      var keys = Object.keys(data).sort(function (a, b) {
        var d = (data[b].count || 0) - (data[a].count || 0);
        if (d !== 0) return d;
        return (data[b].last || 0) - (data[a].last || 0);
      });
      keys.forEach(function (k) {
        var ck = canonicalFrequentKey(k);
        if (seen[ck]) return;
        seen[ck] = true;
        var e = entryForKey(k);
        if (e) picked.push(e);
      });
    }
    if (!picked.length) {
      FREQUENT_DEFAULTS.forEach(function (id) {
        var e = entryForKey("p:" + id) || entryForKey("t:" + id);
        if (e) picked.push(e);
      });
    }
    picked.slice(0, 5).forEach(function (e, i) {
      var tile = e.kind === "project"
        ? projectTile(e.project, i)
        : toolTile(e.folder, e.tool, i, function () {
            if (isItemComingSoon(e.tool)) return;
            var localUrl = resolveLocalToolUrl(e.tool);
            if (e.tool.type === "method") openMethodWindow(e.tool);
            else if (localUrl) openLocalWindow(e.tool.name, localUrl, e.tool.icon, isNewTabAllowed(e.tool));
            else if (e.tool.type === "local" && e.tool.url) openLocalWindow(e.tool.name, e.tool.url, e.tool.icon, isNewTabAllowed(e.tool));
            else if ((e.tool.type === "external" || e.tool.type === "link") && e.tool.url && /^https?:\/\//i.test(e.tool.url)) {
              openExternalRedirect(e.tool.name, e.tool.url, e.tool.id === "flowink" ? "flowink" : e.tool.icon);
            } else {
              openSheet(e.folder);
              openTool(e.folder, e.tool);
            }
          });
      frequentRow.appendChild(tile);
    });
  }

  /* ---------- Lembar (jendela folder dengan FLIP morph & auto-close saat scroll) ---------- */

  var FOLDER_SCROLL_GRACE_MS = 120;
  var FOLDER_TOUCH_THRESHOLD_PX = 20;
  var isFolderTransitioning = false;
  var sheetCloseTimer = null;
  var sheetOpenDoneTimer = null;
  var sheetCloseTransitionHandler = null;
  var sheetOpenRaf1 = 0;
  var sheetOpenRaf2 = 0;
  var activeFolderOriginEl = null;
  var activeFolderId = "";
  var lastSheetOpenRect = null;
  var sheetOpenedAt = 0;
  var folderScrollListenersBound = false;
  var folderTouchActive = false;
  var folderTouchStartX = 0;
  var folderTouchStartY = 0;
  var folderTouchInBody = false;

  function isFolderReducedMotion() {
    try {
      if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return true;
    } catch (_) {}
    return Boolean(reducedMotion);
  }

  function cancelSheetOpenRafs() {
    if (sheetOpenRaf1) {
      window.cancelAnimationFrame(sheetOpenRaf1);
      sheetOpenRaf1 = 0;
    }
    if (sheetOpenRaf2) {
      window.cancelAnimationFrame(sheetOpenRaf2);
      sheetOpenRaf2 = 0;
    }
  }

  function clearSheetTransitionTimers() {
    if (sheetCloseTimer) {
      window.clearTimeout(sheetCloseTimer);
      sheetCloseTimer = null;
    }
    if (sheetOpenDoneTimer) {
      window.clearTimeout(sheetOpenDoneTimer);
      sheetOpenDoneTimer = null;
    }
    if (sheetCloseTransitionHandler && sheet) {
      sheet.removeEventListener("transitionend", sheetCloseTransitionHandler);
      sheetCloseTransitionHandler = null;
    }
    cancelSheetOpenRafs();
  }

  function resolveFolderOriginRect(originEl, folderId) {
    var elRef = originEl;
    if (!elRef || !document.contains(elRef)) {
      elRef = null;
      if (folderId && folderTiles) {
        var tiles = folderTiles.querySelectorAll(".folder-tile");
        for (var i = 0; i < tiles.length; i++) {
          if (tiles[i].getAttribute("data-folder-id") === folderId) {
            elRef = tiles[i];
            break;
          }
        }
      }
    }
    if (!elRef) return null;
    var visualEl = elRef.querySelector ? (elRef.querySelector(".folder-card") || elRef) : elRef;
    var rect = visualEl.getBoundingClientRect();
    if (!rect || rect.width <= 0 || rect.height <= 0) return null;
    return rect;
  }

  function computeFolderFlipTransform(originRect, sheetRect) {
    var dx = (originRect.left + originRect.width / 2) - (sheetRect.left + sheetRect.width / 2);
    var dy = (originRect.top + originRect.height / 2) - (sheetRect.top + sheetRect.height / 2);
    var sx = Math.max(0.14, Math.min(1, originRect.width / Math.max(1, sheetRect.width)));
    var sy = Math.max(0.14, Math.min(1, originRect.height / Math.max(1, sheetRect.height)));
    return "translate3d(" + dx.toFixed(2) + "px, " + dy.toFixed(2) + "px, 0) scale(" + sx.toFixed(4) + ", " + sy.toFixed(4) + ")";
  }

  function canSheetBodyScroll(deltaY) {
    if (!sheetBody) return false;
    var overflow = sheetBody.scrollHeight > sheetBody.clientHeight + 2;
    if (!overflow) return false;
    if (deltaY > 0) {
      return sheetBody.scrollTop + sheetBody.clientHeight < sheetBody.scrollHeight - 1;
    }
    if (deltaY < 0) {
      return sheetBody.scrollTop > 1;
    }
    return true;
  }

  function isWithinFolderGracePeriod() {
    return (Date.now() - sheetOpenedAt) < FOLDER_SCROLL_GRACE_MS;
  }

  function onFolderWheel(ev) {
    if (!sheet || sheet.hidden || sheet.classList.contains("closing")) return;
    if (isWithinFolderGracePeriod()) return;
    if (Math.abs(ev.deltaY || 0) < 4 && Math.abs(ev.deltaX || 0) < 4) return;
    var inBody = Boolean(sheetBody && ev.target && sheetBody.contains(ev.target));
    if (inBody && canSheetBodyScroll(ev.deltaY || 0)) return;
    closeSheet(false);
  }

  function onFolderWindowScroll() {
    if (!sheet || sheet.hidden || sheet.classList.contains("closing")) return;
    if (isWithinFolderGracePeriod()) return;
    closeSheet(false);
  }

  function onFolderTouchStart(ev) {
    if (!sheet || sheet.hidden || sheet.classList.contains("closing")) return;
    if (!ev.touches || ev.touches.length !== 1) {
      folderTouchActive = false;
      return;
    }
    var t = ev.touches[0];
    folderTouchActive = true;
    folderTouchStartX = t.clientX;
    folderTouchStartY = t.clientY;
    folderTouchInBody = Boolean(sheetBody && ev.target && sheetBody.contains(ev.target));
  }

  function onFolderTouchMove(ev) {
    if (!folderTouchActive || !sheet || sheet.hidden || sheet.classList.contains("closing")) return;
    if (isWithinFolderGracePeriod()) return;
    if (!ev.touches || ev.touches.length !== 1) return;
    var t = ev.touches[0];
    var dx = t.clientX - folderTouchStartX;
    var dy = t.clientY - folderTouchStartY;
    var dist = Math.hypot(dx, dy);
    if (dist < FOLDER_TOUCH_THRESHOLD_PX) return;
    /* Arah geser jari ke atas (dy < 0) berarti scroll isi ke bawah (deltaY > 0) */
    if (folderTouchInBody && canSheetBodyScroll(-dy)) return;
    folderTouchActive = false;
    closeSheet(false);
  }

  function onFolderTouchEnd() {
    folderTouchActive = false;
  }

  function attachFolderScrollDismiss() {
    if (folderScrollListenersBound) return;
    folderScrollListenersBound = true;
    window.addEventListener("wheel", onFolderWheel, { passive: true });
    window.addEventListener("scroll", onFolderWindowScroll, { passive: true });
    window.addEventListener("touchstart", onFolderTouchStart, { passive: true });
    window.addEventListener("touchmove", onFolderTouchMove, { passive: true });
    window.addEventListener("touchend", onFolderTouchEnd, { passive: true });
    window.addEventListener("touchcancel", onFolderTouchEnd, { passive: true });
  }

  function detachFolderScrollDismiss() {
    folderTouchActive = false;
    if (!folderScrollListenersBound) return;
    folderScrollListenersBound = false;
    window.removeEventListener("wheel", onFolderWheel);
    window.removeEventListener("scroll", onFolderWindowScroll);
    window.removeEventListener("touchstart", onFolderTouchStart);
    window.removeEventListener("touchmove", onFolderTouchMove);
    window.removeEventListener("touchend", onFolderTouchEnd);
    window.removeEventListener("touchcancel", onFolderTouchEnd);
  }

  function finalizeCloseSheet(skipRestoreFocus) {
    clearSheetTransitionTimers();
    detachFolderScrollDismiss();
    isFolderTransitioning = false;
    sheet.hidden = true;
    if (folderOverlay) folderOverlay.hidden = true;
    sheet.classList.remove("open", "closing", "is-flip-prep");
    sheet.style.transform = "";
    sheet.style.opacity = "";
    sheetBody.textContent = "";
    syncBackgroundInert();
    if (!skipRestoreFocus) restoreFocus(focusReturn.sheet);
  }

  function openSheet(folder, originEl) {
    clearSheetTransitionTimers();
    detachFolderScrollDismiss();
    isFolderTransitioning = true;
    sheetOpenedAt = Date.now();
    currentFolder = folder;
    activeFolderId = folder && folder.id ? String(folder.id) : "";
    activeFolderOriginEl = originEl || null;
    focusReturn.sheet = originEl || document.activeElement;

    sheetIcon.innerHTML = S.iconFor(folder.icon);
    sheetIcon.parentElement.setAttribute("data-color", folder.color);
    sheetTitle.textContent = typeof S.getLocalizedFolderName === "function" ? S.getLocalizedFolderName(folder) : folder.name;
    sheetSub.textContent = typeof S.getLocalizedFolderDesc === "function" ? S.getLocalizedFolderDesc(folder) : folder.desc;
    renderFolderBody(folder);
    resetWindowGeometry(sheet);
    sheet.style.transform = "";
    sheet.style.opacity = "";
    sheet.classList.remove("closing", "open");
    sheet.classList.add("is-flip-prep");

    if (folderOverlay) {
      folderOverlay.classList.remove("open");
      folderOverlay.hidden = false;
    }
    sheet.hidden = false;
    syncBackgroundInert();

    var useSimpleFade = isFolderReducedMotion();
    var sheetRect = sheet.getBoundingClientRect();
    lastSheetOpenRect = sheetRect && sheetRect.width > 0 && sheetRect.height > 0 ? sheetRect : null;
    if (!useSimpleFade) {
      var originRect = resolveFolderOriginRect(activeFolderOriginEl, activeFolderId);
      if (originRect && lastSheetOpenRect) {
        sheet.style.transform = computeFolderFlipTransform(originRect, lastSheetOpenRect);
        sheet.style.opacity = "0.2";
      }
    }

    sheetOpenRaf1 = window.requestAnimationFrame(function () {
      sheetOpenRaf1 = 0;
      if (sheet.hidden) return;
      sheetOpenRaf2 = window.requestAnimationFrame(function () {
        sheetOpenRaf2 = 0;
        if (sheet.hidden) return;
        sheet.classList.remove("is-flip-prep");
        sheet.style.transform = "";
        sheet.style.opacity = "";
        if (folderOverlay) folderOverlay.classList.add("open");
        sheet.classList.add("open");
        attachFolderScrollDismiss();
        if (useSimpleFade) {
          isFolderTransitioning = false;
        } else {
          sheetOpenDoneTimer = window.setTimeout(function () {
            sheetOpenDoneTimer = null;
            isFolderTransitioning = false;
          }, 290);
        }
      });
    });
    sheetClose.focus();
  }

  function closeSheet(skipRestoreFocus, immediate) {
    detachFolderScrollDismiss();
    if (sheet.hidden) return;
    if (!immediate && isFolderTransitioning && sheet.classList.contains("closing")) return;

    clearSheetTransitionTimers();

    if (immediate || isFolderReducedMotion()) {
      if (folderOverlay) folderOverlay.classList.remove("open");
      finalizeCloseSheet(skipRestoreFocus);
      return;
    }

    var wasTransitioning = isFolderTransitioning;
    isFolderTransitioning = true;
    var sheetRect = wasTransitioning && lastSheetOpenRect ? lastSheetOpenRect : sheet.getBoundingClientRect();
    var originRect = resolveFolderOriginRect(activeFolderOriginEl, activeFolderId);

    if (folderOverlay) folderOverlay.classList.remove("open");
    sheet.classList.remove("open", "is-flip-prep");
    sheet.classList.add("closing");

    if (originRect && sheetRect.width > 0 && sheetRect.height > 0) {
      sheet.style.transform = computeFolderFlipTransform(originRect, sheetRect);
      sheet.style.opacity = "0";
    } else {
      sheet.style.transform = "translate3d(0, 0, 0) scale(0.92)";
      sheet.style.opacity = "0";
    }

    var closed = false;
    function finishOnce() {
      if (closed) return;
      closed = true;
      finalizeCloseSheet(skipRestoreFocus);
    }

    sheetCloseTransitionHandler = function (ev) {
      if (ev.target !== sheet || ev.propertyName !== "transform") return;
      finishOnce();
    };
    sheet.addEventListener("transitionend", sheetCloseTransitionHandler);
    sheetCloseTimer = window.setTimeout(finishOnce, 290);
  }

  if (sheetClose) sheetClose.addEventListener("click", function () { closeSheet(false); });
  if (backdrop) backdrop.addEventListener("click", function () { closeSheet(false); });
  if (folderOverlay) {
    folderOverlay.addEventListener("click", function (ev) {
      if (ev.target === folderOverlay) closeSheet(false);
    });
  }

  function renderFolderBody(folder) {
    sheetTitle.textContent = typeof S.getLocalizedFolderName === "function" ? S.getLocalizedFolderName(folder) : folder.name;
    sheetSub.textContent = typeof S.getLocalizedFolderDesc === "function" ? S.getLocalizedFolderDesc(folder) : folder.desc;
    /* Hapus seluruh simpul anak lama beserta listener-nya sebelum merender ulang */
    while (sheetBody.firstChild) sheetBody.removeChild(sheetBody.firstChild);
    var grid = el('<div class="app-grid"></div>');
    var seenIds = {};
    if (folder.kind === "projects") {
      if (!projects.length) {
        grid.appendChild(el('<div class="empty-state"><h3>' + S.esc(S.t("noProjectsTitle")) + "</h3><p>" + S.esc(S.t("noProjectsDesc")) + "</p></div>"));
      }
      projects.forEach(function (p, i) {
        if (!p || seenIds[p.id]) return;
        seenIds[p.id] = true;
        grid.appendChild(projectTile(p, i));
      });
      sheetBody.appendChild(grid);
      return;
    }
    (folder.tools || []).forEach(function (t, i) {
      if (!t || seenIds[t.id]) return;
      seenIds[t.id] = true;
      grid.appendChild(toolTile(folder, t, i));
    });
    if (!grid.children.length) {
      grid.appendChild(el('<div class="empty-state"><h3>' + S.esc(S.t("emptyFolderTitle")) + "</h3><p>" + S.esc(S.t("emptyFolderDesc")) + "</p></div>"));
    }
    sheetBody.appendChild(grid);
    sheetBody.scrollTop = 0;
  }

  /* ---------- Tampilan tool ---------- */

  function openTool(folder, tool) {
    if (isItemComingSoon(tool)) return;
    if (tool.type === "method") {
      closeSheet(true, true);
      openMethodWindow(tool);
      return;
    }
    var localUrl = resolveLocalToolUrl(tool);
    if (localUrl) {
      closeSheet(true, true);
      openLocalWindow(tool.name, localUrl, tool.icon, isNewTabAllowed(tool));
      return;
    }
    if (tool.type === "local" && tool.url) {
      closeSheet(true, true);
      openLocalWindow(tool.name, tool.url, tool.icon, isNewTabAllowed(tool));
      return;
    }
    if ((tool.type === "external" || tool.type === "link") && tool.url && /^https?:\/\//i.test(tool.url)) {
      closeSheet(true, true);
      openExternalRedirect(tool.name, tool.url, tool.id === "flowink" ? "flowink" : tool.icon);
      return;
    }
    var localizedFolderName = typeof S.getLocalizedFolderName === "function" ? S.getLocalizedFolderName(folder) : folder.name;
    sheetTitle.textContent = tool.name;
    sheetSub.textContent = localizedFolderName;
    sheetBody.innerHTML = "";
    var view = el('<div class="tool-view"></div>');
    var back = el('<div class="btn-row" style="margin-top:0"><button type="button" class="btn btn-secondary">' + S.esc(S.t("back")) + " - " + S.esc(localizedFolderName) + "</button></div>");
    back.querySelector("button").addEventListener("click", function () { renderFolderBody(folder); });
    view.appendChild(back);
    var mount = el("<div></div>");
    view.appendChild(mount);
    sheetBody.appendChild(view);

    var lazyLoadMap = {
      "tiktok-downloader": { src: "scripts/tools-tiktok.js", ready: function () { return Boolean(window.TikTokTools); }, run: function () { window.TikTokTools.renderDownloader(mount); } },
      "tiktok-analyzer": { src: "scripts/tools-tiktok.js", ready: function () { return Boolean(window.TikTokTools); }, run: function () { window.TikTokTools.renderAnalyzer(mount); } },
      "ffmpeg": { src: "scripts/ffmpeg-engine.js", ready: function () { return Boolean(window.FFmpegTools); }, run: function () { window.FFmpegTools.renderJob(mount, tool); } }
    };
    var lazyEntry = lazyLoadMap[tool.type];

    if (lazyEntry) {
      if (lazyEntry.ready()) {
        lazyEntry.run();
      } else {
        mount.innerHTML = '<p class="tool-status" role="status">' + S.esc(S.t("loadingApp")) + "</p>";
        loadScriptOnce(lazyEntry.src).then(function () {
          if (!mount.isConnected) return;
          mount.innerHTML = "";
          if (lazyEntry.ready()) {
            lazyEntry.run();
            enhanceFileInputs(sheetBody);
          }
        }).catch(function () {
          if (!mount.isConnected) return;
          mount.innerHTML = '<p class="tool-error" role="alert">Gagal memuat modul tool. Coba lagi.</p>';
        });
      }
    } else if (tool.type === "link") {
      var html = '<div><p class="tool-intro">' + S.esc(tool.desc) + "</p>" +
        '<div class="btn-row">';
      if (tool.url) html += '<a class="btn" href="' + S.esc(tool.url) + '" target="_blank" rel="noopener noreferrer">' + S.esc(S.t("open")) + " " + S.esc(tool.name) + "</a>";
      if (tool.repo) html += '<a class="btn btn-secondary" href="' + S.esc(tool.repo) + '" target="_blank" rel="noopener noreferrer">Lihat Repo</a>';
      html += "</div></div>";
      mount.appendChild(el(html));
    } else {
      mount.appendChild(el(
        '<div><p class="tool-note">' + S.esc(tool.note || S.t("comingSoon")) + "</p>" +
        '<p class="tool-intro">Tool ini masih dalam pengembangan.</p></div>'
      ));
    }
    enhanceFileInputs(sheetBody);
    sheetBody.scrollTop = 0;
  }

  var lazyScriptCache = {};

  function loadScriptOnce(src) {
    if (lazyScriptCache[src]) return lazyScriptCache[src];
    lazyScriptCache[src] = new Promise(function (resolve, reject) {
      var scriptEl = document.createElement("script");
      scriptEl.src = src;
      scriptEl.defer = true;
      scriptEl.onload = function () { resolve(); };
      scriptEl.onerror = function () {
        delete lazyScriptCache[src];
        reject(new Error("Script load failed: " + src));
      };
      document.head.appendChild(scriptEl);
    });
    return lazyScriptCache[src];
  }

  /* ---------- Pengubah Otomatis Input Upload File Kustom (Drag & Drop + Status) ---------- */

  var fileDropCounter = 0;
  var UPLOAD_SVG =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>' +
      '<polyline points="17 8 12 3 7 8"/>' +
      '<line x1="12" y1="3" x2="12" y2="15"/>' +
    "</svg>";

  function formatFileSize(bytes) {
    if (!bytes || bytes < 0) return "";
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1048576) return (bytes / 1024).toFixed(1).replace(".", ",") + " KB";
    return (bytes / 1048576).toFixed(1).replace(".", ",") + " MB";
  }

  function updateDropzoneStatus(input, zone, statusEl) {
    if (!input || !zone || !statusEl) return;
    var files = input.files;
    var emptyText = statusEl.getAttribute("data-empty-text") || "Belum ada berkas dipilih";
    if (!files || !files.length) {
      statusEl.textContent = emptyText;
      zone.classList.remove("is-has-file");
      return;
    }
    if (files.length === 1) {
      var sz = formatFileSize(files[0].size);
      statusEl.textContent = sz ? (files[0].name + " (" + sz + ")") : files[0].name;
    } else {
      statusEl.textContent = files.length + " berkas dipilih: " + files[0].name + " ...";
    }
    zone.classList.add("is-has-file");
  }

  function bindDropzoneEvents(zone, input, statusEl) {
    if (!zone || !input || zone.getAttribute("data-drop-bound") === "1") return;
    zone.setAttribute("data-drop-bound", "1");

    input.addEventListener("change", function () {
      updateDropzoneStatus(input, zone, statusEl);
    });

    ["dragenter", "dragover"].forEach(function (evName) {
      zone.addEventListener(evName, function (ev) {
        ev.preventDefault();
        ev.stopPropagation();
        zone.classList.add("is-dragover");
      });
    });

    ["dragleave", "dragend"].forEach(function (evName) {
      zone.addEventListener(evName, function (ev) {
        if (ev.target === zone || !zone.contains(ev.relatedTarget)) {
          zone.classList.remove("is-dragover");
        }
      });
    });

    zone.addEventListener("drop", function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
      zone.classList.remove("is-dragover");
      var dropped = ev.dataTransfer && ev.dataTransfer.files;
      if (!dropped || !dropped.length) return;
      try {
        var dt = new DataTransfer();
        var limit = input.multiple ? dropped.length : 1;
        for (var i = 0; i < limit; i++) dt.items.add(dropped[i]);
        input.files = dt.files;
        updateDropzoneStatus(input, zone, statusEl);
        input.dispatchEvent(new Event("change", { bubbles: true }));
      } catch (e) {
        updateDropzoneStatus({ files: dropped }, zone, statusEl);
      }
    });
  }

  function enhanceFileInputs(root) {
    var scope = root || document;
    var inputs = scope.querySelectorAll('input[type="file"]:not([data-file-enhanced="1"])');
    inputs.forEach(function (input) {
      input.setAttribute("data-file-enhanced", "1");
      var existingZone = input.closest("[data-file-dropzone]");
      if (existingZone) {
        input.classList.add("file-drop-input");
        var existingStatus = existingZone.querySelector(".file-drop-status");
        bindDropzoneEvents(existingZone, input, existingStatus);
        updateDropzoneStatus(input, existingZone, existingStatus);
        return;
      }

      if (!input.id) {
        fileDropCounter += 1;
        input.id = "awan-file-" + fileDropCounter;
      }
      var isMulti = !!input.multiple;
      var zone = document.createElement("div");
      zone.className = "file-dropzone";
      zone.setAttribute("data-file-dropzone", "auto");

      var surface = document.createElement("label");
      surface.className = "file-drop-surface";
      surface.setAttribute("for", input.id);
      surface.innerHTML =
        '<span class="file-drop-icon" aria-hidden="true">' + UPLOAD_SVG + "</span>" +
        '<span class="file-drop-body">' +
          '<span class="file-drop-head">' +
            '<span class="file-drop-cta">Pilih berkas</span>' +
            '<span class="file-drop-hint">' +
              (isMulti ? "Seret beberapa berkas ke sini atau klik untuk memilih" : "Seret berkas ke sini atau klik untuk memilih") +
            "</span>" +
          "</span>" +
          '<span class="file-drop-status" data-empty-text="Belum ada berkas dipilih">Belum ada berkas dipilih</span>' +
        "</span>";

      var parent = input.parentNode;
      if (parent) {
        parent.insertBefore(zone, input);
        input.classList.add("file-drop-input");
        zone.appendChild(input);
        zone.appendChild(surface);
        var statusEl = surface.querySelector(".file-drop-status");
        bindDropzoneEvents(zone, input, statusEl);
        updateDropzoneStatus(input, zone, statusEl);
      }
    });
  }

  window.AwanFileUI = { enhance: enhanceFileInputs };

  if (sheetBody && typeof MutationObserver === "function") {
    var sheetFileObserver = new MutationObserver(function () {
      enhanceFileInputs(sheetBody);
    });
    sheetFileObserver.observe(sheetBody, { childList: true, subtree: true });
  }

  /* ---------- Dialog detail proyek, Tentang, Pengaturan, dan Bantuan ---------- */

  function resetWindowGeometry(winEl) {
    winEl.style.left = "";
    winEl.style.top = "";
    winEl.style.width = "";
    winEl.style.height = "";
    winEl.style.transform = "";
    winEl.style.margin = "";
  }

  function openDialog(dlg, key) {
    if (!dlg) return;
    if (key) focusReturn[key] = document.activeElement;
    resetWindowGeometry(dlg);
    dlg.classList.remove("closing");
    if (dlg.open) {
      try { dlg.close(); } catch (e) {}
    }
    try {
      if (isDesktop()) {
        if (typeof dlg.show === "function") dlg.show();
      } else if (typeof dlg.showModal === "function") {
        dlg.showModal();
      }
    } catch (e) {
      if (!dlg.open && typeof dlg.show === "function") {
        try { dlg.show(); } catch (err) {}
      }
    }
    syncBackgroundInert();
    syncShelfActive();
  }

  function closeDialogAnimated(dlg, key) {
    if (!dlg || !dlg.open) return;
    function finish() {
      dlg.classList.remove("closing");
      if (dlg.open) {
        try { dlg.close(); } catch (e) {}
      }
      if (dlg === dialog) dialogMode = "";
      syncBackgroundInert();
      syncShelfActive();
      if (key) restoreFocus(focusReturn[key]);
    }
    if (!isDesktop() || reducedMotion) {
      finish();
      return;
    }
    if (dlg.classList.contains("closing")) return;
    dlg.classList.add("closing");
    window.setTimeout(finish, 220);
  }

  function openProjectDialog(p) {
    if (!dialog || !dialogBody) return;
    dialogMode = "project";
    var tags = (p.tags || []).map(function (t) { return '<span class="tag">' + S.esc(t) + "</span>"; }).join("");
    var links = (p.links || []).map(function (l) {
      return '<a class="btn btn-secondary" href="' + S.esc(l.url) + '" target="_blank" rel="noopener noreferrer">' + S.esc(l.label) + "</a>";
    }).join("");
    var titleEl = document.getElementById("dialog-title");
    if (titleEl) titleEl.textContent = p.name;
    dialogBody.setAttribute("dir", "ltr");
    dialogBody.innerHTML =
      '<p><span class="badge ' + S.statusClass(p.status) + '">' + S.esc(p.status) + "</span> " +
      '<span class="tag tag-cat plain">' + S.esc(p.category) + "</span></p>" +
      "<p>" + S.esc(p.long || p.short) + "</p>" +
      (tags ? "<p>" + tags + "</p>" : "") +
      (links ? '<div class="dialog-links">' + links + "</div>" : "");
    openDialog(dialog, "dialog");
    if (dialogClose) dialogClose.focus();
  }

  function renderAboutDialogContent() {
    if (!dialogBody) return;
    var activeLang = S.resolveLang(S.loadLang());
    var localized = typeof S.getLocalizedAbout === "function"
      ? S.getLocalizedAbout(siteConfig, activeLang)
      : {
          title: ((siteConfig && siteConfig.texts && siteConfig.texts.aboutTitle) || S.FALLBACK_SITE.texts.aboutTitle),
          body: ((siteConfig && siteConfig.texts && siteConfig.texts.aboutBody) || S.FALLBACK_SITE.texts.aboutBody),
          lang: activeLang
        };
    var titleEl = document.getElementById("dialog-title");
    if (titleEl) titleEl.textContent = localized.title || (S.t("about") + " Awan");
    dialogBody.setAttribute("dir", activeLang === "ar" ? "rtl" : "ltr");
    var bodyRaw = String(localized.body || S.FALLBACK_SITE.texts.aboutBody);
    var paras = bodyRaw.split(/\n\s*\n/).map(function (seg) { return seg.trim(); }).filter(Boolean);
    dialogBody.innerHTML = paras.map(function (para) {
      return "<p>" + S.esc(para).replace(/\n/g, "<br>") + "</p>";
    }).join("");
  }

  function openAboutDialog() {
    if (!dialog || !dialogBody) return;
    dialogMode = "about";
    renderAboutDialogContent();
    openDialog(dialog, "dialog");
    if (dialogClose) dialogClose.focus();
  }

  if (dialogClose) dialogClose.addEventListener("click", function () { closeDialogAnimated(dialog, "dialog"); });
  if (dialog) {
    dialog.addEventListener("click", function (ev) {
      if (!isDesktop() && ev.target === dialog) closeDialogAnimated(dialog, "dialog");
    });
    dialog.addEventListener("close", function () {
      dialogMode = "";
      syncBackgroundInert();
      syncShelfActive();
    });
  }

  /* ---------- Launcher ---------- */

  function canonicalAppKey(entry) {
    if (entry.kind === "project" && entry.project.id === "awan-method-studio") return "method";
    if (entry.kind === "tool" && (entry.tool.id === "tiktok-method" || entry.tool.type === "method")) return "method";
    if (entry.kind === "project" && entry.project.id === "flowink") return "flowink";
    if (entry.kind === "tool" && entry.tool.id === "flowink") return "flowink";
    return entry.kind + ":" + (entry.kind === "project" ? entry.project.id : entry.tool.id);
  }

  function allApps() {
    var list = [];
    var seen = {};
    function push(entry) {
      var ck = canonicalAppKey(entry);
      if (seen[ck]) return;
      seen[ck] = true;
      list.push(entry);
    }
    projects.forEach(function (p) { push({ kind: "project", project: p }); });
    folders.forEach(function (f) {
      if (f.kind !== "tools") return;
      (f.tools || []).forEach(function (t) { push({ kind: "tool", folder: f, tool: t }); });
    });
    return list;
  }

  function openAppEntry(entry) {
    var target = entry.kind === "project" ? entry.project : entry.tool;
    if (isItemComingSoon(target)) return;
    closeLauncher(true);
    if (entry.kind === "project") {
      openProjectItem(entry.project);
    } else if (entry.tool.type === "method") {
      openMethodWindow(entry.tool);
    } else if (resolveLocalToolUrl(entry.tool)) {
      openLocalWindow(entry.tool.name, resolveLocalToolUrl(entry.tool), entry.tool.icon, isNewTabAllowed(entry.tool));
    } else if (entry.tool.type === "local" && entry.tool.url) {
      openLocalWindow(entry.tool.name, entry.tool.url, entry.tool.icon, isNewTabAllowed(entry.tool));
    } else if ((entry.tool.type === "external" || entry.tool.type === "link") && entry.tool.url && /^https?:\/\//i.test(entry.tool.url)) {
      openExternalRedirect(entry.tool.name, entry.tool.url, entry.tool.id === "flowink" ? "flowink" : entry.tool.icon);
    } else {
      openSheet(entry.folder);
      openTool(entry.folder, entry.tool);
    }
  }

  function launcherRow(entry) {
    var isProject = entry.kind === "project";
    var isMethod = isProject
      ? entry.project.id === "awan-method-studio"
      : (entry.tool.icon === "spark" || entry.tool.type === "method");
    var color = isProject
      ? (isMethod ? "pink" : (CATEGORY_COLOR[entry.project.category] || "violet"))
      : (entry.folder.color || "violet");
    var iconKey = isProject
      ? projectIconKey(entry.project)
      : (entry.tool.icon === "spark" ? "method" : (entry.tool.id === "flowink" ? "flowink" : entry.tool.icon));
    var name = isProject ? entry.project.name : entry.tool.name;
    var desc = isProject ? (entry.project.short || entry.project.long || "") : (entry.tool.desc || "");
    var catLabel = isProject
      ? S.t("folderProyek")
      : (typeof S.getLocalizedFolderName === "function" ? S.getLocalizedFolderName(entry.folder) : entry.folder.name);
    var isSoon = isProject ? isItemComingSoon(entry.project) : isItemComingSoon(entry.tool);
    var row = el(
      '<button type="button" class="launcher-item' + (isSoon ? " is-soon" : "") + '" data-color="' + S.esc(color) + '">' +
      '<span class="launcher-item-icon" aria-hidden="true">' + S.iconFor(iconKey) + "</span>" +
      '<span class="launcher-item-info">' +
      '<span class="launcher-item-name">' + S.esc(name) + "</span>" +
      '<span class="launcher-item-desc">' + S.esc(desc) + "</span>" +
      "</span>" +
      '<span class="launcher-item-meta">' +
      (isSoon ? '<span class="launcher-soon-pill">' + S.esc(S.t("comingSoon")) + "</span>" : "") +
      '<span class="launcher-cat-pill">' + S.esc(catLabel) + "</span>" +
      "</span>" +
      "</button>"
    );
    row.setAttribute("aria-label", name + " - " + catLabel + (isSoon ? (" (" + S.t("comingSoon") + ")") : ""));
    if (isSoon) row.setAttribute("aria-disabled", "true");
    row.addEventListener("click", function () {
      if (isSoon) return;
      recordOpen(isProject ? ("p:" + entry.project.id) : ("t:" + entry.tool.id));
      openAppEntry(entry);
    });
    return row;
  }

  function renderLauncherGrid() {
    var q = launcherSearch.value.trim().toLowerCase();
    launcherGrid.innerHTML = "";
    var hits = allApps().filter(function (e) {
      if (!q) return true;
      var folderLocName = e.kind === "tool" && typeof S.getLocalizedFolderName === "function" ? S.getLocalizedFolderName(e.folder) : "";
      var hay = e.kind === "project"
        ? (e.project.name + " " + e.project.short + " " + e.project.category + " " + S.t("folderProyek") + " " + (e.project.tags || []).join(" ")).toLowerCase()
        : (e.tool.name + " " + e.tool.desc + " " + e.folder.name + " " + folderLocName).toLowerCase();
      return hay.indexOf(q) !== -1;
    });
    launcherEmpty.hidden = hits.length !== 0;
    hits.forEach(function (e) {
      launcherGrid.appendChild(launcherRow(e));
    });
  }

  var launcherCloseTimer = null;
  function openLauncher() {
    focusReturn.launcher = document.activeElement;
    if (launcherCloseTimer) {
      window.clearTimeout(launcherCloseTimer);
      launcherCloseTimer = null;
      var panel = launcher.querySelector(".launcher-panel");
      panel.classList.remove("closing");
      panel.style.transformOrigin = "";
      launcherSearch.value = "";
    }
    launcher.hidden = false;
    syncBackgroundInert();
    syncShelfActive();
    renderLauncherGrid();
    launcherSearch.focus();
  }

  function closeLauncher(skipRestoreFocus) {
    if (launcher.hidden) return;
    if (reducedMotion) {
      launcher.hidden = true;
      launcherSearch.value = "";
      syncBackgroundInert();
      syncShelfActive();
      if (!skipRestoreFocus) restoreFocus(focusReturn.launcher);
      return;
    }
    if (launcherCloseTimer) return;
    var panel = launcher.querySelector(".launcher-panel");
    var btn = launcherOpenBtn.getBoundingClientRect();
    var pr = panel.getBoundingClientRect();
    panel.style.transformOrigin =
      (btn.left + btn.width / 2 - pr.left).toFixed(1) + "px " +
      (btn.top + btn.height / 2 - pr.top).toFixed(1) + "px";
    panel.classList.add("closing");
    launcherCloseTimer = window.setTimeout(function () {
      launcherCloseTimer = null;
      panel.classList.remove("closing");
      panel.style.transformOrigin = "";
      launcher.hidden = true;
      launcherSearch.value = "";
      syncBackgroundInert();
      syncShelfActive();
      if (!skipRestoreFocus) restoreFocus(focusReturn.launcher);
    }, 200);
  }

  if (launcherOpenBtn) {
    launcherOpenBtn.addEventListener("click", function () {
      if (launcher && !launcher.hidden) closeLauncher(false);
      else openLauncher();
    });
  }
  if (launcherCloseBtn) launcherCloseBtn.addEventListener("click", function () { closeLauncher(false); });
  if (launcherBackdrop) launcherBackdrop.addEventListener("click", function () { closeLauncher(false); });
  if (launcher) {
    launcher.addEventListener("click", function (ev) {
      if (ev.target === launcher || ev.target === launcherBackdrop) closeLauncher(false);
    });
  }
  if (launcherSearch) launcherSearch.addEventListener("input", renderLauncherGrid);

  /* ---------- Popup pengaturan publik ---------- */

  if (settingsOpenBtn) {
    settingsOpenBtn.addEventListener("click", function () {
      if (!settingsDialog) return;
      if (settingsDialog.open) {
        closeDialogAnimated(settingsDialog, "settings");
        return;
      }
      renderPaletteSwatches();
      if (langSelect) langSelect.value = S.loadLang();
      openDialog(settingsDialog, "settings");
      if (settingsDialogCloseBtn) settingsDialogCloseBtn.focus();
    });
  }
  if (settingsCloseBtn) settingsCloseBtn.addEventListener("click", function () { closeDialogAnimated(settingsDialog, "settings"); });
  if (settingsDialogCloseBtn) settingsDialogCloseBtn.addEventListener("click", function () { closeDialogAnimated(settingsDialog, "settings"); });
  if (settingsDialog) {
    settingsDialog.addEventListener("click", function (ev) {
      if (!isDesktop() && ev.target === settingsDialog) closeDialogAnimated(settingsDialog, "settings");
    });
    settingsDialog.addEventListener("close", function () {
      syncBackgroundInert();
      syncShelfActive();
    });
  }

  if (shelfMethodBtn) {
    shelfMethodBtn.addEventListener("click", function () {
      if (methodWindow && !methodWindow.hidden) closeMethodWindow();
      else openMethodWindow();
    });
  }

  /* ---------- Dialog Bantuan dan Tentang ---------- */

  if (aboutOpenBtn) {
    aboutOpenBtn.addEventListener("click", function () {
      if (dialog && dialog.open && dialogMode === "about") closeDialogAnimated(dialog, "dialog");
      else openAboutDialog();
    });
  }
  /* ---------- Interactive Spotlight Tour (Tombol Bantuan '?') ---------- */

  var tourActiveSteps = [];
  var tourIndex = 0;
  var tourTriggerEl = null;
  var tourRepositionRaf = 0;
  var tourSpotAnimRaf = 0;
  var tourSpotCurrent = null;
  var tourScrollTimers = [];

  function isTourActive() {
    return Boolean(tourLayer && !tourLayer.hidden);
  }

  function isTourReducedMotion() {
    return Boolean(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }

  function isTourTargetVisible(el) {
    if (!el || !document.contains(el)) return false;
    if (el.hidden || (el.closest && el.closest("[hidden]"))) return false;
    var cs = window.getComputedStyle(el);
    if (!cs || cs.display === "none" || cs.visibility === "hidden" || Number(cs.opacity) === 0) return false;
    var rect = el.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  }

  var TOUR_STEPS_DEF = [
    {
      id: "folders",
      resolveTarget: function () {
        var tiles = document.querySelectorAll("#folder-tiles .folder-tile");
        for (var i = 0; i < tiles.length; i++) {
          if (isTourTargetVisible(tiles[i])) return tiles[i];
        }
        var wrap = document.getElementById("folder-tiles");
        return isTourTargetVisible(wrap) ? wrap : null;
      },
      titleKey: "tourStep1Title",
      descKey: "tourStep1Desc",
      pad: 8
    },
    {
      id: "frequent",
      resolveTarget: function () {
        var el = document.querySelector(".frequent-strip");
        return isTourTargetVisible(el) ? el : null;
      },
      titleKey: "tourStep2Title",
      descKey: "tourStep2Desc",
      pad: 8
    },
    {
      id: "launcher",
      resolveTarget: function () {
        var el = document.getElementById("launcher-open");
        return isTourTargetVisible(el) ? el : null;
      },
      titleKey: "tourStep3Title",
      descKey: "tourStep3Desc",
      pad: 6,
      preferAbove: true
    },
    {
      id: "method",
      resolveTarget: function () {
        var el = document.getElementById("shelf-method");
        return isTourTargetVisible(el) ? el : null;
      },
      titleKey: "tourStep4Title",
      descKey: "tourStep4Desc",
      pad: 6,
      preferAbove: true
    },
    {
      id: "settings",
      resolveTarget: function () {
        var el = document.getElementById("settings-open");
        return isTourTargetVisible(el) ? el : null;
      },
      titleKey: "tourStep5Title",
      descKey: "tourStep5Desc",
      pad: 6,
      preferAbove: true
    }
  ];

  function clearTourTimers() {
    while (tourScrollTimers.length) {
      window.clearTimeout(tourScrollTimers.pop());
    }
    if (tourRepositionRaf) {
      window.cancelAnimationFrame(tourRepositionRaf);
      tourRepositionRaf = 0;
    }
    if (tourSpotAnimRaf) {
      window.cancelAnimationFrame(tourSpotAnimRaf);
      tourSpotAnimRaf = 0;
    }
  }

  function computeSpotlightRadiusNum(el, pad, w, h) {
    var maxR = Math.max(0, Math.min(w, h) / 2);
    try {
      var raw = window.getComputedStyle(el).borderRadius || "16px";
      var first = parseFloat(raw);
      if (!isFinite(first) || first <= 0) return Math.min(12, maxR);
      if ((raw.indexOf("%") !== -1 && first >= 45) || first >= 40) return maxR;
      return Math.min(Math.round(first + Math.min(pad || 6, 6)), maxR);
    } catch (_) {
      return Math.min(16, maxR);
    }
  }

  /* Kurva Material 3 Emphasized cubic-bezier(0.2, 0, 0, 1) */
  function easeEmphasized(t) {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    var u = t;
    for (var i = 0; i < 5; i++) {
      var inv = 1 - u;
      var x = 3 * inv * inv * u * 0.2 + u * u * u;
      var dx = 0.6 * inv * inv - 1.2 * inv * u + 3 * u * u;
      if (Math.abs(dx) < 1e-5) break;
      u = Math.max(0, Math.min(1, u - (x - t) / dx));
    }
    var invU = 1 - u;
    return 3 * invU * u * u + u * u * u;
  }

  function applySpotlightRect(r) {
    var rx = Math.round(r.x);
    var ry = Math.round(r.y);
    var rw = Math.max(0, Math.round(r.w));
    var rh = Math.max(0, Math.round(r.h));
    var rr = Math.max(0, Math.min(Math.round(r.r), Math.floor(Math.min(rw, rh) / 2)));
    if (tourCutoutRect) {
      tourCutoutRect.setAttribute("x", String(rx));
      tourCutoutRect.setAttribute("y", String(ry));
      tourCutoutRect.setAttribute("width", String(rw));
      tourCutoutRect.setAttribute("height", String(rh));
      tourCutoutRect.setAttribute("rx", String(rr));
      tourCutoutRect.setAttribute("ry", String(rr));
    }
    if (tourSpotlight) {
      tourSpotlight.style.width = rw + "px";
      tourSpotlight.style.height = rh + "px";
      tourSpotlight.style.borderRadius = rr + "px";
      tourSpotlight.style.transform = "translate3d(" + rx + "px, " + ry + "px, 0)";
    }
    tourSpotCurrent = { x: r.x, y: r.y, w: r.w, h: r.h, r: r.r };
  }

  function animateSpotlightTo(targetRect, animate) {
    if (tourSpotAnimRaf) {
      window.cancelAnimationFrame(tourSpotAnimRaf);
      tourSpotAnimRaf = 0;
    }
    if (!animate || !tourSpotCurrent || isTourReducedMotion()) {
      applySpotlightRect(targetRect);
      return;
    }
    var from = {
      x: tourSpotCurrent.x,
      y: tourSpotCurrent.y,
      w: tourSpotCurrent.w,
      h: tourSpotCurrent.h,
      r: tourSpotCurrent.r
    };
    var startTime = window.performance && window.performance.now ? window.performance.now() : Date.now();
    var duration = 240;
    function tick(now) {
      var ts = typeof now === "number" ? now : Date.now();
      var elapsed = Math.max(0, ts - startTime);
      var t = Math.min(1, elapsed / duration);
      var k = easeEmphasized(t);
      applySpotlightRect({
        x: from.x + (targetRect.x - from.x) * k,
        y: from.y + (targetRect.y - from.y) * k,
        w: from.w + (targetRect.w - from.w) * k,
        h: from.h + (targetRect.h - from.h) * k,
        r: from.r + (targetRect.r - from.r) * k
      });
      if (t < 1 && isTourActive()) {
        tourSpotAnimRaf = window.requestAnimationFrame(tick);
      } else {
        tourSpotAnimRaf = 0;
      }
    }
    tourSpotAnimRaf = window.requestAnimationFrame(tick);
  }

  function updateTourCopy() {
    if (!isTourActive() || !tourActiveSteps.length) return;
    var step = tourActiveSteps[tourIndex];
    if (!step) return;
    var isFirst = tourIndex === 0;
    var isLast = tourIndex === tourActiveSteps.length - 1;
    if (tourStepBadge) tourStepBadge.textContent = (tourIndex + 1) + " / " + tourActiveSteps.length;
    if (tourTitle) tourTitle.textContent = S.t(step.titleKey);
    if (tourDesc) tourDesc.textContent = S.t(step.descKey);
    if (tourSkipBtn) tourSkipBtn.textContent = S.t("tourSkip");
    if (tourBackBtn) {
      tourBackBtn.textContent = S.t("tourBack");
      tourBackBtn.hidden = isFirst;
    }
    if (tourNextBtn) tourNextBtn.textContent = isLast ? S.t("tourFinish") : S.t("tourNext");
    if (tourCloseBtn) {
      var closeLabel = S.t("tourClose");
      tourCloseBtn.setAttribute("aria-label", closeLabel);
      tourCloseBtn.setAttribute("title", closeLabel);
    }
  }

  function positionSpotlightTour(shouldScroll) {
    if (!isTourActive() || !tourActiveSteps.length) return;
    var step = tourActiveSteps[tourIndex];
    var target = step ? step.resolveTarget() : null;
    if (!target) {
      tourActiveSteps.splice(tourIndex, 1);
      if (!tourActiveSteps.length) {
        stopSpotlightTour(true);
        return;
      }
      if (tourIndex >= tourActiveSteps.length) tourIndex = tourActiveSteps.length - 1;
      updateTourCopy();
      positionSpotlightTour(shouldScroll);
      return;
    }

    var vw = window.innerWidth || document.documentElement.clientWidth || 1024;
    var vh = window.innerHeight || document.documentElement.clientHeight || 768;
    var inShelf = Boolean(target.closest && target.closest(".shelf"));
    var rect = target.getBoundingClientRect();

    if (shouldScroll && !inShelf) {
      var offScreen = rect.top < 24 || rect.bottom > vh - 96 || rect.left < 8 || rect.right > vw - 8;
      if (offScreen && typeof target.scrollIntoView === "function") {
        try {
          target.scrollIntoView({
            behavior: isTourReducedMotion() ? "auto" : "smooth",
            block: "center",
            inline: "nearest"
          });
        } catch (_) {
          target.scrollIntoView();
        }
        clearTourTimers();
        tourScrollTimers.push(window.setTimeout(function () { positionSpotlightTour(false); }, 140));
        tourScrollTimers.push(window.setTimeout(function () { positionSpotlightTour(false); }, 360));
        rect = target.getBoundingClientRect();
      }
    }

    var pad = step.pad || 8;
    var spotLeft = Math.max(4, rect.left - pad);
    var spotTop = Math.max(4, rect.top - pad);
    var spotWidth = Math.max(24, Math.min(vw - 8, rect.width + pad * 2));
    var spotHeight = Math.max(24, Math.min(vh - 8, rect.height + pad * 2));
    if (spotLeft + spotWidth > vw - 4) spotLeft = Math.max(4, vw - 4 - spotWidth);
    if (spotTop + spotHeight > vh - 4) spotTop = Math.max(4, vh - 4 - spotHeight);

    var targetSpot = {
      x: spotLeft,
      y: spotTop,
      w: spotWidth,
      h: spotHeight,
      r: computeSpotlightRadiusNum(target, pad, spotWidth, spotHeight)
    };
    animateSpotlightTo(targetSpot, Boolean(shouldScroll));

    if (tourCard) {
      var margin = 12;
      var gap = 14;
      var cardRect = tourCard.getBoundingClientRect();
      var cardW = cardRect.width || Math.min(352, vw - margin * 2);
      var cardH = cardRect.height || 180;
      var spotRight = spotLeft + spotWidth;
      var spotBottom = spotTop + spotHeight;
      var spaceBelow = vh - spotBottom - gap - margin;
      var spaceAbove = spotTop - gap - margin;
      var spaceRight = vw - spotRight - gap - margin;
      var spaceLeft = spotLeft - gap - margin;

      var cardLeft = spotLeft + (spotWidth / 2) - (cardW / 2);
      var cardTop = spotBottom + gap;

      if (step.preferAbove || inShelf) {
        if (spaceAbove >= cardH) {
          cardTop = spotTop - cardH - gap;
        } else if (spaceBelow >= cardH) {
          cardTop = spotBottom + gap;
        } else {
          cardTop = Math.max(margin, spotTop - cardH - gap);
        }
      } else if (spaceBelow >= cardH) {
        cardTop = spotBottom + gap;
      } else if (spaceAbove >= cardH) {
        cardTop = spotTop - cardH - gap;
      } else if (spaceRight >= cardW) {
        cardLeft = spotRight + gap;
        cardTop = spotTop + (spotHeight / 2) - (cardH / 2);
      } else if (spaceLeft >= cardW) {
        cardLeft = spotLeft - cardW - gap;
        cardTop = spotTop + (spotHeight / 2) - (cardH / 2);
      } else {
        cardTop = spaceAbove > spaceBelow ? margin : (vh - cardH - margin);
      }

      cardLeft = Math.max(margin, Math.min(vw - cardW - margin, cardLeft));
      cardTop = Math.max(margin, Math.min(vh - cardH - margin, cardTop));
      tourCard.style.transform = "translate3d(" + Math.round(cardLeft) + "px, " + Math.round(cardTop) + "px, 0)";
    }
  }

  function scheduleTourReposition() {
    if (!isTourActive() || tourRepositionRaf) return;
    tourRepositionRaf = window.requestAnimationFrame(function () {
      tourRepositionRaf = 0;
      positionSpotlightTour(false);
    });
  }

  function goToTourStep(nextIdx) {
    if (!tourActiveSteps.length) return;
    if (nextIdx < 0) return;
    if (nextIdx >= tourActiveSteps.length) {
      stopSpotlightTour(true);
      return;
    }
    tourIndex = nextIdx;
    updateTourCopy();
    positionSpotlightTour(true);
  }

  function startSpotlightTour() {
    if (!tourLayer || !tourCard || !tourSpotlight) return;
    if (cover && !cover.hidden) return;

    /* Tutup overlay/modal lain agar elemen hub terlihat jelas */
    if (sheet && !sheet.hidden) closeSheet(true, true);
    closeLauncher(true);
    if (dialog && dialog.open) dialog.close();
    if (settingsDialog && settingsDialog.open) settingsDialog.close();
    if (methodWindow && !methodWindow.hidden) closeMethodWindow();

    tourActiveSteps = [];
    for (var i = 0; i < TOUR_STEPS_DEF.length; i++) {
      if (TOUR_STEPS_DEF[i].resolveTarget()) {
        tourActiveSteps.push(TOUR_STEPS_DEF[i]);
      }
    }
    if (!tourActiveSteps.length) return;

    tourTriggerEl = document.activeElement || helpOpenBtn;
    tourIndex = 0;
    tourSpotCurrent = null;
    tourLayer.hidden = false;
    updateTourCopy();
    syncBackgroundInert();
    syncShelfActive();

    window.addEventListener("resize", scheduleTourReposition, { passive: true });
    window.addEventListener("orientationchange", scheduleTourReposition, { passive: true });
    window.addEventListener("scroll", scheduleTourReposition, { passive: true });

    positionSpotlightTour(true);
    window.requestAnimationFrame(function () {
      positionSpotlightTour(false);
      if (tourNextBtn) tourNextBtn.focus();
    });
  }

  function stopSpotlightTour(shouldRestoreFocus) {
    if (!tourLayer || tourLayer.hidden) return;
    clearTourTimers();
    tourSpotCurrent = null;
    tourLayer.hidden = true;
    tourActiveSteps = [];
    window.removeEventListener("resize", scheduleTourReposition);
    window.removeEventListener("orientationchange", scheduleTourReposition);
    window.removeEventListener("scroll", scheduleTourReposition);
    syncBackgroundInert();
    syncShelfActive();
    if (shouldRestoreFocus) {
      restoreFocus(tourTriggerEl || helpOpenBtn);
    }
    tourTriggerEl = null;
  }

  if (tourSkipBtn) tourSkipBtn.addEventListener("click", function () { stopSpotlightTour(true); });
  if (tourCloseBtn) tourCloseBtn.addEventListener("click", function () { stopSpotlightTour(true); });
  if (tourBackBtn) tourBackBtn.addEventListener("click", function () { goToTourStep(tourIndex - 1); });
  if (tourNextBtn) tourNextBtn.addEventListener("click", function () { goToTourStep(tourIndex + 1); });
  if (tourBlocker) {
    tourBlocker.addEventListener("click", function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
    });
  }

  if (helpOpenBtn) {
    helpOpenBtn.addEventListener("click", function () {
      if (isTourActive()) {
        stopSpotlightTour(true);
        return;
      }
      startSpotlightTour();
    });
  }

  /* ---------- Jendela Awan Method & File Proyek Lokal (Lazy-Load Iframe) ---------- */

  var methodLoadedSrc = "";
  var methodLoadTimer = null;
  var methodCloseTimer = null;
  var methodLoadToken = 0;
  var activeLocalBlobUrl = "";

  function stopIframeMediaStreams(iframeEl) {
    if (!iframeEl) return;
    try {
      if (iframeEl.contentWindow) {
        var src = iframeEl.getAttribute("src") || "";
        var targetOrigin = (src.indexOf("blob:") === 0 || !window.location.origin || window.location.origin === "null")
          ? "*"
          : window.location.origin;
        iframeEl.contentWindow.postMessage({ type: "awan-modal-close" }, targetOrigin);
      }
    } catch (e) {}
    try {
      var doc = iframeEl.contentDocument;
      if (doc) {
        doc.querySelectorAll("video, audio").forEach(function (mediaEl) {
          if (mediaEl && mediaEl.srcObject && typeof mediaEl.srcObject.getTracks === "function") {
            mediaEl.srcObject.getTracks().forEach(function (t) {
              try { t.stop(); } catch (err) {}
            });
            mediaEl.srcObject = null;
          }
        });
      }
    } catch (e) {}
  }

  var methodIframeDelayTimer = null;
  var methodIframeAnimHandler = null;

  function cancelPendingMethodIframeLoad() {
    if (methodIframeDelayTimer) {
      window.clearTimeout(methodIframeDelayTimer);
      methodIframeDelayTimer = null;
    }
    if (methodIframeAnimHandler && methodWindow) {
      methodWindow.removeEventListener("animationend", methodIframeAnimHandler);
      methodIframeAnimHandler = null;
    }
  }

  function clearMethodIframe() {
    methodLoadToken += 1;
    methodLoadedSrc = "";
    cancelPendingMethodIframeLoad();
    if (methodLoadTimer) {
      window.clearTimeout(methodLoadTimer);
      methodLoadTimer = null;
    }
    if (methodIframe) {
      stopIframeMediaStreams(methodIframe);
      methodIframe.removeAttribute("srcdoc");
      methodIframe.setAttribute("src", "about:blank");
      methodIframe.src = "about:blank";
    }
    if (methodLoading) methodLoading.hidden = true;
    if (methodFallback) methodFallback.hidden = true;
    if (activeLocalBlobUrl) {
      try { URL.revokeObjectURL(activeLocalBlobUrl); } catch (e) {}
      activeLocalBlobUrl = "";
    }
  }

  function syncIframeTheme() {
    if (!methodIframe) return;
    var src = methodIframe.getAttribute("src");
    if (!src || src === "about:blank") return;
    var mappedPalette = palette === "pink" ? "rose" : palette;
    var palEntry = S.PALETTES && (S.PALETTES[palette] || S.PALETTES.coral);
    var modeColors = palEntry && palEntry[scheme === "light" ? "light" : "dark"];
    try {
      var doc = methodIframe.contentDocument;
      if (doc && doc.documentElement) {
        var root = doc.documentElement;
        root.setAttribute("data-theme", theme === "brutalist" ? "brutalist" : "material");
        root.setAttribute("data-scheme", scheme === "light" ? "light" : "dark");
        if (modeColors) {
          root.style.setProperty("--primary", modeColors.primary);
          root.style.setProperty("--on-primary", modeColors.onPrimary);
          root.style.setProperty("--primary-container", modeColors.container);
          root.style.setProperty("--on-primary-container", modeColors.onContainer);
        }
      }
    } catch (e) {}
    try {
      if (methodIframe.contentWindow) {
        var targetOrigin = (src.indexOf("blob:") === 0 || !window.location.origin || window.location.origin === "null")
          ? "*"
          : window.location.origin;
        var currentLangSetting = S.loadLang();
        var currentResolvedLang = S.resolveLang(currentLangSetting);
        methodIframe.contentWindow.postMessage({
          type: "awan-theme-sync",
          theme: theme,
          scheme: scheme,
          palette: mappedPalette,
          rawPalette: palette,
          colors: modeColors || null,
          lang: currentLangSetting,
          resolvedLang: currentResolvedLang
        }, targetOrigin);
        methodIframe.contentWindow.postMessage({
          type: "awan-lang-sync",
          lang: currentLangSetting,
          resolvedLang: currentResolvedLang
        }, targetOrigin);
      }
    } catch (e) {}
  }

  var iframeInnerModalOpen = false;
  var lastInnerModalCloseAt = 0;

  function tryCloseIframeInnerModal() {
    if (Date.now() - lastInnerModalCloseAt < 150) return true;
    var closed = false;
    try {
      var iDoc = methodIframe && methodIframe.contentDocument;
      if (iDoc) {
        var cloudModal = iDoc.getElementById("awan-cloud-modal");
        if (cloudModal && !cloudModal.hidden) {
          var closeBtn = cloudModal.querySelector(".awan-cloud-modal-close");
          if (closeBtn) closeBtn.click();
          else cloudModal.hidden = true;
          closed = true;
        }
      }
    } catch (_) {}
    if (!closed && iframeInnerModalOpen) {
      try {
        if (methodIframe && methodIframe.contentWindow) {
          methodIframe.contentWindow.postMessage({ type: "awan-close-inner-modal" }, "*");
          closed = true;
        }
      } catch (_) {}
    }
    if (closed) iframeInnerModalOpen = false;
    return closed;
  }

  function onMethodLoaded() {
    var currentSrc = methodIframe.getAttribute("src") || "";
    if (!currentSrc || currentSrc === "about:blank" || methodWindow.hidden) return;
    methodLoadedSrc = currentSrc;
    if (methodLoadTimer) { window.clearTimeout(methodLoadTimer); methodLoadTimer = null; }
    if (methodLoading) methodLoading.hidden = true;
    methodFallback.hidden = true;
    methodIframe.hidden = false;
    syncIframeTheme();
    window.setTimeout(syncIframeTheme, 120);
    try {
      if (methodIframe.contentWindow) {
        methodIframe.contentWindow.addEventListener("keydown", function (ev) {
          if (ev.key === "Escape" && !ev.defaultPrevented && !methodWindow.hidden) {
            if (tryCloseIframeInnerModal()) {
              ev.preventDefault();
              return;
            }
            ev.preventDefault();
            closeMethodWindow();
          }
        });
      }
    } catch (e) {}
  }
  if (methodIframe) methodIframe.addEventListener("load", onMethodLoaded);

  function openLocalWindow(title, srcPath, iconKey, allowNewTab) {
    if (methodCloseTimer) {
      window.clearTimeout(methodCloseTimer);
      methodCloseTimer = null;
    }
    /* Kosongkan iframe aplikasi sebelumnya agar tidak pernah membekas atau menumpuk */
    iframeInnerModalOpen = false;
    clearMethodIframe();
    var loadToken = ++methodLoadToken;

    var safeSrc = S.safeUrl(srcPath) || "tools/awan-method-studio.html";
    var canOpenNewTab = allowNewTab !== false;
    var storedHtml = typeof S.getLocalHtml === "function" ? S.getLocalHtml(safeSrc) : "";
    var targetIframeSrc = safeSrc;
    if (storedHtml) {
      try {
        var htmlBlob = new Blob([storedHtml], { type: "text/html;charset=utf-8" });
        activeLocalBlobUrl = URL.createObjectURL(htmlBlob);
        targetIframeSrc = activeLocalBlobUrl;
      } catch (e) {}
    }
    focusReturn.method = document.activeElement;
    if (!sheet.hidden) closeSheet(true, true);
    closeLauncher(true);
    if (methodTitleEl) methodTitleEl.textContent = title || "Awan Method";
    if (methodIconEl) methodIconEl.innerHTML = S.iconFor(iconKey || "method");
    if (methodWindow) methodWindow.classList.toggle("is-locked-hub", !canOpenNewTab);
    if (methodOpenNewTab) {
      methodOpenNewTab.href = targetIframeSrc;
      methodOpenNewTab.hidden = !canOpenNewTab;
    }
    if (methodFallbackLink) {
      methodFallbackLink.href = targetIframeSrc;
      methodFallbackLink.hidden = !canOpenNewTab;
    }
    if (methodLoadingText) {
      methodLoadingText.textContent = S.t("loadingApp");
    }
    if (methodLoading) methodLoading.hidden = false;
    methodFallback.hidden = true;
    methodIframe.hidden = false;

    resetWindowGeometry(methodWindow);
    methodWindow.classList.remove("closing");
    methodWindow.hidden = false;
    methodBackdrop.classList.add("open");
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    syncBackgroundInert();
    syncShelfActive();

    methodIframe.setAttribute("title", title || "Awan Method Studio");

    var iframeStarted = false;
    function startDeferredIframeLoad() {
      if (iframeStarted) return;
      iframeStarted = true;
      cancelPendingMethodIframeLoad();
      if (loadToken !== methodLoadToken || methodWindow.hidden) return;
      methodIframe.setAttribute("src", targetIframeSrc);
      methodLoadTimer = window.setTimeout(function () {
        methodLoadTimer = null;
        if (loadToken !== methodLoadToken || methodWindow.hidden) return;
        if (methodLoadedSrc !== targetIframeSrc) {
          if (methodLoading) methodLoading.hidden = true;
          methodFallback.hidden = false;
          methodIframe.hidden = true;
        }
      }, 6500);
    }

    if (reducedMotion) {
      startDeferredIframeLoad();
    } else {
      methodIframeAnimHandler = function (ev) {
        if (ev.target !== methodWindow) return;
        startDeferredIframeLoad();
      };
      methodWindow.addEventListener("animationend", methodIframeAnimHandler);
      methodIframeDelayTimer = window.setTimeout(startDeferredIframeLoad, 240);
    }
    methodClose.focus();
  }

  function openMethodWindow(sourceItem) {
    var allowed = sourceItem ? isNewTabAllowed(sourceItem) : resolveMethodAllowNewTab();
    openLocalWindow(
      (sourceItem && sourceItem.name) || "Awan Method",
      (sourceItem && sourceItem.url) || "tools/awan-method-studio.html",
      "method",
      allowed
    );
  }

  function closeMethodWindow() {
    if (methodCloseTimer) {
      window.clearTimeout(methodCloseTimer);
      methodCloseTimer = null;
    }
    /* Wajib langsung kosongkan iframe ke about:blank setiap kali modal ditutup */
    iframeInnerModalOpen = false;
    clearMethodIframe();
    if (methodWindow.hidden) return;
    methodBackdrop.classList.remove("open");
    document.body.style.overflow = "";
    document.documentElement.style.overflow = "";
    if (isDesktop() && !reducedMotion) {
      methodWindow.style.transform = "";
      methodWindow.classList.add("closing");
      methodCloseTimer = window.setTimeout(function () {
        methodCloseTimer = null;
        methodWindow.classList.remove("closing");
        methodWindow.hidden = true;
        syncBackgroundInert();
        syncShelfActive();
        restoreFocus(focusReturn.method);
      }, 220);
      return;
    }
    methodWindow.hidden = true;
    syncBackgroundInert();
    syncShelfActive();
    restoreFocus(focusReturn.method);
  }

  if (methodClose) methodClose.addEventListener("click", closeMethodWindow);
  if (methodBackdrop) methodBackdrop.addEventListener("click", closeMethodWindow);

  /* ---------- Mode Admin (Pintasan Keyboard Khusus Halaman Sampul) ---------- */

  function syncAdminShelfVisibility() {
    if (!shelfAdminBtn) return;
    shelfAdminBtn.hidden = true;
  }

  function isOnCoverScreen() {
    return Boolean(cover && !cover.hidden && !unlocking);
  }

  function navigateToAdminPanel() {
    window.location.href = "admin.html";
  }

  function closeAdminPinDialog() {
    if (!adminPinDialog || !adminPinDialog.open) return;
    adminPinDialog.close();
    syncBackgroundInert();
    restoreFocus(focusReturn.adminPin);
  }

  if (adminPinClose) adminPinClose.addEventListener("click", closeAdminPinDialog);
  if (adminPinCancel) adminPinCancel.addEventListener("click", closeAdminPinDialog);
  if (adminPinDialog) {
    adminPinDialog.addEventListener("click", function (ev) {
      if (ev.target === adminPinDialog) closeAdminPinDialog();
    });
    adminPinDialog.addEventListener("close", function () {
      syncBackgroundInert();
    });
  }
  if (adminPinForm) {
    adminPinForm.addEventListener("submit", function (ev) {
      ev.preventDefault();
      closeAdminPinDialog();
      navigateToAdminPanel();
    });
  }

  function isEditableTarget(target) {
    if (!target) return false;
    var tag = target.tagName ? target.tagName.toUpperCase() : "";
    return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || Boolean(target.isContentEditable);
  }

  document.addEventListener("keydown", function (ev) {
    var key = ev.key ? ev.key.toLowerCase() : "";
    var isCtrlShiftA = (ev.ctrlKey || ev.metaKey) && ev.shiftKey && key === "a";
    var isAltA = ev.altKey && !ev.ctrlKey && !ev.metaKey && !ev.shiftKey && key === "a" && !isEditableTarget(ev.target);
    if (isCtrlShiftA || isAltA) {
      if (!isOnCoverScreen()) return;
      ev.preventDefault();
      navigateToAdminPanel();
      return;
    }
    if (tourLayer && !tourLayer.hidden) {
      if (ev.key === "Escape") { ev.preventDefault(); stopSpotlightTour(true); return; }
      if (ev.key === "ArrowRight") { ev.preventDefault(); goToTourStep(tourIndex + 1); return; }
      if (ev.key === "ArrowLeft") { ev.preventDefault(); goToTourStep(tourIndex - 1); return; }
      return;
    }
    if (photoLightbox && !photoLightbox.hidden) {
      if (ev.key === "Escape") { ev.preventDefault(); closePhotoLightbox(true); return; }
      if (ev.key === "ArrowLeft") { ev.preventDefault(); stepPhotoLightbox(-1); return; }
      if (ev.key === "ArrowRight") { ev.preventDefault(); stepPhotoLightbox(1); return; }
      return;
    }
    if (ev.key !== "Escape") return;
    if (adminPinDialog && adminPinDialog.open) { closeAdminPinDialog(); return; }
    if (redirectOverlay && !redirectOverlay.hidden) { closeRedirectOverlay(false); return; }
    if (dialog.open) { closeDialogAnimated(dialog, "dialog"); return; }
    if (settingsDialog.open) { closeDialogAnimated(settingsDialog, "settings"); return; }
    if (!methodWindow.hidden) {
      if (tryCloseIframeInnerModal()) { ev.preventDefault(); return; }
      closeMethodWindow();
      return;
    }
    if (!launcher.hidden) { closeLauncher(false); return; }
    if (!sheet.hidden) closeSheet(false);
  });

  window.addEventListener("message", function (ev) {
    if (!ev || !ev.data) return;
    if (ev.data.type === "awan-inner-modal-state") {
      var nextOpen = Boolean(ev.data.open);
      if (iframeInnerModalOpen && !nextOpen) lastInnerModalCloseAt = Date.now();
      iframeInnerModalOpen = nextOpen;
      return;
    }
    if (ev.data.type !== "awan-close-modal") return;
    if (!methodWindow.hidden) closeMethodWindow();
  });

  /* ---------- Geser dan ubah ukuran jendela (desktop saja) ---------- */

  function normalizeForMove(winEl) {
    var rect = winEl.getBoundingClientRect();
    winEl.classList.add("dragging");
    winEl.style.left = rect.left + "px";
    winEl.style.top = rect.top + "px";
    winEl.style.transform = "none";
    winEl.style.margin = "0";
  }

  function setupDrag(winEl, handleEl) {
    handleEl.addEventListener("pointerdown", function (ev) {
      if (!isDesktop()) return;
      if (ev.target.closest("button, a, input, select, textarea")) return;
      ev.preventDefault();
      normalizeForMove(winEl);
      var startX = ev.clientX;
      var startY = ev.clientY;
      var rect = winEl.getBoundingClientRect();
      var startLeft = rect.left;
      var startTop = rect.top;
      var winW = rect.width;
      var dragRaf = 0;
      var currentDx = 0;
      var currentDy = 0;
      var lastClientX = startX;
      var lastClientY = startY;
      try { handleEl.setPointerCapture(ev.pointerId); } catch (e) {}
      function computeClampedDelta(cx, cy) {
        var minL = winW <= window.innerWidth ? 0 : 160 - winW;
        var maxL = winW <= window.innerWidth ? window.innerWidth - winW : window.innerWidth - 160;
        var l = Math.max(minL, Math.min(maxL, startLeft + (cx - startX)));
        var t = Math.max(0, Math.min(window.innerHeight - 80, startTop + (cy - startY)));
        currentDx = l - startLeft;
        currentDy = t - startTop;
      }
      function onMove(e) {
        lastClientX = e.clientX;
        lastClientY = e.clientY;
        if (!dragRaf) {
          dragRaf = window.requestAnimationFrame(function () {
            dragRaf = 0;
            computeClampedDelta(lastClientX, lastClientY);
            winEl.style.transform = "translate3d(" + currentDx + "px, " + currentDy + "px, 0)";
          });
        }
      }
      function onUp() {
        if (dragRaf) {
          window.cancelAnimationFrame(dragRaf);
          dragRaf = 0;
        }
        computeClampedDelta(lastClientX, lastClientY);
        winEl.style.left = (startLeft + currentDx) + "px";
        winEl.style.top = (startTop + currentDy) + "px";
        winEl.style.transform = "none";
        winEl.classList.remove("dragging");
        handleEl.removeEventListener("pointermove", onMove);
        handleEl.removeEventListener("pointerup", onUp);
        handleEl.removeEventListener("pointercancel", onUp);
      }
      handleEl.addEventListener("pointermove", onMove);
      handleEl.addEventListener("pointerup", onUp);
      handleEl.addEventListener("pointercancel", onUp);
    });
  }

  function attachResize(winEl, handleEl, dir) {
    handleEl.addEventListener("pointerdown", function (ev) {
      if (!isDesktop()) return;
      ev.preventDefault();
      ev.stopPropagation();
      normalizeForMove(winEl);
      var startX = ev.clientX;
      var startY = ev.clientY;
      var rect = winEl.getBoundingClientRect();
      var startLeft = rect.left;
      var startTop = rect.top;
      var startW = rect.width;
      var startH = rect.height;
      var resizeRaf = 0;
      var lastClientX = startX;
      var lastClientY = startY;
      try { handleEl.setPointerCapture(ev.pointerId); } catch (e) {}
      function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
      function applyResizeFrame() {
        var dx = lastClientX - startX;
        var dy = lastClientY - startY;
        var w = startW, h = startH, l = startLeft, t = startTop;
        var maxW = window.innerWidth - 24;
        var maxH = window.innerHeight - 24;
        if (dir.indexOf("e") !== -1) w = clamp(startW + dx, 320, maxW);
        if (dir.indexOf("w") !== -1) {
          var right = startLeft + startW;
          l = clamp(startLeft + dx, right - maxW, right - 320);
          l = Math.max(0, Math.min(window.innerWidth - 160, l));
          w = right - l;
        }
        if (dir.indexOf("s") !== -1) h = clamp(startH + dy, 240, maxH);
        if (dir.indexOf("n") !== -1) {
          var bottom = startTop + startH;
          t = clamp(startTop + dy, bottom - maxH, bottom - 240);
          t = clamp(t, 0, window.innerHeight - 80);
          h = bottom - t;
        }
        winEl.style.width = w + "px";
        winEl.style.height = h + "px";
        if (dir.indexOf("w") !== -1) winEl.style.left = l + "px";
        if (dir.indexOf("n") !== -1) winEl.style.top = t + "px";
      }
      function onMove(e) {
        lastClientX = e.clientX;
        lastClientY = e.clientY;
        if (!resizeRaf) {
          resizeRaf = window.requestAnimationFrame(function () {
            resizeRaf = 0;
            applyResizeFrame();
          });
        }
      }
      function onUp() {
        if (resizeRaf) {
          window.cancelAnimationFrame(resizeRaf);
          resizeRaf = 0;
          applyResizeFrame();
        }
        winEl.classList.remove("dragging");
        handleEl.removeEventListener("pointermove", onMove);
        handleEl.removeEventListener("pointerup", onUp);
        handleEl.removeEventListener("pointercancel", onUp);
      }
      handleEl.addEventListener("pointermove", onMove);
      handleEl.addEventListener("pointerup", onUp);
      handleEl.addEventListener("pointercancel", onUp);
    });
  }

  function setupWindowControls() {
    if (methodWindow) {
      var methodBar = methodWindow.querySelector(".method-titlebar");
      if (methodBar) setupDrag(methodWindow, methodBar);
    }
    document.querySelectorAll(".dialog").forEach(function (dlg) {
      var head = dlg.querySelector(".dialog-head");
      if (head) setupDrag(dlg, head);
    });
    document.querySelectorAll("[data-resize-dir]").forEach(function (handle) {
      var winEl = handle.closest(".method-window, .dialog");
      if (winEl) attachResize(winEl, handle, handle.getAttribute("data-resize-dir"));
    });
    var windowResizeRaf = 0;
    window.addEventListener("resize", function () {
      if (windowResizeRaf) return;
      windowResizeRaf = window.requestAnimationFrame(function () {
        windowResizeRaf = 0;
        if (window.innerWidth <= 1024 && methodWindow) {
          resetWindowGeometry(methodWindow);
        }
      });
    }, { passive: true });
  }

  /* ---------- Render ulang ---------- */

  function renderAll() {
    applySiteTexts();
    renderAvatar();
    renderMediaSocial();
    renderFolderTiles();
    renderFrequent();
    renderLauncherGrid();
    renderPaletteSwatches();
    tickClock();
    syncAdminShelfVisibility();
    updateFallbackNotice();
  }

  /* ---------- Muat data (SWR: tampil instan dari cache, sinkron diam-diam di latar belakang) ---------- */

  renderPaletteSwatches();
  renderMediaSocial();
  syncAdminShelfVisibility();
  setupWindowControls();
  enhanceFileInputs(document);

  function applyLoadedBundle(next) {
    if (!next) return;
    if (Array.isArray(next.projects) && next.projects.length) projects = next.projects;
    if (Array.isArray(next.folders) && next.folders.length) folders = next.folders;
    if (next.site) siteConfig = next.site;
    renderAll();
  }

  var cachedBundle = typeof S.loadCachedBundleSync === "function" ? S.loadCachedBundleSync() : null;
  if (cachedBundle && cachedBundle.complete) {
    applyLoadedBundle(cachedBundle);
    if (typeof S.revalidateRemoteConfig === "function") {
      S.revalidateRemoteConfig({ projects: projects, folders: folders, site: siteConfig }, applyLoadedBundle);
    }
  } else {
    renderLoadingSkeletons();
    var localPromise = typeof S.loadFastLocalBundle === "function"
      ? S.loadFastLocalBundle()
      : Promise.all([S.loadProjects(), S.loadFolders(), S.loadSite()]).then(function (res) {
          return { projects: res[0], folders: res[1], site: res[2] };
        });
    localPromise.then(function (localData) {
      applyLoadedBundle(localData);
      if (typeof S.revalidateRemoteConfig === "function") {
        S.revalidateRemoteConfig({ projects: projects, folders: folders, site: siteConfig }, applyLoadedBundle);
      }
    }).catch(function () {
      projects = S.FALLBACK_PROJECTS.map(function (p) { return p; });
      folders = S.FALLBACK_FOLDERS.map(function (f) { return f; });
      siteConfig = S.normalizeSite(S.FALLBACK_SITE);
      renderAll();
      if (fallbackNote) {
        fallbackNote.textContent = S.t("fallbackNotice");
        fallbackNote.hidden = false;
      }
    });
  }

  tickClock(true);
  if (window.location.search.indexOf("autostart=1") !== -1) {
    document.documentElement.removeAttribute("data-locked");
    document.body.classList.remove("is-locked");
    cover.hidden = true;
    syncBackgroundInert();
    syncShelfActive();
  } else {
    showCover(true);
  }

  window.requestAnimationFrame(function () {
    window.requestAnimationFrame(function () {
      document.documentElement.classList.remove("is-booting");
    });
  });
})();
