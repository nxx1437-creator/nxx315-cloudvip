import React, { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { Target, Check, Pencil, ChevronDown, X } from "lucide-react";

// Mục tiêu xu của người dùng (lưu theo tài khoản trên trình duyệt, giống nhiệm vụ ghim)
// goal = { target, days, start, offset, daily: { "YYYY-MM-DD": xu kiếm được trong ngày } }
// Gọn để không chiếm chỗ: ngoài trang chỉ là 1 dòng (chưa đặt) hoặc 1 thẻ nhỏ có thanh tiến độ (đang theo dõi).
// Màn đặt/sửa mục tiêu (số lớn, thanh trượt dày tô gradient như Krea) mở dạng bảng trượt từ dưới lên.
// Bảng được vẽ thẳng vào <body> (createPortal) để phủ kín cả màn hình, không bị khung trang bao bên ngoài làm lệch/hở mép trên.
// Màu: class sáng của web (darkMode.css tự đổi khi bật chế độ đen) + màu [#hex] cho phần cần giữ nguyên.
const STOPS = [1000, 5000, 10000, 25000, 50000, 100000]; // các mốc in dưới thanh trượt
const DAY_OPTIONS = [7, 15, 30];
const keyOf = (id) => `coin_goal:${id}`;
const dayStr = (d = new Date()) => d.toLocaleDateString("en-CA");
const fmt = (n) => Number(n || 0).toLocaleString("en-US");
const short = (n) => (n >= 1000 ? `${n / 1000}K` : String(n));

const BTN_MAIN = "bg-[#0f172a] text-white dark:bg-white dark:text-[#0f172a]";

// Vị trí trên thanh (0..100) <-> số xu. Các mốc cách đều nhau nên kéo mượt cả mức nhỏ lẫn lớn.
const posToVal = (p) => {
  const n = STOPS.length - 1;
  const x = (Math.min(100, Math.max(0, p)) / 100) * n;
  const seg = Math.min(n - 1, Math.floor(x));
  const v = STOPS[seg] + (STOPS[seg + 1] - STOPS[seg]) * (x - seg);
  const step = v < 10000 ? 500 : 1000;
  return Math.max(STOPS[0], Math.round(v / step) * step);
};
const valToPos = (v) => {
  const n = STOPS.length - 1;
  for (let i = 0; i < n; i++) {
    if (v <= STOPS[i + 1]) {
      return ((i + (v - STOPS[i]) / (STOPS[i + 1] - STOPS[i])) / n) * 100;
    }
  }
  return 100;
};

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

// ---------- Thanh dày tô gradient (giống Krea) ----------
// pos: 0..100. onChange có thì kéo được (input range trong suốt nằm phủ lên trên).
function Track({ pos, onChange, labels, activeIdx }) {
  const fill = Math.max(pos, 0.0001);
  return (
    <div>
      <div className="relative h-14 overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
        {/* vạch chia */}
        <div className="absolute inset-0 flex items-center justify-between px-6">
          {Array.from({ length: 21 }).map((_, i) => (
            <span key={i} className="h-3 w-px bg-slate-300" />
          ))}
        </div>
        {/* phần đã tô */}
        <div
          className="absolute inset-y-0 left-0 min-w-[46px] rounded-2xl transition-[width] duration-150"
          style={{
            width: `${pos}%`,
            backgroundImage:
              "linear-gradient(90deg,#1e40af 0%,#3b82f6 45%,#f97316 100%)",
            backgroundSize: `${10000 / fill}% 100%`,
            backgroundRepeat: "no-repeat",
            boxShadow: "0 0 24px rgba(59,130,246,.35)",
          }}
        >
          <span className="absolute right-3.5 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-full bg-[#fff]" />
        </div>
        {onChange && (
          <input
            type="range"
            min={0}
            max={100}
            step={0.1}
            value={pos}
            onChange={(e) => onChange(Number(e.target.value))}
            aria-label="Chọn số xu mục tiêu"
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
          />
        )}
      </div>
      {labels && (
        <div className="mt-2 flex justify-between px-1 text-xs">
          {labels.map((l, i) => (
            <button
              key={l.key}
              type="button"
              onClick={l.onClick}
              className={`min-w-[32px] ${
                i === activeIdx ? "font-bold text-slate-900" : "text-slate-400"
              }`}
            >
              {l.text}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// Thanh tiến độ mảnh dùng cho thẻ gọn
function ThinBar({ pct }) {
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
      <div
        className="h-full rounded-full bg-gradient-to-r from-orange-500 to-blue-500 transition-all"
        style={{ width: `${Math.max(pct, pct > 0 ? 3 : 0)}%` }}
      />
    </div>
  );
}

// Một dòng thông tin căn giữa, có đường kẻ phía trên
function InfoRow({ label, children }) {
  return (
    <div className="border-t border-slate-100 py-3.5 text-center">
      <div className="text-xs text-slate-500">{label}</div>
      <div className="mt-1">{children}</div>
    </div>
  );
}

export default function GoalPlanner({ userId, earnedToday = 0, tasks = [], bonusPct = 0 }) {
  const [goal, setGoal] = useState(null);
  const [editing, setEditing] = useState(false);
  const [open, setOpen] = useState(false); // mở rộng chi tiết ở thẻ gọn
  const [target, setTarget] = useState(10000);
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

  // Đang mở bảng đặt mục tiêu thì khóa cuộn trang phía sau
  useEffect(() => {
    if (!editing) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [editing]);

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
    setOpen(false);
  };
  const removeGoal = () => {
    save(userId, null);
    setGoal(null);
    setEditing(false);
    setOpen(false);
  };
  const openEditor = () => {
    if (goal) {
      setTarget(goal.target);
      setDays(goal.days);
    }
    setEditing(true);
  };

  const card = "rounded-[24px] border border-slate-100 bg-white shadow-sm";

  // ----- Bảng đặt / sửa mục tiêu (trượt từ dưới lên) -----
  const sheet = (() => {
    if (!editing) return null;
    const pos = valToPos(target);
    const perDay = Math.ceil(target / days);
    const plays = avgReward ? Math.ceil(perDay / avgReward) : 0;
    const ratio = capacity ? perDay / capacity : 0;
    const level = !capacity
      ? null
      : ratio <= 0.5
      ? ["Dễ đạt", "bg-emerald-100 text-emerald-700"]
      : ratio <= 0.9
      ? ["Cần chăm chỉ", "bg-amber-100 text-amber-700"]
      : ["Rất khó đạt", "bg-rose-100 text-rose-700"];
    const nearest = STOPS.reduce(
      (best, s, i) => (Math.abs(s - target) < Math.abs(STOPS[best] - target) ? i : best),
      0
    );

    return (
      <div
        className="fixed inset-0 z-[70] flex items-end justify-center bg-slate-900/50 font-[Be_Vietnam_Pro] backdrop-blur-sm sm:items-center"
        style={{ top: 0, left: 0, right: 0, bottom: 0 }}
        onClick={() => setEditing(false)}
      >
        <div
          className="max-h-[88vh] w-full max-w-md overflow-y-auto rounded-t-[28px] bg-white p-5 pb-7 shadow-2xl sm:rounded-[28px]"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="relative text-center">
            <button
              type="button"
              onClick={() => setEditing(false)}
              aria-label="Đóng"
              className="absolute right-0 top-0 flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 text-slate-500"
            >
              <X size={16} />
            </button>
            <div className="text-xs text-slate-500">Mục tiêu xu</div>
            <div className="mt-1 text-[48px] font-bold leading-none tracking-tight text-slate-900">
              <span className="font-medium text-slate-400">+</span>
              {fmt(target)}
            </div>
            <div className="mt-2 text-sm text-slate-500">xu trong {days} ngày</div>
          </div>

          <div className="mt-5">
            <Track
              pos={pos}
              onChange={(p) => setTarget(posToVal(p))}
              activeIdx={nearest}
              labels={STOPS.map((s) => ({
                key: s,
                text: short(s),
                onClick: () => setTarget(s),
              }))}
            />
          </div>

          <div className="mt-3">
            <InfoRow label="Mỗi ngày cần kiếm">
              <div className="flex items-center justify-center gap-2">
                <span className="text-2xl font-semibold text-slate-900">{fmt(perDay)} xu</span>
                {level && (
                  <span className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${level[1]}`}>
                    {level[0]}
                  </span>
                )}
              </div>
            </InfoRow>

            {avgReward > 0 && (
              <InfoRow label="Khoảng số lượt làm mỗi ngày">
                <div className="text-sm text-slate-700">
                  <b className="text-slate-900">~{plays}</b> lượt nhiệm vụ
                </div>
                {capacity > 0 && (
                  <div className="mt-0.5 text-sm text-slate-700">
                    Tối đa <b className="text-slate-900">{fmt(capacity)}</b> xu / ngày
                  </div>
                )}
              </InfoRow>
            )}

            <InfoRow label="Thời gian thực hiện">
              <div className="mx-auto mt-2 flex max-w-xs rounded-full border border-slate-200 bg-slate-50 p-1.5">
                {DAY_OPTIONS.map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDays(d)}
                    className={`flex-1 rounded-full py-2 text-sm font-semibold transition ${
                      days === d ? BTN_MAIN : "text-slate-600"
                    }`}
                  >
                    {d} ngày
                  </button>
                ))}
              </div>
            </InfoRow>
          </div>

          <button
            type="button"
            onClick={startGoal}
            className={`mt-2 w-full rounded-full py-3.5 text-base font-semibold ${BTN_MAIN}`}
          >
            {goal ? "Lưu mục tiêu mới →" : "Đặt mục tiêu →"}
          </button>
          <button
            type="button"
            onClick={() => setEditing(false)}
            className="mt-2 w-full rounded-full py-2.5 text-sm font-semibold text-slate-500"
          >
            Để sau
          </button>
        </div>
      </div>
    );
  })();

  // Vẽ bảng thẳng vào <body> để phủ kín màn hình
  const sheetPortal =
    sheet && typeof document !== "undefined" ? createPortal(sheet, document.body) : null;

  // ----- Chưa có mục tiêu: 1 dòng mỏng -----
  if (!goal) {
    return (
      <>
        <div className={`${card} flex items-center justify-between gap-3 px-4 py-3`}>
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100">
              <Target size={17} className="text-slate-700" />
            </div>
            <div className="min-w-0">
              <div className="text-[15px] font-semibold leading-tight text-slate-900">
                Đặt mục tiêu xu
              </div>
              <div className="truncate text-xs text-slate-500">
                Tính giúp mỗi ngày cần làm bao nhiêu lượt
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={openEditor}
            className="shrink-0 rounded-full bg-gradient-to-r from-orange-500 via-neutral-400 to-blue-500 p-[2px]"
          >
            <span className="block rounded-full bg-white px-4 py-1.5 text-sm font-semibold text-slate-900">
              Đặt
            </span>
          </button>
        </div>
        {sheetPortal}
      </>
    );
  }

  // ----- Đang theo dõi mục tiêu: thẻ gọn, bấm để xem thêm -----
  const earned = Object.values(goal.daily || {}).reduce((s, v) => s + (Number(v) || 0), 0);
  const elapsed = Math.max(0, Math.round((new Date(dayStr()) - new Date(goal.start)) / 86400000));
  const daysLeft = Math.max(1, goal.days - elapsed);
  const remaining = Math.max(0, goal.target - earned);
  const reached = earned >= goal.target;
  const expired = elapsed >= goal.days && !reached;
  const pct = Math.min(100, Math.round((earned / goal.target) * 100));
  const needToday = Math.ceil(remaining / daysLeft);
  const todayDone = Math.min(needToday, earnedToday);
  const playsLeft = avgReward
    ? Math.max(0, Math.ceil((needToday - todayDone) / avgReward))
    : 0;

  const statusText = reached
    ? "Đã đạt mục tiêu"
    : expired
    ? "Hết hạn"
    : `Hôm nay ${fmt(todayDone)}/${fmt(needToday)} xu`;

  return (
    <>
      <div className={`${card} px-4 py-3`}>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="flex w-full items-center gap-3 text-left"
          aria-expanded={open}
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100">
            {reached ? (
              <Check size={17} className="text-emerald-600" />
            ) : (
              <Target size={17} className="text-slate-700" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline justify-between gap-2">
              <span className="truncate text-[15px] font-semibold text-slate-900">
                +{fmt(earned)}{" "}
                <span className="text-xs font-medium text-slate-400">
                  / {fmt(goal.target)} xu
                </span>
              </span>
              <span className="shrink-0 text-xs font-semibold text-slate-500">{pct}%</span>
            </div>
            <div className="mt-0.5 truncate text-xs text-slate-500">
              {statusText}
              {!reached && !expired && ` · còn ${daysLeft} ngày`}
            </div>
          </div>
          <ChevronDown
            size={16}
            className={`shrink-0 text-slate-400 transition-transform ${open ? "rotate-180" : ""}`}
          />
        </button>

        <div className="mt-2.5">
          <ThinBar pct={pct} />
        </div>

        {open && (
          <div className="mt-3 border-t border-slate-100 pt-3">
            {reached ? (
              <div className="flex items-center justify-center gap-2 rounded-2xl bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-700">
                <Check size={16} /> Chúc mừng, bạn đã đạt mục tiêu!
              </div>
            ) : expired ? (
              <div className="rounded-2xl bg-slate-50 px-4 py-2.5 text-center text-sm text-slate-600">
                Mục tiêu đã hết hạn, còn thiếu {fmt(remaining)} xu. Đặt mục tiêu mới nhé.
              </div>
            ) : (
              <div className="space-y-1 text-center text-sm text-slate-700">
                <div>
                  Hôm nay nên kiếm{" "}
                  <b className="text-slate-900">
                    {fmt(todayDone)} / {fmt(needToday)} xu
                  </b>
                </div>
                {avgReward > 0 && (
                  <div>
                    Còn khoảng <b className="text-slate-900">~{playsLeft}</b> lượt nữa hôm nay
                  </div>
                )}
              </div>
            )}

            <div className="mt-3 flex gap-2">
              <button
                type="button"
                onClick={openEditor}
                className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-full py-2.5 text-sm font-semibold ${BTN_MAIN}`}
              >
                <Pencil size={13} />
                {reached || expired ? "Đặt mục tiêu mới" : "Sửa mục tiêu"}
              </button>
              <button
                type="button"
                onClick={removeGoal}
                className="rounded-full border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-500"
              >
                Xóa
              </button>
            </div>
          </div>
        )}
      </div>
      {sheetPortal}
    </>
  );
}
