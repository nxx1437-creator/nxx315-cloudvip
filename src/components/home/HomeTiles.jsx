import React from "react";

/* Ô lối tắt ở trang chủ.
 * BigTile: ô to một cột (giống ảnh mẫu DuckMoney) | MiniTile: ô nhỏ xếp 2 cột. */
const TONES = {
  accent:
    "border-accent-500/30 bg-accent-500/10 text-accent-600 dark:border-accent-400/40 dark:bg-accent-400/10 dark:text-accent-400",
  violet:
    "border-violet-300 bg-violet-50 text-violet-600 dark:border-violet-400/40 dark:bg-violet-400/10 dark:text-violet-300",
  amber:
    "border-amber-300 bg-amber-50 text-amber-600 dark:border-amber-400/40 dark:bg-amber-400/10 dark:text-amber-300",
  emerald:
    "border-emerald-300 bg-emerald-50 text-emerald-600 dark:border-emerald-400/40 dark:bg-emerald-400/10 dark:text-emerald-300",
  rose:
    "border-rose-300 bg-rose-50 text-rose-600 dark:border-rose-400/40 dark:bg-rose-400/10 dark:text-rose-300",
  sky:
    "border-sky-300 bg-sky-50 text-sky-600 dark:border-sky-400/40 dark:bg-sky-400/10 dark:text-sky-300",
};

export function BigTile({ icon: Icon, title, sub, tone = "accent", onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center gap-4 rounded-3xl border border-slate-200 bg-white p-4 text-left text-slate-900 shadow-sm transition active:scale-[0.99] dark:border-white/10 dark:bg-[#0d1117] dark:text-white dark:shadow-none"
    >
      <span
        className={`flex h-[60px] w-[60px] shrink-0 items-center justify-center rounded-2xl border ${TONES[tone]}`}
      >
        <Icon size={28} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[19px] font-extrabold leading-tight">{title}</span>
        <span className="mt-0.5 block truncate text-[14.5px] text-slate-500 dark:text-slate-400">
          {sub}
        </span>
      </span>
    </button>
  );
}

export function MiniTile({ icon: Icon, title, sub, tone = "accent", onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex items-center gap-2.5 rounded-2xl border border-slate-200 bg-white p-3 text-left text-slate-900 shadow-sm transition active:scale-[0.98] dark:border-white/10 dark:bg-[#0d1117] dark:text-white dark:shadow-none"
    >
      <span
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${TONES[tone]}`}
      >
        <Icon size={20} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[14.5px] font-extrabold">{title}</span>
        <span className="block truncate text-[12px] text-slate-500 dark:text-slate-400">{sub}</span>
      </span>
    </button>
  );
}
