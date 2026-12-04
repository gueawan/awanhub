(function () {
  window.TikTokTools = {
    renderDownloader: function (mount) {
      mount.innerHTML =
        '<h3>TikTok Downloader</h3>' +
        '<p class="tool-intro">Tempel tautan video TikTok untuk mengunduh tanpa watermark.</p>' +
        '<div class="field"><label for="tt-dl-url">Tautan TikTok</label>' +
        '<input id="tt-dl-url" type="url" placeholder="https://www.tiktok.com/@.../video/..."></div>' +
        '<p class="tool-note">Hubungkan dengan scripts/tools-tiktok.js milikmu untuk proses unduhan penuh.</p>';
    },
    renderAnalyzer: function (mount) {
      mount.innerHTML =
        '<h3>TikTok Analyzer</h3>' +
        '<p class="tool-intro">Periksa resolusi, ukuran, durasi, dan metadata video TikTok.</p>' +
        '<div class="field"><label for="tt-an-url">Tautan TikTok</label>' +
        '<input id="tt-an-url" type="url" placeholder="https://www.tiktok.com/@.../video/..."></div>' +
        '<p class="tool-note">Hubungkan dengan scripts/tools-tiktok.js milikmu untuk analisis lengkap.</p>';
    }
  };
})();
