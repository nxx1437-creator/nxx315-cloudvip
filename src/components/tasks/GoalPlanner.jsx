import React, { useEffect, useMemo, useState } from "react";
import { Target, Check, Pencil } from "lucide-react";

// Mục tiêu xu của người dùng (lưu theo tài khoản trên trình duyệt, giống nhiệm vụ ghim)
// goal = { target, days, start, offset, daily: { "YYYY-MM-DD": xu kiếm được trong ngày } }
// Màu: dùng class sáng của web (darkMode.css tự đổi khi bật chế độ đen) + màu [#hex] cho nút chính.
const PRESETS = [5000, 10000, 25000, 50000, 100000];
const DAY_OPTIONS = [7, 15, 30];
const keyOf = (id) => `coin_goal:${id}`;
const dayStr = (d = new Date()) => d.toLocaleDateString("en-CA");
const fmt = (n) => Number(n || 0).toLocaleString("vi-VN");

const BTN_MAIN =
  "bg-[#0f172a] text-white dark:bg-white dark:text-[#0f172a]";
const CHIP_ON =
  "border-[#0f172a] bg-[#0f172a] text-white dark:border-white dark:bg-white dark:text-[#0f172a]";

function load(id) {
  try {
    const raw = localStorage.getItem(keyOf(id));
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}
function save(id, g) {
  try {
    if (g) localStorage.setItem(keyOf(id), JSON.stringify(g));
    else localStorage.removeItem(keyOf(id));
  } catch {
    /* bỏ qua */
  }
}

function GradientPill({ children, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded-full bg-gradient-to-r from-orange-500 via-neutral-400 to-blue-500 p-[2px]"
    >
      <span className="block rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-slate-900">
        {children}
      </span>
    </button>
  );
}

export default function GoalPlanner({ userId, earnedToday = 0, tasks = [], bonusPct = 0 }) {
  const [goal, setGoal] = useState(null);
  const [editing, setEditing] = useState(false);
  const [target, setTarget] = useState(25000);
  const [days, setDays] = useState(30);

  useEffect(() => {
    if (!userId) {
      setGoal(null);
      return;
    }
    const g = load(userId);
    setGoal(g);
    if (g) {
      setTarget(g.target);
      setDays(g.days);
    }
  }, [userId]);

  // Mỗi ngày tối đa kiếm được bao nhiêu xu và 1 lượt trung bình được bao nhiêu xu
  const { capacity, avgReward } = useMemo(() => {
    let cap = 0;
    let plays = 0;
    tasks.forEach((x) => {
      const r = Math.floor((x.reward_coins || 0) * (1 + bonusPct / 100));
      cap += r * (x.daily_limit || 0);
      plays += x.daily_limit || 0;
    });
    return { capacity: cap, avgReward: plays ? cap / plays : 0 };
  }, [tasks, bonusPct]);

  // Ghi lại xu kiếm được hôm nay (chỉ tăng, nên tiêu xu không làm tụt tiến độ)
  useEffect(() => {
    if (!userId || !goal) return;
    const d = dayStr();
    const base = d === goal.start ? goal.offset || 0 : 0;
    const val = Math.max(0, earnedToday - base);
    if (val > (goal.daily?.[d] || 0)) {
      const next = { ...goal, daily: { ...goal.daily, [d]: val } };
      setGoal(next);
      save(userId, next);
    }
  }, [earnedToday, userId, goal]);

  if (!userId) return null;

  const startGoal = () => {
    const g = { target, days, start: dayStr(), offset: earnedToday, daily: {} };
    save(userId, g);
    setGoal(g);
    setEditing(false);
  };
  const removeGoal = () => {
    save(userId, null);
    setGoal(null);
    setEditing(false);
  };

  const card = "rounded-[28px] border border-slate-100 bg-white p-6 shadow-sm";

  // ----- Màn đặt mục tiêu (thanh trượt giống Krea) -----
  if (editing) {
    const perDay = Math.ceil(target / days);
    const plays = avgReward ? Math.ceil(perDay / avgReward) : 0;
    const ratio = capacity ? perDay / capacity : 0;
    const level = !capacity
      ? null
      : ratio <= 0.5
      ? ["Dễ đạt", "text-emerald-600"]
      : ratio <= 0.9
      ? ["Cần chăm chỉ", "text-amber-600"]
      : ["Rất khó đạt", "text-rose-600"];
    return (
      <div className={card}>
        <div className="text-sm tracking-wide text-slate-500">MỤC TIÊU XU</div>
        <div className="mt-1 text-2xl font-semibold text-slate-900">Bạn muốn kiếm bao nhiêu xu?</div>

        <div className="mt-6 text-center text-5xl font-bold tracking-tight text-slate-900">
          +{fmt(target)}
        </div>
        <div className="text-center text-slate-500">xu trong {days} ngày</div>

        <input
          type="range"
          min={1000}
          max={100000}
          step={1000}
          value={target}
          onChange={(e) => setTarget(Number(e.target.value))}
          className="mt-6 w-full accent-[#0f172a] dark:accent-white"
        />
        <div className="mt-3 flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setTarget(p)}
              className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${
                target === p ? CHIP_ON : "border-slate-200 text-slate-600"
              }`}
            >
              {fmt(p)}
            </button>
          ))}
        </div>

        <div className="mt-5 flex rounded-full border border-slate-200 bg-slate-50 p-1.5">
          {DAY_OPTIONS.map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setDays(d)}
              className={`flex-1 rounded-full py-2.5 text-sm font-semibold transition ${
                days === d ? BTN_MAIN : "text-slate-600"
              }`}
            >
              {d} ngày
            </button>
          ))}
        </div>

        <div className="mt-5 space-y-2 border-t border-slate-100 pt-4 text-sm">
          <div className="flex justify-between text-slate-500">
            <span>Mỗi ngày cần kiếm</span>
            <span className="font-semibold text-slate-900">{fmt(perDay)} xu</span>
          </div>
          {avgReward > 0 && (
            <div className="flex justify-between text-slate-500">
              <span>Khoảng số lượt làm mỗi ngày</span>
              <span className="font-semibold text-slate-900">~{plays} lượt</span>
            </div>
          )}
          {capacity > 0 && (
            <div className="flex justify-between text-slate-500">
              <span>Tối đa mỗi ngày</span>
              <span className="font-semibold text-slate-900">{fmt(capacity)} xu</span>
            </div>
          )}
          {level && (
            <div className="flex justify-between text-slate-500">
              <span>Mức độ</span>
              <span className={`font-semibold ${level[1]}`}>{level[0]}</span>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={startGoal}
          className={`mt-5 w-full rounded-full py-3.5 text-base font-semibold ${BTN_MAIN}`}
        >
          Đặt mục tiêu →
        </button>
        <button
          type="button"
          onClick={() => setEditing(false)}
          className="mt-2 w-full rounded-full py-2.5 text-sm font-semibold text-slate-500"
        >
          Để sau
        </button>
      </div>
    );
  }

  // ----- Chưa có mục tiêu -----
  if (!goal) {
    return (
      <div className={`${card} flex items-center justify-between gap-4`}>
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-slate-100">
            <Target size={20} className="text-slate-700" />
          </div>
          <div className="min-w-0">
            <div className="font-semibold text-slate-900">Đặt mục tiêu xu</div>
            <div className="truncate text-sm text-slate-500">
              Mình tính giúp mỗi ngày cần làm bao nhiêu lượt
            </div>
          </div>
        </div>
        <GradientPill onClick={() => setEditing(true)}>Đặt</GradientPill>
      </div>
    );
  }

  // ----- Đang theo dõi mục tiêu -----
  const earned = Object.values(goal.daily || {}).reduce((s, v) => s + (Number(v) || 0), 0);
  const elapsed = Math.max(0, Math.round((new Date(dayStr()) - new Date(goal.start)) / 86400000));
  const daysLeft = Math.max(1, goal.days - elapsed);
  const remaining = Math.max(0, goal.target - earned);
  const reached = earned >= goal.target;
  const expired = elapsed >= goal.days && !reached;
  const pct = Math.min(100, Math.round((earned / goal.target) * 100));
  const needToday = Math.ceil(remaining / daysLeft);
  const todayDone = Math.min(needToday, earnedToday);

  return (
    <div className={card}>
      <div className="flex items-start justify-between">
        <div>
          <div className="text-sm tracking-wide text-slate-500">MỤC TIÊU XU</div>
          <div className="mt-1 text-4xl font-bold text-slate-900">
            {fmt(earned)}
            <span className="text-lg font-medium text-slate-400"> / {fmt(goal.target)} xu</span>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setEditing(true)}
          aria-label="Sửa mục tiêu"
          className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 text-slate-500"
        >
          <Pencil size={15} />
        </button>
      </div>

      <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-slate-100">
        <div
          className="h-full rounded-full bg-gradient-to-r from-orange-500 to-blue-500 transition-all"
          style={{ width: `${pct}%` }}
        />
      </div>
      <div className="mt-2 flex justify-between text-sm text-slate-500">
        <span>{pct}%</span>
        <span>{reached ? "Đã đạt" : expired ? "Hết hạn" : `Còn ${daysLeft} ngày`}</span>
      </div>

      {reached ? (
        <div className="mt-4 flex items-center gap-2 rounded-2xl bg-emerald-50 px-4 py-3 text-emerald-700">
          <Check size={18} /> Chúc mừng, bạn đã đạt mục tiêu!
        </div>
      ) : expired ? (
        <div className="mt-4 rounded-2xl bg-slate-50 px-4 py-3 text-sm text-slate-600">
          Mục tiêu đã hết hạn, còn thiếu {fmt(remaining)} xu. Đặt mục tiêu mới nhé.
        </div>
      ) : (
        <div className="mt-4 space-y-2 border-t border-slate-100 pt-4 text-sm">
          <div className="flex justify-between text-slate-500">
            <span>Hôm nay nên kiếm</span>
            <span className="font-semibold text-slate-900">
              {fmt(todayDone)} / {fmt(needToday)} xu
            </span>
          </div>
          {avgReward > 0 && (
            <div className="flex justify-between text-slate-500">
              <span>Khoảng số lượt cần làm</span>
              <span className="font-semibold text-slate-900">
                ~{Math.max(0, Math.ceil((needToday - todayDone) / avgReward))} lượt nữa
              </span>
            </div>
          )}
        </div>
      )}

      <div className="mt-4 flex gap-2">
        {(reached || expired) && (
          <button
            type="button"
            onClick={() => setEditing(true)}
            className={`flex-1 rounded-full py-3 text-sm font-semibold ${BTN_MAIN}`}
          >
            Đặt mục tiêu mới
          </button>
        )}
        <button
          type="button"
          onClick={removeGoal}
          className="rounded-full border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-500"
        >
          Xóa
        </button>
      </div>
    </div>
  );
}
