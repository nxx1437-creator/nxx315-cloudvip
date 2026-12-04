import React, { useLayoutEffect, useRef, useState } from "react";

// Thanh thông báo lỗi hệ thống tạm thời, hiện ở trên cùng mọi trang (giống thanh "Services restricted" của Supabase).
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
      `}</style>
      <div
        ref={ref}
        role="alert"
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          right: 0,
          zIndex: 2147483000,
          display: "flex",
          alignItems: "flex-start",
          gap: 12,
          padding: "10px 14px",
          background: "#fff7f5",
          borderBottom: "1px solid #fecaca",
          color: "#1f2937",
          fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
          fontSize: 13,
          lineHeight: 1.45,
          boxShadow: "0 2px 10px rgba(0,0,0,.12)",
        }}
      >
        <span
          aria-hidden="true"
          style={{
            flexShrink: 0,
            width: 28,
            height: 28,
            borderRadius: 8,
            background: "#dc2626",
            color: "#fff",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontWeight: 800,
            fontSize: 16,
          }}
        >
          !
        </span>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontWeight: 700, fontSize: 14, color: "#b91c1c" }}>
            Hệ thống đang gặp lỗi nghiêm trọng
          </div>
          <div style={{ marginTop: 2 }}>
            Máy chủ dữ liệu của web đang bị giới hạn, nên đăng nhập, đăng ký, nhiệm vụ và đổi
            thưởng chưa dùng được. Chúng tôi đang xử lý, dự kiến hoạt động lại khoảng{" "}
            <b>18/12/2026</b>. Xu, tài khoản và lịch sử của bạn vẫn được giữ nguyên, không bị mất.{" "}
            <a
              href={ZALO_GROUP}
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: "#0068ff", fontWeight: 600, textDecoration: "underline" }}
            >
              Hỗ trợ qua nhóm Zalo
            </a>
          </div>
        </div>
      </div>
    </>
  );
}
