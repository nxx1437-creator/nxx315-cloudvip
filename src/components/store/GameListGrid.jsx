import React, { useState } from "react";
import { BadgeCheck } from "lucide-react";
import { getImageUrl } from "../../lib/storeData.js";

// Danh sách game dạng thẻ ngang (kiểu GitHub Marketplace): logo + tên + nhãn + mô tả.
const SUB = {
  "/store/roblox": "Robux · Game Pass",
  "/store/play-together": "Thỏi Vàng",
  "/store/lien-quan": "Quân Huy (QH)",
  "/store/free-fire": "Kim Cương (KC)",
  "/store/fc-mobile": "FC Points",
  "/store/valorant": "Valorant Points (VP)",
  "/store/pubg-mobile": "UC PUBG",
};

// Game chưa có file logo trong Storage thì hiện ô màu + chữ thay vì biểu tượng tay cầm
const FALLBACK = {
  "/store/valorant": { bg: "#fd4556", text: "V" },
  "/store/fc-mobile": { bg: "#16a34a", text: "FC" },
};

function Logo({ game }) {
  const [bad, setBad] = useState(false);
  const fb = FALLBACK[game.path] || {
    bg: "#0f172a",
    text: (game.name || "?").charAt(0).toUpperCase(),
  };
  if (!bad && game.logo) {
    return (
      <img
        src={getImageUrl(game.logo, 160)}
        alt={game.name}
        loading="lazy"
        decoding="async"
        onError={() => setBad(true)}
        className="h-14 w-14 rounded-2xl object-cover"
      />
    );
  }
  return (
    <div
      className="flex h-14 w-14 items-center justify-center rounded-2xl text-[18px] font-bold text-white"
      style={{ background: fb.bg }}
    >
      {fb.text}
    </div>
  );
}

export default function GameListGrid({ games, onSelect }) {
  return (
    <div className="space-y-3">
      {games.map((g) => (
        <button
          key={g.id ?? g.path}
          type="button"
          onClick={() => onSelect(g)}
          className="flex w-full items-center gap-3 rounded-xl border border-slate-200 bg-white p-3.5 text-left transition active:scale-[0.99] active:bg-slate-50"
        >
          <div className="shrink-0">
            <Logo game={g} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <p className="flex min-w-0 items-center gap-1 text-[16px] font-bold text-slate-900">
                <span className="truncate">{g.name}</span>
                <BadgeCheck size={16} className="shrink-0 text-blue-600" />
              </p>
              <span className="shrink-0 rounded-full border border-slate-300 px-2.5 py-0.5 text-xs font-medium text-slate-500">
                {g.hot ? "Hot" : "Nạp game"}
              </span>
            </div>
            <p className="mt-1 line-clamp-2 text-[13px] leading-5 text-slate-500">
              {SUB[g.path] || "Nạp game nhanh bằng Coin"}
            </p>
          </div>
        </button>
      ))}
    </div>
  );
}
