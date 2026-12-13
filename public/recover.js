/* Tự cứu cho máy đang giữ bản web cũ.
   Khi trình duyệt xin một file /assets/*.js đã bị xóa sau deploy, Vercel trả file này (xem vercel.json).
   File chạy trên máy người dùng: xóa service worker + cache rồi tải lại để lấy bản mới, không cần bấm gì. */
(function () {
  try {
    var now = Date.now();
    var last = Number(sessionStorage.getItem("ld_recover_ts")) || 0;
    var cnt = Number(sessionStorage.getItem("ld_recover_n")) || 0;
    if (now - last < 20000 || cnt >= 3) return; // chống lặp vô hạn
    sessionStorage.setItem("ld_recover_ts", String(now));
    sessionStorage.setItem("ld_recover_n", String(cnt + 1));
  } catch (e) {
    return;
  }

  var done = false;
  function go() {
    if (done) return;
    done = true;
    try {
      var u = new URL(window.location.href);
      u.searchParams.set("_r", Date.now().toString(36));
      window.location.replace(u.toString());
    } catch (e) {
      window.location.reload();
    }
  }

  setTimeout(go, 2000);
  try {
    var p1 = navigator.serviceWorker && navigator.serviceWorker.getRegistrations
      ? navigator.serviceWorker.getRegistrations().then(function (regs) {
          return Promise.all(regs.map(function (r) { return r.unregister(); }));
        })
      : Promise.resolve();
    var p2 = window.caches
      ? caches.keys().then(function (keys) {
          return Promise.all(keys.map(function (k) { return caches.delete(k); }));
        })
      : Promise.resolve();
    Promise.all([p1, p2]).then(go, go);
  } catch (e) {
    go();
  }
})();
