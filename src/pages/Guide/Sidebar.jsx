import React from "react";
import { Link, useLocation } from "react-router-dom";
import { Book, ChevronRight } from "lucide-react";
import { GUIDE_MENU } from "./guideData.js";

export default function Sidebar({ onNavigate }) {
  const location = useLocation();
  const currentId = location.pathname.split("/guide/")[1] || "";

  const rowCls = (active) =>
    `group flex items-center gap-3 rounded-xl px-3 py-2.5 text-[14px] font-semibold transition-all ${
      active
        ? "guide-sidebar-active"
        : "text-zinc-400 hover:bg-white/5 hover:text-zinc-100"
    }`;

  return (
    <nav className="space-y-1">
      <Link to="/guide" onClick={onNavigate} className={rowCls(!currentId)}>
        <div
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
            !currentId ? "bg-[#FFD90F]/20" : "bg-white/5"
          }`}
        >
          <Book size={15} className="text-[#FFD90F]" strokeWidth={2.4} />
        </div>
        <span className="flex-1">Tất cả bài viết</span>
        {!currentId && <ChevronRight size={14} className="text-[#FFD90F]" />}
      </Link>

      <div className="px-3 py-2">
        <div className="h-px bg-white/10" />
      </div>

      {GUIDE_MENU.map((item) => {
        const active = currentId === item.id;
        return (
          <Link
            key={item.id}
            to={`/guide/${item.id}`}
            onClick={onNavigate}
            className={rowCls(active)}
          >
            <div
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition ${
                active ? "bg-[#FFD90F]/20" : "bg-white/5 group-hover:bg-white/10"
              }`}
            >
              <img
                src={item.icon}
                alt=""
                className="h-5 w-5 object-contain"
                onError={(e) => {
                  e.currentTarget.style.display = "none";
                }}
              />
            </div>
            <span className="flex-1 truncate">{item.label}</span>
            <ChevronRight
              size={14}
              className={`shrink-0 transition ${
                active ? "text-[#FFD90F]" : "text-zinc-600 group-hover:text-zinc-400"
              }`}
            />
          </Link>
        );
      })}
    </nav>
  );
}
