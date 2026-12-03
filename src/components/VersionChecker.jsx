import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import {
  isUpdateReady,
  onUpdateReady,
  applyUpdate,
  hardRefresh,
} from "../lib/updater";

const CHECK_MS = 60 * 1000;
const MIN_GAP_MS = 60 * 1000;
const GUARD_KEY = "last_update_reload";

// Không bao giờ reload ở các trang này (thanh toán, rút tiền, callback, các trang nhận thưởng...)
// Đang ở các trang này thì bản mới được giữ lại, chỉ áp dụng sau khi bạn chuyển sang trang khác.
// (Đã bỏ /tasks khỏi danh sách: trước đây trang Nhiệm vụ không bao giờ tự cập nhật. Thay bằng kiểm tra
// "vừa bấm Nhận link" ở hàm taskJustStarted bên dưới.)
const HARD_BUSY = /^\/(task\/callback|milestones|checkin|minigames|creator\/rewards|withdraw|cards|thanh-toan|nap-thanh-cong|onboarding|history\/order\/[^/]+\/not-received)/;
// Trang cửa hàng: chỉ áp dụng khi ẩn app/tab (không cắt ngang lúc đang điền form)
const SOFT_BUSY = /^\/store\//;

// Vừa bấm "Nhận link" trong 3 phút gần đây: trang Nhiệm vụ đang theo dõi lượt, đừng reload ngang
const TASK_BUSY_MS = 3 * 60 * 1000;
const taskJustStarted = () => {
  try {
    const t = +localStorage.getItem("pending_task_time") || 0;
    return Date.now() - t < TASK_BUSY_MS;
  } catch {
    return false;
  }
};

const isTyping = () => {
  const el = document.activeElement;
  return !!el && (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable);
};

export default function VersionChecker() {
  // đổi trang HOẶC đổi phần sau dấu ? (vd. mở danh sách theo dõi) đều là lúc an toàn để áp dụng bản mới
  const { pathname, search } = useLocation();
  const pathRef = useRef(pathname);
  const pendingRef = useRef(isUpdateReady());
  const first = useRef(true);
  pathRef.current = pathname;

  const tryApply = () => {
    if (!pendingRef.current) return;
    const path = pathRef.current;
    if (HARD_BUSY.test(path) || isTyping()) return;
    if (/^\/tasks/.test(path) && taskJustStarted()) return;
    if (SOFT_BUSY.test(path) && !document.hidden) return;
    try {
      const last = +sessionStorage.getItem(GUARD_KEY) || 0;
      if (Date.now() - last < MIN_GAP_MS) return;
      sessionStorage.setItem(GUARD_KEY, String(Date.now()));
    } catch {}
    // SW mới sẵn sàng -> áp dụng; chưa thì xóa SW + cache cũ rồi tải lại (không reload mù nữa)
    isUpdateReady() ? applyUpdate() : hardRefresh();
  };

  useEffect(() => {
    // Có bản mới -> áp dụng NGAY nếu đang ở lúc an toàn (không gõ chữ, không ở trang thanh toán/rút tiền/nhận thưởng...).
    // Lúc chưa an toàn thì giữ lại, sẽ áp dụng khi đổi trang / ẩn app / quay lại app.
    const off = onUpdateReady(() => {
      pendingRef.current = true;
      tryApply();
    });

    // Dự phòng khi không có SW (trình duyệt trong app, iOS...)
    const check = async () => {
      if (pendingRef.current) {
        tryApply(); // đang chờ mà trước đó bị chặn: thử lại mỗi phút
        return;
      }
      try {
        const r = await fetch(`/version.json?_=${Date.now()}`, { cache: "no-store" });
        const { version } = await r.json();
        if (version && version !== __BUILD_ID__) {
          pendingRef.current = true;
          tryApply();
        }
      } catch {}
    };
    check();
    // bản mới đã sẵn sàng từ trước khi component này gắn vào
    if (pendingRef.current) tryApply();
    const t = setInterval(check, CHECK_MS);

    const onVis = () => {
      if (document.hidden) tryApply();
      else {
        check(); // quay lại app -> kiểm tra bản mới ngay
        tryApply();
      }
    };
    document.addEventListener("visibilitychange", onVis);

    return () => { off(); clearInterval(t); document.removeEventListener("visibilitychange", onVis); };
  }, []);

  useEffect(() => {
    if (first.current) { first.current = false; return; }
    tryApply();
  }, [pathname, search]);

  return null;
}
