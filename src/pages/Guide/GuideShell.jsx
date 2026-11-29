import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Menu, X, Home } from "lucide-react";
import Sidebar from "./Sidebar.jsx";
import { YELLOW } from "./GuideParts.jsx";
import "./Guide.css";

/* Khung chung: thanh trên bo tròn + tiêu đề + ngăn kéo mục lục */
export default function GuideShell({ children }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="guide-dark guide-bg guide-smooth-scroll min-h-screen text-zinc-100">
      <div className="mx-auto max-w-3xl px-4 pb-16 pt-4 lg:max-w-5xl">
        <header className="sticky top-3 z-40 flex items-center justify-between rounded-3xl border border-white/10 bg-[#111114]/90 p-3 backdrop-blur-xl">
          <button
            onClick={() => setOpen(true)}
            aria-label="Mở mục lục"
            className="flex h-14 w-14 items-center justify-center rounded-2xl border border-white/15 bg-[#17171a] text-white"
          >
            <Menu size={26} />
          </button>

          <Link to="/guide" className="text-center leading-tight">
            <div className="text-[17px] font-extrabold text-white">
              NXX315 <span style={{ color: YELLOW }}>Studio</span>
            </div>
          </Link>

          <Link
            to="/"
            aria-label="Về trang chủ"
            className="flex h-14 w-14 items-center justify-center rounded-2xl border border-white/15 bg-[#17171a] text-white"
          >
            <Home size={24} />
          </Link>
        </header>

        <div className="mt-8">
          <h1 className="text-[34px] font-extrabold leading-tight tracking-tight text-white">
            Trung Tâm Hướng Dẫn
          </h1>
          <p className="mt-2 text-[18px] leading-7 text-zinc-400">
            Tài liệu, hướng dẫn kiếm xu và giải đáp thắc mắc
          </p>
        </div>

        <div className="mt-6">{children}</div>
      </div>

      {open && (
        <>
          <div
            className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm"
            onClick={() => setOpen(false)}
          />
          <aside className="fixed left-0 top-0 z-50 h-full w-[84%] max-w-xs overflow-y-auto border-r border-white/10 bg-[#0e0e11] p-4 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <p className="text-[12px] font-bold uppercase tracking-[0.2em] text-zinc-500">
                Mục lục
              </p>
              <button
                onClick={() => setOpen(false)}
                aria-label="Đóng"
                className="flex h-9 w-9 items-center justify-center rounded-xl text-zinc-400 hover:bg-white/5"
              >
                <X size={20} />
              </button>
            </div>
            <Sidebar onNavigate={() => setOpen(false)} />
          </aside>
        </>
      )}
    </div>
  );
}
