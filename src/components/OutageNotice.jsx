import React, { useEffect, useLayoutEffect, useRef, useState } from "react";

// Thanh thông báo lỗi hệ thống tạm thời, cố định ở trên cùng mọi trang (kiểu thanh cảnh báo của Supabase).
// - Hiện sau khi trang tải xong (sự kiện load + font) rồi mới trượt xuống nhẹ nhàng.
//   Có "chốt chặn" 3 giây: dù trang tải chưa xong (video/ảnh nặng) thì thanh vẫn hiện, không bao giờ bị mất.
// - Sọc chéo đỏ chỉ hiện nhẹ ở bên trái rồi mờ dần, phần còn lại nền trắng sạch (giống Supabase).
// - Bấm X: ẩn trên MỌI trang đến hết ngày hôm nay (giờ Việt Nam), sang ngày mới hiện lại. Lưu bằng localStorage.
// - KHÔNG dùng Supabase (vì Supabase đang bị khóa, thông báo lấy từ đó sẽ không hiện được).
// - Tự ẩn sau thời điểm ENDS. Muốn tắt hẳn: xóa <OutageNotice /> trong src/main.jsx.
const ENDS = new Date("2026-12-19T00:00:00+07:00").getTime();
const ZALO_GROUP = "https://zalo.me/g/zej5md2g8dcl5kaiig4u";
const DISMISS_KEY = "outage_notice_hidden_v2"; // đổi khóa mới để xóa trạng thái "đã đóng" cũ còn kẹt trong trình duyệt
const MAX_WAIT_MS = 3000;

const vnToday = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);

const readClosed = () => {
  try {
    return localStorage.getItem(DISMISS_KEY) === vnToday();
  } catch {
    return false;
  }
};

const CSS = `
body{padding-top:var(--outage-h,0px);transition:padding-top .35s cubic-bezier(.22,1,.36,1)}
.fixed.top-0,.sticky.top-0{top:var(--outage-h,0px)!important;transition:top .35s cubic-bezier(.22,1,.36,1)}
.og .nav{top:var(--outage-h,0px)!important}
@keyframes outageDown{from{opacity:0;transform:translate3d(0,-100%,0)}to{opacity:1;transform:none}}
.outage-bar{
  position:fixed;top:0;left:0;right:0;z-index:2147483000;box-sizing:border-box;overflow:hidden;
  background:#fff;
  border-bottom:1px solid #f4c7c3;
  box-shadow:0 6px 18px -10px rgba(220,58,36,.3);
  font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;
  animation:outageDown .55s cubic-bezier(.22,1,.36,1) both;
}
/* sọc chéo đỏ nhạt, chỉ đậm ở mép trái rồi mờ hẳn */
.outage-bar::before{
  content:"";position:absolute;inset:0;pointer-events:none;
  background:repeating-linear-gradient(135deg,rgba(220,58,36,.13) 0,rgba(220,58,36,.13) 6px,transparent 6px,transparent 12px);
  -webkit-mask-image:linear-gradient(90deg,#000 0,rgba(0,0,0,.5) 18%,transparent 52%);
  mask-image:linear-gradient(90deg,#000 0,rgba(0,0,0,.5) 18%,transparent 52%);
}
.outage-in{position:relative;max-width:1100px;margin:0 auto;padding:11px 12px 11px 14px;display:flex;align-items:flex-start;gap:12px}
.outage-ico{
  flex:none;width:30px;height:30px;border-radius:9px;display:grid;place-items:center;
  background:linear-gradient(180deg,#ee4a33,#d3351f);
  box-shadow:0 1px 2px rgba(180,30,10,.4),inset 0 1px 0 rgba(255,255,255,.25);
}
.outage-body{flex:1;min-width:0}
.outage-title{margin:0;font-size:14px;font-weight:650;line-height:1.3;letter-spacing:-.01em;color:#111827}
.outage-msg{margin:2px 0 0;font-size:13px;line-height:1.5;color:#4b5563}
.outage-link{color:#111827;font-weight:600;text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:3px;white-space:nowrap}
.outage-link:hover{opacity:.7}
.outage-x{
  flex:none;width:28px;height:28px;border:0;border-radius:8px;background:transparent;color:#6b7280;
  display:grid;place-items:center;cursor:pointer;transition:background .15s,color .15s;
}
.outage-x:hover{background:rgba(0,0,0,.06);color:#111827}
.outage-x:active{transform:scale(.94)}
html.dark .outage-bar{
  background:#17120f;
  border-bottom-color:#4a2a26;
  box-shadow:0 6px 18px -10px rgba(0,0,0,.7);
}
html.dark .outage-bar::before{
  background:repeating-linear-gradient(135deg,rgba(238,74,51,.16) 0,rgba(238,74,51,.16) 6px,transparent 6px,transparent 12px);
}
html.dark .outage-title,html.dark .outage-link{color:#f3f4f6}
html.dark .outage-msg{color:#a8a29e}
html.dark .outage-x{color:#a8a29e}
html.dark .outage-x:hover{background:rgba(255,255,255,.08);color:#f3f4f6}
@media (prefers-reduced-motion:reduce){
  .outage-bar{animation:none}
  body,.fixed.top-0,.sticky.top-0{transition:none!important}
}
`;

