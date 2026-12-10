import React, { useState } from "react";
import { Coins, Flame, ExternalLink, Search, History, Link2, Pin } from "lucide-react";
import { useI18n } from "../../i18n/index.js";
import {
  getProviderLogo,
  getDisplayName,
  getHistoryStatus,
  formatDateTime,
  DONE_STATUSES,
} from "../../lib/taskHelpers.js";

// ---------- Logo nhà cung cấp ----------
// Chưa có logo (hoặc ảnh lỗi) thì hiện icon liên kết.
export function ProviderLogo({ task }) {
  const [error, setError] = useState(false);
  const src = getProviderLogo(task);

  if (error || !src) {
    return (
      <div
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-100 bg-slate-50 text-sky-500"
        aria-label={task?.provider || "link"}
      >
        <Link2 size={20} strokeWidth={2.25} />
      </div>
    );
  }
  return (
    <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-xl border border-slate-100 bg-white">
      <img
        src={src}
        alt={task.provider}
        loading="lazy"
        decoding="async"
        onError={() => setError(true)}
        className="h-full w-full object-contain p-1"
      />
    </div>
  );
}

// ---------- Ô thống kê nhỏ (4 ô / 1 hàng) ----------
export function StatPill({ value, label, icon: Icon, bg, valueColor, iconColor }) {
  return (
    <div className={`rounded-xl px-1.5 py-2.5 text-center ${bg}`}>
      <Icon size={14} className={`mx-auto ${iconColor}`} />
      <p className={`mt-1 text-lg font-bold leading-none ${valueColor}`}>
        {value}
      </p>
      <p className="mt-1 truncate text-[10px] font-medium text-slate-500">
        {label}
      </p>
    </div>
  );
}

