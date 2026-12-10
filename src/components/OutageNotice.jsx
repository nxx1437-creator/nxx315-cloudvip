import React, { useEffect, useLayoutEffect, useRef, useState } from "react";

// Thanh thông báo hệ thống tạm thời ở trên cùng trang (kiểu thanh cảnh báo của Supabase).
// - Nằm theo trang: kéo xuống thì thanh trôi lên mất cùng nội dung, không dính cố định.
//   Thanh menu "sticky" của web tự dính mép trên khi cuộn qua; thanh "fixed" thì được đẩy xuống đúng bằng phần thanh còn thấy.
// - Lớp (z-index) THẤP: menu trượt, hộp thoại, popup... đều đè lên được thanh này, không bị thanh che mất phần đầu.
// - Máy tính: thanh tự lùi sang phải đúng bằng bề rộng menu bên trái đang gắn cố định (không bị menu đè).
// - Phông chữ Plus Jakarta Sans (hình học, mềm, có đủ dấu tiếng Việt) giống cảm giác chữ của Supabase;
//   tải sớm ngay khi web khởi động, thanh chỉ hiện khi chữ đã sẵn sàng nên không bị nháy đổi phông.
// - Hiện sau khi trang tải xong (load + font), có chốt chặn 3 giây để không bao giờ bị mất.
// - Có nút X để đóng. Trạng thái đóng chỉ nhớ trong phiên duyệt web hiện tại (sessionStorage):
//   đóng tab / mở lại web thì thanh hiện lại.
// - KHÔNG dùng Supabase (vì Supabase đang bị khóa, thông báo lấy từ đó sẽ không hiện được).
// - Tự ẩn sau thời điểm ENDS. Muốn tắt hẳn: xóa <OutageNotice /> trong src/main.jsx.
const ENDS = new Date("2026-12-19T00:00:00+07:00").getTime();
const TIKTOK_GROUP = "https://tiktok.me/group/ZSxDNoxFL/";
const MAX_WAIT_MS = 3000;
const FONT_HREF = "https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600&display=swap";
const CLOSED_KEY = "outage-notice-closed";

function readClosed() {
  try {
    return typeof sessionStorage !== "undefined" && sessionStorage.getItem(CLOSED_KEY) === "1";
  } catch {
    return false;
  }
}

function writeClosed() {
  try {
    sessionStorage.setItem(CLOSED_KEY, "1");
  } catch {
    /* bỏ qua */
  }
}

// Tải phông 1 lần, trả về promise xong khi chữ tiếng Việt đã dùng được (hoặc lỗi thì bỏ qua)
let fontP = null;
function ensureFont() {
  if (fontP) return fontP;
  fontP = new Promise((resolve) => {
    if (typeof document === "undefined") return resolve();
    const l = document.createElement("link");
    l.rel = "stylesheet";
    l.href = FONT_HREF;
    l.onload = () => resolve();
    l.onerror = () => resolve();
    document.head.appendChild(l);
  }).then(() => {
    const f = typeof document !== "undefined" ? document.fonts : null;
    if (!f || !f.load) return undefined;
    return Promise.all([
      f.load('500 14px "Plus Jakarta Sans"', "Hệ thống đang được khắc phục"),
      f.load('400 13px "Plus Jakarta Sans"', "Đăng nhập, đăng ký tài khoản, trang nhiệm vụ và cửa hàng đã sửa xong"),
    ]).catch(() => {});
  });
  return fontP;
}
if (typeof window !== "undefined") ensureFont(); // bắt đầu tải ngay khi file này được nạp

// --outage-h    = chiều cao đầy đủ của thanh (đẩy nội dung trang xuống)
// --outage-vis  = phần thanh còn nhìn thấy trên màn hình (đẩy các thanh fixed xuống đúng bằng đó)
// --outage-left = bề rộng menu trái đang gắn cố định trên máy tính (thanh lùi sang phải để không bị menu đè)
// LƯU Ý: KHÔNG ép "top" cho thanh sticky. Thanh sticky nằm sẵn dưới thanh thông báo nhờ body padding,
// cuộn xuống tới mép trên thì tự dính ở top:0. Ép top cho sticky làm nó bị lệch gấp đôi.
const CSS = `
body{padding-top:var(--outage-h,0px)}
.fixed.top-0{top:var(--outage-vis,0px)!important}
.og .nav{top:var(--outage-vis,0px)!important}
@keyframes outageIn{from{opacity:0;transform:translate3d(0,-8px,0)}to{opacity:1;transform:none}}
.outage-bar{
  position:absolute;top:0;left:var(--outage-left,0px);right:0;z-index:20;box-sizing:border-box;overflow:hidden;
  background:#fff;
  border-bottom:1px solid #f1d4d0;
  font-family:"Plus Jakarta Sans","Be Vietnam Pro",system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;
  font-synthesis:none;-webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale;
  animation:outageIn .4s ease-out both;
}
.outage-bar::before{
  content:"";position:absolute;inset:0;pointer-events:none;
  background:repeating-linear-gradient(135deg,rgba(220,58,36,.07) 0,rgba(220,58,36,.07) 6px,transparent 6px,transparent 12px);
  -webkit-mask-image:linear-gradient(90deg,#000 0,rgba(0,0,0,.45) 16%,transparent 45%);
  mask-image:linear-gradient(90deg,#000 0,rgba(0,0,0,.45) 16%,transparent 45%);
}
.outage-in{position:relative;max-width:1100px;margin:0 auto;padding:9px 12px;display:flex;align-items:flex-start;gap:11px}
.outage-ico{flex:none;width:24px;height:24px;margin-top:1px;border-radius:7px;display:grid;place-items:center;background:#dc3a24}
.outage-body{flex:1;min-width:0}
.outage-title{margin:0;font-size:14px;font-weight:500;line-height:1.35;letter-spacing:0;color:#1c1c1c}
.outage-msg{margin:2px 0 0;font-size:12.5px;font-weight:400;line-height:1.5;letter-spacing:0;color:#6b6b6b}
.outage-link{color:#1c1c1c;font-weight:500;text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:2px;white-space:nowrap}
.outage-link:hover{opacity:.7}
.outage-close{flex:none;width:28px;height:28px;margin:-2px -4px 0 0;padding:0;border:0;border-radius:8px;background:transparent;color:#6b6b6b;display:grid;place-items:center;cursor:pointer;-webkit-tap-highlight-color:transparent}
.outage-close:hover{background:rgba(0,0,0,.06);color:#1c1c1c}
html.dark .outage-bar{background:#17120f;border-bottom-color:#4a2a26}
html.dark .outage-bar::before{
  background:repeating-linear-gradient(135deg,rgba(238,74,51,.13) 0,rgba(238,74,51,.13) 6px,transparent 6px,transparent 12px);
}
html.dark .outage-title,html.dark .outage-link{color:#f3f4f6}
html.dark .outage-msg{color:#a8a29e}
html.dark .outage-close{color:#a8a29e}
html.dark .outage-close:hover{background:rgba(255,255,255,.1);color:#f3f4f6}
@media (prefers-reduced-motion:reduce){.outage-bar{animation:none}}
`;

