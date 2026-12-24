/* Logika panel Admin CMS (admin.html) */
(function () {
  var S = window.AwanStore;
  if (!S) return;

  function syncHubAppearance() {
    var nextTheme = S.loadTheme();
    var nextScheme = S.loadScheme();
    var nextPalette = S.loadPalette();
    S.applyTheme(nextTheme, nextScheme);
    S.applyPalette(nextPalette, nextScheme);
  }
  syncHubAppearance();
  if (typeof S.applyI18n === "function") S.applyI18n();
  window.addEventListener("storage", function (ev) {
    if (!ev) return;
    if (ev.key === "awan-lang" && typeof S.applyI18n === "function") {
      S.applyI18n();
    }
    if (ev.key === S.THEME_KEY || ev.key === S.SCHEME_KEY || ev.key === S.PALETTE_KEY) {
      syncHubAppearance();
    }
  });

  var gateEl = document.getElementById("admin-gate");
  var gateIcon = document.getElementById("admin-gate-icon");
  var gateForm = document.getElementById("admin-gate-form");
  var gateEmail = document.getElementById("admin-gate-email");
  var gatePassword = document.getElementById("admin-gate-password");
  var gateSubmitBtn = document.getElementById("admin-gate-submit");
  var gateError = document.getElementById("admin-gate-error");
  var appEl = document.getElementById("admin-app");
  var lockBtn = document.getElementById("admin-lock-btn");
  var securityLogoutBtn = document.getElementById("admin-security-logout-btn");
  var authStatusBadge = document.getElementById("admin-auth-status-badge");
  var authEmailInput = document.getElementById("admin-auth-email");
  var sidebarAuthStatus = document.getElementById("sidebar-auth-status");
  var sidebarAuthEmail = document.getElementById("sidebar-auth-email");
  var dirtyBadge = document.getElementById("admin-dirty-badge");
  var adminMenuBtn = document.getElementById("admin-menu-btn");
  var adminSidebar = document.getElementById("admin-sidebar");
  var adminSidebarBackdrop = document.getElementById("admin-sidebar-backdrop");
  var adminSidebarClose = document.getElementById("admin-sidebar-close");
  var dataBanner = document.getElementById("admin-data-banner");
  var dataBannerText = document.getElementById("admin-data-banner-text");
  var retryLoadBtn = document.getElementById("admin-retry-load-btn");
  var itemDrawerBackdrop = document.getElementById("item-drawer-backdrop");
  var toastEl = document.getElementById("admin-toast");

  var savePreviewBtn = document.getElementById("save-preview-btn");
  var saveLocalBtn = document.getElementById("save-local-btn");
  var exportJsonBtn = document.getElementById("export-json-btn");
  var resetBtn = document.getElementById("reset-btn");
  var exportTray = document.getElementById("export-tray");
  var exportTrayClose = document.getElementById("export-tray-close");
  var exportTrayChips = document.getElementById("export-tray-chips");

  /* Profil, galeri & sosial */
  var avatarImg = document.getElementById("admin-avatar-img");
  var avatarFallback = document.getElementById("admin-avatar-fallback");
  var avatarInput = document.getElementById("admin-avatar-input");
  var avatarCropBtn = document.getElementById("admin-avatar-crop-btn");
  var avatarResetBtn = document.getElementById("admin-avatar-reset");
  var avatarPathInput = document.getElementById("admin-avatar-path");
  var avatarStatusEl = document.getElementById("admin-avatar-status");
  var galleryTotalBadge = document.getElementById("gallery-total-badge");
  var galleryInput = document.getElementById("admin-gallery-input");
  var galleryStatusEl = document.getElementById("admin-gallery-status");
  var galleryUrlForm = document.getElementById("add-gallery-url-form");
  var galleryUrlInput = document.getElementById("gallery-url-input");
  var galleryAltInput = document.getElementById("gallery-alt-input");
  var galleryListEl = document.getElementById("admin-gallery-list");
  var socialGithub = document.getElementById("social-github");
  var socialWhatsapp = document.getElementById("social-whatsapp");
  var socialInstagram = document.getElementById("social-instagram");
  var socialTiktok = document.getElementById("social-tiktok");

  /* Kelola folder */
  var toggleAddFolderBtn = document.getElementById("toggle-add-folder-btn");
  var addFolderDrawer = document.getElementById("add-folder-drawer");
  var closeAddFolderBtn = document.getElementById("close-add-folder-btn");
  var cancelAddFolderBtn = document.getElementById("cancel-add-folder-btn");
  var folderForm = document.getElementById("add-folder-form");
  var folderNameInput = document.getElementById("folder-name");
  var folderDescInput = document.getElementById("folder-desc");
  var folderColorInput = document.getElementById("folder-color");
  var folderSwatchesEl = document.getElementById("folder-color-swatches");
  var folderIconInput = document.getElementById("folder-icon");
  var folderIconPickerMount = document.getElementById("folder-icon-picker");
  var sortFoldersAlphaBtn = document.getElementById("sort-folders-alpha");
  var sortFoldersCountBtn = document.getElementById("sort-folders-count");
  var foldersListEl = document.getElementById("admin-folders");
  var folderTotalBadge = document.getElementById("folder-total-badge");

  /* Kelola aplikasi & proyek */
  var toggleAddItemBtn = document.getElementById("toggle-add-item-btn");
  var addItemDrawer = document.getElementById("add-item-drawer");
  var closeAddItemBtn = document.getElementById("close-add-item-btn");
  var cancelAddItemBtn = document.getElementById("cancel-add-item-btn");
  var itemFormHeading = document.getElementById("item-form-heading");
  var itemForm = document.getElementById("add-item-form");
  var itemFolderSelect = document.getElementById("item-folder");
  var itemNameInput = document.getElementById("item-name");
  var itemDescInput = document.getElementById("item-desc");
  var itemIconInput = document.getElementById("item-icon");
  var itemIconPickerMount = document.getElementById("item-icon-picker");
  var itemStatusWrap = document.getElementById("item-status-wrap");
  var itemStatusSelect = document.getElementById("item-status");

  /* Keamanan & auth */
  var pinStatusBadge = document.getElementById("admin-pin-status-badge");
  var changePinForm = document.getElementById("admin-change-pin-form");
  var pinCurrentInput = document.getElementById("pin-current-input");
  var pinNewInput = document.getElementById("pin-new-input");
  var pinConfirmInput = document.getElementById("pin-confirm-input");
  var pinChangeStatus = document.getElementById("pin-change-status");
  var pinResetDefaultBtn = document.getElementById("pin-reset-default-btn");
  var itemComingSoonInput = document.getElementById("item-coming-soon");
  var itemComingSoonHint = document.getElementById("item-coming-soon-hint");
  var itemAllowNewTabInput = document.getElementById("item-allow-new-tab");
  var itemAllowNewTabHint = document.getElementById("item-allow-new-tab-hint");
  var modeBtnExternal = document.getElementById("mode-btn-external");
  var modeBtnLocal = document.getElementById("mode-btn-local");
  var modePanelExternal = document.getElementById("mode-panel-external");
  var modePanelLocal = document.getElementById("mode-panel-local");
  var itemUrlInput = document.getElementById("item-url");
  var itemRepoInput = document.getElementById("item-repo");
  var itemHtmlInput = document.getElementById("item-html-input");
  var itemHtmlStatus = document.getElementById("item-html-status");
  var itemLocalPathInput = document.getElementById("item-local-path");
  var itemSubmitBtn = document.getElementById("item-submit-btn");
  var filterFolderSelect = document.getElementById("filter-folder");
  var itemsListEl = document.getElementById("admin-items");
  var appTotalBadge = document.getElementById("app-total-badge");

  /* Strip Sering Dibuka */
  var frequentAutoBtn = document.getElementById("frequent-auto-btn");
  var frequentAddSelect = document.getElementById("frequent-add-select");
  var frequentAddBtn = document.getElementById("frequent-add-btn");
  var frequentListEl = document.getElementById("admin-frequent-list");

  /* Teks dasar & Tentang */
  var textSiteTitle = document.getElementById("text-site-title");
  var textWordmark = document.getElementById("text-wordmark");
  var textLockHint = document.getElementById("text-lock-hint");
  var textFrequentTitle = document.getElementById("text-frequent-title");
  var textAboutTitle = document.getElementById("text-about-title");
  var textAboutBody = document.getElementById("text-about-body");

  /* Auto-translate & override */
  var saveTranslateContentBtn = document.getElementById("save-translate-content-btn");
  var savePrimaryOnlyBtn = document.getElementById("save-primary-only-btn");
  var forceOverwriteManualInput = document.getElementById("force-overwrite-manual");
  var translateProgressStatus = document.getElementById("translate-progress-status");
  var i18nSummaryBadge = document.getElementById("i18n-summary-badge");
  var overrideLangSelect = document.getElementById("override-lang-select");
  var overrideLangChips = document.getElementById("override-lang-chips");
  var overrideLangStatusBadge = document.getElementById("override-lang-status-badge");
  var overrideAboutTitle = document.getElementById("override-about-title");
  var overrideAboutBody = document.getElementById("override-about-body");
  var overrideUpdatedMeta = document.getElementById("override-updated-meta");
  var saveOverrideBtn = document.getElementById("save-override-btn");
  var retranslateLangBtn = document.getElementById("retranslate-lang-btn");
  var clearOverrideBtn = document.getElementById("clear-override-btn");
  var overrideLangLabels = [
    document.getElementById("override-lang-label-1"),
    document.getElementById("override-lang-label-2")
  ];

  /* Navigasi sidebar & sub-tab Umum */
  var adminNavBtns = Array.prototype.slice.call(document.querySelectorAll("[data-admin-tab]"));
  var adminTabPanels = {
    general: document.getElementById("panel-general"),
    content: document.getElementById("panel-content"),
    "about-help": document.getElementById("panel-about-help"),
    data: document.getElementById("panel-data")
  };
  var generalSubtabBtns = Array.prototype.slice.call(document.querySelectorAll("[data-general-subtab]"));
  var generalSubpanels = {
    profile: document.getElementById("subpanel-profile"),
    texts: document.getElementById("subpanel-texts"),
    api: document.getElementById("subpanel-api")
  };
  var sidebarFolderCount = document.getElementById("sidebar-folder-count");
  var sidebarAppCount = document.getElementById("sidebar-app-count");
  var sidebarLangCount = document.getElementById("sidebar-lang-count");
  var navContentMeta = document.getElementById("nav-content-meta");
  var navI18nMeta = document.getElementById("nav-i18n-meta");

  /* Ekspor / Impor Data */
  var exportBackupBundleBtn = document.getElementById("export-backup-bundle-btn");
  var importJsonInput = document.getElementById("import-json-input");
  var importJsonStatus = document.getElementById("import-json-status");
  var importJsonFeedback = document.getElementById("import-json-feedback");

  /* Backend & endpoint API */
  var apiResolveInput = document.getElementById("api-tiktok-resolve");
  var apiFpsInput = document.getElementById("api-tiktok-fps");
  var testApiResolveBtn = document.getElementById("test-api-resolve");
  var resetApiResolveBtn = document.getElementById("reset-api-resolve");
  var statusApiResolve = document.getElementById("status-api-resolve");
  var testApiFpsBtn = document.getElementById("test-api-fps");
  var resetApiFpsBtn = document.getElementById("reset-api-fps");
  var statusApiFps = document.getElementById("status-api-fps");

  if (gateIcon) gateIcon.innerHTML = S.iconFor("lock");

  /* Render ikon SVG pada navigasi sidebar */
  document.querySelectorAll("[data-nav-icon]").forEach(function (el) {
    var iconName = el.getAttribute("data-nav-icon");
    if (iconName) el.innerHTML = S.iconFor(iconName);
  });

  var M3_SHAPES = ["m3-frame--scallop", "m3-frame--arch", "m3-frame--squircle", "m3-frame--clover"];
  var FOLDER_ICON_KEYS = [
    "folder", "video", "tiktok", "grid", "tool", "method",
    "fogMirror", "flowink", "fileCompress", "pdfConvert",
    "cloudDownload", "photoBooth",
    "pen", "chart", "globe"
  ];

  var projects = [];
  var folders = [];
  var siteConfig = S.normalizeSite(S.FALLBACK_SITE);
  var localHtmlMap = S.loadLocalHtmlMap();

  var editingFolderId = "";
  var editingItem = null; /* { kind: "projects" | "tools", folderId: string, id: string } */
  var confirmDeleteKey = ""; /* "folder:<id>" | "project:<id>" | "tool:<folderId>:<id>" */
  var currentOpenMode = "external"; /* "external" | "local" */
  var pendingHtmlUpload = null; /* { fileName: string, content: string, size: number } */
  var draggedFolderIndex = -1;

  var dirty = false;
  var resetArmed = false;
  var resetTimer = null;
  var toastTimer = null;
  var activeAdminTab = "general";
  var selectedOverrideLang = "en";
  var isAutoTranslating = false;

  var ADMIN_TAB_STORAGE_KEY = "awan-admin-tab";
  var ADMIN_SUBTAB_STORAGE_KEY = "awan-admin-general-subtab";
  var mobileSidebarOpen = false;
  var itemDrawerOpen = false;
  var itemDrawerCloseTimer = null;
  var sidebarCloseTimer = null;
  var lastItemDrawerTrigger = null;
  var TARGET_LANG_LIST = (S.LANGS || []).filter(function (l) {
    return l && l.code && l.code !== "auto" && l.code !== "id";
  });

  function prefersReducedMotion() {
    return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }

  function syncOverlayScrollLock() {
    document.body.classList.toggle("is-overlay-open", !!(mobileSidebarOpen || itemDrawerOpen));
  }

  function openMobileSidebar() {
    if (!adminSidebar) return;
    if (sidebarCloseTimer) {
      window.clearTimeout(sidebarCloseTimer);
      sidebarCloseTimer = null;
    }
    mobileSidebarOpen = true;
    if (adminSidebarBackdrop) {
      adminSidebarBackdrop.hidden = false;
      adminSidebarBackdrop.setAttribute("aria-hidden", "false");
    }
    if (adminMenuBtn) adminMenuBtn.setAttribute("aria-expanded", "true");
    syncOverlayScrollLock();
    window.requestAnimationFrame(function () {
      adminSidebar.classList.add("is-open");
      if (adminSidebarBackdrop) adminSidebarBackdrop.classList.add("is-open");
    });
    if (adminSidebarClose) adminSidebarClose.focus();
  }

  function closeMobileSidebar(returnFocus) {
    if (!adminSidebar || !mobileSidebarOpen) return;
    mobileSidebarOpen = false;
    adminSidebar.classList.remove("is-open");
    if (adminSidebarBackdrop) {
      adminSidebarBackdrop.classList.remove("is-open");
      adminSidebarBackdrop.setAttribute("aria-hidden", "true");
    }
    if (adminMenuBtn) adminMenuBtn.setAttribute("aria-expanded", "false");
    syncOverlayScrollLock();
    var hideBackdrop = function () {
      if (!mobileSidebarOpen && adminSidebarBackdrop) adminSidebarBackdrop.hidden = true;
    };
    if (prefersReducedMotion()) {
      hideBackdrop();
    } else {
      sidebarCloseTimer = window.setTimeout(hideBackdrop, 230);
    }
    if (returnFocus && adminMenuBtn) adminMenuBtn.focus();
  }

  if (adminMenuBtn) {
    adminMenuBtn.addEventListener("click", function () {
      if (mobileSidebarOpen) closeMobileSidebar(false);
      else openMobileSidebar();
    });
  }
  if (adminSidebarClose) {
    adminSidebarClose.addEventListener("click", function () { closeMobileSidebar(true); });
  }
  if (adminSidebarBackdrop) {
    adminSidebarBackdrop.addEventListener("click", function () { closeMobileSidebar(true); });
  }

  function switchGeneralSubtab(subKey, persist) {
    var key = generalSubpanels[subKey] ? subKey : "profile";
    generalSubtabBtns.forEach(function (btn) {
      var isActive = btn.getAttribute("data-general-subtab") === key;
      btn.setAttribute("aria-selected", isActive ? "true" : "false");
      btn.classList.toggle("is-active", isActive);
    });
    Object.keys(generalSubpanels).forEach(function (k) {
      var panel = generalSubpanels[k];
      if (panel) panel.hidden = k !== key;
    });
    if (persist !== false) {
      try { sessionStorage.setItem(ADMIN_SUBTAB_STORAGE_KEY, key); } catch (e) {}
    }
  }

  generalSubtabBtns.forEach(function (btn, idx) {
    btn.addEventListener("click", function () {
      switchGeneralSubtab(btn.getAttribute("data-general-subtab"), true);
    });
    btn.addEventListener("keydown", function (ev) {
      if (ev.key === "ArrowRight") {
        ev.preventDefault();
        var next = generalSubtabBtns[(idx + 1) % generalSubtabBtns.length];
        if (next) {
          switchGeneralSubtab(next.getAttribute("data-general-subtab"), true);
          next.focus();
        }
      } else if (ev.key === "ArrowLeft") {
        ev.preventDefault();
        var prev = generalSubtabBtns[(idx - 1 + generalSubtabBtns.length) % generalSubtabBtns.length];
        if (prev) {
          switchGeneralSubtab(prev.getAttribute("data-general-subtab"), true);
          prev.focus();
        }
      }
    });
  });

  function switchAdminTab(tabKey, persist) {
    var key = adminTabPanels[tabKey] ? tabKey : "general";
    activeAdminTab = key;
    adminNavBtns.forEach(function (btn) {
      var isActive = btn.getAttribute("data-admin-tab") === key;
      btn.setAttribute("aria-selected", isActive ? "true" : "false");
      btn.classList.toggle("is-active", isActive);
    });
    Object.keys(adminTabPanels).forEach(function (k) {
      var panel = adminTabPanels[k];
      if (panel) panel.hidden = k !== key;
    });
    if (persist !== false) {
      try { sessionStorage.setItem(ADMIN_TAB_STORAGE_KEY, key); } catch (e) {}
    }
    if (mobileSidebarOpen) closeMobileSidebar(false);
    if (key === "data") renderExportTray();
    if (key === "about-help") renderTranslationsSection();
  }

  adminNavBtns.forEach(function (btn, idx) {
    btn.addEventListener("click", function () {
      switchAdminTab(btn.getAttribute("data-admin-tab"), true);
    });
    btn.addEventListener("keydown", function (ev) {
      if (ev.key === "ArrowDown" || ev.key === "ArrowRight") {
        ev.preventDefault();
        var nextBtn = adminNavBtns[(idx + 1) % adminNavBtns.length];
        if (nextBtn) {
          switchAdminTab(nextBtn.getAttribute("data-admin-tab"), true);
          nextBtn.focus();
        }
      } else if (ev.key === "ArrowUp" || ev.key === "ArrowLeft") {
        ev.preventDefault();
        var prevBtn = adminNavBtns[(idx - 1 + adminNavBtns.length) % adminNavBtns.length];
        if (prevBtn) {
          switchAdminTab(prevBtn.getAttribute("data-admin-tab"), true);
          prevBtn.focus();
        }
      }
    });
  });

  document.querySelectorAll("[data-quick-save]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var sectionLabel = btn.getAttribute("data-quick-save") || "Pengaturan";
      saveAllChanges(false, sectionLabel);
    });
  });

  /* Utilitas UI */

  function setDropStatus(el, text, hasFile) {
    if (!el) return;
    el.textContent = text;
    var zone = el.closest("[data-file-dropzone]");
    if (zone) zone.classList.toggle("is-has-file", !!hasFile);
  }

  function bindAdminDropzone(input, statusEl) {
    if (!input) return;
    var zone = input.closest("[data-file-dropzone]");
    if (!zone || zone.getAttribute("data-drop-bound") === "1") return;
    zone.setAttribute("data-drop-bound", "1");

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
        input.dispatchEvent(new Event("change", { bubbles: true }));
      } catch (e) {
        if (statusEl) setDropStatus(statusEl, dropped[0].name, true);
      }
    });
  }

  function showToast(msg, isWarn) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.toggle("toast--warn", !!isWarn);
    toastEl.classList.add("show");
    if (toastTimer) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      toastEl.classList.remove("show");
      toastEl.classList.remove("toast--warn");
    }, isWarn ? 4400 : 3400);
  }

  function markDirty() {
    dirty = true;
    if (dirtyBadge) dirtyBadge.hidden = false;
  }

  function markSaved() {
    dirty = false;
    if (dirtyBadge) dirtyBadge.hidden = true;
  }

  /* Pemotong foto (Canvas, maks 3 MB) */
  var CropCore = window.AwanPhotoCropperCore || null;
  var cropDialog = document.getElementById("photo-crop-dialog");
  var cropDialogTitle = document.getElementById("crop-dialog-title");
  var cropQueueMeta = document.getElementById("crop-queue-meta");
  var cropCloseBtn = document.getElementById("crop-close-btn");
  var cropRatioLabel = document.getElementById("crop-ratio-label");
  var cropCanvas = document.getElementById("photo-crop-canvas");
  var cropZoomRange = document.getElementById("crop-zoom-range");
  var cropZoomOutBtn = document.getElementById("crop-zoom-out");
  var cropZoomInBtn = document.getElementById("crop-zoom-in");
  var cropZoomValue = document.getElementById("crop-zoom-value");
  var cropRotateBtn = document.getElementById("crop-rotate-btn");
  var cropResetBtn = document.getElementById("crop-reset-btn");
  var cropCancelBtn = document.getElementById("crop-cancel-btn");
  var cropApplyBtn = document.getElementById("crop-apply-btn");

  var cropSession = {
    queue: [],
    index: 0,
    current: null,
    img: null,
    preset: null,
    panX: 0,
    panY: 0,
    zoom: 1,
    rotation: 0,
    dragging: false,
    pointerId: null,
    lastClientX: 0,
    lastClientY: 0,
    stageSize: 340,
    box: { x: 24, y: 24, width: 292, height: 292 }
  };

  function tr(key, fallback) {
    if (S && typeof S.t === "function") {
      var val = S.t(key);
      if (val && val !== key) return val;
    }
    return fallback || key;
  }

  function validateUploadFile(file) {
    if (CropCore && typeof CropCore.validatePhotoFile === "function") {
      return CropCore.validatePhotoFile(file);
    }
    var maxBytes = 3 * 1024 * 1024;
    if (!file) return { ok: false, reason: "missing", maxBytes: maxBytes, sizeBytes: 0 };
    if (!file.type || file.type.indexOf("image/") !== 0) {
      return { ok: false, reason: "invalid-type", maxBytes: maxBytes, sizeBytes: file.size || 0 };
    }
    if (file.size > maxBytes) {
      return { ok: false, reason: "too-large", maxBytes: maxBytes, sizeBytes: file.size };
    }
    return { ok: true, reason: "", maxBytes: maxBytes, sizeBytes: file.size };
  }

  function reportPhotoValidationError(check, statusEl) {
    var msg = check && check.reason === "too-large"
      ? tr("photoTooLargeError", "Ukuran foto melebihi batas maksimal 3MB. Pilih foto yang lebih kecil.")
      : tr("photoInvalidTypeError", "Format berkas tidak didukung. Pilih gambar JPG, PNG, atau WebP.");
    if (statusEl) setDropStatus(statusEl, msg, false);
    showToast(msg, true);
  }

  function addRoundedRectSubpath(ctx, x, y, w, h, tl, trR, br, bl) {
    ctx.moveTo(x + tl, y);
    ctx.lineTo(x + w - trR, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + trR);
    ctx.lineTo(x + w, y + h - br);
    ctx.quadraticCurveTo(x + w, y + h, x + w - br, y + h);
    ctx.lineTo(x + bl, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - bl);
    ctx.lineTo(x, y + tl);
    ctx.quadraticCurveTo(x, y, x + tl, y);
    ctx.closePath();
  }

  function addMaskSubpath(ctx, box, shape) {
    var x = box.x;
    var y = box.y;
    var w = box.width;
    var h = box.height;
    var cx = x + w / 2;
    var cy = y + h / 2;
    if (shape === "circle") {
      var rCircle = Math.min(w, h) / 2;
      ctx.moveTo(cx + rCircle, cy);
      ctx.arc(cx, cy, rCircle, 0, Math.PI * 2);
      ctx.closePath();
      return;
    }
    if (shape === "arch") {
      var topR = Math.min(w, h) / 2;
      var botR = Math.round(Math.min(w, h) * 0.18);
      addRoundedRectSubpath(ctx, x, y, w, h, topR, topR, botR, botR);
      return;
    }
    if (shape === "squircle") {
      var sqR = Math.round(Math.min(w, h) * 0.29);
      addRoundedRectSubpath(ctx, x, y, w, h, sqR, sqR, sqR, sqR);
      return;
    }
    var r = Math.round(Math.min(w, h) * 0.16);
    addRoundedRectSubpath(ctx, x, y, w, h, r, r, r, r);
  }

  function traceDecorativeFrameGuide(ctx, box, shape) {
    var cx = box.x + box.width / 2;
    var cy = box.y + box.height / 2;
    var rad = Math.min(box.width, box.height) / 2;
    if (shape === "scallop") {
      var lobes = 8;
      var steps = 96;
      ctx.beginPath();
      for (var i = 0; i <= steps; i++) {
        var ang = (i / steps) * Math.PI * 2;
        var r = rad * (0.91 + 0.08 * Math.cos(lobes * ang));
        var px = cx + r * Math.cos(ang);
        var py = cy + r * Math.sin(ang);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      return true;
    }
    if (shape === "clover") {
      var cSteps = 96;
      ctx.beginPath();
      for (var j = 0; j <= cSteps; j++) {
        var a = (j / cSteps) * Math.PI * 2;
        var cr = rad * (0.84 + 0.15 * Math.cos(4 * a));
        var x2 = cx + cr * Math.cos(a);
        var y2 = cy + cr * Math.sin(a);
        if (j === 0) ctx.moveTo(x2, y2);
        else ctx.lineTo(x2, y2);
      }
      ctx.closePath();
      return true;
    }
    return false;
  }

  function syncCropControlsUI() {
    if (cropZoomRange) cropZoomRange.value = String(cropSession.zoom.toFixed(2));
    if (cropZoomValue) cropZoomValue.textContent = cropSession.zoom.toFixed(2) + "x";
    if (cropCanvas) {
      cropCanvas.setAttribute("data-zoom", cropSession.zoom.toFixed(2));
      cropCanvas.setAttribute("data-rotation", String(cropSession.rotation));
      cropCanvas.setAttribute("data-pan-x", String(Math.round(cropSession.panX)));
      cropCanvas.setAttribute("data-pan-y", String(Math.round(cropSession.panY)));
    }
  }

  function drawCropPreview() {
    if (!cropCanvas || !cropSession.img || !cropSession.preset) return;
    var ctx = cropCanvas.getContext("2d");
    if (!ctx) return;

    var cssSize = Math.max(240, Math.min(340, Math.round(cropCanvas.clientWidth || 340)));
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    if (cropCanvas.width !== Math.round(cssSize * dpr) || cropCanvas.height !== Math.round(cssSize * dpr)) {
      cropCanvas.width = Math.round(cssSize * dpr);
      cropCanvas.height = Math.round(cssSize * dpr);
    }
    cropSession.stageSize = cssSize;

    var box = CropCore
      ? CropCore.computeStageBox(cssSize, cssSize, cropSession.preset.aspectRatio, 24)
      : { x: 24, y: 24, width: cssSize - 48, height: cssSize - 48 };
    cropSession.box = box;

    var img = cropSession.img;
    var imgW = img.naturalWidth || img.width || 1;
    var imgH = img.naturalHeight || img.height || 1;

    var clamped = CropCore
      ? CropCore.clampPanOffset(cropSession.panX, cropSession.panY, imgW, imgH, box.width, box.height, cropSession.zoom, cropSession.rotation)
      : { panX: 0, panY: 0, zoom: cropSession.zoom, rotation: cropSession.rotation, totalScale: Math.max(box.width / imgW, box.height / imgH) * cropSession.zoom };

    cropSession.panX = clamped.panX;
    cropSession.panY = clamped.panY;
    cropSession.zoom = clamped.zoom;
    cropSession.rotation = clamped.rotation;

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    /* Latar gelap netral di balik area potong */
    ctx.fillStyle = "#14161d";
    ctx.fillRect(0, 0, cssSize, cssSize);

    /* Gambar foto sesuai transformasi pan, zoom, dan rotasi */
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    if (typeof ctx.imageSmoothingQuality === "string") ctx.imageSmoothingQuality = "high";
    ctx.translate(box.x + box.width / 2 + clamped.panX, box.y + box.height / 2 + clamped.panY);
    ctx.rotate((clamped.rotation * Math.PI) / 180);
    ctx.scale(clamped.totalScale, clamped.totalScale);
    ctx.drawImage(img, -imgW / 2, -imgH / 2, imgW, imgH);
    ctx.restore();

    /* Overlay di luar area potong memakai evenodd */
    ctx.save();
    ctx.fillStyle = "rgba(10, 12, 18, 0.64)";
    ctx.beginPath();
    ctx.rect(0, 0, cssSize, cssSize);
    addMaskSubpath(ctx, box, cropSession.preset.maskShape);
    ctx.fill("evenodd");
    ctx.restore();

    /* Garis bantu rule-of-thirds di dalam aperture */
    ctx.save();
    ctx.beginPath();
    addMaskSubpath(ctx, box, cropSession.preset.maskShape);
    ctx.clip();
    ctx.strokeStyle = cropSession.dragging ? "rgba(255, 255, 255, 0.45)" : "rgba(255, 255, 255, 0.24)";
    ctx.lineWidth = 1;
    for (var g = 1; g <= 2; g++) {
      var gx = Math.round(box.x + (box.width * g) / 3) + 0.5;
      var gy = Math.round(box.y + (box.height * g) / 3) + 0.5;
      ctx.beginPath();
      ctx.moveTo(gx, box.y);
      ctx.lineTo(gx, box.y + box.height);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(box.x, gy);
      ctx.lineTo(box.x + box.width, gy);
      ctx.stroke();
    }
    ctx.restore();

    /* Garis tepi aperture */
    ctx.save();
    ctx.beginPath();
    addMaskSubpath(ctx, box, cropSession.preset.maskShape);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.94)";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();

    /* Panduan siluet bingkai M3 scallop/clover */
    if (cropSession.preset.maskShape === "scallop" || cropSession.preset.maskShape === "clover") {
      ctx.save();
      if (traceDecorativeFrameGuide(ctx, box, cropSession.preset.maskShape)) {
        ctx.setLineDash([5, 4]);
        ctx.strokeStyle = "rgba(255, 255, 255, 0.78)";
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
      ctx.restore();
    }

    ctx.restore();
    syncCropControlsUI();
  }

  function exportCroppedDataUrl() {
    if (!cropSession.img || !cropSession.preset) return "";
    var preset = cropSession.preset;
    var dims = CropCore
      ? CropCore.computeOutputDimensions(preset.aspectRatio, preset.outputMaxSide)
      : { width: 512, height: 512 };
    var outCanvas = document.createElement("canvas");
    outCanvas.width = dims.width;
    outCanvas.height = dims.height;
    var outCtx = outCanvas.getContext("2d");
    if (!outCtx) return "";

    var state = {
      panX: cropSession.panX,
      panY: cropSession.panY,
      zoom: cropSession.zoom,
      rotation: cropSession.rotation
    };

    if (CropCore && typeof CropCore.drawCroppedImageToContext === "function") {
      CropCore.drawCroppedImageToContext(
        outCtx,
        cropSession.img,
        state,
        dims.width,
        dims.height,
        cropSession.box.width,
        cropSession.box.height
      );
    } else {
      outCtx.drawImage(cropSession.img, 0, 0, dims.width, dims.height);
    }

    var dataUrl = "";
    try {
      var webp = outCanvas.toDataURL("image/webp", preset.quality || 0.84);
      if (webp && webp.indexOf("data:image/webp") === 0) {
        dataUrl = webp;
      } else {
        dataUrl = outCanvas.toDataURL("image/jpeg", preset.quality || 0.84);
      }
      /* Kompres ulang bila masih besar agar muat di localStorage */
      if (dataUrl.length > 180000) {
        var smallCanvas = document.createElement("canvas");
        smallCanvas.width = Math.round(dims.width * 0.75);
        smallCanvas.height = Math.round(dims.height * 0.75);
        var sCtx = smallCanvas.getContext("2d");
        if (sCtx) {
          sCtx.imageSmoothingEnabled = true;
          sCtx.drawImage(outCanvas, 0, 0, smallCanvas.width, smallCanvas.height);
          var compact = smallCanvas.toDataURL("image/webp", 0.74);
          dataUrl = (compact && compact.indexOf("data:image/webp") === 0)
            ? compact
            : smallCanvas.toDataURL("image/jpeg", 0.74);
        }
      }
    } catch (e) {
      return "";
    }
    return dataUrl;
  }

  function closeCropDialog() {
    cropSession.queue = [];
    cropSession.index = 0;
    cropSession.current = null;
    cropSession.img = null;
    cropSession.dragging = false;
    cropSession.pointerId = null;
    if (cropCanvas) cropCanvas.classList.remove("is-dragging");
    if (cropDialog && cropDialog.open) {
      cropDialog.close();
    }
  }

  function loadCropQueueItem(idx) {
    if (!cropDialog || idx >= cropSession.queue.length) {
      closeCropDialog();
      return;
    }
    cropSession.index = idx;
    var item = cropSession.queue[idx];
    cropSession.current = item;
    cropSession.panX = 0;
    cropSession.panY = 0;
    cropSession.zoom = 1;
    cropSession.rotation = 0;
    cropSession.dragging = false;
    cropSession.pointerId = null;

    var slotIdx = item.mode === "gallery"
      ? (typeof item.editIndex === "number" ? item.editIndex : ((siteConfig.gallery || []).length))
      : 0;
    cropSession.preset = CropCore
      ? CropCore.getCropPreset(item.mode, slotIdx)
      : { mode: item.mode, slotIndex: slotIdx, aspectRatio: 1, maskShape: item.mode === "avatar" ? "circle" : "squircle", outputMaxSide: 512, quality: 0.84 };

    if (typeof S.applyI18n === "function") S.applyI18n();
    if (cropDialogTitle) {
      cropDialogTitle.textContent = item.mode === "avatar"
        ? tr("cropTitleAvatar", "Edit & Potong Foto Profil")
        : tr("cropTitleFrame", "Edit & Potong Bingkai Foto");
    }
    if (cropRatioLabel) {
      cropRatioLabel.textContent = item.mode === "avatar"
        ? tr("cropRatioCircle", "Rasio 1:1 (Lingkaran Profil)")
        : (tr("cropRatioFrame", "Rasio 1:1 (Bingkai Slot)") + " #" + (slotIdx + 1));
    }
    if (cropQueueMeta) {
      if (cropSession.queue.length > 1) {
        cropQueueMeta.textContent = (idx + 1) + " / " + cropSession.queue.length + (item.fileName ? (" - " + item.fileName) : "");
        cropQueueMeta.hidden = false;
      } else {
        cropQueueMeta.textContent = "";
        cropQueueMeta.hidden = true;
      }
    }
    if (cropCancelBtn) {
      cropCancelBtn.textContent = cropSession.queue.length > 1 && idx < cropSession.queue.length - 1
        ? tr("cropSkip", "Lewati")
        : tr("cropCancel", "Batal");
    }

    var img = new Image();
    if (item.src && item.src.indexOf("data:") !== 0 && item.src.indexOf("blob:") !== 0) {
      img.crossOrigin = "anonymous";
    }
    img.onload = function () {
      cropSession.img = img;
      if (!cropDialog.open) {
        cropDialog.showModal();
      }
      window.requestAnimationFrame(function () {
        drawCropPreview();
      });
    };
    img.onerror = function () {
      showToast(tr("cropLoadError", "Gagal memuat gambar untuk dipotong. Coba berkas lain."), true);
      if (idx + 1 < cropSession.queue.length) {
        loadCropQueueItem(idx + 1);
      } else {
        closeCropDialog();
      }
    };
    img.src = item.src;
  }

  function startCropQueue(items) {
    if (!items || !items.length) return;
    cropSession.queue = items.slice();
    loadCropQueueItem(0);
  }

  function openCropForFiles(fileList, mode, statusEl) {
    var files = Array.prototype.slice.call(fileList || []);
    if (!files.length) return;

    var validFiles = [];
    var rejectedCheck = null;

    files.forEach(function (file) {
      var check = validateUploadFile(file);
      if (!check.ok) {
        if (!rejectedCheck || check.reason === "too-large") rejectedCheck = check;
      } else {
        validFiles.push(file);
      }
    });

    if (rejectedCheck) {
      reportPhotoValidationError(rejectedCheck, statusEl);
    }
    if (!validFiles.length) return;

    var loadedItems = new Array(validFiles.length);
    var remaining = validFiles.length;
    validFiles.forEach(function (file, i) {
      var reader = new FileReader();
      reader.onload = function () {
        var rawUrl = typeof reader.result === "string" ? reader.result : "";
        loadedItems[i] = rawUrl ? {
          mode: mode,
          src: rawUrl,
          fileName: file.name || "",
          alt: (file.name || "").replace(/\.[^.]+$/, "").slice(0, 40) || "Foto galeri"
        } : null;
        remaining--;
        if (remaining <= 0) {
          var ready = loadedItems.filter(Boolean);
          if (ready.length) {
            startCropQueue(ready);
          } else {
            showToast(tr("cropLoadError", "Gagal memuat gambar untuk dipotong. Coba berkas lain."), true);
          }
        }
      };
      reader.onerror = function () {
        loadedItems[i] = null;
        remaining--;
        if (remaining <= 0) {
          var ready = loadedItems.filter(Boolean);
          if (ready.length) startCropQueue(ready);
          else showToast(tr("cropLoadError", "Gagal memuat gambar untuk dipotong. Coba berkas lain."), true);
        }
      };
      reader.readAsDataURL(file);
    });
  }

  function dataUrlToBlob(dataUrl) {
    var parts = String(dataUrl || "").split(",");
    if (parts.length < 2) return null;
    var mimeMatch = parts[0].match(/data:([^;]+);base64/i);
    var mime = mimeMatch ? mimeMatch[1] : "image/webp";
    var bin = atob(parts[1]);
    var len = bin.length;
    var bytes = new Uint8Array(len);
    for (var i = 0; i < len; i++) bytes[i] = bin.charCodeAt(i);
    return new Blob([bytes], { type: mime });
  }

  async function handleCropApply() {
    var item = cropSession.current;
    if (!item || !cropSession.img) return;
    var dataUrl = exportCroppedDataUrl();
    var blob = dataUrlToBlob(dataUrl);
    if (!blob) {
      showToast(tr("cropLoadError", "Gagal memuat gambar untuk dipotong. Coba berkas lain."), true);
      return;
    }

    var sb = await (typeof S.waitForSupabase === "function" ? S.waitForSupabase() : Promise.resolve(window.AwanSupabase || null));
    if (!sb || !sb.isConfigured()) {
      showToast("Supabase belum siap. Pastikan konfigurasi VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY aktif.", true);
      return;
    }

    var prevBtnText = cropApplyBtn ? cropApplyBtn.textContent : "";
    if (cropApplyBtn) {
      cropApplyBtn.disabled = true;
      cropApplyBtn.textContent = "Mengunggah ke Supabase...";
    }

    try {
      var folder = item.mode === "avatar" ? "avatars" : "gallery";
      var uploadRes = await sb.uploadMedia(blob, folder, item.fileName || (item.mode + ".webp"));
      if (!uploadRes || !uploadRes.ok || !uploadRes.publicUrl) {
        showToast("Gagal mengunggah foto ke Supabase Storage: " + ((uploadRes && uploadRes.error) || "Periksa izin bucket media."), true);
        return;
      }

      var publicUrl = S.safeMediaUrl(uploadRes.publicUrl);
      if (!publicUrl) {
        showToast("URL publik dari Supabase Storage tidak valid.", true);
        return;
      }

      if (item.mode === "avatar") {
        siteConfig.avatar = publicUrl;
        markDirty();
        await saveAllChanges(true);
        renderProfileSection();
        setDropStatus(avatarStatusEl, item.fileName ? ("Terunggah: " + item.fileName) : tr("profilePhoto", "Foto profil"), true);
        showToast("Foto profil berhasil diunggah ke Supabase Storage dan disimpan.");
      } else if (item.mode === "gallery") {
        siteConfig.gallery = siteConfig.gallery || [];
        if (typeof item.editIndex === "number" && siteConfig.gallery[item.editIndex]) {
          siteConfig.gallery[item.editIndex].src = publicUrl;
          markDirty();
          await saveAllChanges(true);
          renderProfileSection();
          showToast("Potongan foto bingkai berhasil diunggah ke Supabase Storage.");
        } else {
          siteConfig.gallery.push({
            id: "gal-" + String(Date.now()).slice(-4) + "-" + Math.floor(Math.random() * 900 + 100),
            src: publicUrl,
            alt: item.alt || "Foto galeri"
          });
          markDirty();
          await saveAllChanges(true);
          renderProfileSection();
          setDropStatus(galleryStatusEl, item.fileName ? ("Terunggah: " + item.fileName) : tr("cropSavedFrame", "Foto bingkai ditambahkan"), true);
          showToast("Foto bingkai berhasil diunggah ke Supabase Storage dan ditambahkan ke galeri.");
        }
      }

      if (cropSession.index + 1 < cropSession.queue.length) {
        loadCropQueueItem(cropSession.index + 1);
      } else {
        closeCropDialog();
      }
    } finally {
      if (cropApplyBtn) {
        cropApplyBtn.disabled = false;
        cropApplyBtn.textContent = prevBtnText || tr("cropApply", "Terapkan & Simpan Potongan");
      }
    }
  }

  function handleCropCancelOrSkip() {
    if (cropSession.queue.length > 1 && cropSession.index + 1 < cropSession.queue.length) {
      loadCropQueueItem(cropSession.index + 1);
    } else {
      closeCropDialog();
    }
  }

  if (cropCanvas) {
    cropCanvas.addEventListener("pointerdown", function (ev) {
      if (!cropSession.img) return;
      cropSession.dragging = true;
      cropSession.pointerId = ev.pointerId;
      cropSession.lastClientX = ev.clientX;
      cropSession.lastClientY = ev.clientY;
      cropCanvas.classList.add("is-dragging");
      try { cropCanvas.setPointerCapture(ev.pointerId); } catch (e) {}
      drawCropPreview();
    });
    cropCanvas.addEventListener("pointermove", function (ev) {
      if (!cropSession.dragging || ev.pointerId !== cropSession.pointerId) return;
      var dx = ev.clientX - cropSession.lastClientX;
      var dy = ev.clientY - cropSession.lastClientY;
      cropSession.lastClientX = ev.clientX;
      cropSession.lastClientY = ev.clientY;
      cropSession.panX += dx;
      cropSession.panY += dy;
      drawCropPreview();
    });
    var endCropDrag = function (ev) {
      if (!cropSession.dragging) return;
      if (ev && cropSession.pointerId !== null && ev.pointerId !== cropSession.pointerId) return;
      cropSession.dragging = false;
      try {
        if (cropSession.pointerId !== null) cropCanvas.releasePointerCapture(cropSession.pointerId);
      } catch (e) {}
      cropSession.pointerId = null;
      cropCanvas.classList.remove("is-dragging");
      drawCropPreview();
    };
    cropCanvas.addEventListener("pointerup", endCropDrag);
    cropCanvas.addEventListener("pointercancel", endCropDrag);
    cropCanvas.addEventListener("wheel", function (ev) {
      if (!cropSession.img) return;
      ev.preventDefault();
      var delta = ev.deltaY < 0 ? 0.1 : -0.1;
      cropSession.zoom = CropCore ? CropCore.clampZoom(cropSession.zoom + delta) : Math.max(1, Math.min(3, cropSession.zoom + delta));
      drawCropPreview();
    }, { passive: false });
  }

  if (cropZoomRange) {
    cropZoomRange.addEventListener("input", function () {
      var v = parseFloat(cropZoomRange.value);
      cropSession.zoom = CropCore ? CropCore.clampZoom(v) : Math.max(1, Math.min(3, v || 1));
      drawCropPreview();
    });
  }
  if (cropZoomOutBtn) {
    cropZoomOutBtn.addEventListener("click", function () {
      cropSession.zoom = CropCore ? CropCore.clampZoom(cropSession.zoom - 0.15) : Math.max(1, cropSession.zoom - 0.15);
      drawCropPreview();
    });
  }
  if (cropZoomInBtn) {
    cropZoomInBtn.addEventListener("click", function () {
      cropSession.zoom = CropCore ? CropCore.clampZoom(cropSession.zoom + 0.15) : Math.min(3, cropSession.zoom + 0.15);
      drawCropPreview();
    });
  }
  if (cropRotateBtn) {
    cropRotateBtn.addEventListener("click", function () {
      cropSession.rotation = CropCore ? CropCore.rotateClockwise90(cropSession.rotation) : ((cropSession.rotation + 90) % 360);
      drawCropPreview();
    });
  }
  if (cropResetBtn) {
    cropResetBtn.addEventListener("click", function () {
      cropSession.panX = 0;
      cropSession.panY = 0;
      cropSession.zoom = 1;
      cropSession.rotation = 0;
      drawCropPreview();
    });
  }
  if (cropApplyBtn) {
    cropApplyBtn.addEventListener("click", handleCropApply);
  }
  if (cropCancelBtn) {
    cropCancelBtn.addEventListener("click", handleCropCancelOrSkip);
  }
  if (cropCloseBtn) {
    cropCloseBtn.addEventListener("click", closeCropDialog);
  }
  if (cropDialog) {
    cropDialog.addEventListener("cancel", function (ev) {
      ev.preventDefault();
      closeCropDialog();
    });
  }
  window.addEventListener("resize", function () {
    if (cropDialog && cropDialog.open && cropSession.img) {
      drawCropPreview();
    }
  });

  function sanitizeLocalPath(rawPath, fallbackName) {
    var clean = String(rawPath || "").trim().replace(/\\/g, "/");
    if (!clean) {
      var slug = S.slugify(fallbackName || "proyek");
      return "tools/" + slug + ".html";
    }
    clean = clean.replace(/^\/+/, "");
    if (clean.indexOf("tools/") !== 0) clean = "tools/" + clean;
    if (!/\.html?$/i.test(clean)) clean += ".html";
    return clean;
  }

  function isItemComingSoon(item) {
    return !!(item && (item.comingSoon === true || item.type === "soon"));
  }

  function inferActiveType(item) {
    if (!item) return "link";
    var url = String(item.url || "").trim();
    if (item.type === "method" || url === "tools/awan-method-studio.html") return "method";
    if (item.type === "local" || (url && url.indexOf("http://") !== 0 && url.indexOf("https://") !== 0)) return "local";
    return "link";
  }

  function createOrderGroup(index, total, labelPrefix, onMove) {
    var grp = document.createElement("div");
    grp.className = "order-btn-group";
    var upBtn = document.createElement("button");
    upBtn.type = "button";
    upBtn.className = "btn-order";
    upBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="18 15 12 9 6 15"/></svg>';
    upBtn.title = "Naikkan urutan";
    upBtn.setAttribute("aria-label", "Naikkan " + labelPrefix);
    upBtn.disabled = index <= 0;
    upBtn.addEventListener("click", function () { onMove(-1); });

    var downBtn = document.createElement("button");
    downBtn.type = "button";
    downBtn.className = "btn-order";
    downBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>';
    downBtn.title = "Turunkan urutan";
    downBtn.setAttribute("aria-label", "Turunkan " + labelPrefix);
    downBtn.disabled = index >= total - 1;
    downBtn.addEventListener("click", function () { onMove(1); });

    grp.appendChild(upBtn);
    grp.appendChild(downBtn);
    return grp;
  }

  function createDeleteControl(key, itemLabel, onConfirm) {
    if (confirmDeleteKey === key) {
      var box = document.createElement("div");
      box.className = "confirm-delete-row";
      var prompt = document.createElement("span");
      prompt.className = "confirm-delete-label";
      prompt.textContent = "Yakin hapus?";
      var yesBtn = document.createElement("button");
      yesBtn.type = "button";
      yesBtn.className = "btn btn-danger btn-small";
      yesBtn.textContent = "Ya, Hapus";
      yesBtn.addEventListener("click", function () {
        confirmDeleteKey = "";
        onConfirm();
      });
      var noBtn = document.createElement("button");
      noBtn.type = "button";
      noBtn.className = "btn btn-ghost btn-small";
      noBtn.textContent = "Batal";
      noBtn.addEventListener("click", function () {
        confirmDeleteKey = "";
        renderFoldersList();
        renderItemsList();
      });
      box.appendChild(prompt);
      box.appendChild(yesBtn);
      box.appendChild(noBtn);
      return box;
    }

    var delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "btn btn-ghost-danger btn-small";
    delBtn.textContent = "Hapus";
    delBtn.setAttribute("aria-label", "Hapus " + itemLabel);
    delBtn.addEventListener("click", function () {
      confirmDeleteKey = key;
      renderFoldersList();
      renderItemsList();
    });
    return delBtn;
  }

  /* Profil, galeri & sosial */

  function renderProfileSection() {
    var src = siteConfig.avatar || "";
    var hasImg = !!src;
    if (avatarImg && avatarFallback) {
      if (hasImg) {
        avatarImg.src = src;
        avatarImg.hidden = false;
        avatarFallback.hidden = true;
      } else {
        avatarImg.removeAttribute("src");
        avatarImg.hidden = true;
        avatarFallback.hidden = false;
      }
    }
    if (avatarCropBtn) avatarCropBtn.hidden = !hasImg;
    if (avatarResetBtn) avatarResetBtn.hidden = !hasImg;
    if (avatarPathInput && document.activeElement !== avatarPathInput) {
      avatarPathInput.value = src.indexOf("data:image/") === 0 ? "" : src;
    }

    var gal = siteConfig.gallery || [];
    if (galleryTotalBadge) galleryTotalBadge.textContent = gal.length + " foto";
    if (galleryListEl) {
      galleryListEl.innerHTML = "";
      if (!gal.length) {
        galleryListEl.innerHTML = '<div class="empty-state" style="grid-column:1/-1;padding:16px;"><p>Belum ada foto galeri. Desktop akan menampilkan 4 bingkai placeholder kamera.</p></div>';
      } else {
        gal.forEach(function (item, idx) {
          var card = document.createElement("div");
          card.className = "admin-gallery-card";
          var shapeCls = M3_SHAPES[idx % M3_SHAPES.length];

          var thumb = document.createElement("div");
          thumb.className = "m3-frame admin-gallery-thumb " + shapeCls;
          var img = document.createElement("img");
          img.src = item.src;
          img.alt = item.alt || ("Foto " + (idx + 1));
          thumb.appendChild(img);
          card.appendChild(thumb);

          var cap = document.createElement("span");
          cap.className = "admin-gallery-caption";
          cap.textContent = item.alt || ("Bingkai #" + (idx + 1));
          card.appendChild(cap);

          var act = document.createElement("div");
          act.className = "admin-gallery-actions";

          if (idx > 0) {
            var leftBtn = document.createElement("button");
            leftBtn.type = "button";
            leftBtn.className = "btn btn-secondary btn-small";
            leftBtn.textContent = "Kiri";
            leftBtn.addEventListener("click", function () {
              siteConfig.gallery = S.moveItem(siteConfig.gallery, idx, -1);
              markDirty();
              renderProfileSection();
            });
            act.appendChild(leftBtn);
          }
          if (idx < gal.length - 1) {
            var rightBtn = document.createElement("button");
            rightBtn.type = "button";
            rightBtn.className = "btn btn-secondary btn-small";
            rightBtn.textContent = "Kanan";
            rightBtn.addEventListener("click", function () {
              siteConfig.gallery = S.moveItem(siteConfig.gallery, idx, 1);
              markDirty();
              renderProfileSection();
            });
            act.appendChild(rightBtn);
          }
          var cropItemBtn = document.createElement("button");
          cropItemBtn.type = "button";
          cropItemBtn.className = "btn btn-secondary btn-small";
          cropItemBtn.textContent = tr("cropEditExisting", "Potong Ulang");
          cropItemBtn.addEventListener("click", function () {
            startCropQueue([{
              mode: "gallery",
              src: item.src,
              fileName: item.alt || ("Bingkai #" + (idx + 1)),
              alt: item.alt || ("Bingkai #" + (idx + 1)),
              editIndex: idx
            }]);
          });
          act.appendChild(cropItemBtn);

          var delBtn = document.createElement("button");
          delBtn.type = "button";
          delBtn.className = "btn btn-ghost-danger btn-small";
          delBtn.textContent = "Hapus";
          delBtn.addEventListener("click", function () {
            siteConfig.gallery.splice(idx, 1);
            markDirty();
            renderProfileSection();
            showToast("Foto dihapus dari galeri.");
          });
          act.appendChild(delBtn);

          card.appendChild(act);
          galleryListEl.appendChild(card);
        });
      }
    }

    var soc = siteConfig.socials || S.FALLBACK_SITE.socials;
    if (socialGithub && document.activeElement !== socialGithub) socialGithub.value = soc.github || "";
    if (socialWhatsapp && document.activeElement !== socialWhatsapp) socialWhatsapp.value = soc.whatsapp || "";
    if (socialInstagram && document.activeElement !== socialInstagram) socialInstagram.value = soc.instagram || "";
    if (socialTiktok && document.activeElement !== socialTiktok) socialTiktok.value = soc.tiktok || "";
  }

  function renderTextSection() {
    var tx = siteConfig.texts || S.FALLBACK_SITE.texts;
    if (textSiteTitle && document.activeElement !== textSiteTitle) textSiteTitle.value = tx.siteTitle || "";
    if (textWordmark && document.activeElement !== textWordmark) textWordmark.value = tx.wordmark || "";
    if (textLockHint && document.activeElement !== textLockHint) textLockHint.value = tx.lockHint || "";
    if (textFrequentTitle && document.activeElement !== textFrequentTitle) textFrequentTitle.value = tx.frequentTitle || "";
    if (textAboutTitle && document.activeElement !== textAboutTitle) textAboutTitle.value = tx.aboutTitle || "";
    if (textAboutBody && document.activeElement !== textAboutBody) textAboutBody.value = tx.aboutBody || "";
  }

  function langLabelByCode(code) {
    for (var i = 0; i < TARGET_LANG_LIST.length; i++) {
      if (TARGET_LANG_LIST[i].code === code) return TARGET_LANG_LIST[i].label;
    }
    return code.toUpperCase();
  }

  function countTranslatedLangs() {
    var tr = (siteConfig && siteConfig.translations) || {};
    var count = 0;
    TARGET_LANG_LIST.forEach(function (l) {
      var e = tr[l.code];
      if (e && (e.aboutTitle || e.aboutBody)) {
        count++;
      }
    });
    return count;
  }

  function renderSidebarSummary() {
    var fCount = folders.length;
    var aCount = totalItemCount();
    var lCount = countTranslatedLangs();
    var totalTarget = TARGET_LANG_LIST.length;
    if (sidebarFolderCount) sidebarFolderCount.textContent = String(fCount);
    if (sidebarAppCount) sidebarAppCount.textContent = String(aCount);
    if (sidebarLangCount) sidebarLangCount.textContent = lCount + " / " + totalTarget;
    if (i18nSummaryBadge) i18nSummaryBadge.textContent = lCount + " / " + totalTarget + " bahasa";
    if (navContentMeta) navContentMeta.textContent = fCount + " folder, " + aCount + " aplikasi";
    if (navI18nMeta) navI18nMeta.textContent = lCount + "/" + totalTarget + " bahasa tersimpan";
  }

  function renderOverrideEditorFields() {
    var code = selectedOverrideLang || "en";
    var label = langLabelByCode(code);
    overrideLangLabels.forEach(function (el) {
      if (el) el.textContent = label;
    });

    var tr = (siteConfig && siteConfig.translations) || {};
    var entry = tr[code] || null;
    var aboutPreview = S.getLocalizedAbout(siteConfig, code);

    if (overrideAboutTitle && document.activeElement !== overrideAboutTitle) {
      overrideAboutTitle.value = (entry && entry.aboutTitle) || aboutPreview.title || "";
    }
    if (overrideAboutBody && document.activeElement !== overrideAboutBody) {
      overrideAboutBody.value = (entry && entry.aboutBody) || aboutPreview.body || "";
    }

    var isManual = !!(entry && entry.manualAbout);
    var hasAuto = !!(entry && (entry.aboutTitle || entry.aboutBody));
    if (overrideLangStatusBadge) {
      if (isManual) overrideLangStatusBadge.textContent = "Override Manual";
      else if (hasAuto) overrideLangStatusBadge.textContent = "Terjemahan Otomatis";
      else overrideLangStatusBadge.textContent = "Belum diterjemahkan";
    }
    if (overrideUpdatedMeta) {
      if (entry && entry.updatedAt) {
        var dStr = entry.updatedAt.slice(0, 16).replace("T", " ");
        overrideUpdatedMeta.textContent = (isManual ? "Override manual tersimpan" : "Terjemahan otomatis tersimpan") + " (" + dStr + " UTC).";
      } else {
        overrideUpdatedMeta.textContent = "Belum ada terjemahan khusus tersimpan untuk " + label + " (menampilkan fallback).";
      }
    }
  }

  function renderTranslationsSection() {
    var tr = (siteConfig && siteConfig.translations) || {};
    if (overrideLangSelect) {
      overrideLangSelect.innerHTML = "";
      TARGET_LANG_LIST.forEach(function (l) {
        var entry = tr[l.code];
        var tag = "";
        if (entry && entry.manualAbout) tag = " [Manual]";
        else if (entry && (entry.aboutTitle || entry.aboutBody)) tag = " [Otomatis]";
        var opt = document.createElement("option");
        opt.value = l.code;
        opt.textContent = l.label + " (" + l.code.toUpperCase() + ")" + tag;
        overrideLangSelect.appendChild(opt);
      });
      overrideLangSelect.value = selectedOverrideLang;
    }

    if (overrideLangChips) {
      overrideLangChips.innerHTML = "";
      TARGET_LANG_LIST.forEach(function (l) {
        var entry = tr[l.code];
        var isManual = !!(entry && entry.manualAbout);
        var isAuto = !isManual && !!(entry && (entry.aboutTitle || entry.aboutBody));
        var chip = document.createElement("button");
        chip.type = "button";
        chip.className = "admin-lang-chip" +
          (l.code === selectedOverrideLang ? " is-selected" : "") +
          (isManual ? " is-manual" : (isAuto ? " is-auto" : ""));
        chip.setAttribute("data-lang-chip", l.code);
        chip.textContent = l.code.toUpperCase() + " " + (isManual ? "(Manual)" : (isAuto ? "(Auto)" : ""));
        chip.title = l.label;
        chip.addEventListener("click", function () {
          selectedOverrideLang = l.code;
          if (overrideLangSelect) overrideLangSelect.value = l.code;
          renderTranslationsSection();
        });
        overrideLangChips.appendChild(chip);
      });
    }

    renderOverrideEditorFields();
    renderSidebarSummary();
  }

  function syncPrimaryAboutFromInputs() {
    siteConfig.texts = siteConfig.texts || {};
    if (textAboutTitle) siteConfig.texts.aboutTitle = textAboutTitle.value.trim() || S.FALLBACK_SITE.texts.aboutTitle;
    if (textAboutBody) siteConfig.texts.aboutBody = textAboutBody.value.trim() || S.FALLBACK_SITE.texts.aboutBody;
  }

  function setTranslateBusy(busy) {
    isAutoTranslating = busy;
    if (saveTranslateContentBtn) {
      saveTranslateContentBtn.disabled = busy;
      saveTranslateContentBtn.textContent = busy ? "Menerjemahkan..." : "Simpan & Terjemahkan Otomatis";
    }
    if (retranslateLangBtn) retranslateLangBtn.disabled = busy;
    if (clearOverrideBtn) clearOverrideBtn.disabled = busy;
  }

  async function runAutoTranslate(targetLangs, forceOverwrite) {
    if (isAutoTranslating) return;
    syncPrimaryAboutFromInputs();
    saveLocalChanges(true);
    setTranslateBusy(true);

    var totalExpected = Array.isArray(targetLangs) && targetLangs.length ? targetLangs.length : TARGET_LANG_LIST.length;
    if (translateProgressStatus) {
      translateProgressStatus.textContent = "Menyiapkan terjemahan otomatis untuk " + totalExpected + " bahasa...";
    }

    try {
      var primaryData = {
        aboutTitle: siteConfig.texts.aboutTitle,
        aboutBody: siteConfig.texts.aboutBody
      };
      var result = await S.autoTranslateContentBatch(
        primaryData,
        siteConfig.translations || {},
        {
          sourceLang: "id",
          targetLangs: targetLangs,
          forceOverwrite: !!forceOverwrite,
          onProgress: function (p) {
            if (translateProgressStatus) {
              translateProgressStatus.textContent = "Menerjemahkan " + p.completed + "/" + p.total + " bahasa (" + langLabelByCode(p.lang) + ")...";
            }
          }
        }
      );

      siteConfig.translations = result.translations;
      await saveAllChanges(true);
      renderTranslationsSection();

      var st = result.stats || { translatedCount: 0, fallbackCount: 0, skippedManualCount: 0 };
      var summaryParts = [];
      if (st.translatedCount) summaryParts.push(st.translatedCount + " bahasa diterjemahkan");
      if (st.skippedManualCount) summaryParts.push(st.skippedManualCount + " override manual dipertahankan");
      if (st.fallbackCount) summaryParts.push(st.fallbackCount + " pakai teks utama (offline/cadangan)");
      var summaryMsg = summaryParts.length ? ("Selesai: " + summaryParts.join(", ") + ".") : "Perubahan tersimpan.";

      if (translateProgressStatus) translateProgressStatus.textContent = summaryMsg;
      showToast(summaryMsg);
    } catch (err) {
      if (translateProgressStatus) {
        translateProgressStatus.textContent = "Gagal menerjemahkan otomatis, teks utama dipakai sebagai cadangan.";
      }
      showToast("Terjemahan otomatis gagal, teks utama tetap tersimpan.");
    } finally {
      setTranslateBusy(false);
    }
  }

  if (saveTranslateContentBtn) {
    saveTranslateContentBtn.addEventListener("click", function () {
      var force = !!(forceOverwriteManualInput && forceOverwriteManualInput.checked);
      runAutoTranslate(null, force);
    });
  }

  if (savePrimaryOnlyBtn) {
    savePrimaryOnlyBtn.addEventListener("click", async function () {
      syncPrimaryAboutFromInputs();
      await saveAllChanges(false, "Teks utama Tentang Awan");
      renderTranslationsSection();
      if (translateProgressStatus) {
        translateProgressStatus.textContent = "Teks utama Bahasa Indonesia tersimpan tanpa mengubah terjemahan bahasa lain.";
      }
    });
  }

  if (overrideLangSelect) {
    overrideLangSelect.addEventListener("change", function () {
      selectedOverrideLang = overrideLangSelect.value || "en";
      renderTranslationsSection();
    });
  }

  if (saveOverrideBtn) {
    saveOverrideBtn.addEventListener("click", async function () {
      var code = selectedOverrideLang || "en";
      siteConfig.translations = siteConfig.translations || {};
      var prev = siteConfig.translations[code] || {};
      siteConfig.translations[code] = {
        aboutTitle: overrideAboutTitle ? overrideAboutTitle.value.trim() : (prev.aboutTitle || ""),
        aboutBody: overrideAboutBody ? overrideAboutBody.value.trim() : (prev.aboutBody || ""),
        manualAbout: true,
        updatedAt: new Date().toISOString()
      };
      await saveAllChanges(false, "Override manual " + langLabelByCode(code));
      renderTranslationsSection();
    });
  }

  if (retranslateLangBtn) {
    retranslateLangBtn.addEventListener("click", function () {
      var code = selectedOverrideLang || "en";
      runAutoTranslate([code], true);
    });
  }

  if (clearOverrideBtn) {
    clearOverrideBtn.addEventListener("click", function () {
      var code = selectedOverrideLang || "en";
      if (siteConfig.translations && siteConfig.translations[code]) {
        siteConfig.translations[code].manualAbout = false;
      }
      runAutoTranslate([code], true);
    });
  }

  function renderApiEndpointsSection() {
    var defApi = (S.FALLBACK_SITE && S.FALLBACK_SITE.apiEndpoints) || {
      tiktokResolve: "/api/tiktok-resolve",
      tiktokFps: "/api/tiktok-fps"
    };
    var eps = siteConfig.apiEndpoints || defApi;
    if (apiResolveInput && document.activeElement !== apiResolveInput) {
      apiResolveInput.value = eps.tiktokResolve || defApi.tiktokResolve;
    }
    if (apiFpsInput && document.activeElement !== apiFpsInput) {
      apiFpsInput.value = eps.tiktokFps || defApi.tiktokFps;
    }
  }

  bindAdminDropzone(avatarInput, avatarStatusEl);
  bindAdminDropzone(galleryInput, galleryStatusEl);
  bindAdminDropzone(itemHtmlInput, itemHtmlStatus);
  bindAdminDropzone(importJsonInput, importJsonStatus);

  if (avatarInput) {
    avatarInput.addEventListener("change", function () {
      var files = avatarInput.files;
      if (!files || !files.length) return;
      openCropForFiles([files[0]], "avatar", avatarStatusEl);
      avatarInput.value = "";
    });
  }
  if (avatarCropBtn) {
    avatarCropBtn.addEventListener("click", function () {
      if (!siteConfig.avatar) return;
      startCropQueue([{
        mode: "avatar",
        src: siteConfig.avatar,
        fileName: tr("profilePhoto", "Foto profil")
      }]);
    });
  }
  if (avatarResetBtn) {
    avatarResetBtn.addEventListener("click", function () {
      siteConfig.avatar = "";
      markDirty();
      renderProfileSection();
      setDropStatus(avatarStatusEl, "Belum ada berkas dipilih", false);
      showToast("Foto profil dihapus.");
    });
  }
  if (avatarPathInput) {
    avatarPathInput.addEventListener("change", function () {
      var val = avatarPathInput.value.trim();
      siteConfig.avatar = val ? S.safeMediaUrl(val) : "";
      markDirty();
      renderProfileSection();
    });
  }

  if (galleryInput) {
    galleryInput.addEventListener("change", function () {
      var files = galleryInput.files;
      if (!files || !files.length) return;
      openCropForFiles(files, "gallery", galleryStatusEl);
      galleryInput.value = "";
    });
  }

  if (galleryUrlForm) {
    galleryUrlForm.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var raw = galleryUrlInput.value.trim();
      var safe = S.safeMediaUrl(raw);
      if (!safe) {
        showToast("Masukkan jalur gambar atau URL http(s) yang valid.");
        galleryUrlInput.focus();
        return;
      }
      siteConfig.gallery = siteConfig.gallery || [];
      siteConfig.gallery.push({
        id: "gal-" + String(Date.now()).slice(-5),
        src: safe,
        alt: galleryAltInput.value.trim() || "Foto galeri"
      });
      galleryUrlInput.value = "";
      galleryAltInput.value = "";
      markDirty();
      renderProfileSection();
      showToast("URL foto ditambahkan ke galeri.");
    });
  }

  function bindSocialInput(elNode, key) {
    if (!elNode) return;
    elNode.addEventListener("input", function () {
      siteConfig.socials = siteConfig.socials || {};
      siteConfig.socials[key] = elNode.value.trim();
      markDirty();
    });
  }
  bindSocialInput(socialGithub, "github");
  bindSocialInput(socialWhatsapp, "whatsapp");
  bindSocialInput(socialInstagram, "instagram");
  bindSocialInput(socialTiktok, "tiktok");

  function bindTextInput(elNode, key) {
    if (!elNode) return;
    elNode.addEventListener("input", function () {
      siteConfig.texts = siteConfig.texts || {};
      siteConfig.texts[key] = elNode.value;
      markDirty();
    });
  }
  bindTextInput(textSiteTitle, "siteTitle");
  bindTextInput(textWordmark, "wordmark");
  bindTextInput(textLockHint, "lockHint");
  bindTextInput(textFrequentTitle, "frequentTitle");
  bindTextInput(textAboutTitle, "aboutTitle");
  bindTextInput(textAboutBody, "aboutBody");

  /* Backend & endpoint API */
  function bindApiEndpointInput(elNode, key, defaultVal) {
    if (!elNode) return;
    elNode.addEventListener("input", function () {
      siteConfig.apiEndpoints = siteConfig.apiEndpoints || {};
      siteConfig.apiEndpoints[key] = elNode.value.trim() || defaultVal;
      markDirty();
    });
  }
  bindApiEndpointInput(apiResolveInput, "tiktokResolve", "/api/tiktok-resolve");
  bindApiEndpointInput(apiFpsInput, "tiktokFps", "/api/tiktok-fps");

  function testApiEndpoint(urlVal, statusEl, btnEl) {
    if (!statusEl) return;
    var endpoint = String(urlVal || "").trim();
    if (!endpoint || (endpoint.indexOf("/api/") !== 0 && !/^https?:\/\//i.test(endpoint))) {
      statusEl.textContent = "Format endpoint tidak valid. Gunakan /api/... atau https://...";
      return;
    }
    if (btnEl) btnEl.disabled = true;
    statusEl.textContent = "Menguji koneksi ke " + endpoint + "...";

    var controller = typeof AbortController === "function" ? new AbortController() : null;
    var timer = window.setTimeout(function () {
      if (controller) controller.abort();
    }, 8000);

    var started = Date.now();
    var fetcher = typeof S.safeFetch === "function" ? S.safeFetch : function (u, o) { return fetch(u, o); };
    fetcher(endpoint, {
      method: "GET",
      headers: { Accept: "application/json" },
      signal: controller ? controller.signal : undefined
    }).then(function (res) {
      window.clearTimeout(timer);
      var ms = Date.now() - started;
      var ct = (res.headers && res.headers.get("content-type")) || "";
      if (ct.indexOf("application/json") !== -1 && (res.status === 200 || res.status === 400 || res.status === 405)) {
        statusEl.textContent = "Terhubung! Endpoint aktif dan merespons JSON (" + ms + " ms, HTTP " + res.status + ").";
      } else if (res.status === 404) {
        statusEl.textContent = "HTTP 404 di server dev lokal. Endpoint /api/* akan aktif saat deploy di Vercel (jalur cadangan client-side tetap siap).";
      } else {
        statusEl.textContent = "Server merespons HTTP " + res.status + " (" + ms + " ms).";
      }
    }).catch(function (err) {
      window.clearTimeout(timer);
      if (err && err.name === "AbortError") {
        statusEl.textContent = "Waktu habis (8 detik). Periksa URL endpoint atau koneksi jaringan.";
      } else {
        statusEl.textContent = "Tidak dapat menjangkau endpoint (" + ((err && err.message) || "CORS / jaringan") + ").";
      }
    }).finally(function () {
      if (btnEl) btnEl.disabled = false;
    });
  }

  if (resetApiResolveBtn) {
    resetApiResolveBtn.addEventListener("click", function () {
      siteConfig.apiEndpoints = siteConfig.apiEndpoints || {};
      siteConfig.apiEndpoints.tiktokResolve = "/api/tiktok-resolve";
      if (apiResolveInput) apiResolveInput.value = "/api/tiktok-resolve";
      if (statusApiResolve) statusApiResolve.textContent = "Dikembalikan ke default (/api/tiktok-resolve).";
      markDirty();
      showToast("Endpoint TikTok Downloader & SlowTime direset ke default.");
    });
  }

  if (resetApiFpsBtn) {
    resetApiFpsBtn.addEventListener("click", function () {
      siteConfig.apiEndpoints = siteConfig.apiEndpoints || {};
      siteConfig.apiEndpoints.tiktokFps = "/api/tiktok-fps";
      if (apiFpsInput) apiFpsInput.value = "/api/tiktok-fps";
      if (statusApiFps) statusApiFps.textContent = "Dikembalikan ke default (/api/tiktok-fps).";
      markDirty();
      showToast("Endpoint TikTok Analyzer direset ke default.");
    });
  }

  if (testApiResolveBtn) {
    testApiResolveBtn.addEventListener("click", function () {
      testApiEndpoint(apiResolveInput ? apiResolveInput.value : "/api/tiktok-resolve", statusApiResolve, testApiResolveBtn);
    });
  }

  if (testApiFpsBtn) {
    testApiFpsBtn.addEventListener("click", function () {
      testApiEndpoint(apiFpsInput ? apiFpsInput.value : "/api/tiktok-fps", statusApiFps, testApiFpsBtn);
    });
  }

  /* Kelola folder */

  function folderById(id) {
    for (var i = 0; i < folders.length; i++) {
      if (folders[i].id === id) return folders[i];
    }
    return null;
  }

  function totalItemCount() {
    var total = projects.length;
    folders.forEach(function (f) {
      if (f.kind !== "projects") total += (f.tools || []).length;
    });
    return total;
  }

  function syncFolderSwatches(colorVal) {
    var val = colorVal || "violet";
    if (folderColorInput) folderColorInput.value = val;
    if (!folderSwatchesEl) return;
    var btns = folderSwatchesEl.querySelectorAll("[data-folder-swatch]");
    for (var i = 0; i < btns.length; i++) {
      btns[i].setAttribute("aria-pressed", btns[i].getAttribute("data-folder-swatch") === val ? "true" : "false");
    }
  }

  var SVG_CATS = [
    { id: "all", label: "Semua" },
    { id: "aplikasi", label: "Aplikasi" },
    { id: "video", label: "Video & Foto" },
    { id: "ai", label: "AI" },
    { id: "game", label: "Game" },
    { id: "sosial", label: "Sosial Media" },
    { id: "folder", label: "Folder" }
  ];

  /* Modal Picker Ikon SVG bersama (Galeri, Paste SVG + Auto-Fix, Upload) */
  var svgPickerDialog = document.getElementById("svg-picker-dialog");
  var svgPickerCloseBtn = document.getElementById("svg-picker-close");
  var svgPickerCancelBtn = document.getElementById("svg-picker-cancel");
  var svgPickerApplyBtn = document.getElementById("svg-picker-apply");
  var svgModeTabBtns = Array.prototype.slice.call(document.querySelectorAll("[data-svg-mode]"));
  var svgModePanes = {
    gallery: document.getElementById("svg-pane-gallery"),
    paste: document.getElementById("svg-pane-paste"),
    upload: document.getElementById("svg-pane-upload")
  };
  var svgGallerySearch = document.getElementById("svg-gallery-search");
  var svgGalleryCats = document.getElementById("svg-gallery-cats");
  var svgGalleryGrid = document.getElementById("svg-gallery-grid");
  var svgColorModeBtns = Array.prototype.slice.call(document.querySelectorAll("[data-svg-color-mode]"));
  var svgUploadColorBtns = Array.prototype.slice.call(document.querySelectorAll("[data-svg-upload-color]"));
  var svgPasteTextarea = document.getElementById("svg-paste-textarea");
  var svgPasteMsg = document.getElementById("svg-paste-msg");
  var svgPreviewSurface = document.getElementById("svg-preview-surface");
  var svgPreviewBadge = document.getElementById("svg-preview-badge");
  var svgFixMeta = document.getElementById("svg-fix-meta");
  var svgUploadInput = document.getElementById("svg-upload-input");
  var svgUploadStatus = document.getElementById("svg-upload-status");
  var svgUploadPreviewRow = document.getElementById("svg-upload-preview-row");
  var svgUploadPreviewSurface = document.getElementById("svg-upload-preview-surface");
  var svgUploadPreviewBadge = document.getElementById("svg-upload-preview-badge");
  var svgUploadMsg = document.getElementById("svg-upload-msg");
  var svgDraftIconEl = document.getElementById("svg-picker-draft-icon");
  var svgDraftLabelEl = document.getElementById("svg-picker-draft-label");

  bindAdminDropzone(svgUploadInput, svgUploadStatus);

  function describeSvgValue(val, fallbackKey) {
    var v = val || fallbackKey || "tool";
    if (S.isCustomSvgString(v)) {
      var isOriginal = /data-color-mode\s*=\s*["']original["']/i.test(v);
      return {
        title: "SVG Kustom",
        sub: isOriginal ? "Warna asli dipertahankan" : "Ikut warna tema (monokrom)"
      };
    }
    var gal = S.SVG_GALLERY || [];
    for (var i = 0; i < gal.length; i++) {
      if (gal[i].id === v) {
        return { title: gal[i].label, sub: "Ikon galeri · ikut warna tema" };
      }
    }
    return { title: v, sub: "Ikon bawaan · ikut warna tema" };
  }

  var svgModalState = {
    mode: "gallery",
    cat: "all",
    search: "",
    pasteColorMode: "mono",
    uploadColorMode: "mono",
    lastUploadedRaw: "",
    lastUploadedName: "",
    draftValue: "tool",
    fallbackKey: "tool",
    onSelect: null,
    returnFocusEl: null
  };

  function runSvgAutoFix(raw, colorMode) {
    if (typeof S.fixCustomSvg === "function") {
      return S.fixCustomSvg(raw, { colorMode: colorMode });
    }
    var clean = S.sanitizeCustomSvg(raw, { colorMode: colorMode });
    return { svg: clean, viewBox: "0 0 24 24", isOutline: /fill="none"/.test(clean), colorMode: colorMode, fixes: [] };
  }

  function updateSvgDraftSummary() {
    var val = svgModalState.draftValue || svgModalState.fallbackKey || "tool";
    var info = describeSvgValue(val, svgModalState.fallbackKey);
    if (svgDraftIconEl) svgDraftIconEl.innerHTML = S.iconFor(val);
    if (svgDraftLabelEl) svgDraftLabelEl.textContent = info.title + " (" + info.sub + ")";
    if (svgGalleryGrid) {
      svgGalleryGrid.querySelectorAll(".svg-icon-tile").forEach(function (tile) {
        tile.setAttribute("aria-pressed", tile.getAttribute("data-icon-id") === val ? "true" : "false");
      });
    }
  }

  function switchSvgModalTab(mode) {
    svgModalState.mode = svgModePanes[mode] ? mode : "gallery";
    svgModeTabBtns.forEach(function (btn) {
      var active = btn.getAttribute("data-svg-mode") === svgModalState.mode;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", active ? "true" : "false");
    });
    Object.keys(svgModePanes).forEach(function (k) {
      if (svgModePanes[k]) svgModePanes[k].hidden = k !== svgModalState.mode;
    });
  }

  function setPasteColorMode(mode) {
    svgModalState.pasteColorMode = mode === "original" ? "original" : "mono";
    svgColorModeBtns.forEach(function (btn) {
      var active = btn.getAttribute("data-svg-color-mode") === svgModalState.pasteColorMode;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", active ? "true" : "false");
    });
    if (svgPasteTextarea && svgPasteTextarea.value.trim()) {
      processPasteSvgLive();
    }
  }

  function setUploadColorMode(mode) {
    svgModalState.uploadColorMode = mode === "original" ? "original" : "mono";
    svgUploadColorBtns.forEach(function (btn) {
      var active = btn.getAttribute("data-svg-upload-color") === svgModalState.uploadColorMode;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", active ? "true" : "false");
    });
    if (svgModalState.lastUploadedRaw) {
      processUploadedSvg(svgModalState.lastUploadedRaw, svgModalState.lastUploadedName);
    }
  }

  function renderSvgPreviewBoxes(surfaceEl, badgeEl, svgMarkup) {
    var html = svgMarkup || "";
    if (surfaceEl) surfaceEl.innerHTML = html;
    if (badgeEl) badgeEl.innerHTML = html;
  }

  function processPasteSvgLive() {
    if (!svgPasteTextarea) return;
    var raw = svgPasteTextarea.value.trim();
    if (!raw) {
      renderSvgPreviewBoxes(svgPreviewSurface, svgPreviewBadge, "");
      if (svgPasteMsg) {
        svgPasteMsg.textContent = "Tempel kode <svg> dari Heroicons, Tabler, Figma, atau logo brand. Auto-fix berjalan otomatis.";
        svgPasteMsg.classList.remove("is-error");
      }
      if (svgFixMeta) svgFixMeta.textContent = "Belum ada kode SVG ditempel.";
      return;
    }

    var res = runSvgAutoFix(raw, svgModalState.pasteColorMode);
    if (!res || !res.svg) {
      renderSvgPreviewBoxes(svgPreviewSurface, svgPreviewBadge, "");
      if (svgPasteMsg) {
        svgPasteMsg.textContent = "Kode SVG tidak valid. Pastikan diawali <svg ...> dan berisi elemen vektor (path/circle/rect/dll).";
        svgPasteMsg.classList.add("is-error");
      }
      if (svgFixMeta) svgFixMeta.textContent = "Menunggu tag <svg> yang valid...";
      return;
    }

    svgModalState.draftValue = res.svg;
    renderSvgPreviewBoxes(svgPreviewSurface, svgPreviewBadge, res.svg);
    if (svgPasteMsg) {
      svgPasteMsg.textContent = "Auto-fix aktif. Ikon siap dipakai dan aman dari blok hitam solid.";
      svgPasteMsg.classList.remove("is-error");
    }
    if (svgFixMeta) {
      var modeTxt = res.isOutline ? 'Outline (fill="none")' : "Solid / Fill";
      var colorTxt = res.colorMode === "original" ? "Warna asli" : "Monokrom (currentColor)";
      var extra = res.fixes && res.fixes.length ? (" · " + res.fixes.join(", ")) : "";
      svgFixMeta.textContent = "viewBox " + res.viewBox + " · " + modeTxt + " · " + colorTxt + extra;
    }
    updateSvgDraftSummary();
  }

  function processUploadedSvg(rawText, fileName) {
    var res = runSvgAutoFix(rawText, svgModalState.uploadColorMode);
    if (!res || !res.svg) {
      if (svgUploadPreviewRow) svgUploadPreviewRow.hidden = false;
      renderSvgPreviewBoxes(svgUploadPreviewSurface, svgUploadPreviewBadge, "");
      if (svgUploadMsg) {
        svgUploadMsg.textContent = "Berkas SVG tidak valid atau tidak berisi elemen vektor yang didukung.";
        svgUploadMsg.classList.add("is-error");
      }
      return;
    }
    svgModalState.draftValue = res.svg;
    if (svgUploadPreviewRow) svgUploadPreviewRow.hidden = false;
    renderSvgPreviewBoxes(svgUploadPreviewSurface, svgUploadPreviewBadge, res.svg);
    if (svgUploadMsg) {
      svgUploadMsg.classList.remove("is-error");
      var modeLabel = res.isOutline ? 'outline (fill="none")' : "solid";
      svgUploadMsg.textContent = '"' + (fileName || "ikon.svg") + '" siap dipakai · viewBox ' + res.viewBox + " · " + modeLabel + ".";
    }
    if (svgUploadStatus) setDropStatus(svgUploadStatus, "Terpilih: " + (fileName || "ikon.svg"), true);
    updateSvgDraftSummary();
  }

  function renderSvgModalCats() {
    if (!svgGalleryCats) return;
    svgGalleryCats.innerHTML = "";
    SVG_CATS.forEach(function (cat) {
      var cb = document.createElement("button");
      cb.type = "button";
      cb.className = "svg-cat-btn";
      cb.setAttribute("data-svg-cat", cat.id);
      cb.setAttribute("aria-pressed", cat.id === svgModalState.cat ? "true" : "false");
      cb.textContent = cat.label;
      cb.addEventListener("click", function () {
        svgModalState.cat = cat.id;
        renderSvgModalCats();
        renderSvgModalGallery();
      });
      svgGalleryCats.appendChild(cb);
    });
  }

  function renderSvgModalGallery() {
    if (!svgGalleryGrid) return;
    var gal = S.SVG_GALLERY || [];
    var q = svgModalState.search.trim().toLowerCase();
    svgGalleryGrid.innerHTML = "";
    var curVal = svgModalState.draftValue || svgModalState.fallbackKey;
    var shown = 0;

    gal.forEach(function (item) {
      if (svgModalState.cat !== "all" && item.category !== svgModalState.cat) return;
      if (q) {
        var hay = (item.label + " " + item.id + " " + (item.keywords || "") + " " + item.category).toLowerCase();
        if (hay.indexOf(q) === -1) return;
      }
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "svg-icon-tile";
      btn.setAttribute("data-icon-id", item.id);
      btn.setAttribute("aria-pressed", curVal === item.id ? "true" : "false");
      btn.innerHTML = S.iconFor(item.id) + "<span>" + S.esc(item.label) + "</span>";
      btn.addEventListener("click", function () {
        svgModalState.draftValue = item.id;
        updateSvgDraftSummary();
      });
      btn.addEventListener("dblclick", function () {
        svgModalState.draftValue = item.id;
        commitSvgModalSelection();
      });
      svgGalleryGrid.appendChild(btn);
      shown++;
    });

    if (!shown) {
      var empty = document.createElement("p");
      empty.className = "svg-picker-msg";
      empty.style.gridColumn = "1 / -1";
      empty.textContent = "Tidak ada ikon yang cocok dengan pencarian.";
      svgGalleryGrid.appendChild(empty);
    }
  }

  function closeSvgModal() {
    if (svgPickerDialog && svgPickerDialog.open) {
      svgPickerDialog.close();
    }
    if (svgModalState.returnFocusEl && typeof svgModalState.returnFocusEl.focus === "function") {
      svgModalState.returnFocusEl.focus();
    }
  }

  function commitSvgModalSelection() {
    var chosen = svgModalState.draftValue || svgModalState.fallbackKey || "tool";
    if (typeof svgModalState.onSelect === "function") {
      svgModalState.onSelect(chosen);
    }
    closeSvgModal();
  }

  function openSvgModal(opts) {
    if (!svgPickerDialog) return;
    var val = (opts && opts.value) || (opts && opts.defaultIcon) || "tool";
    svgModalState.fallbackKey = (opts && opts.defaultIcon) || "tool";
    svgModalState.draftValue = val;
    svgModalState.onSelect = opts && opts.onSelect;
    svgModalState.returnFocusEl = (opts && opts.returnFocusEl) || document.activeElement;
    svgModalState.cat = "all";
    svgModalState.search = "";
    svgModalState.lastUploadedRaw = "";
    svgModalState.lastUploadedName = "";

    if (svgGallerySearch) svgGallerySearch.value = "";
    if (svgUploadPreviewRow) svgUploadPreviewRow.hidden = true;
    if (svgUploadStatus) setDropStatus(svgUploadStatus, "Belum ada file .svg dipilih", false);
    renderSvgModalCats();
    renderSvgModalGallery();

    if (S.isCustomSvgString(val)) {
      var isOrig = /data-color-mode\s*=\s*["']original["']/i.test(val);
      svgModalState.pasteColorMode = isOrig ? "original" : "mono";
      if (svgPasteTextarea) svgPasteTextarea.value = val;
      setPasteColorMode(svgModalState.pasteColorMode);
      switchSvgModalTab("paste");
    } else {
      if (svgPasteTextarea) svgPasteTextarea.value = "";
      setPasteColorMode("mono");
      renderSvgPreviewBoxes(svgPreviewSurface, svgPreviewBadge, "");
      if (svgFixMeta) svgFixMeta.textContent = "Belum ada kode SVG ditempel.";
      switchSvgModalTab("gallery");
    }

    updateSvgDraftSummary();
    if (!svgPickerDialog.open) {
      svgPickerDialog.showModal();
    }
  }

  svgModeTabBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      switchSvgModalTab(btn.getAttribute("data-svg-mode"));
    });
  });

  svgColorModeBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      setPasteColorMode(btn.getAttribute("data-svg-color-mode"));
    });
  });

  svgUploadColorBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      setUploadColorMode(btn.getAttribute("data-svg-upload-color"));
    });
  });

  if (svgGallerySearch) {
    svgGallerySearch.addEventListener("input", function () {
      svgModalState.search = svgGallerySearch.value || "";
      renderSvgModalGallery();
    });
  }

  if (svgPasteTextarea) {
    svgPasteTextarea.addEventListener("input", processPasteSvgLive);
    svgPasteTextarea.addEventListener("paste", function () {
      window.setTimeout(processPasteSvgLive, 0);
    });
  }

  if (svgUploadInput) {
    svgUploadInput.addEventListener("change", function () {
      var file = svgUploadInput.files && svgUploadInput.files[0];
      if (!file) return;
      if (file.size > 250 * 1024) {
        if (svgUploadPreviewRow) svgUploadPreviewRow.hidden = false;
        if (svgUploadMsg) {
          svgUploadMsg.textContent = "Ukuran file SVG terlalu besar (maksimal 250 KB).";
          svgUploadMsg.classList.add("is-error");
        }
        svgUploadInput.value = "";
        return;
      }
      var reader = new FileReader();
      reader.onload = function () {
        svgModalState.lastUploadedRaw = String(reader.result || "");
        svgModalState.lastUploadedName = file.name || "ikon.svg";
        processUploadedSvg(svgModalState.lastUploadedRaw, svgModalState.lastUploadedName);
      };
      reader.onerror = function () {
        if (svgUploadPreviewRow) svgUploadPreviewRow.hidden = false;
        if (svgUploadMsg) {
          svgUploadMsg.textContent = "Gagal membaca berkas SVG.";
          svgUploadMsg.classList.add("is-error");
        }
      };
      reader.readAsText(file);
      svgUploadInput.value = "";
    });
  }

  if (svgPickerCloseBtn) svgPickerCloseBtn.addEventListener("click", closeSvgModal);
  if (svgPickerCancelBtn) svgPickerCancelBtn.addEventListener("click", closeSvgModal);
  if (svgPickerApplyBtn) svgPickerApplyBtn.addEventListener("click", commitSvgModalSelection);
  if (svgPickerDialog) {
    svgPickerDialog.addEventListener("cancel", function (ev) {
      ev.preventDefault();
      closeSvgModal();
    });
    svgPickerDialog.addEventListener("click", function (ev) {
      if (ev.target === svgPickerDialog) closeSvgModal();
    });
  }

  function createSvgIconPicker(mountEl, hiddenInput, defaultIcon) {
    if (!mountEl || !hiddenInput) {
      return { syncFromValue: function () {} };
    }
    var fallbackKey = defaultIcon || "tool";
    mountEl.innerHTML = "";

    var row = document.createElement("div");
    row.className = "svg-trigger-row";

    var left = document.createElement("div");
    left.className = "svg-trigger-left";

    var prevBox = document.createElement("span");
    prevBox.className = "svg-trigger-preview";
    prevBox.setAttribute("aria-hidden", "true");

    var meta = document.createElement("div");
    meta.className = "svg-trigger-meta";
    var titleEl = document.createElement("strong");
    var subEl = document.createElement("span");
    meta.appendChild(titleEl);
    meta.appendChild(subEl);

    left.appendChild(prevBox);
    left.appendChild(meta);

    var openBtn = document.createElement("button");
    openBtn.type = "button";
    openBtn.className = "btn btn-secondary btn-small";
    openBtn.textContent = "Ganti / Paste Ikon";
    openBtn.setAttribute("aria-haspopup", "dialog");

    row.appendChild(left);
    row.appendChild(openBtn);
    mountEl.appendChild(row);

    function updateTriggerPreview() {
      var val = hiddenInput.value || fallbackKey;
      var info = describeSvgValue(val, fallbackKey);
      prevBox.innerHTML = S.iconFor(val);
      titleEl.textContent = info.title;
      subEl.textContent = info.sub;
    }

    openBtn.addEventListener("click", function () {
      openSvgModal({
        value: hiddenInput.value || fallbackKey,
        defaultIcon: fallbackKey,
        returnFocusEl: openBtn,
        onSelect: function (nextVal) {
          hiddenInput.value = nextVal;
          updateTriggerPreview();
        }
      });
    });

    updateTriggerPreview();

    return {
      syncFromValue: function () {
        if (!hiddenInput.value) hiddenInput.value = fallbackKey;
        updateTriggerPreview();
      }
    };
  }

  var folderIconPicker = createSvgIconPicker(folderIconPickerMount, folderIconInput, "folder");

  function syncFolderIconPreview() {
    if (folderIconPicker) folderIconPicker.syncFromValue();
  }

  function setFolderDrawerOpen(open) {
    if (!addFolderDrawer) return;
    addFolderDrawer.hidden = !open;
    if (toggleAddFolderBtn) toggleAddFolderBtn.setAttribute("aria-expanded", open ? "true" : "false");
    if (open) {
      syncFolderSwatches(folderColorInput ? folderColorInput.value : "violet");
      syncFolderIconPreview();
      if (folderNameInput) folderNameInput.focus();
    }
  }

  if (toggleAddFolderBtn) {
    toggleAddFolderBtn.addEventListener("click", function () {
      setFolderDrawerOpen(addFolderDrawer ? addFolderDrawer.hidden : true);
    });
  }
  if (closeAddFolderBtn) closeAddFolderBtn.addEventListener("click", function () { setFolderDrawerOpen(false); });
  if (cancelAddFolderBtn) cancelAddFolderBtn.addEventListener("click", function () { setFolderDrawerOpen(false); });

  if (folderSwatchesEl) {
    folderSwatchesEl.addEventListener("click", function (ev) {
      var btn = ev.target && ev.target.closest ? ev.target.closest("[data-folder-swatch]") : null;
      if (!btn) return;
      syncFolderSwatches(btn.getAttribute("data-folder-swatch"));
    });
  }
  syncFolderIconPreview();

  if (sortFoldersAlphaBtn) {
    sortFoldersAlphaBtn.addEventListener("click", function () {
      folders = S.sortFoldersAuto(folders, "alpha", projects.length);
      markDirty();
      renderAll();
      showToast("Folder diurutkan otomatis berdasarkan abjad (A-Z).");
    });
  }
  if (sortFoldersCountBtn) {
    sortFoldersCountBtn.addEventListener("click", function () {
      folders = S.sortFoldersAuto(folders, "count", projects.length);
      markDirty();
      renderAll();
      showToast("Folder diurutkan otomatis berdasarkan isi terbanyak.");
    });
  }

  function renderFoldersList() {
    if (!foldersListEl) return;
    foldersListEl.innerHTML = "";
    if (folderTotalBadge) folderTotalBadge.textContent = folders.length + " folder";

    folders.forEach(function (f, idx) {
      var count = f.kind === "projects" ? projects.length : (f.tools || []).length;
      var row = document.createElement("div");
      row.className = "admin-item";
      row.setAttribute("draggable", editingFolderId === f.id ? "false" : "true");
      row.dataset.folderIdx = String(idx);

      row.addEventListener("dragstart", function (ev) {
        if (editingFolderId === f.id) {
          ev.preventDefault();
          return;
        }
        draggedFolderIndex = idx;
        row.classList.add("is-dragging");
        if (ev.dataTransfer) {
          ev.dataTransfer.effectAllowed = "move";
          try { ev.dataTransfer.setData("text/plain", String(idx)); } catch (e) {}
        }
      });
      row.addEventListener("dragend", function () {
        draggedFolderIndex = -1;
        row.classList.remove("is-dragging");
        var marked = foldersListEl.querySelectorAll(".is-drag-target");
        for (var m = 0; m < marked.length; m++) marked[m].classList.remove("is-drag-target");
      });
      row.addEventListener("dragover", function (ev) {
        if (draggedFolderIndex < 0 || draggedFolderIndex === idx) return;
        ev.preventDefault();
        row.classList.add("is-drag-target");
      });
      row.addEventListener("dragleave", function () {
        row.classList.remove("is-drag-target");
      });
      row.addEventListener("drop", function (ev) {
        ev.preventDefault();
        row.classList.remove("is-drag-target");
        if (draggedFolderIndex < 0 || draggedFolderIndex === idx) return;
        var next = folders.slice();
        var moved = next.splice(draggedFolderIndex, 1)[0];
        next.splice(idx, 0, moved);
        folders = next;
        draggedFolderIndex = -1;
        markDirty();
        renderAll();
        showToast('Urutan folder "' + moved.name + '" diperbarui.');
      });

      var grip = document.createElement("span");
      grip.className = "admin-drag-grip";
      grip.title = "Seret untuk mengubah urutan folder";
      grip.setAttribute("aria-hidden", "true");
      grip.innerHTML = '<svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor"><circle cx="5.5" cy="4" r="1.2"/><circle cx="10.5" cy="4" r="1.2"/><circle cx="5.5" cy="8" r="1.2"/><circle cx="10.5" cy="8" r="1.2"/><circle cx="5.5" cy="12" r="1.2"/><circle cx="10.5" cy="12" r="1.2"/></svg>';
      row.appendChild(grip);

      var iconSpan = document.createElement("span");
      iconSpan.className = "admin-item-icon";
      iconSpan.setAttribute("data-color", f.color);
      iconSpan.setAttribute("aria-hidden", "true");
      iconSpan.innerHTML = S.iconFor(f.icon || "folder");
      row.appendChild(iconSpan);

      var grow = document.createElement("div");
      grow.className = "grow";
      grow.innerHTML =
        "<b>" + S.esc(f.name) + ' <span class="admin-inline-meta">' + count + " item</span></b>" +
        "<span>" + S.esc(f.desc || "Tanpa deskripsi") + "</span>";
      row.appendChild(grow);

      var actions = document.createElement("div");
      actions.className = "admin-item-actions";

      actions.appendChild(createOrderGroup(idx, folders.length, "folder " + f.name, function (delta) {
        folders = S.moveItem(folders, idx, delta);
        markDirty();
        renderAll();
        showToast('Urutan folder "' + f.name + '" dipindahkan.');
      }));

      var editBtn = document.createElement("button");
      editBtn.type = "button";
      editBtn.className = "btn btn-ghost btn-small";
      editBtn.textContent = editingFolderId === f.id ? "Tutup Edit" : "Edit";
      editBtn.addEventListener("click", function () {
        editingFolderId = editingFolderId === f.id ? "" : f.id;
        confirmDeleteKey = "";
        renderFoldersList();
      });
      actions.appendChild(editBtn);

      if (f.kind === "projects") {
        var locked = document.createElement("span");
        locked.className = "admin-status-badge";
        locked.textContent = "Utama";
        actions.appendChild(locked);
      } else {
        actions.appendChild(createDeleteControl("folder:" + f.id, "folder " + f.name, function () {
          (f.tools || []).forEach(function (tool) {
            if (tool.url && localHtmlMap[tool.url]) delete localHtmlMap[tool.url];
          });
          folders = folders.filter(function (item) { return item.id !== f.id; });
          if (editingFolderId === f.id) editingFolderId = "";
          pruneFrequentOrder();
          markDirty();
          renderAll();
          showToast('Folder "' + f.name + '" dihapus.');
        }));
      }
      row.appendChild(actions);

      if (editingFolderId === f.id) {
        var editForm = document.createElement("form");
        editForm.className = "admin-folder-edit";
        editForm.innerHTML =
          '<div class="field"><label>Nama Folder</label><input type="text" name="name" value="' + S.esc(f.name) + '" required></div>' +
          '<div class="field"><label>Deskripsi</label><input type="text" name="desc" value="' + S.esc(f.desc || "") + '"></div>' +
          '<div class="field"><label>Warna Tonal</label><select name="color">' +
          '<option value="green"' + (f.color === "green" ? " selected" : "") + '>Periwinkle / Hijau</option>' +
          '<option value="pink"' + (f.color === "pink" ? " selected" : "") + '>Rose / Pink</option>' +
          '<option value="violet"' + (f.color === "violet" ? " selected" : "") + '>Lavender / Ungu</option>' +
          '<option value="amber"' + (f.color === "amber" ? " selected" : "") + '>Dusty Plum / Amber</option>' +
          "</select></div>" +
          '<div class="field full"><span class="field-label">Logo / Ikon SVG Folder</span><input type="hidden" name="icon"><div data-edit-folder-svg-picker="1"></div></div>' +
          '<div class="full btn-row"><button type="submit" class="btn btn-small">Simpan Edit Folder</button><button type="button" class="btn btn-secondary btn-small" data-cancel-edit="1">Batal</button></div>';
        var editIconHidden = editForm.querySelector('input[name="icon"]');
        editIconHidden.value = f.icon || "folder";
        createSvgIconPicker(editForm.querySelector("[data-edit-folder-svg-picker]"), editIconHidden, "folder");
        editForm.querySelector("[data-cancel-edit]").addEventListener("click", function () {
          editingFolderId = "";
          renderFoldersList();
        });
        editForm.addEventListener("submit", function (ev) {
          ev.preventDefault();
          var fd = new FormData(editForm);
          var nextName = String(fd.get("name") || "").trim();
          if (!nextName) return;
          f.name = nextName;
          f.desc = String(fd.get("desc") || "").trim();
          f.color = String(fd.get("color") || f.color);
          f.icon = String(fd.get("icon") || f.icon);
          editingFolderId = "";
          markDirty();
          renderAll();
          showToast('Folder "' + f.name + '" diperbarui.');
        });
        row.appendChild(editForm);
      }

      foldersListEl.appendChild(row);
    });
  }

  if (folderForm) {
    folderForm.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var name = folderNameInput.value.trim();
      if (!name) {
        folderNameInput.focus();
        return;
      }
      var baseId = S.slugify(name);
      var id = baseId;
      var suffix = 2;
      while (folderById(id)) {
        id = baseId + "-" + suffix;
        suffix++;
      }
      folders.push({
        id: id,
        name: name,
        desc: folderDescInput.value.trim() || "Folder buatan admin.",
        icon: folderIconInput.value || "folder",
        color: folderColorInput.value || "violet",
        kind: "tools",
        tools: []
      });
      folderForm.reset();
      syncFolderSwatches("violet");
      syncFolderIconPreview();
      setFolderDrawerOpen(false);
      markDirty();
      renderAll();
      if (itemFolderSelect) itemFolderSelect.value = id;
      syncItemFormMode();
      showToast('Folder "' + name + '" ditambahkan.');
    });
  }

  /* Kelola aplikasi & proyek */

  function syncItemFormMode() {
    if (!itemFolderSelect) return;
    var f = folderById(itemFolderSelect.value);
    var isProjects = !!(f && f.kind === "projects");
    if (itemStatusWrap) itemStatusWrap.hidden = !isProjects;
  }

  var itemIconPicker = createSvgIconPicker(itemIconPickerMount, itemIconInput, "tool");

  function syncItemIconPreview() {
    if (itemIconPicker) itemIconPicker.syncFromValue();
  }

  function syncComingSoonHint() {
    if (!itemComingSoonHint || !itemComingSoonInput) return;
    if (itemComingSoonInput.checked) {
      itemComingSoonHint.textContent = "Aktif: muncul lencana Segera hadir dan kartu belum bisa dibuka pengunjung.";
    } else {
      itemComingSoonHint.textContent = "Nonaktif: aplikasi langsung aktif dan bisa dibuka pengunjung.";
    }
  }

  function syncAllowNewTabHint() {
    if (!itemAllowNewTabHint || !itemAllowNewTabInput) return;
    if (itemAllowNewTabInput.checked) {
      itemAllowNewTabHint.textContent = 'Aktif: tombol "Buka di tab baru" tampil di header jendela hub.';
    } else {
      itemAllowNewTabHint.textContent = 'Nonaktif: tombol "Buka di tab baru" disembunyikan dan alat terkunci di dalam AWAN Hub.';
    }
  }

  function setOpenMode(mode) {
    currentOpenMode = mode === "local" ? "local" : "external";
    if (modeBtnExternal) modeBtnExternal.setAttribute("aria-pressed", currentOpenMode === "external" ? "true" : "false");
    if (modeBtnLocal) modeBtnLocal.setAttribute("aria-pressed", currentOpenMode === "local" ? "true" : "false");
    if (modePanelExternal) modePanelExternal.hidden = currentOpenMode !== "external";
    if (modePanelLocal) modePanelLocal.hidden = currentOpenMode !== "local";
  }

  function resetItemForm() {
    editingItem = null;
    pendingHtmlUpload = null;
    if (itemForm) itemForm.reset();
    if (itemIconInput) itemIconInput.value = "tool";
    if (itemFormHeading) itemFormHeading.textContent = "Tambah Aplikasi / Proyek Baru";
    if (itemSubmitBtn) itemSubmitBtn.textContent = "Simpan ke Folder";
    if (itemComingSoonInput) itemComingSoonInput.checked = false;
    if (itemAllowNewTabInput) itemAllowNewTabInput.checked = true;
    if (itemLocalPathInput) itemLocalPathInput.value = "";
    setDropStatus(itemHtmlStatus, "Belum ada file .html dipilih", false);
    setOpenMode("external");
    syncComingSoonHint();
    syncAllowNewTabHint();
    syncItemIconPreview();
    syncItemFormMode();
  }

  function setItemDrawerOpen(open, triggerEl) {
    if (!addItemDrawer) return;
    if (itemDrawerCloseTimer) {
      window.clearTimeout(itemDrawerCloseTimer);
      itemDrawerCloseTimer = null;
    }

    if (open) {
      lastItemDrawerTrigger = triggerEl || document.activeElement;
      itemDrawerOpen = true;
      addItemDrawer.hidden = false;
      if (itemDrawerBackdrop) {
        itemDrawerBackdrop.hidden = false;
        itemDrawerBackdrop.setAttribute("aria-hidden", "false");
      }
      if (toggleAddItemBtn) toggleAddItemBtn.setAttribute("aria-expanded", "true");
      syncOverlayScrollLock();
      syncItemIconPreview();
      syncComingSoonHint();
      syncAllowNewTabHint();
      syncItemFormMode();
      window.requestAnimationFrame(function () {
        addItemDrawer.classList.add("is-open");
        if (itemDrawerBackdrop) itemDrawerBackdrop.classList.add("is-open");
      });
      if (itemNameInput) itemNameInput.focus();
      return;
    }

    itemDrawerOpen = false;
    addItemDrawer.classList.remove("is-open");
    if (itemDrawerBackdrop) {
      itemDrawerBackdrop.classList.remove("is-open");
      itemDrawerBackdrop.setAttribute("aria-hidden", "true");
    }
    if (toggleAddItemBtn) toggleAddItemBtn.setAttribute("aria-expanded", "false");
    syncOverlayScrollLock();

    var finishClose = function () {
      if (itemDrawerOpen) return;
      addItemDrawer.hidden = true;
      if (itemDrawerBackdrop) itemDrawerBackdrop.hidden = true;
      resetItemForm();
    };
    if (prefersReducedMotion()) {
      finishClose();
    } else {
      itemDrawerCloseTimer = window.setTimeout(finishClose, 240);
    }

    if (lastItemDrawerTrigger && typeof lastItemDrawerTrigger.focus === "function") {
      lastItemDrawerTrigger.focus();
      lastItemDrawerTrigger = null;
    }
  }

  function openEditItemForm(kind, folderId, item, triggerEl) {
    editingItem = { kind: kind, folderId: folderId, id: item.id };
    pendingHtmlUpload = null;
    if (itemFormHeading) itemFormHeading.textContent = "Edit Aplikasi / Proyek";
    if (itemSubmitBtn) itemSubmitBtn.textContent = "Simpan Perubahan";

    if (itemFolderSelect && folderById(folderId)) itemFolderSelect.value = folderId;
    if (itemNameInput) itemNameInput.value = item.name || "";
    if (itemDescInput) itemDescInput.value = kind === "projects" ? (item.short || item.long || "") : (item.desc || "");
    var resolvedIcon = item.icon || (item.id === "awan-method-studio" ? "method" : (item.id === "fog-mirror" ? "fogMirror" : (item.id === "flowink" ? "flowink" : (item.id === "photo-booth" ? "photoBooth" : (item.id === "universal-downloader" ? "cloudDownload" : "tool")))));
    if (itemIconInput) {
      itemIconInput.value = resolvedIcon;
      if (!itemIconInput.value) itemIconInput.value = "tool";
    }
    if (itemStatusSelect && kind === "projects") itemStatusSelect.value = item.status || "Aktif";
    if (itemComingSoonInput) itemComingSoonInput.checked = isItemComingSoon(item);
    if (itemAllowNewTabInput) itemAllowNewTabInput.checked = item.allowNewTab !== false;

    var url = String(item.url || "").trim();
    var isLocal = item.type === "local" || item.type === "method" || (url && url.indexOf("http://") !== 0 && url.indexOf("https://") !== 0);
    setOpenMode(isLocal ? "local" : "external");
    if (isLocal) {
      if (itemLocalPathInput) itemLocalPathInput.value = url;
      if (itemUrlInput) itemUrlInput.value = "";
      if (localHtmlMap[url]) {
        setDropStatus(itemHtmlStatus, "HTML tersimpan (" + S.fmtBytes(localHtmlMap[url].length) + ") - unggah baru untuk mengganti", true);
      } else if (url) {
        setDropStatus(itemHtmlStatus, "Menggunakan berkas bawaan: " + url, true);
      } else {
        setDropStatus(itemHtmlStatus, "Belum ada file .html dipilih", false);
      }
    } else {
      if (itemUrlInput) itemUrlInput.value = url;
      if (itemLocalPathInput) itemLocalPathInput.value = "";
      setDropStatus(itemHtmlStatus, "Belum ada file .html dipilih", false);
    }
    if (itemRepoInput) itemRepoInput.value = item.repo || "";

    setItemDrawerOpen(true, triggerEl);
  }

  if (toggleAddItemBtn) {
    toggleAddItemBtn.addEventListener("click", function () {
      if (itemDrawerOpen && !editingItem) {
        setItemDrawerOpen(false);
      } else {
        resetItemForm();
        setItemDrawerOpen(true, toggleAddItemBtn);
      }
    });
  }
  if (itemDrawerBackdrop) {
    itemDrawerBackdrop.addEventListener("click", function () { setItemDrawerOpen(false); });
  }
  document.addEventListener("keydown", function (ev) {
    if (ev.key !== "Escape") return;
    if (svgPickerDialog && svgPickerDialog.open) return;
    if (cropDialog && cropDialog.open) return;
    if (itemDrawerOpen) {
      ev.preventDefault();
      setItemDrawerOpen(false);
      return;
    }
    if (mobileSidebarOpen) {
      ev.preventDefault();
      closeMobileSidebar(true);
    }
  });
  if (closeAddItemBtn) closeAddItemBtn.addEventListener("click", function () { setItemDrawerOpen(false); });
  if (cancelAddItemBtn) cancelAddItemBtn.addEventListener("click", function () { setItemDrawerOpen(false); });
  if (modeBtnExternal) modeBtnExternal.addEventListener("click", function () { setOpenMode("external"); });
  if (modeBtnLocal) modeBtnLocal.addEventListener("click", function () { setOpenMode("local"); });
  if (itemIconInput) itemIconInput.addEventListener("change", syncItemIconPreview);
  if (itemComingSoonInput) itemComingSoonInput.addEventListener("change", syncComingSoonHint);
  if (itemAllowNewTabInput) itemAllowNewTabInput.addEventListener("change", syncAllowNewTabHint);
  if (itemFolderSelect) itemFolderSelect.addEventListener("change", syncItemFormMode);
  if (filterFolderSelect) filterFolderSelect.addEventListener("change", renderItemsList);

  if (itemHtmlInput) {
    itemHtmlInput.addEventListener("change", function () {
      var file = itemHtmlInput.files && itemHtmlInput.files[0];
      if (!file) return;
      if (!/\.html?$/i.test(file.name) && file.type && file.type.indexOf("html") === -1) {
        showToast("Pilih berkas berformat .html atau .htm.");
        itemHtmlInput.value = "";
        return;
      }
      var reader = new FileReader();
      reader.onload = function () {
        var content = typeof reader.result === "string" ? reader.result : "";
        if (!content.trim()) {
          showToast("Berkas HTML kosong.");
          return;
        }
        pendingHtmlUpload = {
          fileName: file.name,
          content: content,
          size: file.size || content.length
        };
        var baseName = file.name.replace(/\.html?$/i, "");
        if (itemNameInput && !itemNameInput.value.trim()) {
          itemNameInput.value = baseName.replace(/[-_]+/g, " ").replace(/\b\w/g, function (c) { return c.toUpperCase(); });
        }
        var suggestedPath = "tools/" + S.slugify(baseName) + ".html";
        if (itemLocalPathInput) itemLocalPathInput.value = suggestedPath;
        setDropStatus(itemHtmlStatus, "Siap disimpan: " + file.name + " (" + S.fmtBytes(pendingHtmlUpload.size) + ")", true);
        setOpenMode("local");
        showToast('File "' + file.name + '" siap disimpan ke jendela desktop.');
      };
      reader.onerror = function () {
        showToast("Gagal membaca file HTML.");
      };
      reader.readAsText(file);
      itemHtmlInput.value = "";
    });
  }

  function renderFolderSelects() {
    if (!itemFolderSelect || !filterFolderSelect) return;
    var prevTarget = itemFolderSelect.value;
    var prevFilter = filterFolderSelect.value || "__all__";
    itemFolderSelect.innerHTML = "";
    filterFolderSelect.innerHTML = "";

    var allOpt = document.createElement("option");
    allOpt.value = "__all__";
    allOpt.textContent = "Semua folder (" + totalItemCount() + ")";
    filterFolderSelect.appendChild(allOpt);

    folders.forEach(function (f) {
      var count = f.kind === "projects" ? projects.length : (f.tools || []).length;
      var opt1 = document.createElement("option");
      opt1.value = f.id;
      opt1.textContent = f.name + " (" + count + ")";
      itemFolderSelect.appendChild(opt1);

      var opt2 = document.createElement("option");
      opt2.value = f.id;
      opt2.textContent = f.name + " (" + count + ")";
      filterFolderSelect.appendChild(opt2);
    });

    if (prevTarget && folderById(prevTarget)) itemFolderSelect.value = prevTarget;
    if (prevFilter === "__all__" || folderById(prevFilter)) filterFolderSelect.value = prevFilter;
    syncItemFormMode();
  }

  function createInlineSoonSwitch(item, onToggle) {
    var wrap = document.createElement("label");
    wrap.className = "awan-switch awan-switch--inline";
    wrap.title = "Aktif/nonaktifkan status Segera hadir";
    var cb = document.createElement("input");
    cb.type = "checkbox";
    cb.setAttribute("role", "switch");
    cb.checked = isItemComingSoon(item);
    cb.setAttribute("aria-label", "Status Segera hadir untuk " + item.name);
    cb.addEventListener("change", function () { onToggle(cb.checked); });
    var track = document.createElement("span");
    track.className = "awan-switch-track";
    track.setAttribute("aria-hidden", "true");
    var lbl = document.createElement("span");
    lbl.className = "awan-switch-label";
    lbl.textContent = "Segera hadir";
    wrap.appendChild(cb);
    wrap.appendChild(track);
    wrap.appendChild(lbl);
    return wrap;
  }

  function renderItemsList() {
    if (!itemsListEl) return;
    itemsListEl.innerHTML = "";
    if (appTotalBadge) appTotalBadge.textContent = totalItemCount() + " item";
    var filterId = (filterFolderSelect && filterFolderSelect.value) || "__all__";
    var rendered = 0;

    function buildCompactAppRow(opts) {
      var row = document.createElement("div");
      row.className = "admin-app-row" + (opts.soon ? " is-soon-row" : "");

      var statusCls = opts.soon ? "admin-row-status--soon" : "admin-row-status--active";
      var statusText = opts.soon ? "Segera hadir" : "Aktif";
      var descParts = [];
      if (opts.desc) descParts.push(opts.desc);
      if (opts.url) descParts.push(opts.url);

      row.innerHTML =
        '<span class="admin-row-icon" aria-hidden="true">' + S.iconFor(opts.iconKey) + "</span>" +
        '<div class="admin-row-main">' +
        '<div class="admin-row-top">' +
        '<strong class="admin-row-title">' + S.esc(opts.name) + "</strong>" +
        '<span class="admin-row-cat">· ' + S.esc(opts.folderName) + "</span>" +
        '<span class="admin-row-status ' + statusCls + '">' + S.esc(statusText) + "</span>" +
        "</div>" +
        '<span class="admin-row-desc">' + S.esc(descParts.join(" · ") || "Tanpa deskripsi") + "</span>" +
        "</div>";

      var actions = document.createElement("div");
      actions.className = "admin-row-actions";

      actions.appendChild(createOrderGroup(opts.index, opts.total, opts.name, opts.onMove));

      if (opts.hasLocalHtml) {
        var dlHtmlBtn = document.createElement("button");
        dlHtmlBtn.type = "button";
        dlHtmlBtn.className = "btn btn-ghost btn-small";
        dlHtmlBtn.textContent = "Unduh .HTML";
        dlHtmlBtn.addEventListener("click", opts.onDownloadHtml);
        actions.appendChild(dlHtmlBtn);
      }

      var editBtn = document.createElement("button");
      editBtn.type = "button";
      editBtn.className = "btn btn-ghost btn-small";
      editBtn.textContent = "Edit";
      editBtn.addEventListener("click", function () { opts.onEdit(editBtn); });
      actions.appendChild(editBtn);

      actions.appendChild(createDeleteControl(opts.deleteKey, opts.name, opts.onDelete));

      row.appendChild(actions);
      return row;
    }

    folders.forEach(function (f) {
      if (filterId !== "__all__" && f.id !== filterId) return;

      if (f.kind === "projects") {
        projects.forEach(function (p, idx) {
          rendered++;
          var soon = isItemComingSoon(p);
          var hasLocalHtml = !!(p.url && localHtmlMap[p.url]);
          var iconKey = p.icon || (p.id === "awan-method-studio" ? "method" : (p.id === "fog-mirror" ? "fogMirror" : (p.id === "flowink" ? "flowink" : (p.category || "tool"))));
          itemsListEl.appendChild(buildCompactAppRow({
            name: p.name,
            folderName: f.name,
            desc: p.short || p.long || "",
            url: p.url || "",
            iconKey: iconKey,
            soon: soon,
            index: idx,
            total: projects.length,
            hasLocalHtml: hasLocalHtml,
            deleteKey: "project:" + p.id,
            onMove: function (delta) {
              projects = S.moveItem(projects, idx, delta);
              markDirty();
              renderItemsList();
              showToast('Urutan "' + p.name + '" dipindahkan.');
            },
            onDownloadHtml: function () {
              downloadTextFile(p.url.split("/").pop() || (p.id + ".html"), localHtmlMap[p.url], "text/html;charset=utf-8");
            },
            onEdit: function (btnEl) {
              openEditItemForm("projects", f.id, p, btnEl);
            },
            onDelete: function () {
              if (p.url && localHtmlMap[p.url]) delete localHtmlMap[p.url];
              projects = projects.filter(function (item) { return item.id !== p.id; });
              pruneFrequentOrder();
              markDirty();
              renderAll();
              showToast('Proyek "' + p.name + '" dihapus.');
            }
          }));
        });
        return;
      }

      var list = f.tools || [];
      list.forEach(function (t, idx) {
        rendered++;
        var soon = isItemComingSoon(t);
        var hasLocalHtml = !!(t.url && localHtmlMap[t.url]);
        var iconKey = t.icon === "spark" ? "method" : (t.id === "flowink" ? "flowink" : (t.icon || "tool"));
        itemsListEl.appendChild(buildCompactAppRow({
          name: t.name,
          folderName: f.name,
          desc: t.desc || "",
          url: t.url || "",
          iconKey: iconKey,
          soon: soon,
          index: idx,
          total: list.length,
          hasLocalHtml: hasLocalHtml,
          deleteKey: "tool:" + f.id + ":" + t.id,
          onMove: function (delta) {
            f.tools = S.moveItem(f.tools || [], idx, delta);
            markDirty();
            renderItemsList();
            showToast('Urutan "' + t.name + '" dipindahkan.');
          },
          onDownloadHtml: function () {
            downloadTextFile(t.url.split("/").pop() || (t.id + ".html"), localHtmlMap[t.url], "text/html;charset=utf-8");
          },
          onEdit: function (btnEl) {
            openEditItemForm("tools", f.id, t, btnEl);
          },
          onDelete: function () {
            if (t.url && localHtmlMap[t.url]) delete localHtmlMap[t.url];
            f.tools = (f.tools || []).filter(function (item) { return item.id !== t.id; });
            pruneFrequentOrder();
            markDirty();
            renderAll();
            showToast('Aplikasi "' + t.name + '" dihapus.');
          }
        }));
      });
    });

    if (!rendered) {
      var emptyWrap = document.createElement("div");
      emptyWrap.className = "empty-state";
      emptyWrap.innerHTML = "<h3>Belum ada aplikasi di filter ini</h3><p>Tambahkan aplikasi web atau alat lokal baru untuk mulai mengisi daftar.</p>";
      var emptyAddBtn = document.createElement("button");
      emptyAddBtn.type = "button";
      emptyAddBtn.className = "btn btn-primary-brutal btn-small";
      emptyAddBtn.textContent = "+ Tambah Aplikasi";
      emptyAddBtn.addEventListener("click", function () {
        resetItemForm();
        if (filterId !== "__all__" && itemFolderSelect && folderById(filterId)) {
          itemFolderSelect.value = filterId;
        }
        setItemDrawerOpen(true, emptyAddBtn);
      });
      emptyWrap.appendChild(emptyAddBtn);
      itemsListEl.appendChild(emptyWrap);
    }
  }

  if (itemForm) {
    itemForm.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var target = folderById(itemFolderSelect.value);
      var name = itemNameInput.value.trim();
      if (!target || !name) {
        if (itemNameInput) itemNameInput.focus();
        return;
      }

      var desc = itemDescInput.value.trim() || "Aplikasi tambahan di AWAN Hub.";
      var icon = itemIconInput.value || "tool";
      var comingSoon = !!(itemComingSoonInput && itemComingSoonInput.checked);
      var allowNewTab = itemAllowNewTabInput ? !!itemAllowNewTabInput.checked : true;
      var repo = S.safeUrl(itemRepoInput ? itemRepoInput.value.trim() : "");
      var url = "";
      var localFileName = "";
      var resolvedType = "external";

      if (currentOpenMode === "local") {
        resolvedType = "local";
        var rawPath = itemLocalPathInput ? itemLocalPathInput.value.trim() : "";
        if (!rawPath && pendingHtmlUpload) {
          rawPath = "tools/" + S.slugify(pendingHtmlUpload.fileName.replace(/\.html?$/i, "")) + ".html";
        }
        if (rawPath || pendingHtmlUpload) {
          url = S.safeUrl(sanitizeLocalPath(rawPath, name));
          localFileName = pendingHtmlUpload ? pendingHtmlUpload.fileName : (url.split("/").pop() || "");
          if (pendingHtmlUpload && url) {
            localHtmlMap[url] = pendingHtmlUpload.content;
          }
        } else if (!comingSoon) {
          showToast("Unggah file .html atau isi jalur file tools/... terlebih dahulu.");
          if (itemLocalPathInput) itemLocalPathInput.focus();
          return;
        }
      } else {
        resolvedType = "external";
        var rawExt = itemUrlInput ? itemUrlInput.value.trim() : "";
        if (rawExt) {
          url = S.safeUrl(rawExt);
          if (!url) {
            showToast("Masukkan URL web valid yang diawali https:// atau http://.");
            if (itemUrlInput) itemUrlInput.focus();
            return;
          }
        } else if (!comingSoon) {
          showToast("Masukkan URL web tujuan atau aktifkan sakelar Segera hadir.");
          if (itemUrlInput) itemUrlInput.focus();
          return;
        }
      }

      var wasEditing = !!editingItem;
      var itemId = wasEditing ? editingItem.id : (S.slugify(name) + "-" + String(Date.now()).slice(-4));

      /* Hapus entri lama bila pindah folder saat edit */
      var existingIndex = -1;
      if (wasEditing) {
        if (editingItem.kind === "projects") {
          existingIndex = projects.findIndex(function (x) { return x.id === editingItem.id; });
          if (existingIndex !== -1 && target.kind !== "projects") {
            projects.splice(existingIndex, 1);
            existingIndex = -1;
          }
        } else {
          var prevFolder = folderById(editingItem.folderId);
          if (prevFolder && prevFolder.tools) {
            existingIndex = prevFolder.tools.findIndex(function (x) { return x.id === editingItem.id; });
            if (existingIndex !== -1 && prevFolder.id !== target.id) {
              prevFolder.tools.splice(existingIndex, 1);
              existingIndex = -1;
            }
          }
        }
      }

      if (target.kind === "projects") {
        var links = [];
        if (url) links.push({ label: resolvedType === "local" ? "Buka Alat" : "Buka Web", url: url });
        if (repo) links.push({ label: "Lihat Repo", url: repo });
        var prevProj = existingIndex !== -1 ? projects[existingIndex] : null;
        var nextProj = {
          id: itemId,
          name: name,
          short: desc,
          long: desc,
          category: (prevProj && prevProj.category) || "Alat",
          icon: icon,
          type: (prevProj && prevProj.type === "method" && url === "tools/awan-method-studio.html") ? "method" : resolvedType,
          url: url,
          repo: repo,
          status: itemStatusSelect ? (itemStatusSelect.value || "Aktif") : "Aktif",
          comingSoon: comingSoon,
          allowNewTab: allowNewTab,
          localFileName: localFileName || (prevProj && prevProj.localFileName) || "",
          tags: (prevProj && prevProj.tags) || [],
          links: links,
          date: (prevProj && prevProj.date) || new Date().toISOString().slice(0, 10)
        };
        if (existingIndex !== -1) projects[existingIndex] = nextProj;
        else projects.push(nextProj);
        if (itemId === "awan-method-studio") {
          folders.forEach(function (fld) {
            (fld.tools || []).forEach(function (tl) {
              if (tl.id === "tiktok-method" || tl.type === "method") tl.allowNewTab = allowNewTab;
            });
          });
        }
      } else {
        target.tools = target.tools || [];
        var prevTool = existingIndex !== -1 ? target.tools[existingIndex] : null;
        var toolType = resolvedType === "local" ? "local" : (url ? "link" : "soon");
        var nextTool = {
          id: itemId,
          name: name,
          desc: desc,
          icon: icon,
          type: (prevTool && prevTool.type === "method" && url === "tools/awan-method-studio.html") ? "method" : toolType,
          url: url,
          repo: repo,
          comingSoon: comingSoon,
          allowNewTab: allowNewTab,
          localFileName: localFileName || (prevTool && prevTool.localFileName) || "",
          note: comingSoon ? "Segera hadir." : ""
        };
        if (existingIndex !== -1) target.tools[existingIndex] = nextTool;
        else target.tools.push(nextTool);
        if (itemId === "tiktok-method" || nextTool.type === "method") {
          projects.forEach(function (pr) {
            if (pr.id === "awan-method-studio" || pr.type === "method") pr.allowNewTab = allowNewTab;
          });
        }
      }

      markDirty();
      setItemDrawerOpen(false);
      renderAll();
      if (filterFolderSelect) filterFolderSelect.value = target.id;
      renderItemsList();
      showToast(wasEditing ? ('"' + name + '" diperbarui.') : ('"' + name + '" ditambahkan ke ' + target.name + "."));
    });
  }

  /* Urutan Sering dibuka */

  function collectAllActiveEntries() {
    var list = [];
    projects.forEach(function (p) {
      if (isItemComingSoon(p)) return;
      list.push({
        key: "p:" + p.id,
        name: p.name,
        folderName: "Proyek",
        icon: p.icon || (p.id === "awan-method-studio" ? "method" : (p.id === "fog-mirror" ? "fogMirror" : (p.id === "flowink" ? "flowink" : "tool")))
      });
    });
    folders.forEach(function (f) {
      if (f.kind === "projects") return;
      (f.tools || []).forEach(function (t) {
        if (isItemComingSoon(t)) return;
        list.push({
          key: "t:" + t.id,
          name: t.name,
          folderName: f.name,
          icon: t.icon === "spark" ? "method" : (t.icon || "tool")
        });
      });
    });
    return list;
  }

  function pruneFrequentOrder() {
    var activeKeys = {};
    collectAllActiveEntries().forEach(function (e) { activeKeys[e.key] = true; });
    siteConfig.frequentOrder = (siteConfig.frequentOrder || []).filter(function (k) {
      return !!activeKeys[k];
    }).slice(0, 5);
  }

  function renderFrequentManager() {
    if (!frequentListEl || !frequentAddSelect) return;
    var active = collectAllActiveEntries();
    var byKey = {};
    active.forEach(function (e) { byKey[e.key] = e; });

    var order = (siteConfig.frequentOrder || []).filter(function (k) { return !!byKey[k]; });
    siteConfig.frequentOrder = order;

    frequentAddSelect.innerHTML = "";
    var available = active.filter(function (e) { return order.indexOf(e.key) === -1; });
    if (!available.length || order.length >= 5) {
      var doneOpt = document.createElement("option");
      doneOpt.value = "";
      doneOpt.textContent = order.length >= 5 ? "Maksimal 5 item tercapai" : "Semua aplikasi aktif sudah masuk strip";
      frequentAddSelect.appendChild(doneOpt);
      if (frequentAddBtn) frequentAddBtn.disabled = true;
    } else {
      available.forEach(function (e) {
        var opt = document.createElement("option");
        opt.value = e.key;
        opt.textContent = e.name + " (" + e.folderName + ")";
        frequentAddSelect.appendChild(opt);
      });
      if (frequentAddBtn) frequentAddBtn.disabled = false;
    }

    frequentListEl.innerHTML = "";
    if (!order.length) {
      frequentListEl.innerHTML = '<div class="empty-state" style="padding:14px;"><p>Mode otomatis aktif (mengikuti aplikasi yang paling sering dibuka). Tambahkan aplikasi di atas jika ingin mengunci urutan manual.</p></div>';
      return;
    }

    order.forEach(function (key, idx) {
      var entry = byKey[key];
      if (!entry) return;
      var row = document.createElement("div");
      row.className = "admin-item";
      row.innerHTML =
        '<span class="admin-item-icon" data-color="violet" aria-hidden="true">' + S.iconFor(entry.icon) + "</span>" +
        '<div class="grow"><b>#' + (idx + 1) + " " + S.esc(entry.name) + '</b><span>Folder: ' + S.esc(entry.folderName) + "</span></div>";

      var actions = document.createElement("div");
      actions.className = "admin-item-actions";
      actions.appendChild(createOrderGroup(idx, order.length, entry.name, function (delta) {
        siteConfig.frequentOrder = S.moveItem(siteConfig.frequentOrder, idx, delta);
        markDirty();
        renderFrequentManager();
        showToast('Urutan strip Sering dibuka diperbarui.');
      }));

      var rmBtn = document.createElement("button");
      rmBtn.type = "button";
      rmBtn.className = "btn btn-ghost-danger btn-small";
      rmBtn.textContent = "Hapus";
      rmBtn.addEventListener("click", function () {
        siteConfig.frequentOrder = siteConfig.frequentOrder.filter(function (k) { return k !== key; });
        markDirty();
        renderFrequentManager();
      });
      actions.appendChild(rmBtn);
      row.appendChild(actions);
      frequentListEl.appendChild(row);
    });
  }

  if (frequentAddBtn) {
    frequentAddBtn.addEventListener("click", function () {
      var key = frequentAddSelect ? frequentAddSelect.value : "";
      if (!key) return;
      siteConfig.frequentOrder = siteConfig.frequentOrder || [];
      if (siteConfig.frequentOrder.indexOf(key) === -1 && siteConfig.frequentOrder.length < 5) {
        siteConfig.frequentOrder.push(key);
        markDirty();
        renderFrequentManager();
        showToast("Aplikasi ditambahkan ke strip Sering dibuka.");
      }
    });
  }
  if (frequentAutoBtn) {
    frequentAutoBtn.addEventListener("click", function () {
      siteConfig.frequentOrder = [];
      markDirty();
      renderFrequentManager();
      showToast("Strip Sering dibuka dikembalikan ke mode otomatis.");
    });
  }

  function renderAll() {
    renderProfileSection();
    renderTextSection();
    renderTranslationsSection();
    renderApiEndpointsSection();
    renderFolderSelects();
    renderFoldersList();
    renderItemsList();
    renderFrequentManager();
    renderExportTray();
    renderSidebarSummary();
  }

  /* Pratinjau & ekspor data */

  function downloadTextFile(filename, text, mime) {
    var blob = new Blob([text], { type: mime || "application/json;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
  }

  function downloadJsonFile(filename, data) {
    downloadTextFile(filename, JSON.stringify(data, null, 2) + "\n", "application/json;charset=utf-8");
  }

  function buildCloudConfigPayload() {
    siteConfig = S.normalizeSite(siteConfig);
    return {
      site: siteConfig,
      folders: folders,
      projects: projects,
      localHtml: localHtmlMap,
      updatedAt: new Date().toISOString()
    };
  }

  function saveLocalChanges(silent) {
    siteConfig = S.normalizeSite(siteConfig);
    var okSite = S.saveSite(siteConfig);
    var okProjects = S.saveProjects(projects);
    var okFolders = S.saveFolders(folders);
    var okHtml = S.saveLocalHtmlMap(localHtmlMap);
    if (okSite && okProjects && okFolders && okHtml) {
      markSaved();
      if (!silent) showToast("Perubahan tersimpan ke cache lokal.");
      return true;
    }
    showToast("Gagal menyimpan cache lokal browser.", true);
    return false;
  }

  async function saveAllChanges(silent, sectionLabel) {
    var localOk = saveLocalChanges(true);
    var label = sectionLabel || "Semua perubahan";
    if (typeof S.saveCloudConfig === "function") {
      var cloudRes = await S.saveCloudConfig(buildCloudConfigPayload());
      if (cloudRes && cloudRes.ok) {
        markSaved();
        if (!silent) showToast(label + " berhasil disimpan ke Supabase & cache lokal.");
        return true;
      }
      if (!silent) {
        var errMsg = (cloudRes && cloudRes.error) ? (" (" + cloudRes.error + ")") : "";
        showToast("Tersimpan lokal, namun gagal sinkron ke Supabase" + errMsg, true);
      }
      return false;
    }
    if (!silent && localOk) showToast(label + " tersimpan ke cache lokal.");
    return localOk;
  }

  function renderExportTray() {
    if (!exportTray || !exportTrayChips) return;
    exportTrayChips.innerHTML = "";
    siteConfig = S.normalizeSite(siteConfig);

    var jsonSpecs = [
      { file: "folders.json", label: "Unduh folders.json", data: { folders: folders } },
      { file: "tools.json", label: "Unduh tools.json", data: { folders: folders } },
      { file: "profile.json", label: "Unduh profile.json", data: siteConfig },
      { file: "projects.json", label: "Unduh projects.json", data: projects },
      { file: "site.json", label: "Unduh site.json", data: siteConfig }
    ];

    jsonSpecs.forEach(function (spec) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn btn-secondary btn-small";
      btn.textContent = spec.label;
      btn.addEventListener("click", function () {
        downloadJsonFile(spec.file, spec.data);
        showToast("Mengunduh " + spec.file + "...");
      });
      exportTrayChips.appendChild(btn);
    });

    Object.keys(localHtmlMap).forEach(function (htmlPath) {
      var shortName = htmlPath.split("/").pop() || htmlPath;
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn btn-small";
      btn.textContent = "Unduh " + htmlPath;
      btn.addEventListener("click", function () {
        downloadTextFile(shortName, localHtmlMap[htmlPath], "text/html;charset=utf-8");
        showToast("Mengunduh " + shortName + " (simpan ke folder tools/).");
      });
      exportTrayChips.appendChild(btn);
    });

    exportTray.hidden = false;
  }

  function exportJsonBundle() {
    saveLocalChanges(true);
    siteConfig = S.normalizeSite(siteConfig);
    downloadJsonFile("folders.json", { folders: folders });
    window.setTimeout(function () {
      downloadJsonFile("tools.json", { folders: folders });
    }, 220);
    window.setTimeout(function () {
      downloadJsonFile("profile.json", siteConfig);
    }, 440);
    renderExportTray();
    showToast("File folders.json, tools.json, dan profile.json diunduh. Semua file juga tersedia di panel ekspor.");
  }

  if (savePreviewBtn) {
    savePreviewBtn.addEventListener("click", async function () {
      savePreviewBtn.disabled = true;
      try {
        await saveAllChanges(true);
        window.location.href = "index.html?autostart=1";
      } finally {
        savePreviewBtn.disabled = false;
      }
    });
  }
  if (saveLocalBtn) {
    saveLocalBtn.addEventListener("click", async function () {
      saveLocalBtn.disabled = true;
      saveLocalBtn.textContent = "Menyimpan...";
      try {
        await saveAllChanges(false);
      } finally {
        saveLocalBtn.disabled = false;
        saveLocalBtn.textContent = "Simpan ke Supabase";
      }
    });
  }
  if (exportJsonBtn) exportJsonBtn.addEventListener("click", exportJsonBundle);
  if (exportBackupBundleBtn) {
    exportBackupBundleBtn.addEventListener("click", function () {
      saveLocalChanges(true);
      siteConfig = S.normalizeSite(siteConfig);
      var bundle = {
        format: "awan-hub-backup",
        version: 1,
        exportedAt: new Date().toISOString(),
        site: siteConfig,
        folders: folders,
        projects: projects,
        localHtml: localHtmlMap
      };
      downloadJsonFile("awan-hub-backup.json", bundle);
      showToast("Paket cadangan awan-hub-backup.json berhasil diunduh.");
    });
  }
  if (exportTrayClose) exportTrayClose.addEventListener("click", function () { if (exportTray) exportTray.hidden = true; });

  /* Impor JSON */
  if (importJsonInput) {
    importJsonInput.addEventListener("change", function () {
      var file = importJsonInput.files && importJsonInput.files[0];
      if (!file) return;
      var fileName = file.name || "data.json";
      var reader = new FileReader();
      reader.onload = function () {
        try {
          var parsed = JSON.parse(String(reader.result || ""));
          var importedParts = [];

          if (parsed && typeof parsed === "object" && !Array.isArray(parsed) && parsed.format === "awan-hub-backup") {
            if (parsed.site) {
              siteConfig = S.normalizeSite(parsed.site);
              importedParts.push("profil & teks");
            }
            if (Array.isArray(parsed.folders)) {
              var normF = S.normalizeFolders(parsed.folders);
              if (normF) { folders = normF; importedParts.push("folder"); }
            }
            if (Array.isArray(parsed.projects)) {
              var normP = S.normalizeProjects(parsed.projects);
              if (normP) { projects = normP; importedParts.push("proyek"); }
            }
            if (parsed.localHtml && typeof parsed.localHtml === "object" && !Array.isArray(parsed.localHtml)) {
              localHtmlMap = Object.assign({}, localHtmlMap, parsed.localHtml);
              importedParts.push("HTML lokal");
            }
          } else if (Array.isArray(parsed)) {
            var isFolderArray = parsed.length > 0 && parsed[0] && typeof parsed[0] === "object" && (Array.isArray(parsed[0].tools) || parsed[0].kind === "projects" || parsed[0].kind === "tools");
            if (isFolderArray) {
              var nf = S.normalizeFolders(parsed);
              if (nf) { folders = nf; importedParts.push("folder"); }
            } else {
              var np = S.normalizeProjects(parsed);
              if (np) { projects = np; importedParts.push("proyek"); }
            }
          } else if (parsed && typeof parsed === "object") {
            if (Array.isArray(parsed.folders)) {
              var nf2 = S.normalizeFolders(parsed.folders);
              if (nf2) { folders = nf2; importedParts.push("folder"); }
            }
            if (Array.isArray(parsed.projects)) {
              var np2 = S.normalizeProjects(parsed.projects);
              if (np2) { projects = np2; importedParts.push("proyek"); }
            }
            if (parsed.texts || parsed.socials || parsed.gallery || parsed.translations || parsed.apiEndpoints) {
              siteConfig = S.normalizeSite(parsed);
              importedParts.push("profil & teks");
            }
          }

          if (!importedParts.length) {
            if (importJsonFeedback) importJsonFeedback.textContent = "Format JSON tidak dikenali sebagai data AWAN Hub.";
            showToast("Format file JSON tidak dikenali.");
            return;
          }

          saveLocalChanges(true);
          renderAll();
          setDropStatus(importJsonStatus, "Diimpor: " + fileName, true);
          var msg = "Berhasil mengimpor " + importedParts.join(", ") + " dari " + fileName + ".";
          if (importJsonFeedback) importJsonFeedback.textContent = msg;
          showToast(msg);
        } catch (err) {
          if (importJsonFeedback) importJsonFeedback.textContent = "File JSON tidak valid atau rusak.";
          showToast("Gagal membaca file JSON.");
        }
      };
      reader.onerror = function () {
        if (importJsonFeedback) importJsonFeedback.textContent = "Gagal membuka berkas.";
        showToast("Gagal membaca file JSON.");
      };
      reader.readAsText(file);
      importJsonInput.value = "";
    });
  }

  if (resetBtn) {
    resetBtn.addEventListener("click", function () {
      if (!resetArmed) {
        resetArmed = true;
        resetBtn.textContent = "Klik sekali lagi untuk konfirmasi reset";
        resetTimer = window.setTimeout(function () {
          resetArmed = false;
          resetBtn.textContent = "Reset Data Lokal";
        }, 4000);
        return;
      }
      if (resetTimer) window.clearTimeout(resetTimer);
      resetArmed = false;
      resetBtn.textContent = "Reset Data Lokal";
      S.clearSavedSite();
      S.clearSavedProjects();
      S.clearSavedFolders();
      S.clearLocalHtml();
      localHtmlMap = {};
      loadInitialData().then(function () {
        markSaved();
        showToast("Semua data lokal direset ke bawaan.");
      });
    });
  }

  /* Autentikasi Supabase */

  var adminBooted = false;

  function syncAuthSessionUI(session) {
    var email = session && session.user && session.user.email ? session.user.email : "-";
    if (authEmailInput) authEmailInput.value = email;
    if (authStatusBadge) authStatusBadge.textContent = session ? "Sesi Supabase Aktif" : "Belum Login";
    if (sidebarAuthEmail) sidebarAuthEmail.textContent = email;
    if (sidebarAuthStatus) sidebarAuthStatus.textContent = session ? "Sesi Aktif" : "Belum Login";
  }

  function setDataLoadState(state, message) {
    if (itemsListEl) itemsListEl.setAttribute("aria-busy", state === "loading" ? "true" : "false");
    if (foldersListEl) foldersListEl.setAttribute("aria-busy", state === "loading" ? "true" : "false");

    if (dataBanner) {
      if (state === "idle") {
        dataBanner.hidden = true;
        dataBanner.classList.remove("is-error");
      } else {
        dataBanner.hidden = false;
        dataBanner.classList.toggle("is-error", state === "error");
      }
    }
    if (dataBannerText && message) dataBannerText.textContent = message;
    if (retryLoadBtn) retryLoadBtn.hidden = state !== "error";

    if (state === "loading") {
      var skel = '<div class="admin-skeleton-row" aria-hidden="true"></div><div class="admin-skeleton-row" aria-hidden="true"></div><div class="admin-skeleton-row" aria-hidden="true"></div>';
      if (itemsListEl) itemsListEl.innerHTML = skel;
      if (foldersListEl) foldersListEl.innerHTML = skel;
    } else if (state === "error") {
      if (itemsListEl) {
        itemsListEl.innerHTML = '<div class="empty-state"><h3>Gagal memuat daftar aplikasi</h3><p>Coba muat ulang data konfigurasi lewat tombol di banner atas.</p></div>';
      }
    }
  }

  function loadInitialData() {
    localHtmlMap = S.loadLocalHtmlMap();
    setDataLoadState("loading", "Memuat konfigurasi AWAN Hub...");
    return Promise.all([S.loadProjects(), S.loadFolders(), S.loadSite()]).then(function (res) {
      projects = res[0];
      folders = res[1];
      siteConfig = res[2];
      setDataLoadState("idle");
      renderAll();
    }).catch(function () {
      setDataLoadState("error", "Gagal memuat konfigurasi AWAN Hub. Periksa jaringan lalu coba lagi.");
      showToast("Gagal memuat data konfigurasi.", true);
    });
  }

  if (retryLoadBtn) {
    retryLoadBtn.addEventListener("click", function () {
      loadInitialData();
    });
  }

  function showAdminApp(session) {
    syncAuthSessionUI(session);
    if (gateEl) gateEl.hidden = true;
    if (appEl) appEl.hidden = false;
    var savedTab = "general";
    var savedSubtab = "profile";
    try {
      var hashTab = (window.location.hash || "").replace(/^#/, "");
      var sessTab = sessionStorage.getItem(ADMIN_TAB_STORAGE_KEY) || "";
      savedTab = adminTabPanels[hashTab] ? hashTab : (adminTabPanels[sessTab] ? sessTab : "general");
      savedSubtab = sessionStorage.getItem(ADMIN_SUBTAB_STORAGE_KEY) || "profile";
    } catch (e) {}
    switchGeneralSubtab(savedSubtab, false);
    switchAdminTab(savedTab, false);
    if (!adminBooted) {
      adminBooted = true;
      loadInitialData();
    }
  }

  function showAdminGate(errorMsg) {
    syncAuthSessionUI(null);
    if (appEl) appEl.hidden = true;
    if (gateEl) gateEl.hidden = false;
    if (gateError) {
      if (errorMsg) {
        gateError.textContent = errorMsg;
        gateError.hidden = false;
      } else {
        gateError.hidden = true;
      }
    }
    if (gatePassword) gatePassword.value = "";
    if (gateEmail) gateEmail.focus();
  }

  async function handleAdminLogout() {
    var sb = await (typeof S.waitForSupabase === "function" ? S.waitForSupabase() : Promise.resolve(window.AwanSupabase || null));
    if (sb) {
      await sb.signOut();
    }
    S.setAdminUnlocked(false);
    adminBooted = false;
    showAdminGate("");
    showToast("Berhasil logout dari sesi admin.");
  }

  if (lockBtn) lockBtn.addEventListener("click", handleAdminLogout);
  if (securityLogoutBtn) securityLogoutBtn.addEventListener("click", handleAdminLogout);

  if (gateForm) {
    gateForm.addEventListener("submit", async function (ev) {
      ev.preventDefault();
      var email = gateEmail ? gateEmail.value.trim() : "";
      var password = gatePassword ? gatePassword.value : "";
      if (!email || !password) {
        showAdminGate("Masukkan email dan kata sandi admin terlebih dahulu.");
        return;
      }
      var sb = await (typeof S.waitForSupabase === "function" ? S.waitForSupabase() : Promise.resolve(window.AwanSupabase || null));
      if (!sb || !sb.isConfigured()) {
        showAdminGate("Konfigurasi Supabase belum aktif. Periksa VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY.");
        return;
      }
      if (gateSubmitBtn) {
        gateSubmitBtn.disabled = true;
        gateSubmitBtn.textContent = "Memverifikasi...";
      }
      if (gateError) gateError.hidden = true;
      try {
        var res = await sb.signInWithPassword(email, password);
        if (res && res.ok && res.session) {
          S.setAdminUnlocked(true);
          if (gateError) gateError.hidden = true;
          showAdminApp(res.session);
          showToast("Login admin berhasil.");
        } else {
          showAdminGate((res && res.error) ? ("Login gagal: " + res.error) : "Email atau kata sandi tidak cocok.");
        }
      } finally {
        if (gateSubmitBtn) {
          gateSubmitBtn.disabled = false;
          gateSubmitBtn.textContent = "Masuk Admin";
        }
      }
    });
  }

  (async function bootstrapAdminAuth() {
    var sb = await (typeof S.waitForSupabase === "function" ? S.waitForSupabase() : Promise.resolve(window.AwanSupabase || null));
    if (!sb || !sb.isConfigured()) {
      showAdminGate("Konfigurasi Supabase belum tersedia di lingkungan ini.");
      return;
    }
    sb.onAuthStateChange(function (_event, session) {
      if (session) {
        S.setAdminUnlocked(true);
        showAdminApp(session);
      } else {
        S.setAdminUnlocked(false);
        adminBooted = false;
        showAdminGate("");
      }
    });
    var sessionRes = await sb.getSession();
    if (sessionRes && sessionRes.ok && sessionRes.session) {
      S.setAdminUnlocked(true);
      showAdminApp(sessionRes.session);
    } else {
      S.setAdminUnlocked(false);
      showAdminGate("");
    }
  })();

  window.requestAnimationFrame(function () {
    window.requestAnimationFrame(function () {
      document.documentElement.classList.remove("is-booting");
    });
  });
})();
