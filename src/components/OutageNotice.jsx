import React, { useEffect, useLayoutEffect, useRef, useState } from "react";

// Thanh thông báo lỗi hệ thống tạm thời ở trên cùng trang (kiểu thanh cảnh báo của Supabase).
// - Nằm theo trang: kéo xuống thì thanh trôi lên mất cùng nội dung, không dính cố định.
//   Các thanh menu cố định của web tự trượt lên sát mép trên khi thanh thông báo trôi khỏi màn hình.
// - Gọn: icon phẳng nhỏ, chữ nhỏ, ít khoảng đệm; sọc đỏ chỉ hiện nhẹ ở bên trái rồi mờ dần.
// - Hiện sau khi trang tải xong (load + font), có chốt chặn 3 giây để không bao giờ bị mất.
// - Không có nút đóng và không lưu gì vào máy: tải lại trang là thanh hiện lại.
// - KHÔNG dùng Supabase (vì Supabase đang bị khóa, thông báo lấy từ đó sẽ không hiện được).
// - Tự ẩn sau thời điểm ENDS. Muốn tắt hẳn: xóa <OutageNotice /> trong src/main.jsx.
const ENDS = new Date("2026-12-19T00:00:00+07:00").getTime();
const ZALO_GROUP = "https://zalo.me/g/zej5md2g8dcl5kaiig4u";
const MAX_WAIT_MS = 3000;

// --outage-h   = chiều cao đầy đủ của thanh (đẩy nội dung trang xuống)
// --outage-vis = phần thanh còn nhìn thấy trên màn hình (đẩy các thanh cố định xuống đúng bằng đó)
const CSS = `
body{padding-top:var(--outage-h,0px)}
.fixed.top-0,.sticky.top-0{top:var(--outage-vis,0px)!important}
.og .nav{top:var(--outage-vis,0px)!important}
@keyframes outageIn{from{opacity:0;transform:translate3d(0,-8px,0)}to{opacity:1;transform:none}}
.outage-bar{
  position:absolute;top:0;left:0;right:0;z-index:2147483000;box-sizing:border-box;overflow:hidden;
  background:#fff;
  border-bottom:1px solid #f1d4d0;
  font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;
  animation:outageIn .4s ease-out both;
}
.outage-bar::before{
  content:"";position:absolute;inset:0;pointer-events:none;
  background:repeating-linear-gradient(135deg,rgba(220,58,36,.09) 0,rgba(220,58,36,.09) 6px,transparent 6px,transparent 12px);
  -webkit-mask-image:linear-gradient(90deg,#000 0,rgba(0,0,0,.45) 16%,transparent 45%);
  mask-image:linear-gradient(90deg,#000 0,rgba(0,0,0,.45) 16%,transparent 45%);
}
.outage-in{position:relative;max-width:1100px;margin:0 auto;padding:8px 12px;display:flex;align-items:flex-start;gap:10px}
.outage-ico{flex:none;width:24px;height:24px;margin-top:1px;border-radius:7px;display:grid;place-items:center;background:#dc3a24}
.outage-body{flex:1;min-width:0}
.outage-title{margin:0;font-size:13.5px;font-weight:600;line-height:1.3;color:#111827}
.outage-msg{margin:1px 0 0;font-size:12.5px;line-height:1.4;color:#6b7280}
.outage-link{color:#111827;font-weight:600;text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:2px;white-space:nowrap}
.outage-link:hover{opacity:.7}
html.dark .outage-bar{background:#17120f;border-bottom-color:#4a2a26}
html.dark .outage-bar::before{
  background:repeating-linear-gradient(135deg,rgba(238,74,51,.13) 0,rgba(238,74,51,.13) 6px,transparent 6px,transparent 12px);
}
html.dark .outage-title,html.dark .outage-link{color:#f3f4f6}
html.dark .outage-msg{color:#a8a29e}
@media (prefers-reduced-motion:reduce){.outage-bar{animation:none}}
`;

export default function OutageNotice() {
  const [active] = useState(() => Date.now() < ENDS);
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
  }, [active]);

  const show = active && ready;

  // Đo chiều cao thanh + theo dõi cuộn trang để các thanh cố định trượt lên khi thanh thông báo trôi mất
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
      root.style.setProperty("--outage-h", `${h}px`);
      root.style.setProperty("--outage-vis", `${vis}px`);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(apply);
    };
    apply();
    let ro;
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(apply);
      ro.observe(el);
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
    };
  }, [show]);

  if (!show) return null;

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
            <p className="outage-title">Hệ thống đang gặp lỗi nghiêm trọng</p>
            <p className="outage-msg">
              Đăng nhập và nhiệm vụ tạm chưa dùng được, dự kiến mở lại khoảng 18/12/2026. Xu và
              tài khoản vẫn được giữ nguyên.{" "}
              <a className="outage-link" href={ZALO_GROUP} target="_blank" rel="noopener noreferrer">
                Hỗ trợ qua Zalo
              </a>
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
