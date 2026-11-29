import React from "react";
import { Link } from "react-router-dom";
import { Tag, Star, Clock, ListOrdered, MessageCircle, Phone } from "lucide-react";
import { DISCORD_URL } from "./guideMeta.js";

export const YELLOW = "#FFD90F";

/* Ảnh bìa: nền gradient theo màu mục + icon lớn */
export function Cover({ a, tall = false, children }) {
  return (
    <div
      className={`relative flex items-center justify-center overflow-hidden ${
        tall ? "h-52" : "h-40"
      }`}
      style={{
        background: `radial-gradient(circle at 30% 20%, ${a.color}77, transparent 60%), linear-gradient(135deg, ${a.color}33, #0c0c0f)`,
      }}
    >
      <div
        className="absolute inset-0 opacity-[0.08]"
        style={{
          backgroundImage: "radial-gradient(#fff 1px, transparent 1px)",
          backgroundSize: "18px 18px",
        }}
      />
      <img
        src={a.icon}
        alt=""
        className="relative h-20 w-20 object-contain drop-shadow-2xl"
        onError={(e) => {
          e.currentTarget.style.display = "none";
        }}
      />
      {children}
    </div>
  );
}

export function TagPill({ children }) {
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-[#222225]/95 px-3 py-1.5 text-[13px] font-bold"
      style={{ color: YELLOW }}
    >
      <Tag size={13} fill="currentColor" />
      {children}
    </span>
  );
}

export function PinBadge({ text = "GHIM" }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-xl bg-[#F59E0B] px-3 py-1.5 text-[13px] font-extrabold uppercase text-black">
      <Star size={13} fill="currentColor" />
      {text}
    </span>
  );
}

export function SectionTitle({ icon, color = "#fff", children }) {
  return (
    <h2
      className="mb-4 flex items-center gap-2.5 text-[20px] font-extrabold uppercase tracking-tight"
      style={{ color }}
    >
      {icon}
      {children}
    </h2>
  );
}

export function ArticleCard({ a }) {
  return (
    <Link
      to={`/guide/${a.id}`}
      className={`guide-card block overflow-hidden rounded-3xl border bg-[#131316] ${
        a.pinned ? "border-amber-600/50" : "border-white/10"
      }`}
    >
      <Cover a={a}>
        <div className="absolute left-3 top-3">
          <TagPill>{a.group.label}</TagPill>
        </div>
        {a.pinned && (
          <div className="absolute right-3 top-3">
            <PinBadge />
          </div>
        )}
      </Cover>

      <div className="p-5">
        <h3 className="text-[19px] font-extrabold leading-snug text-white">
          {a.title}
        </h3>
        <p className="guide-clamp-2 mt-2 text-[14px] leading-6 text-zinc-400">
          {a.description}
        </p>
        <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-4 text-[13px] text-zinc-400">
          <span className="inline-flex items-center gap-1.5">
            <Clock size={15} />
            {a.minutes} phút đọc
          </span>
          <span className="inline-flex items-center gap-1.5">
            <ListOrdered size={15} />
            {a.sections} phần
          </span>
        </div>
      </div>
    </Link>
  );
}

export function SupportCTA() {
  return (
    <div className="rounded-3xl border border-white/10 bg-[#131316] p-5">
      <h3 className="text-[20px] font-extrabold leading-snug text-white">
        Bạn vẫn còn thắc mắc cần giải đáp?
      </h3>
      <p className="mt-2 text-[14px] leading-6 text-zinc-400">
        Chat với trợ lý AI (24/7) hoặc nhắn Zalo để được đội ngũ hỗ trợ giúp bạn.
      </p>

      <div className="mt-4 space-y-3">
        {DISCORD_URL && (
          <a
            href={DISCORD_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 rounded-2xl bg-[#5865F2] px-4 py-3.5 text-[16px] font-bold text-white"
          >
            <MessageCircle size={18} />
            Tham Gia Discord
          </a>
        )}
        <Link
          to="/support"
          className="flex items-center justify-center gap-2 rounded-2xl px-4 py-3.5 text-[16px] font-bold text-black"
          style={{ backgroundColor: YELLOW }}
        >
          <MessageCircle size={18} />
          Chat AI Hỗ Trợ
        </Link>
        <a
          href="https://zalo.me/0865245988"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-center gap-2 rounded-2xl border border-white/15 px-4 py-3.5 text-[16px] font-bold text-zinc-100"
        >
          <Phone size={18} />
          Zalo 0865245988
        </a>
      </div>
    </div>
  );
}
