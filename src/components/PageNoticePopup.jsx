// src/components/PageNoticePopup.jsx — popup "Thông báo" riêng cho từng trang (admin viết ở Admin → Thông báo theo trang)
// - Gắn 1 lần trong App.jsx; tự lấy thông báo đang bật của trang hiện tại (bảng page_notices), thông báo "all" hiện ở mọi trang.
// - "Đã hiểu" / nút X / chạm ra ngoài: không hiện lại trong phiên này. "Tắt trong hôm nay": ẩn đến hết ngày (giờ Việt Nam).
// - Admin sửa nội dung thì thông báo hiện lại cho mọi người (việc đã hiểu gắn theo lần sửa cuối).
// - Giao diện: thẻ trắng gọn, tông xanh giống các popup khác của web; mobile hiện sát đáy như bottom sheet. Không dùng backdrop-blur (nặng trên điện thoại).
import React, { useCallback, useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { Megaphone, X } from "lucide-react";
import { supabase } from "../lib/supabaseClient.js";
import { isNoticeHidden, pageKeyOf } from "../lib/noticePages.js";

const vnToday = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
const read = (store, k) => {
  try {
    return store.getItem(k);
  } catch {
    return null;
  }
};
const write = (store, k, v) => {
  try {
    store.setItem(k, v);
  } catch {
    /* trình duyệt chặn lưu trữ: bỏ qua */
  }
};

const seenKey = (n) => `pn_seen_${n.id}_${n.updated_at}`;
const hideKey = (n) => `pn_hide_${n.id}`;
const isSeen = (n) => read(sessionStorage, seenKey(n)) === "1" || read(localStorage, hideKey(n)) === vnToday();

export default function PageNoticePopup() {
  const { pathname } = useLocation();
  const [notice, setNotice] = useState(null);
  const key = pageKeyOf(pathname);
  const blocked = isNoticeHidden(pathname);

  useEffect(() => {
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
      const pick = ordered.find((n) => !isSeen(n));
      if (pick) setNotice(pick);
    })();
    return () => {
      alive = false;
    };
  }, [key, blocked]);

  const close = useCallback(() => {
    if (notice) write(sessionStorage, seenKey(notice), "1");
    setNotice(null);
  }, [notice]);

  const hideToday = () => {
    if (notice) write(localStorage, hideKey(notice), vnToday());
    setNotice(null);
  };

  // đóng bằng phím Esc khi popup đang mở
  useEffect(() => {
    if (!notice) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [notice, close]);

  if (!notice) return null;

  return (
    <div
      className="fixed inset-0 z-[80] flex items-end justify-center bg-black/45 px-3 pb-[max(env(safe-area-inset-bottom),12px)] sm:items-center sm:pb-3"
      role="dialog"
      aria-modal="true"
      aria-label={notice.title}
      onClick={close}
    >
      <div
        className="w-full max-w-sm overflow-hidden rounded-2xl bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="h-1 bg-gradient-to-r from-sky-400 to-blue-600" />

        <div className="px-4 pb-3 pt-3.5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-sky-50 text-blue-600">
              <Megaphone size={16} />
            </span>
            <h2 className="min-w-0 flex-1 break-words text-[16px] font-bold leading-snug text-slate-900">
              {notice.title}
            </h2>
            <button
              type="button"
              onClick={close}
              aria-label="Đóng"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-slate-400 active:bg-slate-100"
            >
              <X size={18} />
            </button>
          </div>

          <p className="mt-2.5 max-h-[40vh] overflow-y-auto whitespace-pre-line break-words text-[14px] leading-6 text-slate-600">
            {notice.body}
          </p>

          <div className="mt-3.5 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={hideToday}
              className="py-2 text-[13px] font-medium text-slate-400 active:text-slate-600"
            >
              Tắt trong hôm nay
            </button>
            <button
              type="button"
              onClick={close}
              className="rounded-full bg-gradient-to-r from-sky-400 to-blue-600 px-6 py-2 text-[14px] font-bold text-white shadow-sm shadow-sky-500/30 active:scale-95"
            >
              Đã hiểu
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