export default function OutageNotice() {
  const [active] = useState(() => Date.now() < ENDS);
  const [closed, setClosed] = useState(readClosed);
  const [ready, setReady] = useState(false);
  const ref = useRef(null);

  // Chờ trang tải xong (load + font) rồi mới hiện thanh; tối đa chờ MAX_WAIT_MS thì hiện luôn
  useEffect(() => {
    if (!active) return undefined;
    let dead = false;
    const timers = [];
    const later = (fn, ms) => timers.push(setTimeout(fn, ms));
    const reveal = () => {
      if (!dead) setReady(true);
    };
    const afterLoad = () => {
      const go = () => later(reveal, 250);
      const f = typeof document !== "undefined" ? document.fonts : null;
      Promise.all([ensureFont(), f && f.ready]).then(go, go);
    };

    later(reveal, MAX_WAIT_MS); // chốt chặn: không bao giờ bị mất thanh
    if (document.readyState === "complete") afterLoad();
    else window.addEventListener("load", afterLoad, { once: true });

    return () => {
      dead = true;
      timers.forEach(clearTimeout);
      window.removeEventListener("load", afterLoad);
    };
  }, [active]);

  const show = active && ready && !closed;

  // Đo chiều cao thanh + theo dõi cuộn trang để các thanh fixed trượt lên khi thanh thông báo trôi mất
  // (khi đóng thanh, cleanup bên dưới tự xóa các biến --outage-* nên trang trả về vị trí cũ)
  useLayoutEffect(() => {
    if (!show) return undefined;
    const el = ref.current;
    if (!el) return undefined;
    const root = document.documentElement;
    let raf = 0;
    const apply = () => {
      raf = 0;
      const h = el.offsetHeight;
      const y = window.scrollY || window.pageYOffset || 0;
      const vis = Math.min(h, Math.max(0, h - y));
      const pl = parseFloat(window.getComputedStyle(document.body).paddingLeft) || 0;
      root.style.setProperty("--outage-h", `${h}px`);
      root.style.setProperty("--outage-vis", `${vis}px`);
      root.style.setProperty("--outage-left", `${pl}px`);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(apply);
    };
    apply();
    let ro;
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(apply);
      ro.observe(el);
      ro.observe(document.body); // menu trái đóng/mở làm body đổi padding → cập nhật lại
    }
    window.addEventListener("resize", apply);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      if (raf) cancelAnimationFrame(raf);
      if (ro) ro.disconnect();
      window.removeEventListener("resize", apply);
      window.removeEventListener("scroll", onScroll);
      root.style.removeProperty("--outage-h");
      root.style.removeProperty("--outage-vis");
      root.style.removeProperty("--outage-left");
    };
  }, [show]);

  if (!show) return null;

  const close = () => {
    writeClosed();
    setClosed(true);
  };

  return (
    <>
      <style>{CSS}</style>
      <div ref={ref} role="alert" className="outage-bar">
        <div className="outage-in">
          <span aria-hidden="true" className="outage-ico">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 3 2 20h20L12 3z" />
              <path d="M12 10v4" />
              <path d="M12 17.2v.1" />
            </svg>
          </span>

          <div className="outage-body">
            <p className="outage-title">Hệ thống đang được khắc phục</p>
            <p className="outage-msg">
              Đăng nhập, đăng ký tài khoản, trang nhiệm vụ và cửa hàng đã sửa xong. Các chức năng
              còn lại tạm chưa dùng được, dự kiến mở lại khoảng 18/12/2026. Xu và tài khoản vẫn
              được giữ nguyên.{" "}
              <a className="outage-link" href={TIKTOK_GROUP} target="_blank" rel="noopener noreferrer">
                Tham gia nhóm TikTok
              </a>
            </p>
          </div>

          <button type="button" className="outage-close" onClick={close} aria-label="Đóng thông báo">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M6 6l12 12" />
              <path d="M18 6 6 18" />
            </svg>
          </button>
        </div>
      </div>
    </>
  );
}
