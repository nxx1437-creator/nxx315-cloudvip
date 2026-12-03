import React, { useState } from "react";
import { Flame, Info, Pin, Link2, Loader2 } from "lucide-react";
import { getProviderLogo, getDisplayName, formatDateTime } from "../../lib/taskHelpers.js";
import { useI18n } from "../../i18n/index.js";

/* Giao diện trang Nhiệm vụ bám theo ảnh mẫu DuckMoney: nền đen, thẻ tối bo lớn viền mỏng,
 * chữ vàng, nút gradient hồng-cam, nhãn HOT nằm trên mép thẻ. Trang bọc ngoài bằng class "dark"
 * nên chỉ cần màu tối ở đây. */

export function TCard({ className = "", children }) {
  return (
    <div className={`rounded-3xl border border-white/10 bg-[#15161b]/90 ${className}`}>{children}</div>
  );
}

const PILL_TONE = {
  gold: "rounded-full border-yellow-400/45 bg-yellow-400/10",
  plain: "rounded-2xl border-white/10 bg-[#15161b]/90",
};

export function Pill({ tone = "plain", className = "", children }) {
  return (
    <div
      className={`border px-3.5 py-2 text-[14px] font-semibold text-slate-100 ${PILL_TONE[tone]} ${className}`}
    >
      {children}
    </div>
  );
}

export function SectionTitle({ children }) {
  return (
    <div className="flex items-center gap-3 pt-2">
      <span className="h-px w-5 bg-white/15" />
      <h2 className="text-[13px] font-extrabold uppercase tracking-wider text-slate-400">{children}</h2>
      <span className="h-px flex-1 bg-white/15" />
    </div>
  );
}

export function FilterChip({ active, onClick, icon: Icon, count, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-2 text-[14px] font-bold transition ${
        active
          ? "border-yellow-400 bg-yellow-400/10 text-yellow-300"
          : "border-white/10 bg-[#15161b]/90 text-slate-300"
      }`}
    >
      {Icon && <Icon size={16} />}
      {children}
      {count !== undefined && (
        <span
          className={`rounded-full px-2 py-px text-[12px] font-black ${
            active ? "bg-yellow-400 text-slate-900" : "bg-white/10 text-slate-300"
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
    <div className="flex h-[54px] w-[54px] shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-white/10 bg-black/40">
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
        <Link2 size={22} className="text-sky-400" />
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
        <span className="absolute left-4 top-0 z-10 inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-rose-500 to-orange-500 px-2.5 py-0.5 text-[12px] font-extrabold text-white shadow">
          <Flame size={12} /> HOT
        </span>
      )}
      <TCard className={`p-4 ${done ? "opacity-60" : ""}`}>
        <div className="flex items-start gap-3">
          <Logo task={task} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[18px] font-extrabold leading-tight">{getDisplayName(task)}</p>
            <p className="mt-0.5 text-[14px] text-slate-400">
              {en ? "Complete to earn coins" : "Hoàn thành nhận thưởng"}
            </p>
            {task.provider === "TASKDAILY" && (
              <p className="mt-0.5 text-[13px] font-semibold text-amber-400">{t("tk.taskdailyNote")}</p>
            )}
          </div>
          <button
            type="button"
            onClick={() => setInfo((v) => !v)}
            aria-label="info"
            className={`mt-0.5 shrink-0 active:scale-95 ${info ? "text-sky-400" : "text-slate-500"}`}
          >
            <Info size={20} />
          </button>
          <button
            type="button"
            onClick={() => onPin(task.id)}
            aria-label="pin"
            className={`mt-0.5 shrink-0 active:scale-95 ${pinned ? "text-yellow-400" : "text-slate-500"}`}
          >
            <Pin size={20} className={pinned ? "fill-current" : ""} />
          </button>
        </div>

        {info && (
          <div className="mt-3 space-y-0.5 rounded-2xl border border-white/10 bg-black/30 px-3.5 py-2.5 text-[13px] text-slate-300">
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

        <div className="mt-3 inline-flex items-center gap-1.5 rounded-xl border border-yellow-400/35 bg-yellow-400/10 px-3 py-1.5">
          <span className="text-[16px] font-black text-yellow-300">+{finalReward} xu</span>
          <span className="text-[13px] text-yellow-200/70">(≈{finalReward}đ)</span>
          {bonusPct > 0 && (
            <span className="ml-1 rounded-full bg-emerald-400/15 px-1.5 py-0.5 text-[11px] font-bold text-emerald-300">
              +{bonusPct}%
            </span>
          )}
        </div>

        <div className="mt-3 flex items-center justify-between gap-2">
          <p className="text-[14px] text-slate-400">
            {en ? "Progress" : "Tiến độ"}: <b className="text-white">{task.completedToday}</b> / {task.daily_limit}
          </p>
          <span className="rounded-lg border border-white/15 bg-black/30 px-2.5 py-1 text-[13px] font-semibold text-slate-300">
            {task.daily_limit} {en ? "runs / day" : "lượt / ngày"}
          </span>
        </div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full bg-gradient-to-r from-rose-500 to-orange-500 transition-all"
            style={{ width: `${pct}%` }}
          />
        </div>

        <button
          type="button"
          onClick={() => onStart(task)}
          disabled={done || starting || blocked || busy}
          className="mt-3.5 flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-rose-500 to-orange-500 text-[16px] font-extrabold text-white shadow-lg shadow-rose-500/20 transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {starting ? <Loader2 size={18} className="animate-spin" /> : <Link2 size={18} />}
          {label}
        </button>
      </TCard>
    </div>
  );
}

export function TaskSkeleton() {
  return (
    <TCard className="p-4">
      <div className="flex items-center gap-3">
        <div className="h-[54px] w-[54px] animate-pulse rounded-2xl bg-white/10" />
        <div className="flex-1 space-y-2">
          <div className="h-5 w-32 animate-pulse rounded bg-white/10" />
          <div className="h-4 w-44 animate-pulse rounded bg-white/10" />
        </div>
      </div>
      <div className="mt-4 h-8 w-28 animate-pulse rounded-xl bg-white/10" />
      <div className="mt-4 h-12 w-full animate-pulse rounded-2xl bg-white/10" />
    </TCard>
  );
}
