import React from "react";
import TopHeader from "../../components/TopHeader.jsx";
import BottomNav from "../../components/BottomNav.jsx";

export const CARD =
  "rounded-3xl border border-slate-200 bg-white text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white";
export const MUTED = "text-slate-600 dark:text-slate-300";
export const SUB = "rounded-2xl border border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800/60";
export const CHIP = (active) =>
  `inline-flex items-center rounded-full border px-3.5 py-1.5 text-[13.5px] font-bold transition ${
    active
      ? "border-emerald-500 bg-emerald-500 text-white"
      : "border-slate-300 bg-white text-slate-800 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
  }`;

export default function ShopShell({ children }) {
  return (
    <div className="min-h-screen bg-[linear-gradient(180deg,#effbf7_0%,#e6f5fb_100%)] pb-32 dark:bg-slate-950 dark:bg-none">
      <TopHeader />
      <main className="mx-auto max-w-md space-y-4 px-4 py-5 md:max-w-3xl">{children}</main>
      <BottomNav />
    </div>
  );
}
