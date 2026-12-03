// src/components/PageNoticePopup.jsx — popup "Thông báo" riêng cho từng trang (admin viết ở Admin → Thông báo trang)
// - Gắn 1 lần trong App.jsx; tự lấy thông báo đang bật của trang hiện tại (bảng page_notices), thông báo "all" hiện ở mọi trang.
// - "Đã hiểu" / nút X: không hiện lại trong phiên này (mở lại tab/app mới sẽ hiện lại). "Tắt trong hôm nay": ẩn đến hết ngày (giờ Việt Nam).
// - Admin sửa nội dung thì thông báo hiện lại cho mọi người (việc đã hiểu gắn theo lần sửa cuối).
// - Không dùng backdrop-blur (nặng trên điện thoại).
import React, { useCallback, useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { Calendar, Megaphone, X } from "lucide-react";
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

  // khóa cuộn trang nền + đóng bằng phím Esc khi popup đang mở
  useEffect(() => {
    if (!notice) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [notice, close]);

  if (!notice) return null;

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/70 px-4"
      role="dialog"
      aria-modal="true"
      aria-label={notice.title}
      onClick={close}
    >
      <div
        className="relative w-full max-w-md rounded-[28px] border border-yellow-400/40 bg-[#111214] p-5 text-white"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={close}
          aria-label="Đóng"
          className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/5 text-white active:scale-95"
        >
          <X size={20} />
        </button>

        <div className="flex items-center gap-3 pr-12">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-yellow-400/40 bg-yellow-400/10 text-yellow-300">
            <Megaphone size={22} />
          </span>
          <h2 className="min-w-0 break-words text-[21px] font-extrabold leading-tight">{notice.title}</h2>
        </div>

        <div className="mt-4 max-h-[45vh] overflow-y-auto rounded-2xl border border-white/10 bg-black/40 px-4 py-3.5">
          <p className="whitespace-pre-line break-words text-[16px] leading-7 text-zinc-100">{notice.body}</p>
        </div>

        <div className="mt-4 grid grid-cols-[1fr_auto] gap-3">
          <button
            type="button"
            onClick={hideToday}
            className="flex items-center justify-center gap-2 rounded-2xl border border-white/10 bg-white/5 px-3 py-3 text-[15px] font-semibold text-zinc-300 active:scale-[0.98]"
          >
            <Calendar size={17} /> Tắt trong hôm nay
          </button>
          <button
            type="button"
            onClick={close}
            className="rounded-2xl bg-yellow-300 px-7 py-3 text-[16px] font-extrabold text-slate-900 active:scale-[0.98]"
          >
            Đã hiểu
          </button>
        </div>
      </div>
    </div>
  );
}
