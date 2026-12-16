import "./lib/appTheme.js"; // áp dụng giao diện trắng/đen ngay khi tải trang (trước khi vẽ), để tải lại không bị về trắng
import "./lib/avatarFallback.js"; // avatar lỗi tải → tự dùng avatar mặc định
import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.jsx";
import "./index.css";
import "./styles/darkModeExtra.css";
import "./styles/darkSkeleton.css";
import "./styles/walletFont.css";
import { initUpdater, hardRefresh } from "./lib/updater";

initUpdater();

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(error) {
    return { error };
  }
  componentDidCatch(error, info) {
    console.error("🔥 React Error:", error, info);
  }
  render() {
    if (this.state.error) {
      return (
        <div style={{ padding: 20, fontFamily: "monospace" }}>
          <h2 style={{ color: "red" }}>🔥 LỖI REACT</h2>
          <pre
            style={{
              background: "#f1f5f9",
              padding: 12,
              borderRadius: 8,
              fontSize: 11,
              whiteSpace: "pre-wrap",
            }}
          >
            {this.state.error.message}
            {"\n\n"}
            {this.state.error.stack}
          </pre>
        </div>
      );
    }
    return this.props.children;
  }
}

// Thanh thông báo hệ thống (OutageNotice) nằm trong src/components/TopHeader.jsx, ngay dưới thanh đầu trang.
ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>
);

// Lỗi tải file JS (thường do service worker giữ bản cũ sau deploy):
// chỉ reload 1 lần / 30 giây, xóa service worker + cache cũ trước khi reload.
window.addEventListener("vite:preloadError", async (e) => {
  const KEY = "preload_reload_at";
  try {
    const last = Number(sessionStorage.getItem(KEY) || 0);
    // Đã thử trong 30 giây qua: KHÔNG chặn lỗi, để ErrorBoundary hiện lỗi thật thay vì "reading 'default'"
    if (Date.now() - last < 30000) return;
    sessionStorage.setItem(KEY, String(Date.now()));
  } catch {}
  // Chỉ chặn lỗi khi chắc chắn sẽ tự dọn cache và tải lại ngay bên dưới
  e.preventDefault();
  try {
    const regs = (await navigator.serviceWorker?.getRegistrations?.()) || [];
    await Promise.all(regs.map((r) => r.unregister()));
    const keys = await caches.keys();
    await Promise.all(keys.map((k) => caches.delete(k)));
  } catch {}
  window.location.reload();
});

// File CSS không tải được (404 sau deploy / cache cũ) thì JS vẫn chạy nhưng trang mất hết giao diện
// (menu thành nút xám trơn). Biến --accent-500 luôn có trong src/index.css (:root),
// nên nếu sau khi tải xong mà biến này trống = CSS chưa áp dụng → dọn cache + tải lại.
// Chỉ tự tải lại TỐI ĐA 1 LẦN mỗi phiên (sessionStorage) để không bao giờ bị tải lại liên tục.
window.addEventListener("load", () => {
  setTimeout(() => {
    try {
      const KEY = "css_recover_once";
      const v = getComputedStyle(document.documentElement).getPropertyValue("--accent-500").trim();
      if (v) {
        // CSS bình thường: cho phép tự sửa lại ở lần mất CSS sau
        sessionStorage.removeItem(KEY);
        return;
      }
      if (sessionStorage.getItem(KEY)) return;
      sessionStorage.setItem(KEY, "1");
      hardRefresh();
    } catch {}
  }, 1500);
});
