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
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/10 text-white/70"
        aria-label={task?.provider || "link"}
      >
        <Link2 size={22} strokeWidth={2.25} />
      </div>
    );
  }
  return (
    <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-xl border border-white/10 bg-white">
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

// ---------- Ô thống kê nhỏ (3 ô / 1 hàng) ----------
export function StatPill({ value, label, icon: Icon, bg, valueColor, iconColor }) {
  return (
    <div className={`rounded-2xl px-1.5 py-3 text-center ${bg}`}>
      <Icon size={14} className={`mx-auto ${iconColor}`} />
      <p className={`mt-1 text-lg font-bold leading-none ${valueColor}`}>
        {value}
      </p>
      <p className="mt-1 truncate text-[10px] font-medium text-white/50">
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
      className={`rounded-3xl border bg-white/[0.04] p-4 ${
        pinned ? "border-white/30" : "border-white/10"
      } ${isDone ? "opacity-60" : ""}`}
    >
      <div className="flex items-center gap-3">
        <ProviderLogo task={task} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] font-semibold text-white">
            {getDisplayName(task)}
          </p>
          <div className="mt-0.5 flex items-center gap-1.5">
            <span className="flex items-center gap-1 text-sm font-bold text-amber-400">
              <Coins size={13} /> {finalReward}
              <span className="text-xs font-normal text-white/40">
                {t("tk.perPlay")}
              </span>
            </span>
            {bonusAmount > 0 && (
              <span className="rounded-full bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300">
                +{bonusPct}%
              </span>
            )}
          </div>
        </div>
        {task.is_hot && (
          <span className="flex shrink-0 items-center gap-1 rounded-full bg-rose-500/15 px-2.5 py-1 text-xs font-semibold text-rose-400">
            <Flame size={12} /> HOT
          </span>
        )}
        {onTogglePin && (
          <button
            type="button"
            onClick={() => onTogglePin(task)}
            aria-label={pinned ? "Bỏ ghim" : "Ghim lên đầu"}
            title={pinned ? "Bỏ ghim" : "Ghim lên đầu"}
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition ${
              pinned
                ? "border-white bg-white text-black"
                : "border-white/15 bg-transparent text-white/50 hover:text-white"
            }`}
          >
            <Pin size={15} className={pinned ? "fill-current" : ""} />
          </button>
        )}
      </div>

      {task.provider === "TASKDAILY" && (
        <p className="mt-2 text-center text-[11px] font-medium text-amber-400">
          {t("tk.taskdailyNote")}
        </p>
      )}

      <div className="mt-3">
        <div className="flex items-center justify-between text-xs text-white/40">
          <span>
            {t("tk.today")}: {task.completedToday}/{task.daily_limit}
          </span>
          <span className="font-semibold text-white/80">
            {t("tk.left", { n: task.remainingToday })}
          </span>
        </div>
        <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full bg-gradient-to-r from-orange-500 to-blue-500"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      <button
        onClick={() => onStart(task)}
        disabled={isDone || isThisStarting || isBlocked || busy}
        className="mt-3.5 flex w-full items-center justify-center gap-2 rounded-full bg-white py-3 text-sm font-semibold text-black transition hover:bg-white/90 disabled:cursor-not-allowed disabled:bg-white/20 disabled:text-white/40"
      >
        <ExternalLink size={15} />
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
    <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-4">
      <div className="flex items-center gap-3">
        <div className="h-11 w-11 shrink-0 animate-pulse rounded-xl bg-white/10" />
        <div className="flex-1 space-y-2">
          <div className="h-4 w-28 animate-pulse rounded bg-white/10" />
          <div className="h-3 w-16 animate-pulse rounded bg-white/10" />
        </div>
      </div>
      <div className="mt-4 h-1.5 w-full animate-pulse rounded-full bg-white/10" />
      <div className="mt-4 h-11 w-full animate-pulse rounded-full bg-white/10" />
    </div>
  );
}

// ---------- Trạng thái trống ----------
export function EmptyState({ icon: Icon = Search, title, sub }) {
  return (
    <div className="rounded-3xl border border-white/10 bg-white/[0.04] py-12 text-center">
      <Icon size={30} className="mx-auto mb-2 text-white/30" />
      <p className="text-sm font-bold text-white/80">{title}</p>
      <p className="mt-1 text-xs text-white/40">{sub}</p>
    </div>
  );
}

// ---------- Lịch sử ----------
export function HistorySkeleton() {
  return (
    <div className="space-y-3 rounded-3xl border border-white/10 bg-white/[0.04] p-4">
      {Array.from({ length: 6 }).map((_, i) => (
        <div
          key={i}
          className="flex items-center justify-between border-b border-white/10 pb-3 last:border-0"
        >
          <div className="space-y-2">
            <div className="h-3.5 w-24 animate-pulse rounded bg-white/10" />
            <div className="h-3 w-32 animate-pulse rounded bg-white/10" />
          </div>
          <div className="h-4 w-12 animate-pulse rounded bg-white/10" />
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
    <div className="overflow-hidden rounded-3xl border border-white/10 bg-white/[0.04]">
      <div className="flex items-center gap-1.5 border-b border-white/10 bg-white/5 px-4 py-2.5 text-xs font-bold text-amber-400">
        <Coins size={14} /> {t("tk.histTotal", { n: totalEarned })}
      </div>

      <div className="divide-y divide-white/10">
        {history.map((log) => {
          const status = getHistoryStatus(log.status);
          const done = isCompleted(log);
          return (
            <div
              key={log.id}
              className="flex items-center justify-between gap-3 px-4 py-3"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-white">
                  {log.provider || "—"}
                </p>
                <div className="mt-1 flex items-center gap-2">
                  <span
                    className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-bold ${status.cls}`}
                  >
                    {status.key ? t(status.key) : status.raw}
                  </span>
                  <span className="text-[10px] text-white/40">
                    {formatDateTime(log.created_at, lang)}
                  </span>
                </div>
              </div>
              <span
                className={`flex shrink-0 items-center gap-1 text-sm font-bold ${
                  done && log.reward_coins ? "text-emerald-400" : "text-white/30"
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
