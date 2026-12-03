// src/components/PageNoticePopup.jsx — popup "Thông báo" riêng cho từng trang (admin viết ở Admin → Thông báo theo trang)
// - Gắn 1 lần trong App.jsx; tự lấy thông báo đang bật của trang hiện tại (bảng page_notices), thông báo "all" hiện ở mọi trang.
// - "Đã hiểu" / nút X / chạm ra ngoài chỉ đóng popup lúc này. Tải lại trang hoặc chuyển trang rồi quay lại thì VẪN hiện,
//   cho tới khi người dùng bấm "Tắt trong hôm nay" (ẩn đến hết ngày giờ Việt Nam).
// - Admin sửa nội dung thì thông báo hiện lại cho mọi người, kể cả người đã tắt trong hôm nay.
// - Hiệu ứng: nền mờ dần, hộp nảy nhẹ lên (có trễ ngắn để không giật), đóng cũng mờ dần; tôn trọng "giảm chuyển động".
// - Khi popup mở: khóa cuộn trang nền (tránh lộ khoảng trắng dưới đáy khi thanh địa chỉ trình duyệt co/giãn) + overlay cao đúng 100dvh.
// - Không dùng backdrop-blur (nặng trên điện thoại).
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

// chỉ "Tắt trong hôm nay" mới được nhớ; gắn theo lần sửa cuối của thông báo
const hideKey = (n) => `pn_hide_${n.id}_${n.updated_at}`;
const isHiddenToday = (n) => read(hideKey(n)) === vnToday();

const CLOSE_MS = 180;
const CSS = `
@keyframes pn-fade-in { from { opacity: 0 } to { opacity: 1 } }
@keyframes pn-fade-out { from { opacity: 1 } to { opacity: 0 } }
@keyframes pn-pop-in { from { opacity: 0; transform: translateY(14px) scale(.95) } to { opacity: 1; transform: none } }
@keyframes pn-pop-out { from { opacity: 1; transform: none } to { opacity: 0; transform: translateY(8px) scale(.97) } }
.pn-overlay { animation: pn-fade-in .25s ease-out both; }
.pn-card { animation: pn-pop-in .32s cubic-bezier(.2,.9,.3,1.1) .18s both; }
.pn-overlay.pn-out { animation: pn-fade-out ${CLOSE_MS}ms ease-in both; }
.pn-overlay.pn-out .pn-card { animation: pn-pop-out ${CLOSE_MS}ms ease-in both; }
@media (prefers-reduced-motion: reduce) {
  .pn-overlay, .pn-card, .pn-overlay.pn-out, .pn-overlay.pn-out .pn-card { animation: none !important; }
}
`;

export default function PageNoticePopup() {
  const { pathname } = useLocation();
  const [notice, setNotice] = useState(null);
  const [closing, setClosing] = useState(false);
  const timer = useRef(null);
  const key = pageKeyOf(pathname);
  const blocked = isNoticeHidden(pathname);

  useEffect(() => {
    clearTimeout(timer.current);
    setClosing(false);
    setNotice(null);
    if (blocked) return undefined;
    let alive = true;
    (async () => {
      const { data, error } = await supabase
        .from("page_notices")
        .select("id,page_key,title,body,updated_at")
        .eq("active", true)
        .in("page_key", [key, "all"])
        .order("updated_at", { ascending: false });
      if (!alive || error || !data?.length) return;
      // thông báo riêng của trang đứng trước, rồi tới thông báo "Tất cả các trang"
      const ordered = [...data.filter((n) => n.page_key === key), ...data.filter((n) => n.page_key === "all")];
      const pick = ordered.find((n) => !isHiddenToday(n));
      if (pick) setNotice(pick);
    })();
    return () => {
      alive = false;
      clearTimeout(timer.current);
    };
  }, [key, blocked]);

  // đóng có hiệu ứng mờ dần rồi mới gỡ khỏi màn hình
  const dismiss = useCallback(() => {
    if (closing) return;
    setClosing(true);
    timer.current = setTimeout(() => {
      setNotice(null);
      setClosing(false);
    }, CLOSE_MS);
  }, [closing]);

  const hideToday = () => {
    if (notice) write(hideKey(notice), vnToday());
    dismiss();
  };

  // khóa cuộn trang nền + đóng bằng phím Esc khi popup đang mở
  useEffect(() => {
    if (!notice) return undefined;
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
  }, [notice, dismiss]);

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
