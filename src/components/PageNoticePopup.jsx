// src/components/PageNoticePopup.jsx — popup "Thông báo" riêng cho từng trang (admin viết ở Admin → Thông báo theo trang)
// - Gắn 1 lần trong App.jsx. Danh sách thông báo đang bật được tải 1 lần ngay khi web khởi động (song song với việc tải trang)
//   và lưu cache trong máy → vào trang là popup hiện LIỀN, không phải chờ nội dung trang tải xong; cache tự cập nhật ngầm.
// - Thông báo của trang hiện tại hiện trước, rồi tới thông báo "Tất cả các trang" ("all").
// - "Đã hiểu" / nút X / chạm ra ngoài chỉ đóng popup lúc này. Tải lại trang hoặc chuyển trang rồi quay lại thì VẪN hiện,
//   cho tới khi người dùng bấm "Tắt trong hôm nay" (ẩn đến hết ngày giờ Việt Nam).
// - Admin sửa nội dung thì thông báo hiện lại cho mọi người, kể cả người đã tắt trong hôm nay.
// - Hiệu ứng: nền mờ dần, hộp nảy nhẹ lên, đóng cũng mờ dần; tôn trọng "giảm chuyển động".
// - Khi popup mở: khóa cuộn trang nền + overlay cao đúng 100dvh (tránh lộ khoảng trắng dưới đáy). Không dùng backdrop-blur.
import React, { useCallback, useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { Calendar, Megaphone, X } from "lucide-react";
import { supabase } from "../lib/supabaseClient.js";
import { isNoticeHidden, pageKeyOf } from "../lib/noticePages.js";

const vnToday = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
const read = (k) => {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
};
const write = (k, v) => {
  try {
    localStorage.setItem(k, v);
  } catch {
    /* trình duyệt chặn lưu trữ: bỏ qua */
  }
};

/* ---------- Kho thông báo dùng chung (tải sớm + cache) ---------- */
const CACHE_KEY = "pn_cache_v1";
const REFRESH_MS = 60_000;

let notices = (() => {
  try {
    const v = JSON.parse(read(CACHE_KEY) || "[]");
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
})();
let lastFetch = 0;
let inflight = null;
const listeners = new Set();

function refreshNotices(force = false) {
  if (inflight) return inflight;
  if (!force && Date.now() - lastFetch < REFRESH_MS) return Promise.resolve();
  inflight = (async () => {
    try {
      const { data, error } = await supabase
        .from("page_notices")
        .select("id,page_key,title,body,updated_at")
        .eq("active", true)
        .order("updated_at", { ascending: false });
      if (error || !Array.isArray(data)) return;
      lastFetch = Date.now();
      notices = data;
      write(CACHE_KEY, JSON.stringify(data));
      listeners.forEach((fn) => fn());
    } catch {
      /* mất mạng: dùng cache cũ */
    } finally {
      inflight = null;
    }
  })();
  return inflight;
}

// bắt đầu tải ngay khi file này được nạp (trước cả lúc React vẽ xong trang)
if (typeof window !== "undefined") refreshNotices(true);

// chỉ "Tắt trong hôm nay" mới được nhớ; gắn theo lần sửa cuối của thông báo
const hideKey = (n) => `pn_hide_${n.id}_${n.updated_at}`;
const isHiddenToday = (n) => read(hideKey(n)) === vnToday();

// thông báo riêng của trang đứng trước, rồi tới thông báo "Tất cả các trang"
function pickNotice(key) {
  const ordered = [...notices.filter((n) => n.page_key === key), ...notices.filter((n) => n.page_key === "all")];
  return ordered.find((n) => !isHiddenToday(n)) || null;
}

const CLOSE_MS = 180;
const CSS = `
@keyframes pn-fade-in { from { opacity: 0 } to { opacity: 1 } }
@keyframes pn-fade-out { from { opacity: 1 } to { opacity: 0 } }
@keyframes pn-pop-in { from { opacity: 0; transform: translateY(14px) scale(.95) } to { opacity: 1; transform: none } }
@keyframes pn-pop-out { from { opacity: 1; transform: none } to { opacity: 0; transform: translateY(8px) scale(.97) } }
.pn-overlay { animation: pn-fade-in .2s ease-out both; }
.pn-card { animation: pn-pop-in .3s cubic-bezier(.2,.9,.3,1.1) .04s both; }
.pn-overlay.pn-out { animation: pn-fade-out ${CLOSE_MS}ms ease-in both; }
.pn-overlay.pn-out .pn-card { animation: pn-pop-out ${CLOSE_MS}ms ease-in both; }
@media (prefers-reduced-motion: reduce) {
  .pn-overlay, .pn-card, .pn-overlay.pn-out, .pn-overlay.pn-out .pn-card { animation: none !important; }
}
`;

export default function PageNoticePopup() {
  const { pathname } = useLocation();
  const [, setTick] = useState(0); // báo render lại khi kho thông báo cập nhật
  const [closedPath, setClosedPath] = useState(null); // trang đã bấm đóng (rời trang là reset)
  const [frozen, setFrozen] = useState(null); // thông báo đang mờ dần khi đóng
  const timer = useRef(null);
  const key = pageKeyOf(pathname);
  const blocked = isNoticeHidden(pathname);

  // theo dõi kho thông báo + làm mới ngầm khi quay lại tab
  useEffect(() => {
    const fn = () => setTick((t) => t + 1);
    listeners.add(fn);
    refreshNotices(false);
    const onVisible = () => {
      if (!document.hidden) refreshNotices(false);
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      listeners.delete(fn);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  // đổi trang: bỏ trạng thái đã đóng, làm mới ngầm (nếu đã quá 60 giây)
  useEffect(() => {
    clearTimeout(timer.current);
    setFrozen(null);
    setClosedPath(null);
    refreshNotices(false);
  }, [pathname]);

  const current = blocked || closedPath === pathname ? null : pickNotice(key);
  const notice = frozen || current;
  const closing = Boolean(frozen);

  const dismiss = useCallback(() => {
    if (frozen || !current) return;
    setFrozen(current);
    timer.current = setTimeout(() => {
      setFrozen(null);
      setClosedPath(pathname);
    }, CLOSE_MS);
  }, [frozen, current, pathname]);

  const hideToday = () => {
    if (!notice || closing) return;
    write(hideKey(notice), vnToday());
    dismiss();
  };

  // khóa cuộn trang nền + đóng bằng phím Esc khi popup đang mở
  const open = Boolean(notice);
  useEffect(() => {
    if (!open) return undefined;
    const html = document.documentElement;
    const prevBody = document.body.style.overflow;
    const prevHtml = html.style.overflow;
    document.body.style.overflow = "hidden";
    html.style.overflow = "hidden";
    const onKey = (e) => {
      if (e.key === "Escape") dismiss();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevBody;
      html.style.overflow = prevHtml;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, dismiss]);

  useEffect(() => () => clearTimeout(timer.current), []);

  if (!notice) return null;

  return (
    <div
      className={`pn-overlay${closing ? " pn-out" : ""} fixed inset-x-0 top-0 z-[80] flex items-center justify-center overflow-hidden bg-black/60 px-4`}
      style={{ height: "100dvh", minHeight: "100%" }}
      role="dialog"
      aria-modal="true"
      aria-label={notice.title}
      onClick={dismiss}
      onTouchMove={(e) => {
        // chặn kéo trang nền xuyên qua lớp phủ (trừ khung nội dung có thể cuộn)
        if (e.target === e.currentTarget) e.preventDefault();
      }}
    >
      <style>{CSS}</style>
      <div
        className="pn-card relative w-full max-w-[22rem] rounded-3xl border border-sky-300/70 bg-white p-4 shadow-2xl dark:border-sky-400/30 dark:bg-[#111418]"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={dismiss}
          aria-label="Đóng"
          className="absolute right-3.5 top-3.5 flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-slate-50 text-slate-600 active:scale-95 dark:border-white/10 dark:bg-white/5 dark:text-slate-200"
        >
          <X size={18} />
        </button>

        <div className="flex items-center gap-3 pr-11">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-sky-300/80 bg-sky-50 text-blue-600 dark:border-sky-400/30 dark:bg-sky-400/10 dark:text-sky-300">
            <Megaphone size={20} />
          </span>
          <h2 className="min-w-0 break-words text-[18px] font-extrabold leading-tight text-slate-900 dark:text-white">
            {notice.title}
          </h2>
        </div>

        <div className="mt-3.5 max-h-[40vh] overflow-y-auto overscroll-contain rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 dark:border-white/10 dark:bg-black/30">
          <p className="whitespace-pre-line break-words text-[15px] leading-6 text-slate-700 dark:text-slate-200">
            {notice.body}
          </p>
        </div>

        <div className="mt-3.5 grid grid-cols-[1.35fr_1fr] gap-2.5">
          <button
            type="button"
            onClick={hideToday}
            className="flex h-11 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-200 bg-slate-50 px-2 text-[14px] font-semibold text-slate-500 active:scale-[0.98] dark:border-white/10 dark:bg-white/5 dark:text-slate-300"
          >
            <Calendar size={16} className="shrink-0" /> Tắt trong hôm nay
          </button>
          <button
            type="button"
            onClick={dismiss}
            className="h-11 rounded-xl bg-gradient-to-r from-sky-400 to-blue-600 text-[15px] font-extrabold text-white shadow-md shadow-sky-500/30 active:scale-[0.98]"
          >
            Đã hiểu
          </button>
        </div>
      </div>
    </div>
  );
}
