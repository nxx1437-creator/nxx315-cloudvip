import React from "react";
import TopHeader from "../../components/TopHeader.jsx";
import BottomNav from "../../components/BottomNav.jsx";
import "./Guide.css";

/* Khung chung: TopHeader + nền sáng/tối giống các trang khác của web */
export default function GuideShell({ children }) {
  return (
    <div className="guide-smooth-scroll min-h-screen bg-[linear-gradient(180deg,#effbf7_0%,#e6f5fb_100%)] pb-32 dark:bg-slate-950 dark:bg-none">
      <TopHeader />

      <main className="mx-auto max-w-md px-4 py-5 md:max-w-3xl">
        <span className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-emerald-700 dark:border-emerald-400/30 dark:bg-emerald-400/10 dark:text-emerald-300">
          Hướng dẫn
        </span>
        <h1 className="mt-3 bg-gradient-to-r from-emerald-500 to-cyan-500 bg-clip-text text-[32px] font-black leading-[1.1] tracking-tight text-transparent">
          Trung tâm hướng dẫn
        </h1>
        <p className="mt-2 text-[14.5px] leading-6 text-slate-500 dark:text-slate-400">
          Cách kiếm xu, đổi thưởng và giải đáp thắc mắc.
        </p>

        <div className="mt-5">{children}</div>
      </main>

      <BottomNav />
    </div>
  );
}
