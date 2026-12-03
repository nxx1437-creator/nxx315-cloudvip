import React, { useState } from "react";
import { Flame, Info, Pin, Link2, Loader2 } from "lucide-react";
import { DCard } from "../home/HomeStatsParts.jsx";
import { getProviderLogo, getDisplayName, formatDateTime } from "../../lib/taskHelpers.js";
import { useI18n } from "../../i18n/index.js";

/* Giao diện trang Nhiệm vụ theo kiểu DuckMoney: thẻ lớn, nút gradient, chip lọc.
 * Dùng chung quy ước màu của web (bg-white / dark:bg-[#0d1117], accent-*). */

const PILL_TONE = {
  amber:
    "border-amber-400/50 bg-amber-400/10 text-amber-700 dark:border-amber-400/40 dark:text-amber-300",
  plain:
    "border-slate-200 bg-white text-slate-800 dark:border-white/10 dark:bg-[#0d1117] dark:text-white",
  sky: "border-sky-400/50 bg-sky-400/10 text-sky-700 dark:border-sky-400/40 dark:text-sky-300",
};

export function Pill({ tone = "plain", className = "", children }) {
  return (
    <div
      className={`rounded-full border px-4 py-2.5 text-[15px] font-semibold ${PILL_TONE[tone]} ${className}`}
    >
      {children}
    </div>
  );
}

export function SectionTitle({ children }) {
  return (
    <div className="flex items-center gap-3 pb-1 pt-3">
      <span className="h-px w-5 bg-slate-300 dark:bg-white/15" />
      <h2 className="text-[15px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
        {children}
      </h2>
      <span className="h-px flex-1 bg-slate-300 dark:bg-white/15" />
    </div>
  );
}

