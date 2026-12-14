import React, { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";

// Thanh thông báo hệ thống tông màu nâu, nằm NGAY DƯỚI thanh đầu trang (TopHeader).
// - CHỈ HIỆN Ở TRANG CHỦ (/dashboard). Các trang khác (Nhiệm vụ, Cửa hàng, Ví...) dùng chung TopHeader nhưng KHÔNG hiện thanh này.
//   Muốn hiện thêm ở trang nào thì thêm đường dẫn đó vào SHOW_ON bên dưới.
// - Nằm theo luồng trang: kéo xuống thì thanh trôi lên mất cùng nội dung (thanh đầu trang vẫn dính mép trên).
// - Một trang dùng 2 TopHeader cùng lúc thì chỉ hiện 1 thanh.
// - Có nút X để đóng. Đóng rồi thì KHÔNG hiện lại nữa (nhớ lâu dài bằng localStorage) cho tới khi có thông báo mới.
//   => Muốn đăng thông báo mới: sửa nội dung bên dưới và ĐỔI NOTICE_ID, mọi người sẽ thấy lại thanh này.
// - Không có hạn tự ẩn: thanh hiện cho đến khi người dùng bấm X.
// - KHÔNG dùng Supabase (vì Supabase đang bị khóa, thông báo lấy từ đó sẽ không hiện được).
// - Muốn tắt hẳn: xóa <OutageNotice /> trong src/components/TopHeader.jsx.
const NOTICE_ID = "2026-12-bao-tri-dinh-ky-v2"; // đổi chuỗi này khi có thông báo mới
const NOTICE_TITLE = "Lịch bảo trì định kỳ";
const NOTICE_MSG =
  "Hằng tháng, hệ thống tạm ẩn nhiệm vụ vượt link rút gọn và tính năng Điểm danh để bảo trì. Trong thời gian này, bạn có thể làm nhiệm vụ Taskvn và Offerwall để tiếp tục nhận xu. Chúng tôi sẽ thông báo ngay khi các tính năng hoạt động trở lại.";
const SHOW_ON = ["/dashboard"]; // chỉ các đường dẫn này mới hiện thanh thông báo
const MAX_WAIT_MS = 3000;
const FONT_HREF = "https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600&display=swap";
const CLOSED_KEY = "notice-closed-id";

function readClosed() {
  try {
    return typeof localStorage !== "undefined" && localStorage.getItem(CLOSED_KEY) === NOTICE_ID;
  } catch {
    return false;
  }
}

function writeClosed() {
  try {
    localStorage.setItem(CLOSED_KEY, NOTICE_ID);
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
      f.load('600 14px "Plus Jakarta Sans"', NOTICE_TITLE),
      f.load('400 13px "Plus Jakarta Sans"', NOTICE_MSG),
    ]).catch(() => {});
  });
  return fontP;
}
if (typeof window !== "undefined") ensureFont(); // bắt đầu tải ngay khi file này được nạp

// Đã hiện 1 lần trong phiên này thì sang trang khác hiện ngay, không chờ lại (tránh nháy khi chuyển trang)
let revealedOnce = false;

const CSS = `
@keyframes outageIn{from{opacity:0}to{opacity:1}}
.outage-bar{
  position:relative;z-index:1;box-sizing:border-box;overflow:hidden;
  background:#fbf4ec;
  border-bottom:1px solid #e6d3bf;
  font-family:"Plus Jakarta Sans","Be Vietnam Pro",system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;
  font-synthesis:none;-webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale;
  animation:outageIn .3s ease-out both;
}
.outage-bar::before{
  content:"";position:absolute;inset:0;pointer-events:none;
  background:repeating-linear-gradient(135deg,rgba(139,90,43,.08) 0,rgba(139,90,43,.08) 6px,transparent 6px,transparent 12px);
  -webkit-mask-image:linear-gradient(90deg,#000 0,rgba(0,0,0,.45) 16%,transparent 45%);
  mask-image:linear-gradient(90deg,#000 0,rgba(0,0,0,.45) 16%,transparent 45%);
}
.outage-in{position:relative;max-width:448px;margin:0 auto;padding:9px 16px;display:flex;align-items:flex-start;gap:11px}
@media (min-width:768px){.outage-in{max-width:1024px}}
.outage-ico{flex:none;width:24px;height:24px;margin-top:1px;border-radius:7px;display:grid;place-items:center;background:#8b5a2b}
.outage-body{flex:1;min-width:0}
.outage-title{margin:0;font-size:14px;font-weight:600;line-height:1.35;letter-spacing:0;color:#3b2a1a}
.outage-msg{margin:2px 0 0;font-size:12.5px;font-weight:400;line-height:1.5;letter-spacing:0;color:#7a6652}
.outage-close{flex:none;width:28px;height:28px;margin:-2px -4px 0 0;padding:0;border:0;border-radius:8px;background:transparent;color:#7a6652;display:grid;place-items:center;cursor:pointer;-webkit-tap-highlight-color:transparent}
.outage-close:hover{background:rgba(59,42,26,.08);color:#3b2a1a}
html.dark .outage-bar{background:#1a1410;border-bottom-color:#4a3726}
html.dark .outage-bar::before{
  background:repeating-linear-gradient(135deg,rgba(196,142,84,.14) 0,rgba(196,142,84,.14) 6px,transparent 6px,transparent 12px);
}
html.dark .outage-ico{background:#a9753f}
html.dark .outage-title{color:#f5ebdf}
html.dark .outage-msg{color:#b9a58f}
html.dark .outage-close{color:#b9a58f}
html.dark .outage-close:hover{background:rgba(255,255,255,.1);color:#f5ebdf}
@media (prefers-reduced-motion:reduce){.outage-bar{animation:none}}
`;

export default function OutageNotice() {
  const { pathname } = useLocation();
  const onHome = SHOW_ON.includes(pathname.replace(/\/+$/, "") || "/");
  const [closed, setClosed] = useState(readClosed);
  const [ready, setReady] = useState(revealedOnce);
  const [mine, setMine] = useState(false);
  const me = useRef({});

  // Mỗi lúc chỉ 1 thanh được hiện (phòng khi 1 trang có 2 TopHeader)
  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    const token = me.current;
    if (!window.__nxxNoticeOwner) {
      window.__nxxNoticeOwner = token;
      setMine(true);
    }
    return () => {
      if (window.__nxxNoticeOwner === token) window.__nxxNoticeOwner = null;
      setMine(false);
    };
  }, []);

  // Chờ trang tải xong (load + font) rồi mới hiện thanh; tối đa chờ MAX_WAIT_MS thì hiện luôn
  useEffect(() => {
    if (closed || ready || !onHome) return undefined;
    let dead = false;
    const timers = [];
    const later = (fn, ms) => timers.push(setTimeout(fn, ms));
    const reveal = () => {
      revealedOnce = true;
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
  }, [closed, ready, onHome]);

  if (!onHome || closed || !ready || !mine) return null;

  const close = () => {
    writeClosed();
    setClosed(true);
  };

  return (
    <>
      <style>{CSS}</style>
      <div role="status" className="outage-bar">
        <div className="outage-in">
          <span aria-hidden="true" className="outage-ico">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="5" width="18" height="16" rx="2" />
              <path d="M3 10h18" />
              <path d="M8 3v4" />
              <path d="M16 3v4" />
            </svg>
          </span>

          <div className="outage-body">
            <p className="outage-title">{NOTICE_TITLE}</p>
            <p className="outage-msg">{NOTICE_MSG}</p>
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
