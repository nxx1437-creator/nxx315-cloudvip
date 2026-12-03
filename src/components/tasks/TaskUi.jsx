import React, { useState } from "react";
import { Flame, Info, Pin, Link2, Loader2 } from "lucide-react";
import { getProviderLogo, getDisplayName, formatDateTime } from "../../lib/taskHelpers.js";
import { useI18n } from "../../i18n/index.js";

/* Giao diện trang Nhiệm vụ: bố cục theo ảnh mẫu, nhưng dùng bộ màu của web (trắng/slate + màu nhấn emerald)
 * và theo chế độ Trắng/Đen toàn web (src/styles/darkMode.css tự đổi màu khi <html> có class dark).
 * Kiểu gọn: viền mỏng 1px, không bóng đổ, thẻ/nút/ô thống kê thấp hơn. */

export function TCard({ className = "", children }) {
  return (
    <div className={`rounded-2xl border border-slate-200 bg-white ${className}`}>{children}</div>
  );
}

const PILL_TONE = {
  gold: "rounded-full border-amber-200 bg-amber-50",
  plain: "rounded-2xl border-slate-200 bg-white",
};

export function Pill({ tone = "plain", className = "", children }) {
  return (
    <div
      className={`border px-3.5 py-1.5 text-[14px] font-semibold text-slate-800 ${PILL_TONE[tone]} ${className}`}
    >
      {children}
    </div>
  );
}

export function SectionTitle({ children }) {
  return (
    <div className="flex items-center gap-3 pt-1">
      <span className="h-px w-5 bg-slate-300" />
      <h2 className="text-[12.5px] font-extrabold uppercase tracking-wider text-slate-500">{children}</h2>
      <span className="h-px flex-1 bg-slate-300" />
    </div>
  );
}

// Ẩn thanh cuộn ngang (trên Android hiện thành vạch xám xoài dưới hàng chip)
export const NO_SCROLLBAR = "[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden";

export function FilterChip({ active, onClick, icon: Icon, count, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[14px] font-bold transition ${
        active
          ? "border-emerald-500 bg-emerald-50 text-emerald-700"
          : "border-slate-200 bg-white text-slate-600"
      }`}
    >
      {Icon && <Icon size={15} />}
      {children}
      {count !== undefined && (
        <span
          className={`rounded-full px-1.5 py-px text-[12px] font-black ${
            active ? "bg-emerald-600 text-white" : "bg-slate-100 text-slate-600"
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
    <div className="flex h-[46px] w-[46px] shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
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
        <Link2 size={20} className="text-sky-500" />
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
        <span className="absolute left-4 top-0 z-10 inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-rose-500 to-orange-500 px-2.5 py-0.5 text-[12px] font-extrabold text-white">
          <Flame size={12} /> HOT
        </span>
      )}
      <TCard className={`p-3.5 ${done ? "opacity-60" : ""}`}>
        <div className="flex items-start gap-3">
          <Logo task={task} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[17px] font-extrabold leading-tight text-slate-900">
              {getDisplayName(task)}
            </p>
            <p className="mt-0.5 text-[13.5px] text-slate-500">
              {en ? "Complete to earn coins" : "Hoàn thành nhận thưởng"}
            </p>
            {task.pendingReview && (
              <p className="mt-0.5 text-[13px] font-semibold text-amber-600">
                {en ? "Waiting for admin review" : "Đang chờ admin duyệt"}
              </p>
            )}
            {task.provider === "TASKDAILY" && (
              <p className="mt-0.5 text-[13px] font-semibold text-amber-600">{t("tk.taskdailyNote")}</p>
            )}
          </div>
          <button
            type="button"
            onClick={() => setInfo((v) => !v)}
            aria-label="info"
            className={`mt-0.5 shrink-0 active:scale-95 ${info ? "text-emerald-600" : "text-slate-400"}`}
          >
            <Info size={19} />
          </button>
          <button
            type="button"
            onClick={() => onPin(task.id)}
            aria-label="pin"
            className={`mt-0.5 shrink-0 active:scale-95 ${pinned ? "text-amber-500" : "text-slate-400"}`}
          >
            <Pin size={19} className={pinned ? "fill-current" : ""} />
          </button>
        </div>

        {info && (
          <div className="mt-2.5 space-y-0.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-[13px] text-slate-600">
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

        <div className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1">
          <span className="text-[15px] font-black text-amber-700">+{finalReward} xu</span>
          <span className="text-[12.5px] text-amber-700/70">(≈{finalReward}đ)</span>
          {bonusPct > 0 && (
            <span className="ml-1 rounded-full bg-emerald-100 px-1.5 py-0.5 text-[11px] font-bold text-emerald-700">
              +{bonusPct}%
            </span>
          )}
        </div>

        <div className="mt-2.5 flex items-center justify-between gap-2">
          <p className="text-[13.5px] text-slate-500">
            {en ? "Progress" : "Tiến độ"}: <b className="text-slate-900">{task.completedToday}</b> / {task.daily_limit}
          </p>
          <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[12.5px] font-semibold text-slate-600">
            {task.daily_limit} {en ? "runs / day" : "lượt / ngày"}
          </span>
        </div>
        <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-slate-200">
          <div
            className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-teal-500 transition-all"
            style={{ width: `${pct}%` }}
          />
        </div>

        <button
          type="button"
          onClick={() => onStart(task)}
          disabled={done || starting || blocked || busy}
          className="mt-3 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 text-[15px] font-extrabold text-white transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {starting ? <Loader2 size={17} className="animate-spin" /> : <Link2 size={17} />}
          {label}
        </button>
      </TCard>
    </div>
  );
}

export function TaskSkeleton() {
  return (
    <TCard className="p-3.5">
      <div className="flex items-center gap-3">
        <div className="h-[46px] w-[46px] animate-pulse rounded-xl bg-slate-200" />
        <div className="flex-1 space-y-2">
          <div className="h-5 w-32 animate-pulse rounded bg-slate-200" />
          <div className="h-4 w-44 animate-pulse rounded bg-slate-200" />
        </div>
      </div>
      <div className="mt-3 h-7 w-28 animate-pulse rounded-lg bg-slate-200" />
      <div className="mt-3 h-11 w-full animate-pulse rounded-xl bg-slate-200" />
    </TCard>
  );
}