export default function OutageNotice() {
  const [active] = useState(() => Date.now() < ENDS);
  const [closed, setClosed] = useState(readClosed);
  const [ready, setReady] = useState(false);
  const ref = useRef(null);

  // Đồng bộ: đóng ở tab này thì các tab khác cũng ẩn theo
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === DISMISS_KEY) setClosed(readClosed());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  // Chờ trang tải xong (load + font) rồi mới hiện thanh; tối đa chờ MAX_WAIT_MS thì hiện luôn
  useEffect(() => {
    if (!active || closed) return undefined;
    let dead = false;
    const timers = [];
    const later = (fn, ms) => timers.push(setTimeout(fn, ms));
    const reveal = () => {
      if (!dead) setReady(true);
    };
    const afterLoad = () => {
      const go = () => later(reveal, 250);
      const f = typeof document !== "undefined" ? document.fonts : null;
      if (f && f.ready) f.ready.then(go, go);
      else go();
    };

    later(reveal, MAX_WAIT_MS); // chốt chặn: không bao giờ bị mất thanh
    if (document.readyState === "complete") afterLoad();
    else window.addEventListener("load", afterLoad, { once: true });

    return () => {
      dead = true;
      timers.forEach(clearTimeout);
      window.removeEventListener("load", afterLoad);
    };
  }, [active, closed]);

  const show = active && !closed && ready;

  // Đo chiều cao thanh để đẩy nội dung trang xuống, không bị che.
  useLayoutEffect(() => {
    if (!show) return undefined;
    const el = ref.current;
    if (!el) return undefined;
    const root = document.documentElement;
    const apply = () => root.style.setProperty("--outage-h", `${el.offsetHeight}px`);
    apply();
    let ro;
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(apply);
      ro.observe(el);
    }
    window.addEventListener("resize", apply);
    return () => {
      if (ro) ro.disconnect();
      window.removeEventListener("resize", apply);
      root.style.removeProperty("--outage-h");
    };
  }, [show]);

  const close = () => {
    try {
      localStorage.setItem(DISMISS_KEY, vnToday());
    } catch {
      /* bỏ qua */
    }
    setClosed(true);
  };

  if (!show) return null;

  return (
    <>
      <style>{CSS}</style>
      <div ref={ref} role="alert" className="outage-bar">
        <div className="outage-in">
          <span aria-hidden="true" className="outage-ico">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 3 2 20h20L12 3z" />
              <path d="M12 10v4" />
              <path d="M12 17.2v.1" />
            </svg>
          </span>

          <div className="outage-body">
            <p className="outage-title">Hệ thống đang gặp lỗi nghiêm trọng</p>
            <p className="outage-msg">
              Đăng nhập và nhiệm vụ tạm chưa dùng được, dự kiến mở lại khoảng 18/12/2026. Xu và
              tài khoản của bạn vẫn được giữ nguyên.{" "}
              <a className="outage-link" href={ZALO_GROUP} target="_blank" rel="noopener noreferrer">
                Hỗ trợ qua Zalo
              </a>
            </p>
          </div>

          <button type="button" className="outage-x" onClick={close} aria-label="Đóng thông báo">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>
    </>
  );
}
