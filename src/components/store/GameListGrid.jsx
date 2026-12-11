import React, { useState } from "react";
import { getImageUrl } from "../../lib/storeData.js";

// Danh sách game dạng lưới 2 cột có logo (giống mẫu duckmoney): logo + tên game + loại tiền tệ nạp.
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
        src={getImageUrl(game.logo, 200)}
        alt={game.name}
        loading="lazy"
        decoding="async"
        onError={() => setBad(true)}
        className="h-[76px] w-[76px] rounded-[22px] border border-slate-200 object-cover"
      />
    );
  }
  return (
    <div
      className="flex h-[76px] w-[76px] items-center justify-center rounded-[22px] text-[26px] font-extrabold text-white"
      style={{ background: fb.bg }}
    >
      {fb.text}
    </div>
  );
}

export default function GameListGrid({ games, onSelect }) {
  return (
    <div className="grid grid-cols-2 gap-3">
      {games.map((g) => (
        <button
          key={g.id ?? g.path}
          type="button"
          onClick={() => onSelect(g)}
          className="relative flex flex-col items-center gap-2 rounded-[22px] border border-slate-200 bg-white px-3 py-4 text-center transition active:scale-[0.98]"
        >
          {g.hot && (
            <span className="absolute right-2.5 top-2.5 rounded-full bg-orange-500 px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wide text-white">
              Hot
            </span>
          )}
          <Logo game={g} />
          <p className="line-clamp-2 min-h-[2.5rem] text-[15px] font-extrabold leading-tight text-slate-900">
            {g.name}
          </p>
          <span className="rounded-lg bg-slate-100 px-3 py-1 text-[12px] font-semibold text-slate-500">
            {SUB[g.path] || "Nạp game"}
          </span>
        </button>
      ))}
    </div>
  );
}
