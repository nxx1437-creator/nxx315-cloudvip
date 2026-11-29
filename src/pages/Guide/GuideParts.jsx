import React from "react";
import { Link } from "react-router-dom";
import { Tag, Star, Clock, CalendarDays, Eye, MessageCircle, BookOpen } from "lucide-react";
import { DISCORD_URL } from "./guideMeta.js";

/* Thẻ vuông vức (bo nhẹ 12px) như ảnh mẫu, viền rõ */
export const CARD =
  "rounded-xl border border-slate-300 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900";

/* Ảnh bìa: có cover thì hiện ảnh, không thì nền trung tính + biểu tượng */
export function Cover({ a, natural = false, children }) {
  if (a.cover) {
    return (
      <div className="relative bg-slate-100 dark:bg-slate-800">
        <img
          src={a.cover}
          alt=""
          loading="lazy"
          className={natural ? "block w-full" : "block h-36 w-full object-cover"}
        />
        {children}
      </div>
    );
  }
  return (
    <div
      className={`relative flex items-center justify-center overflow-hidden bg-slate-100 dark:bg-slate-800 ${
        natural ? "h-44" : "h-28"
      }`}
    >
      <BookOpen size={36} className="text-slate-300 dark:text-slate-600" />
      {children}
    </div>
  );
}

export function TagPill({ children }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-[12px] font-bold text-slate-800 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100">
      <Tag size={11} fill="currentColor" className="text-emerald-600 dark:text-emerald-300" />
      {children}
    </span>
  );
}

export function PinBadge({ text = "Ghim" }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md bg-amber-400 px-2.5 py-1 text-[12px] font-extrabold uppercase text-slate-900">
      <Star size={11} fill="currentColor" />
      {text}
    </span>
  );
}

export function SectionTitle({ icon, color = "", children }) {
  return (
    <h2
      className={`mb-3 flex items-center gap-2 text-[16px] font-extrabold ${
        color || "text-slate-900 dark:text-white"
      }`}
    >
      {icon}
      {children}
    </h2>
  );
}

/* views: số lượt xem. showDate: hiện ngày thay cho "phút đọc" (dùng ở bài liên quan) */
export function ArticleCard({ a, views = 0, showDate = false }) {
  return (
    <Link
      to={`/guide/${a.id}`}
      className={`guide-card block overflow-hidden ${CARD} ${
        a.pinned ? "!border-amber-400 dark:!border-amber-400/60" : ""
      }`}
    >
      <Cover a={a}>
        <div className="absolute left-3 top-3">
          <TagPill>{a.category}</TagPill>
        </div>
        {a.pinned && (
          <div className="absolute right-3 top-3">
            <PinBadge />
          </div>
        )}
      </Cover>

      <div className="border-t border-slate-200 p-4 dark:border-slate-700">
        <h3 className="text-[17px] font-bold leading-snug text-slate-900 dark:text-white">
          {a.title}
        </h3>
        <p className="guide-clamp-2 mt-1.5 text-[14px] leading-5 text-slate-600 dark:text-slate-300">
          {a.description}
        </p>
        <div className="mt-3 flex items-center justify-between border-t border-slate-200 pt-3 text-[13px] text-slate-600 dark:border-slate-700 dark:text-slate-300">
          <span className="inline-flex items-center gap-1.5">
            {showDate ? <CalendarDays size={14} /> : <Clock size={14} />}
            {showDate ? a.date : `${a.minutes} phút đọc`}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Eye size={14} />
            {Number(views || 0).toLocaleString("vi-VN")}
          </span>
        </div>
      </div>
    </Link>
  );
}

/* Khối hỗ trợ: có link Discord thì hiện Discord, chưa có thì hiện Chat AI */
export function SupportCTA() {
  return (
    <div className={`${CARD} p-5`}>
      <h3 className="text-[17px] font-bold leading-snug text-slate-900 dark:text-white">
        Bạn vẫn còn thắc mắc?
      </h3>
      <p className="mt-1.5 text-[14px] leading-5 text-slate-600 dark:text-slate-300">
        {DISCORD_URL
          ? "Tham gia Discord của NXX315 để được đội ngũ và cộng đồng hỗ trợ."
          : "Chat với trợ lý AI hỗ trợ 24/7 để được giải đáp nhanh nhất."}
      </p>

      <div className="mt-4">
        {DISCORD_URL ? (
          <a
            href={DISCORD_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 rounded-lg bg-[#5865F2] px-4 py-3 text-[14.5px] font-bold text-white"
          >
            <MessageCircle size={17} />
            Tham gia Discord
          </a>
        ) : (
          <Link
            to="/support"
            className="flex items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-3 text-[14.5px] font-bold text-white"
          >
            <MessageCircle size={17} />
            Chat AI hỗ trợ
          </Link>
        )}
      </div>
    </div>
  );
}