// ---------- Thẻ nhiệm vụ ----------
export function TaskCard({
  task,
  boosted,
  isThisStarting,
  isBlocked,
  busy,
  onStart,
  pinned = false,
  onTogglePin,
}) {
  const { t } = useI18n();
  const { finalReward, bonusAmount, bonusPct } = boosted;
  const isDone = task.remainingToday <= 0;
  const progressPct = Math.min(
    100,
    Math.round((task.completedToday / task.daily_limit) * 100)
  );

  return (
    <div
      className={`rounded-2xl border bg-white p-3 shadow-sm ${
        pinned ? "border-emerald-200" : "border-slate-100"
      } ${isDone ? "opacity-70" : ""}`}
    >
      <div className="flex items-center gap-2.5">
        <ProviderLogo task={task} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-bold text-slate-900">
            {getDisplayName(task)}
          </p>
          <div className="flex items-center gap-1.5">
            <span className="flex items-center gap-1 text-sm font-bold text-amber-500">
              <Coins size={13} /> {finalReward}
              <span className="text-xs font-normal text-slate-400">
                {t("tk.perPlay")}
              </span>
            </span>
            {bonusAmount > 0 && (
              <span className="rounded-full bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-600">
                +{bonusPct}%
              </span>
            )}
          </div>
        </div>
        {task.is_hot && (
          <span className="flex shrink-0 items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-500">
            <Flame size={11} /> HOT
          </span>
        )}
        {onTogglePin && (
          <button
            type="button"
            onClick={() => onTogglePin(task)}
            aria-label={pinned ? "Bỏ ghim" : "Ghim lên đầu"}
            title={pinned ? "Bỏ ghim" : "Ghim lên đầu"}
            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border transition ${
              pinned
                ? "border-emerald-200 bg-emerald-50 text-emerald-600"
                : "border-slate-100 bg-white text-slate-400 hover:text-emerald-600"
            }`}
          >
            <Pin size={14} className={pinned ? "fill-current" : ""} />
          </button>
        )}
      </div>

      {task.provider === "TASKDAILY" && (
        <p className="mt-1.5 text-center text-[11px] font-medium text-amber-600">
          {t("tk.taskdailyNote")}
        </p>
      )}

      <div className="mt-2">
        <div className="flex items-center justify-between text-[11px] text-slate-400">
          <span>
            {t("tk.today")}: {task.completedToday}/{task.daily_limit}
          </span>
          <span className="font-semibold text-emerald-600">
            {t("tk.left", { n: task.remainingToday })}
          </span>
        </div>
        <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-gradient-to-r from-sky-400 to-blue-600"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      <button
        onClick={() => onStart(task)}
        disabled={isDone || isThisStarting || isBlocked || busy}
        className="mt-2.5 flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-sky-400 to-blue-600 py-2.5 text-[13px] font-semibold text-white shadow-md shadow-sky-500/30 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
      >
        <ExternalLink size={14} />
        {isThisStarting
          ? t("tk.opening")
          : isBlocked
          ? t("tk.cardBlocked")
          : isDone
          ? t("tk.doneToday")
          : t("tk.start")}
      </button>
    </div>
  );
}

export function TaskCardSkeleton() {
  return (
    <div className="rounded-2xl border border-slate-100 bg-white p-3 shadow-sm">
      <div className="flex items-center gap-3">
        <div className="h-10 w-10 shrink-0 animate-pulse rounded-xl bg-slate-100" />
        <div className="flex-1 space-y-2">
          <div className="h-4 w-28 animate-pulse rounded bg-slate-100" />
          <div className="h-3 w-16 animate-pulse rounded bg-slate-100" />
        </div>
      </div>
      <div className="mt-3 h-1.5 w-full animate-pulse rounded-full bg-slate-100" />
      <div className="mt-3 h-10 w-full animate-pulse rounded-full bg-slate-100" />
    </div>
  );
}

// ---------- Trạng thái trống ----------
export function EmptyState({ icon: Icon = Search, title, sub }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white py-12 text-center">
      <Icon size={30} className="mx-auto mb-2 text-slate-300" />
      <p className="text-sm font-bold text-slate-600">{title}</p>
      <p className="mt-1 text-xs text-slate-400">{sub}</p>
    </div>
  );
}

// ---------- Lịch sử ----------
export function HistorySkeleton() {
  return (
    <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
      {Array.from({ length: 6 }).map((_, i) => (
        <div
          key={i}
          className="flex items-center justify-between border-b border-slate-100 pb-3 last:border-0"
        >
          <div className="space-y-2">
            <div className="h-3.5 w-24 animate-pulse rounded bg-slate-100" />
            <div className="h-3 w-32 animate-pulse rounded bg-slate-100" />
          </div>
          <div className="h-4 w-12 animate-pulse rounded bg-slate-100" />
        </div>
      ))}
    </div>
  );
}

export function HistoryList({ history }) {
  const { t, lang } = useI18n();

  const isCompleted = (log) =>
    DONE_STATUSES.includes(String(log.status || "").toLowerCase());

  const totalEarned = history.reduce(
    (sum, log) => sum + (isCompleted(log) ? Number(log.reward_coins) || 0 : 0),
    0
  );

  if (history.length === 0) {
    return (
      <EmptyState
        icon={History}
        title={t("tk.histEmpty")}
        sub={t("tk.histEmptySub")}
      />
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center gap-1.5 border-b border-slate-100 bg-amber-50 px-4 py-2.5 text-xs font-bold text-amber-700">
        <Coins size={14} /> {t("tk.histTotal", { n: totalEarned })}
      </div>

      <div className="divide-y divide-slate-100">
        {history.map((log) => {
          const status = getHistoryStatus(log.status);
          const done = isCompleted(log);
          return (
            <div
              key={log.id}
              className="flex items-center justify-between gap-3 px-4 py-3"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-slate-800">
                  {log.provider || "—"}
                </p>
                <div className="mt-1 flex items-center gap-2">
                  <span
                    className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-bold ${status.cls}`}
                  >
                    {status.key ? t(status.key) : status.raw}
                  </span>
                  <span className="text-[10px] text-slate-400">
                    {formatDateTime(log.created_at, lang)}
                  </span>
                </div>
              </div>
              <span
                className={`flex shrink-0 items-center gap-1 text-sm font-bold ${
                  done && log.reward_coins ? "text-emerald-600" : "text-slate-300"
                }`}
              >
                {done && log.reward_coins ? (
                  <>
                    +{log.reward_coins} <Coins size={13} />
                  </>
                ) : (
                  "—"
                )}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
