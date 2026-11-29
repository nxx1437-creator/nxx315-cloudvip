import React from "react";
import { Link } from "react-router-dom";
import { Tag, Star, Clock, CalendarDays, Eye, MessageCircle } from "lucide-react";
import { DISCORD_URL } from "./guideMeta.js";

export const YELLOW = "#FFD90F";

/* Ảnh bìa: có cover thì hiện ảnh, không thì nền gradient theo màu nhóm */
export function Cover({ a, natural = false, children }) {
  if (a.cover) {
    return (
      <div className="relative bg-black">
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
      className={`relative overflow-hidden ${natural ? "h-44" : "h-36"}`}
      style={{
        background: `radial-gradient(circle at 30% 20%, ${a.color}88, transparent 60%), linear-gradient(135deg, ${a.color}33, #0c0c0f)`,
      }}
    >
      <div
        className="absolute inset-0 opacity-[0.08]"
        style={{
          backgroundImage: "radial-gradient(#fff 1px, transparent 1px)",
          backgroundSize: "16px 16px",
        }}
      />
      {children}
    </div>
  );
}

export function TagPill({ children }) {
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#222225]/95 px-2.5 py-1 text-[12px] font-bold"
      style={{ color: YELLOW }}
    >
      <Tag size={12} fill="currentColor" />
      {children}
    </span>
  );
}

export function PinBadge({ text = "GHIM" }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#F59E0B] px-2.5 py-1 text-[12px] font-extrabold uppercase text-black">
      <Star size={12} fill="currentColor" />
      {text}
    </span>
  );
}

export function SectionTitle({ icon, color = "#fff", children }) {
  return (
    <h2
      className="mb-3 flex items-center gap-2 text-[15px] font-extrabold uppercase tracking-tight"
      style={{ color }}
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
      className={`guide-card block overflow-hidden rounded-2xl border bg-[#131316] ${
        a.pinned ? "border-amber-600/50" : "border-white/10"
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
        <h3 className="text-[17px] font-bold leading-snug text-white">{a.title}</h3>
        <p className="guide-clamp-2 mt-1.5 text-[13px] leading-5 text-zinc-400">
          {a.description}
        </p>
        <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-3 text-[12px] text-zinc-400">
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

/* Khối hỗ trợ: giống DuckMoney chỉ có 1 nút. Có link Discord thì hiện Discord, chưa có thì hiện Chat AI */
export function SupportCTA() {
  return (
    <div className="rounded-2xl border border-white/10 bg-[#131316] p-4">
      <h3 className="text-[17px] font-bold leading-snug text-white">
        Bạn vẫn còn thắc mắc cần giải đáp?
      </h3>
      <p className="mt-1.5 text-[13px] leading-5 text-zinc-400">
        {DISCORD_URL
          ? "Tham gia Discord chính thức của NXX315 để được đội ngũ Admin và cộng đồng hỗ trợ 24/7!"
          : "Chat với trợ lý AI hỗ trợ 24/7 để được giải đáp nhanh nhất!"}
      </p>

      <div className="mt-3">
        {DISCORD_URL ? (
          <a
            href={DISCORD_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 rounded-xl bg-[#5865F2] px-4 py-3 text-[15px] font-bold text-white"
          >
            <MessageCircle size={17} />
            Tham Gia Discord
          </a>
        ) : (
          <Link
            to="/support"
            className="flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-[15px] font-bold text-black"
            style={{ backgroundColor: YELLOW }}
          >
            <MessageCircle size={17} />
            Chat AI Hỗ Trợ
          </Link>
        )}
      </div>
    </div>
  );
}
