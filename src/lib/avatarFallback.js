// Ảnh lấy từ bucket "avatars" bị lỗi tải (ví dụ file nằm ở Storage đang bị khóa):
// - avatar → tự thay bằng avatar mặc định
// - ảnh nền trang chủ (home-bg) → ẩn đi, không hiện icon ảnh vỡ
// Chạy toàn cục cho mọi <img>.
const DEFAULT_AVATAR =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">' +
      '<rect width="64" height="64" fill="#e5e7eb"/>' +
      '<circle cx="32" cy="25" r="11" fill="#9ca3af"/>' +
      '<path d="M10 64c0-13 10-22 22-22s22 9 22 22z" fill="#9ca3af"/>' +
      "</svg>"
  );

if (typeof document !== "undefined") {
  document.addEventListener(
    "error",
    (e) => {
      const el = e.target;
      if (!el || el.tagName !== "IMG" || (el.dataset && el.dataset.avFallback)) return;
      const src = el.currentSrc || el.src || "";
      if (!/\/storage\/v1\/object\/public\/avatars\//.test(src)) return;
      el.dataset.avFallback = "1";
      el.removeAttribute("srcset");
      if (/\/home-bg-/.test(src)) {
        el.style.visibility = "hidden"; // ảnh nền hỏng: ẩn đi
        return;
      }
      el.src = DEFAULT_AVATAR;
    },
    true // lỗi tải ảnh không nổi bọt, phải bắt ở pha capture
  );
}
