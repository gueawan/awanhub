(function () {
  "use strict";

  const API_ENDPOINT = '/api/pregen';
  const STORAGE_KEY = 'awan-pregen-state-v1';
  const LINK_COUNTDOWN_MS = 5 * 60 * 1000;
  const STATE_TTL_MS = 2 * 60 * 60 * 1000;

  const input = document.getElementById('input');
  const inputLabel = document.getElementById('input-label');
  const fieldInput = document.getElementById('field-input');
  const btnSubmit = document.getElementById('btn-submit');
  const btnText = document.getElementById('btn-text');
  const btnIcon = document.getElementById('btn-icon');
  const btnCopy = document.getElementById('btn-copy');

  const errorBanner = document.getElementById('error-banner');
  const errorText = document.getElementById('error-text');
  const infoBanner = document.getElementById('info-banner');
  const infoText = document.getElementById('info-text');

  const receiptGrid = document.getElementById('receipt-grid');
  const rcptEmail = document.getElementById('rcpt-email');
  const rcptOrderId = document.getElementById('rcpt-order-id');
  const rcptExpiry = document.getElementById('rcpt-expiry');

  const btnRow = btnSubmit.parentElement;
  const origCopyHtml = btnCopy.innerHTML;

  // Elemen tambahan
  const linkHelper = document.createElement('div');
  linkHelper.id = 'link-helper';
  linkHelper.className = 'notice is-hidden';
  linkHelper.style.flexDirection = 'column';
  linkHelper.style.alignItems = 'flex-start';
  linkHelper.style.gap = '6px';

  const helperTop = document.createElement('div');
  helperTop.style.display = 'flex';
  helperTop.style.alignItems = 'center';
  helperTop.style.justifyContent = 'space-between';
  helperTop.style.flexWrap = 'wrap';
  helperTop.style.gap = '8px';
  helperTop.style.width = '100%';

  const helperTarget = document.createElement('span');
  helperTarget.style.fontSize = '13px';
  helperTarget.style.wordBreak = 'break-all';

  const timerBadge = document.createElement('span');
  timerBadge.style.fontFamily = 'var(--font-mono)';
  timerBadge.style.fontSize = '13px';
  timerBadge.style.fontWeight = '800';
  timerBadge.style.padding = '3px 10px';
  timerBadge.style.borderRadius = 'var(--r-pill)';
  timerBadge.style.border = '1px solid var(--border)';
  timerBadge.style.background = 'var(--surface)';

  const helperTip = document.createElement('span');
  helperTip.style.fontSize = '12.5px';
  helperTip.style.fontWeight = '500';
  helperTip.style.color = 'var(--text-2)';

  helperTop.appendChild(helperTarget);
  helperTop.appendChild(timerBadge);
  linkHelper.appendChild(helperTop);
  linkHelper.appendChild(helperTip);
  infoBanner.insertAdjacentElement('afterend', linkHelper);

  const btnReset = document.createElement('button');
  btnReset.type = 'button';
  btnReset.id = 'btn-reset';
  btnReset.className = 'btn btn-secondary is-hidden';
  btnReset.innerHTML = '<span class="material-symbols-rounded notranslate" translate="no" aria-hidden="true">restart_alt</span><span id="btn-reset-text"></span>';
  btnRow.appendChild(btnReset);
  const btnResetText = btnReset.querySelector('#btn-reset-text');

  const btnMask = document.createElement('button');
  btnMask.type = 'button';
  btnMask.id = 'btn-mask';
  btnMask.className = 'btn btn-secondary is-hidden';
  btnMask.innerHTML = '<span id="btn-mask-icon" class="material-symbols-rounded notranslate" translate="no" aria-hidden="true">visibility_off</span><span id="btn-mask-text"></span>';
  btnRow.appendChild(btnMask);
  const btnMaskIcon = btnMask.querySelector('#btn-mask-icon');
  const btnMaskText = btnMask.querySelector('#btn-mask-text');

  let phase = 'email';
  let email = '';
  let busy = false;
  let countdownTimer = null;
  let copyResetTimer = null;
  let isMasked = false;
  let receiptState = null;
  let receiptDataText = '';

  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  function t(idText, enText) {
    if (window.CutefishI18n && typeof window.CutefishI18n.t === 'function') {
      return window.CutefishI18n.t(idText, enText);
    }
    return idText;
  }

  function applyI18n(el) {
    if (window.CutefishI18n && window.CutefishI18n.apply) {
      window.CutefishI18n.apply(el);
    }
  }

  function showError(msg) {
    if (!msg) {
      errorBanner.classList.add('is-hidden');
      return;
    }
    errorText.textContent = msg;
    errorBanner.classList.remove('is-hidden');
    infoBanner.classList.add('is-hidden');
    applyI18n(errorBanner);
  }

  function showInfo(msg) {
    if (!msg) {
      infoBanner.classList.add('is-hidden');
      return;
    }
    infoText.textContent = msg;
    infoBanner.classList.remove('is-hidden');
    errorBanner.classList.add('is-hidden');
    applyI18n(infoBanner);
  }

  function friendlyError(rawMsg) {
    const msg = String(rawMsg || '').trim();
    const upper = msg.toUpperCase();

    if (upper.includes('INVALID_OOB_CODE')) {
      return t(
        'Tautan verifikasi tidak valid atau sudah pernah dipakai. Salin URL lengkap dari email terbaru.',
        'Verification link is invalid or already used. Copy the full URL from the latest email.'
      );
    }
    if (upper.includes('EXPIRED_OOB_CODE')) {
      return t(
        'Tautan verifikasi sudah kedaluwarsa. Minta tautan baru setelah kuota tersedia.',
        'Verification link has expired. Request a new link once quota is available.'
      );
    }
    if (upper.includes('MISSING_OOB_CODE')) {
      return t(
        'Kode oobCode tidak ditemukan di URL. Salin tautan lengkap dari email.',
        'oobCode was not found in the URL. Copy the full link from the email.'
      );
    }
    if (upper.includes('TOO_MANY_ATTEMPTS') || upper.includes('RESET_PASSWORD_EXCEED_LIMIT')) {
      return t(
        'Terlalu banyak percobaan ke server autentikasi. Tunggu beberapa saat lalu coba lagi.',
        'Too many attempts to the authentication server. Please wait a moment and try again.'
      );
    }
    if (upper.includes('INVALID_EMAIL')) {
      return t(
        'Format email tidak valid atau ditolak server.',
        'Invalid email format or rejected by server.'
      );
    }
    if (upper.includes('EMAIL_NOT_FOUND')) {
      return t('Alamat email tidak ditemukan.', 'Email address not found.');
    }
    if (upper.includes('QUOTA_EXCEEDED')) {
      return t(
        'Kuota pengiriman email server sedang penuh. Coba lagi beberapa saat lagi.',
        'Server email sending quota is full. Please try again later.'
      );
    }
    if (upper.includes('OPERATION_NOT_ALLOWED')) {
      return t(
        'Metode login tautan email sedang dinonaktifkan di server.',
        'Email link sign-in is currently disabled on the server.'
      );
    }
    if (upper.includes('USER_DISABLED')) {
      return t('Akun email ini sedang dinonaktifkan.', 'This email account is disabled.');
    }
    if (upper.includes('INVALID_ID_TOKEN') || upper.includes('TOKEN_EXPIRED')) {
      return t(
        'Token sesi tidak valid atau sudah habis. Gunakan tautan verifikasi yang masih aktif.',
        'Session token is invalid or expired. Use an active verification link.'
      );
    }

    return msg || t('Terjadi kesalahan saat memproses permintaan.', 'An error occurred while processing the request.');
  }

  function maskEmail(raw) {
    const str = String(raw || '');
    const at = str.indexOf('@');
    if (at <= 0) return '••••••';
    const local = str.slice(0, at);
    const domain = str.slice(at);
    if (local.length <= 2) return local[0] + '••••' + domain;
    if (local.length <= 4) return local[0] + '••••' + local.slice(-1) + domain;
    return local.slice(0, 2) + '••••••' + local.slice(-2) + domain;
  }

  function maskOrderId(raw) {
    const str = String(raw || '');
    const parts = str.split('-');
    if (parts.length >= 3) {
      return parts.map((part, idx) => {
        if (idx === 0 || idx === parts.length - 1) return part;
        return '•'.repeat(Math.min(4, Math.max(2, part.length)));
      }).join('-');
    }
    if (str.length > 6) return str.slice(0, 3) + '••••••' + str.slice(-3);
    return '••••••';
  }

  function renderReceipt() {
    if (!receiptState) return;
    const shownEmail = isMasked ? maskEmail(receiptState.email) : receiptState.email;
    const shownOrderId = isMasked ? maskOrderId(receiptState.orderId) : receiptState.orderId;

    rcptEmail.textContent = shownEmail;
    rcptOrderId.textContent = shownOrderId;
    rcptExpiry.textContent = receiptState.until;

    btnMaskIcon.textContent = isMasked ? 'visibility' : 'visibility_off';
    btnMaskText.textContent = isMasked
      ? t('Tampilkan Data', 'Show Data')
      : t('Sensor Data', 'Mask Data');
    btnMask.classList.toggle('btn-tonal', isMasked);
    btnMask.classList.toggle('btn-secondary', !isMasked);

    receiptDataText = `=== ALIGHT MOTION PRO RECEIPT ===\nEmail: ${shownEmail}\nOrder ID: ${shownOrderId}\nPlan: Alight Motion Pro Annual\nExpires On: ${receiptState.until}\nTime: ${receiptState.now}\nStatus: ACTIVE\n=================================`;
    applyI18n(receiptGrid);
  }

  function saveState(obj) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(obj));
    } catch (_) {}
  }

  function clearState() {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (_) {}
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (
        !parsed ||
        parsed.phase !== 'link' ||
        typeof parsed.email !== 'string' ||
        !EMAIL_RE.test(parsed.email) ||
        typeof parsed.sentAt !== 'number' ||
        Date.now() - parsed.sentAt > STATE_TTL_MS
      ) {
        clearState();
        return null;
      }
      return parsed;
    } catch (_) {
      return null;
    }
  }

  function stopCountdown() {
    if (countdownTimer) {
      clearInterval(countdownTimer);
      countdownTimer = null;
    }
  }

  function formatMMSS(ms) {
    const totalSec = Math.max(0, Math.ceil(ms / 1000));
    const min = String(Math.floor(totalSec / 60)).padStart(2, '0');
    const sec = String(totalSec % 60).padStart(2, '0');
    return `${min}:${sec}`;
  }

  function startCountdown(expiresAt) {
    stopCountdown();
    const tick = () => {
      const remain = expiresAt - Date.now();
      if (remain <= 0) {
        timerBadge.textContent = '00:00';
        timerBadge.style.color = 'var(--error)';
        timerBadge.style.borderColor = 'var(--error)';
        linkHelper.style.borderColor = 'var(--error)';
        helperTip.textContent = t(
          'Timer 5 menit selesai. Kalau tautan masih baru di email (termasuk folder Spam/Promosi), kamu tetap bisa mencoba menempelkannya.',
          '5-minute timer ended. If the link is still fresh in your email (including Spam/Promotions), you can still try pasting it.'
        );
        stopCountdown();
        return;
      }
      timerBadge.textContent = formatMMSS(remain);
      timerBadge.style.color = 'var(--primary)';
      timerBadge.style.borderColor = 'var(--border)';
      linkHelper.style.borderColor = 'var(--border)';
      helperTip.textContent = t(
        'Belum masuk di Kotak Masuk? Cek folder Spam atau Promosi di Gmail, lalu salin URL lengkapnya.',
        'Not in Inbox? Check your Spam or Promotions folder in Gmail, then copy the full URL.'
      );
    };
    tick();
    countdownTimer = setInterval(tick, 1000);
  }

  function enterLinkPhase(targetEmail, expiresAt, infoMsg) {
    phase = 'link';
    email = targetEmail;
    input.value = '';
    inputLabel.textContent = t('Tautan Verifikasi dari Email', 'Verification Link from Email');
    input.placeholder = t('Tempel tautan lengkap dari email di sini...', 'Paste full link from email here...');
    btnIcon.textContent = 'verified';
    btnText.textContent = t('Aktivasi Pro', 'Activate Pro');

    helperTarget.textContent = `${t('Email tujuan', 'Target email')}: ${email}`;
    linkHelper.classList.remove('is-hidden');
    btnResetText.textContent = t('Mulai Ulang', 'Start Over');
    btnReset.classList.remove('is-hidden');

    startCountdown(expiresAt);
    showInfo(infoMsg);
  }

  function resetToEmail() {
    stopCountdown();
    clearState();
    phase = 'email';
    email = '';
    receiptState = null;
    isMasked = false;
    input.value = '';
    inputLabel.textContent = t('Email Akun Alight Motion', 'Alight Motion Account Email');
    input.placeholder = t('Masukkan alamat email...', 'Enter email address...');
    btnIcon.textContent = '';
    btnText.textContent = t('Lanjutkan', 'Continue');
    linkHelper.classList.add('is-hidden');
    btnReset.classList.add('is-hidden');
    showError('');
    showInfo('');
    input.focus();
  }

  async function callApi(payload) {
    const ac = new AbortController();
    const timer = setTimeout(() => ac.abort(), 25000);
    try {
      const res = await fetch(API_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: ac.signal
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || `HTTP ${res.status}`);
      return data;
    } catch (err) {
      if (err.name === 'AbortError') throw new Error(t('Waktu tunggu koneksi ke server habis.', 'Connection to server timed out.'));
      if (!err.message || err.message === 'Failed to fetch') {
        throw new Error(t('Koneksi gagal atau terblokir.', 'Connection failed or blocked.'));
      }
      throw err;
    } finally {
      clearTimeout(timer);
    }
  }

  btnSubmit.addEventListener('click', async () => {
    if (busy) return;
    showError('');

    const val = input.value.trim();
    if (!val) {
      showError(phase === 'email'
        ? t('Masukkan email terlebih dahulu.', 'Please enter an email first.')
        : t('Tempel tautan dari email terlebih dahulu.', 'Please paste the link from the email first.')
      );
      return;
    }

    busy = true;
    btnSubmit.disabled = true;
    btnReset.disabled = true;

    try {
      if (phase === 'email') {
        if (!EMAIL_RE.test(val.toLowerCase())) {
          throw new Error(t('Format email tidak valid.', 'Invalid email format.'));
        }
        const normalizedEmail = val.toLowerCase();

        btnText.textContent = t('Mengirim...', 'Sending...');
        showInfo(t('Mengirim tautan verifikasi ke email...', 'Sending verification link to email...'));

        await callApi({ action: 'send-link', email: normalizedEmail });

        const sentAt = Date.now();
        const expiresAt = sentAt + LINK_COUNTDOWN_MS;
        saveState({ phase: 'link', email: normalizedEmail, sentAt, expiresAt });

        enterLinkPhase(
          normalizedEmail,
          expiresAt,
          t(
            'Tautan terkirim! Buka email Anda, salin URL verifikasi, lalu tempel di atas.',
            'Link sent! Open your email, copy the verification URL, then paste it above.'
          )
        );
      } else {
        btnText.textContent = t('Memverifikasi...', 'Verifying...');
        showInfo(t('Memproses lisensi Pro ke server Alight Motion...', 'Processing Pro license with Alight Motion servers...'));

        const data = await callApi({ action: 'activate', email, link: val });
        const { orderId, expiry } = data;
        const activeEmail = data.email || email;

        const locale = window.CutefishI18n && window.CutefishI18n.locale ? window.CutefishI18n.locale() : 'id-ID';
        const until = expiry ? new Date(expiry).toLocaleDateString(locale, { year: 'numeric', month: 'long', day: 'numeric' }) : '-';
        const now = new Date().toLocaleString(locale);

        stopCountdown();
        clearState();

        showInfo(t(
          'Aktivasi berhasil! Lisensi Pro aktif. Silakan buka ulang aplikasi Alight Motion.',
          'Activation Successful! Pro license is active. Please restart Alight Motion.'
        ));
        fieldInput.classList.add('is-hidden');
        linkHelper.classList.add('is-hidden');
        btnSubmit.classList.add('is-hidden');
        btnReset.classList.add('is-hidden');

        receiptState = { email: activeEmail, orderId, until, now };
        renderReceipt();

        receiptGrid.classList.remove('is-hidden');
        btnCopy.classList.remove('is-hidden');
        btnMask.classList.remove('is-hidden');
      }
    } catch (err) {
      showError(friendlyError(err.message));
      btnIcon.textContent = phase === 'link' ? 'verified' : '';
      btnText.textContent = phase === 'email' ? t('Lanjutkan', 'Continue') : t('Aktivasi Pro', 'Activate Pro');
    } finally {
      busy = false;
      btnSubmit.disabled = false;
      btnReset.disabled = false;
    }
  });

  btnReset.addEventListener('click', () => {
    if (busy) return;
    const confirmed = window.confirm(t(
      'Kembali ke langkah awal? Catatan: jika tautan sudah terkirim, kuota mingguan IP tidak akan diatur ulang.',
      'Go back to step 1? Note: if the link was already sent, the weekly IP quota will not reset.'
    ));
    if (confirmed) resetToEmail();
  });

  btnMask.addEventListener('click', () => {
    if (!receiptState) return;
    isMasked = !isMasked;
    renderReceipt();
  });

  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      btnSubmit.click();
    }
  });

  input.addEventListener('input', () => {
    if (!errorBanner.classList.contains('is-hidden')) showError('');
  });

  btnCopy.addEventListener('click', () => {
    if (!receiptDataText) return;
    navigator.clipboard.writeText(receiptDataText).then(() => {
      if (copyResetTimer) clearTimeout(copyResetTimer);
      btnCopy.innerHTML = `<span class="material-symbols-rounded notranslate" translate="no">check</span><span>${t('Tersalin!', 'Copied!')}</span>`;
      copyResetTimer = setTimeout(() => {
        btnCopy.innerHTML = origCopyHtml;
        copyResetTimer = null;
      }, 2000);
    }).catch(() => {
      showError(t('Gagal menyalin bukti. Coba salin manual.', 'Failed to copy receipt. Try copying manually.'));
    });
  });

  // Pulihkan progres jika tab sempat ke-reload saat user membuka Gmail
  const saved = loadState();
  if (saved) {
    enterLinkPhase(
      saved.email,
      typeof saved.expiresAt === 'number' ? saved.expiresAt : saved.sentAt + LINK_COUNTDOWN_MS,
      t(
        'Progres tersimpan dipulihkan. Tempel tautan verifikasi dari email Anda di atas.',
        'Saved progress restored. Paste the verification link from your email above.'
      )
    );
  }
})();
