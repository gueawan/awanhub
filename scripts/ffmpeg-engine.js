(function () {
  var S = window.AwanStore;
  window.FFmpegTools = {
    renderJob: function (mount, tool) {
      var localUrl = S && typeof S.resolveBuiltinToolUrl === "function" ? S.resolveBuiltinToolUrl(tool) : "";
      if (localUrl) {
        mount.innerHTML =
          '<iframe src="' + S.esc(localUrl) + '" title="' + S.esc(tool.name) + '" style="width:100%;height:70vh;border:0;border-radius:16px;display:block;"></iframe>';
        return;
      }
      mount.innerHTML =
        '<h3>' + S.esc(tool.name) + '</h3>' +
        '<p class="tool-intro">' + S.esc(tool.desc || "") + '</p>' +
        '<p class="tool-note">Halaman alat mandiri untuk ' + S.esc(tool.name) + ' sedang disiapkan dan akan segera hadir di folder tools/.</p>';
    }
  };
})();
