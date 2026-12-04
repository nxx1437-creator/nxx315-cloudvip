import React, { useLayoutEffect, useRef, useState } from "react";

// Thanh thông báo lỗi hệ thống tạm thời, cố định ở trên cùng mọi trang (kiểu thanh "Services restricted" của Supabase).
// KHÔNG dùng Supabase (vì Supabase đang bị khóa, thông báo lấy từ đó sẽ không hiện được).
// Tự ẩn sau thời điểm ENDS. Muốn tắt sớm: xóa dòng <OutageNotice /> trong src/main.jsx.
const ENDS = new Date("2026-12-19T00:00:00+07:00").getTime();
const ZALO_GROUP = "https://zalo.me/g/zej5md2g8dcl5kaiig4u";

export default function OutageNotice() {
  const [show] = useState(() => Date.now() < ENDS);
  const ref = useRef(null);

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

  if (!show) return null;

  return (
    <>
      <style>{`
        body{padding-top:var(--outage-h,0px)}
        .fixed.top-0,.sticky.top-0{top:var(--outage-h,0px)!important}
        .og .nav{top:var(--outage-h,0px)!important}
        @keyframes outageRise{from{opacity:0;transform:translate3d(0,16px,0)}to{opacity:1;transform:none}}
        .outage-bar{animation:outageRise .5s cubic-bezier(.22,1,.36,1) both}
        @media (prefers-reduced-motion:reduce){.outage-bar{animation:none}}
      `}</style>
      <div
        ref={ref}
        role="alert"
        className="outage-bar"
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          right: 0,
          zIndex: 2147483000,
          display: "flex",
          alignItems: "flex-start",
          gap: 10,
          padding: "9px 12px",
          background:
            "repeating-linear-gradient(135deg,#fff 0,#fff 7px,#fdf3f1 7px,#fdf3f1 14px)",
          borderBottom: "1px solid #f4c7c3",
          color: "#6b7280",
          fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
          fontSize: 12.5,
          lineHeight: 1.4,
        }}
      >
        <span
          aria-hidden="true"
          style={{
            flexShrink: 0,
            width: 24,
            height: 24,
            borderRadius: 7,
            background: "#dc3a24",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 3 2 20h20L12 3z" />
            <path d="M12 10v4" />
            <path d="M12 17.2v.1" />
          </svg>
        </span>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontWeight: 600, fontSize: 14, lineHeight: 1.25, color: "#111827" }}>
            Hệ thống đang gặp lỗi nghiêm trọng
          </div>
          <div style={{ marginTop: 1 }}>
            Đăng nhập và nhiệm vụ tạm chưa dùng được, dự kiến mở lại khoảng 18/12/2026. Xu và
            tài khoản của bạn vẫn được giữ nguyên.{" "}
            <a
              href={ZALO_GROUP}
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: "#111827", textDecoration: "underline", textUnderlineOffset: 2 }}
            >
              Hỗ trợ qua Zalo
            </a>
          </div>
        </div>
      </div>
    </>
  );
}
