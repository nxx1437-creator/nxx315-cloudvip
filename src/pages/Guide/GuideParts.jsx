import React from "react";
import { Link } from "react-router-dom";
import { Tag, Star, Clock, CalendarDays, Eye, MessageCircle } from "lucide-react";
import { DISCORD_URL } from "./guideMeta.js";

/* Thẻ trắng bo lớn (tối: slate-900) giống trang Xếp hạng */
export const CARD =
  "rounded-3xl border border-slate-200/70 bg-white shadow-[0_8px_30px_rgba(15,70,90,.06)] dark:border-slate-800 dark:bg-slate-900";

/* Ảnh bìa: có cover thì hiện ảnh, không thì nền gradient theo màu nhóm */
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
      className={`relative overflow-hidden ${natural ? "h-44" : "h-32"}`}
      style={{
        background: `radial-gradient(circle at 30% 20%, ${a.color}55, transparent 60%), linear-gradient(135deg, ${a.color}22, ${a.color}08)`,
      }}
    >
      {children}
    </div>
  );
}

export function TagPill({ children }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-white/95 px-2.5 py-1 font-mono text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:border-emerald-400/30 dark:bg-slate-900/90 dark:text-emerald-300">
      <Tag size={11} fill="currentColor" />
      {children}
    </span>
  );
}

export function PinBadge({ text = "Ghim" }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400 px-2.5 py-1 font-mono text-[11px] font-bold uppercase tracking-wider text-slate-900">
      <Star size={11} fill="currentColor" />
      {text}
    </span>
  );
}

export function SectionTitle({ icon, color = "", children }) {
  return (
    <h2
      className={`mb-3 flex items-center gap-2 font-mono text-[12.5px] font-bold uppercase tracking-[0.16em] ${
        color || "text-slate-700 dark:text-slate-200"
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
        a.pinned ? "!border-amber-300 dark:!border-amber-400/40" : ""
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

      <div className="p-4">
        <h3 className="text-[16.5px] font-bold leading-snug text-slate-900 dark:text-white">
          {a.title}
        </h3>
        <p className="guide-clamp-2 mt-1.5 text-[13px] leading-5 text-slate-500 dark:text-slate-400">
          {a.description}
        </p>
        <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3 font-mono text-[11.5px] text-slate-400 dark:border-slate-800">
          <span className="inline-flex items-center gap-1.5">
            {showDate ? <CalendarDays size={13} /> : <Clock size={13} />}
            {showDate ? a.date : `${a.minutes} phút đọc`}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Eye size={13} />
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
      <p className="mt-1.5 text-[13.5px] leading-5 text-slate-500 dark:text-slate-400">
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
            className="flex items-center justify-center gap-2 rounded-full bg-[#5865F2] px-4 py-3 text-[14.5px] font-bold text-white"
          >
            <MessageCircle size={17} />
            Tham gia Discord
          </a>
        ) : (
          <Link
            to="/support"
            className="flex items-center justify-center gap-2 rounded-full bg-emerald-500 px-4 py-3 text-[14.5px] font-bold text-white"
          >
            <MessageCircle size={17} />
            Chat AI hỗ trợ
          </Link>
        )}
      </div>
    </div>
  );
}
