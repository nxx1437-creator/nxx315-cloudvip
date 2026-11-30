// Bật class "game-skin" cho mọi trang trừ trang giới thiệu (/ và /about).
// Không cần sửa App.jsx: tự nghe điều hướng của React Router (pushState/replaceState/popstate).
const OFF_PATHS = new Set(["/", "/about"]);

export function syncGameSkin() {
  if (typeof document === "undefined") return;
  const path = window.location.pathname.replace(/\/+$/, "") || "/";
  document.documentElement.classList.toggle("game-skin", !OFF_PATHS.has(path));
}

if (typeof window !== "undefined" && !window.__gameSkinBound) {
  window.__gameSkinBound = true;
  ["pushState", "replaceState"].forEach((m) => {
    const orig = window.history[m];
    window.history[m] = function (...args) {
      const res = orig.apply(this, args);
      syncGameSkin();
      return res;
    };
  });
  window.addEventListener("popstate", syncGameSkin);
  syncGameSkin();
}
