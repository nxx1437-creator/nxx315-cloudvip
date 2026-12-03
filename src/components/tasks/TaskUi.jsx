import React, { useState } from "react";
import { Flame, Info, Pin, Link2, Loader2 } from "lucide-react";
import { getProviderLogo, getDisplayName, formatDateTime } from "../../lib/taskHelpers.js";
import { useI18n } from "../../i18n/index.js";

/* Giao diện trang Nhiệm vụ kiểu mỏng, gọn: thẻ nhỏ, chữ 12-15px, nút cao 40px.
 * Dùng chung quy ước màu của web (bg-white / dark:bg-[#0d1117]). */

export function TCard({ className = "", children }) {
  return (
    <div
      className={`rounded-2xl border border-slate-200 bg-white dark:border-white/10 dark:bg-[#0d1117] ${className}`}
    >
      {children}
    </div>
  );
}

export function SectionTitle({ children }) {
  return (
    <div className="flex items-center gap-2.5 pt-2">
      <span className="h-px w-4 bg-slate-300 dark:bg-white/15" />
      <h2 className="text-[11.5px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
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
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[13px] font-semibold transition ${
        active
          ? "border-yellow-400 bg-yellow-400/10 text-yellow-700 dark:text-yellow-300"
          : "border-slate-200 bg-white text-slate-600 dark:border-white/10 dark:bg-[#0d1117] dark:text-slate-300"
      }`}
    >
      {Icon && <Icon size={14} />}
      {children}
      {count !== undefined && (
        <span
          className={`rounded-full px-1.5 py-px text-[11px] font-bold ${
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
    <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50 dark:border-white/10 dark:bg-black/30">
      {src && !err ? (
        <img
          src={src}
          alt={task.provider}
          loading="lazy"
          decoding="async"
          onError={() => setErr(true)}
          className="h-full w-full object-contain p-1"
        />
      ) : (
        <Link2 size={18} className="text-sky-500 dark:text-sky-300" />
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
    <TCard className={`p-3 ${done ? "opacity-60" : ""}`}>
      <div className="flex items-center gap-2.5">
        <Logo task={task} />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <p className="truncate text-[15px] font-bold leading-tight">{getDisplayName(task)}</p>
            {task.is_hot && (
              <span className="inline-flex shrink-0 items-center gap-0.5 rounded-md bg-rose-500/10 px-1.5 py-0.5 text-[10px] font-extrabold text-rose-500">
                <Flame size={10} /> HOT
              </span>
            )}
          </div>
          <p className="truncate text-[12px] text-slate-500 dark:text-slate-400">
            {en ? "Complete to earn coins" : "Hoàn thành nhận thưởng"}
          </p>
        </div>
        <div className="shrink-0 text-right">
          <p className="text-[15px] font-extrabold leading-tight text-amber-600 dark:text-amber-300">
            +{finalReward} xu
          </p>
          <p className="text-[11px] text-slate-400">
            ≈{finalReward}đ{bonusPct > 0 ? ` · +${bonusPct}%` : ""}
          </p>
        </div>
      </div>

      {task.provider === "TASKDAILY" && (
        <p className="mt-1.5 text-[12px] font-semibold text-amber-600 dark:text-amber-400">
          {t("tk.taskdailyNote")}
        </p>
      )}

      <div className="mt-2.5 flex items-center gap-2.5">
        <div className="h-1 flex-1 overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
          <div
            className="h-full rounded-full bg-gradient-to-r from-rose-500 to-orange-500 transition-all"
            style={{ width: `${pct}%` }}
          />
        </div>
        <span className="shrink-0 text-[12px] text-slate-500 dark:text-slate-400">
          <b className="text-slate-900 dark:text-white">{task.completedToday}</b>/{task.daily_limit} ·{" "}
          {task.daily_limit} {en ? "runs/day" : "lượt/ngày"}
        </span>
      </div>

      <div className="mt-2.5 flex items-center gap-2">
        <button
          type="button"
          onClick={() => onStart(task)}
          disabled={done || starting || blocked || busy}
          className="flex h-10 min-w-0 flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-rose-500 to-orange-500 text-[14px] font-bold text-white transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {starting ? <Loader2 size={16} className="animate-spin" /> : <Link2 size={16} />}
          <span className="truncate">{label}</span>
        </button>
        <button
          type="button"
          onClick={() => setInfo((v) => !v)}
          aria-label="info"
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border active:scale-95 ${
            info
              ? "border-sky-400/50 bg-sky-400/10 text-sky-500"
              : "border-slate-200 text-slate-400 dark:border-white/10"
          }`}
        >
          <Info size={17} />
        </button>
        <button
          type="button"
          onClick={() => onPin(task.id)}
          aria-label="pin"
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border active:scale-95 ${
            pinned
              ? "border-amber-400/50 bg-amber-400/10 text-amber-500"
              : "border-slate-200 text-slate-400 dark:border-white/10"
          }`}
        >
          <Pin size={17} className={pinned ? "fill-current" : ""} />
        </button>
      </div>

      {info && (
        <div className="mt-2.5 space-y-0.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[12.5px] text-slate-600 dark:border-white/10 dark:bg-black/20 dark:text-slate-300">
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
    </TCard>
  );
}

export function TaskSkeleton() {
  return (
    <TCard className="p-3">
      <div className="flex items-center gap-2.5">
        <div className="h-10 w-10 animate-pulse rounded-xl bg-slate-200 dark:bg-white/10" />
        <div className="flex-1 space-y-1.5">
          <div className="h-4 w-28 animate-pulse rounded bg-slate-200 dark:bg-white/10" />
          <div className="h-3 w-40 animate-pulse rounded bg-slate-200 dark:bg-white/10" />
        </div>
      </div>
      <div className="mt-3 h-1 w-full animate-pulse rounded bg-slate-200 dark:bg-white/10" />
      <div className="mt-3 h-10 w-full animate-pulse rounded-xl bg-slate-200 dark:bg-white/10" />
    </TCard>
  );
}