export function FilterChip({ active, onClick, icon: Icon, count, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-4 py-2.5 text-[15px] font-bold transition ${
        active
          ? "border-yellow-400 bg-yellow-400/10 text-yellow-700 dark:text-yellow-300"
          : "border-slate-200 bg-white text-slate-600 dark:border-white/10 dark:bg-[#0d1117] dark:text-slate-300"
      }`}
    >
      {Icon && <Icon size={17} />}
      {children}
      {count !== undefined && (
        <span
          className={`rounded-full px-2 py-0.5 text-[13px] font-black ${
            active
              ? "bg-yellow-400 text-slate-900"
              : "bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300"
          }`}
        >
          {count}
        </span>
      )}
    </button>
  );
}

function Logo({ task }) {
  const [err, setErr] = useState(false);
  const src = getProviderLogo(task);
  return (
    <div className="flex h-[58px] w-[58px] shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 dark:border-white/10 dark:bg-black/30">
      {src && !err ? (
        <img
          src={src}
          alt={task.provider}
          loading="lazy"
          decoding="async"
          onError={() => setErr(true)}
          className="h-full w-full object-contain p-1.5"
        />
      ) : (
        <Link2 size={24} className="text-sky-500 dark:text-sky-300" />
      )}
    </div>
  );
}

export function MainTaskCard({ task, boosted, starting, blocked, busy, onStart, pinned, onPin }) {
  const { t, lang } = useI18n();
  const en = lang === "en";
  const [info, setInfo] = useState(false);
  const { finalReward, bonusPct } = boosted;
  const done = task.remainingToday <= 0;
  const pct = task.daily_limit
    ? Math.min(100, Math.round((task.completedToday / task.daily_limit) * 100))
    : 0;

  const label = starting
    ? t("tk.opening")
    : blocked
    ? t("tk.cardBlocked")
    : done
    ? t("tk.doneToday")
    : en
    ? "Get link"
    : "Nhận link";

  return (
    <div className="relative pt-3">
      {task.is_hot && (
        <span className="absolute left-4 top-0 z-10 inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-rose-500 to-orange-500 px-3 py-1 text-[13px] font-extrabold text-white shadow">
          <Flame size={14} /> HOT
        </span>
      )}
      <DCard className={`p-4 ${done ? "opacity-70" : ""}`}>
        <div className="flex items-start gap-3">
          <Logo task={task} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[20px] font-extrabold leading-tight">
              {getDisplayName(task)}
            </p>
            <p className="mt-0.5 text-[15px] text-slate-500 dark:text-slate-400">
              {en ? "Complete to earn coins" : "Hoàn thành nhận thưởng"}
            </p>
            {task.provider === "TASKDAILY" && (
              <p className="mt-0.5 text-[14px] font-semibold text-amber-600 dark:text-amber-400">
                {t("tk.taskdailyNote")}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => setInfo((v) => !v)}
            aria-label="info"
            className="mt-1 shrink-0 text-slate-400 active:scale-95"
          >
            <Info size={22} />
          </button>
          <button
            type="button"
            onClick={() => onPin(task.id)}
            aria-label="pin"
            className={`mt-1 shrink-0 active:scale-95 ${
              pinned ? "text-amber-500" : "text-slate-400"
            }`}
          >
            <Pin size={22} className={pinned ? "fill-current" : ""} />
          </button>
        </div>

        {info && (
          <div className="mt-3 space-y-1 rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-[14px] text-slate-600 dark:border-white/10 dark:bg-black/20 dark:text-slate-300">
            <p>
              {en ? "Reward per run" : "Thưởng mỗi lượt"}: <b>{finalReward} xu</b>
              {bonusPct > 0 ? ` (+${bonusPct}%)` : ""}
            </p>
            <p>
              {en ? "Runs left" : "Còn lại"}: <b>{task.remainingToday}</b> / {task.daily_limit}
            </p>
            {task.nextRefillAt && (
              <p>
                {en ? "Next refill" : "Hồi lượt lúc"}: <b>{formatDateTime(task.nextRefillAt, lang)}</b>
              </p>
            )}
          </div>
        )}

        <div className="mt-4 inline-flex items-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-400/10 px-3 py-2 text-amber-700 dark:text-amber-300">
          <span className="text-[18px] font-black">+{finalReward} xu</span>
          <span className="text-[14px] opacity-80">(≈{finalReward}đ)</span>
          {bonusPct > 0 && (
            <span className="ml-1 rounded-full bg-emerald-500/15 px-1.5 py-0.5 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
              +{bonusPct}%
            </span>
          )}
        </div>

        <div className="mt-3 flex items-center justify-between gap-2">
          <p className="text-[16px] text-slate-500 dark:text-slate-400">
            {en ? "Progress" : "Tiến độ"}:{" "}
            <b className="text-slate-900 dark:text-white">{task.completedToday}</b> / {task.daily_limit}
          </p>
          <span className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1 text-[14px] font-semibold text-slate-600 dark:border-white/10 dark:bg-black/20 dark:text-slate-300">
            {task.daily_limit} {en ? "runs / day" : "lượt / ngày"}
          </span>
        </div>
        <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
          <div
            className="h-full rounded-full bg-gradient-to-r from-rose-500 to-orange-500 transition-all"
            style={{ width: `${pct}%` }}
          />
        </div>

        <button
          type="button"
          onClick={() => onStart(task)}
          disabled={done || starting || blocked || busy}
          className="mt-4 flex w-full items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-rose-500 to-orange-500 py-3.5 text-[18px] font-extrabold text-white shadow-lg shadow-rose-500/20 transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {starting ? <Loader2 size={20} className="animate-spin" /> : <Link2 size={20} />}
          {label}
        </button>
      </DCard>
    </div>
  );
}

export function TaskSkeleton() {
  return (
    <DCard className="p-4">
      <div className="flex items-center gap-3">
        <div className="h-[58px] w-[58px] animate-pulse rounded-2xl bg-slate-200 dark:bg-white/10" />
        <div className="flex-1 space-y-2">
          <div className="h-5 w-32 animate-pulse rounded bg-slate-200 dark:bg-white/10" />
          <div className="h-4 w-44 animate-pulse rounded bg-slate-200 dark:bg-white/10" />
        </div>
      </div>
      <div className="mt-4 h-9 w-32 animate-pulse rounded-xl bg-slate-200 dark:bg-white/10" />
      <div className="mt-4 h-12 w-full animate-pulse rounded-2xl bg-slate-200 dark:bg-white/10" />
    </DCard>
  );
}
