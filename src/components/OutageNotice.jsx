import React, { useState } from "react";

// Thông báo bảo trì tạm thời. KHÔNG dùng Supabase (vì Supabase đang bị khóa, thông báo lấy từ đó sẽ không hiện được).
// Tự ẩn sau thời điểm ENDS. Muốn tắt sớm: xóa dòng <OutageNotice /> trong src/main.jsx.
const ENDS = new Date("2026-12-19T00:00:00+07:00").getTime();
const KEY = "outage_notice_closed_v1";
const ZALO_GROUP = "https://zalo.me/g/zej5md2g8dcl5kaiig4u";

export default function OutageNotice() {
  const [open, setOpen] = useState(() => {
    if (Date.now() >= ENDS) return false;
    try {
      return sessionStorage.getItem(KEY) !== "1";
    } catch {
      return true;
    }
  });

  if (!open) return null;

  const close = () => {
    try {
      sessionStorage.setItem(KEY, "1");
    } catch {
      /* bỏ qua */
    }
    setOpen(false);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        height: "100dvh",
        zIndex: 2147483000,
        background: "rgba(0,0,0,.55)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: 360,
          background: "#0f1115",
          color: "#f1f5f9",
          borderRadius: 20,
          padding: 20,
          boxShadow: "0 20px 50px rgba(0,0,0,.5)",
          fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
        }}
      >
        <div style={{ fontSize: 32, lineHeight: 1 }}>🛠️</div>
        <h2 style={{ margin: "10px 0 6px", fontSize: 18, fontWeight: 700 }}>
          Hệ thống đang bảo trì
        </h2>
        <p style={{ margin: 0, fontSize: 14, lineHeight: 1.55, color: "#cbd5e1" }}>
          Máy chủ dữ liệu của web đang tạm thời quá tải, nên đăng nhập, đăng ký,
          làm nhiệm vụ và đổi thưởng chưa dùng được.
        </p>
        <p style={{ margin: "10px 0 0", fontSize: 14, lineHeight: 1.55, color: "#cbd5e1" }}>
          Dự kiến hoạt động lại từ khoảng ngày <b style={{ color: "#fff" }}>18/12/2026</b>.
        </p>
        <p
          style={{
            margin: "12px 0 0",
            padding: "10px 12px",
            borderRadius: 12,
            background: "rgba(56,189,248,.12)",
            color: "#bae6fd",
            fontSize: 13,
            lineHeight: 1.5,
          }}
        >
          Xu, tài khoản và lịch sử của bạn vẫn được giữ nguyên, không bị mất.
          Bạn chưa cần làm gì, cứ quay lại sau nhé.
        </p>
        <a
          href={ZALO_GROUP}
          target="_blank"
          rel="noopener noreferrer"
          style={{
            marginTop: 16,
            display: "block",
            textAlign: "center",
            textDecoration: "none",
            borderRadius: 12,
            padding: "11px 0",
            fontSize: 14,
            fontWeight: 600,
            background: "#0068ff",
            color: "#fff",
          }}
        >
          Cần hỗ trợ? Vào nhóm Zalo
        </a>
        <button
          onClick={close}
          style={{
            marginTop: 10,
            width: "100%",
            border: "1px solid rgba(255,255,255,.18)",
            borderRadius: 12,
            padding: "11px 0",
            fontSize: 14,
            fontWeight: 600,
            background: "transparent",
            color: "#f1f5f9",
            cursor: "pointer",
          }}
        >
          Đã hiểu
        </button>
      </div>
    </div>
  );
}
