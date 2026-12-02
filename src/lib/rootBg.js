// Vẽ ảnh nền lên chính phần tử <html> (nền của cả trang).
// Lớp ảnh nền `position: fixed` trên điện thoại hay bị hụt một dải ở đáy khi thanh công cụ của trình
// duyệt thu lại lúc cuộn. Nền của <html> thì luôn phủ kín toàn màn hình, nên đặt thêm ở đây để
// dải đó (nếu có) vẫn là ảnh chứ không phải màu đen/trắng trơn.

const STYLE_ID = "root-bg-css";
let owner = null;

function ensureStyle() {
  if (typeof document === "undefined" || document.getElementById(STYLE_ID)) return;
  const s = document.createElement("style");
  s.id = STYLE_ID;
  s.textContent =
    "html.has-root-bg body, html.has-root-bg .duck-home { background: transparent !important; }";
  document.head.appendChild(s);
}

export function applyRootBg(who, url, veil) {
  if (typeof document === "undefined" || !url) return;
  ensureStyle();
  const el = document.documentElement;
  owner = who;
  el.style.backgroundImage = `linear-gradient(${veil},${veil}),url("${url}")`;
  el.style.backgroundSize = "cover";
  el.style.backgroundPosition = "center";
  el.style.backgroundRepeat = "no-repeat";
  el.style.backgroundAttachment = "fixed";
  el.classList.add("has-root-bg");
}

export function clearRootBg(who) {
  if (typeof document === "undefined" || owner !== who) return;
  const el = document.documentElement;
  el.style.backgroundImage = "";
  el.style.backgroundSize = "";
  el.style.backgroundPosition = "";
  el.style.backgroundRepeat = "";
  el.style.backgroundAttachment = "";
  el.classList.remove("has-root-bg");
  owner = null;
}
