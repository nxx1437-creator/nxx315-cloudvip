import React, { useState } from "react";
import { getImageUrl } from "../../lib/storeData.js";

// Danh sách game dạng lưới 3 cột: logo + tên game, nền xám rất nhạt, không viền cho sạch mắt.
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
    <div className="grid grid-cols-3 gap-2.5">
      {games.map((g) => (
        <button
          key={g.id ?? g.path}
          type="button"
          title={SUB[g.path] || "Nạp game"}
          onClick={() => onSelect(g)}
          className="relative flex flex-col items-center gap-2 rounded-2xl bg-slate-50 px-2 py-3 text-center transition active:scale-[0.97] active:bg-slate-100"
        >
          {g.hot && (
            <span className="absolute right-1.5 top-1.5 rounded-md bg-orange-500 px-1.5 py-px text-[9px] font-bold text-white">
              Hot
            </span>
          )}
          <Logo game={g} />
          <p className="line-clamp-2 min-h-[2rem] text-[12.5px] font-semibold leading-4 text-slate-800">
            {g.name}
          </p>
        </button>
      ))}
    </div>
  );
}
