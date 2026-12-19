// src/pages/Leaderboard.jsx — bảng xếp hạng (bấm avatar/tên để xem trang cá nhân)
// - Giao diện kiểu trang Contests của Higgsfield: hàng tab gạch chân (Làm nhiệm vụ / Tổng Coin), hàng chip khung thời gian
//   cuộn ngang, 3 thẻ top nhỏ trượt ngang (ảnh bìa phủ kín, viên trạng thái trên, giá trị có vòng nguyệt quế dưới),
//   rồi danh sách Top 10 dạng dòng có đường kẻ mỏng. Màu nhấn: xanh chanh (#d9ff3f).
//   KÍCH CỠ THẺ TOP 3: sửa ở PodiumCard (w-[58%], max-w-[240px], aspect-[3/4]) và 2 ô skeleton ở phần loading.
//   Dữ liệu lấy từ RPC get_leaderboard_v2 (tự làm mới mỗi 10 giây).
// - Mỗi lần vào trang, mặc định mở tab "Tổng Coin" (đổi ở useState của mode trong component Leaderboard).
// - CHỈ TIÊU: sửa số ở hằng số TARGETS bên dưới (theo chế độ + khung thời gian). "Tất cả thời gian" không có chỉ tiêu.
// - PHẦN THƯỞNG đua top tuần: sửa số ở hằng số PRIZES. Chỉ hiện ở bảng Tổng Coin, khung "Tuần này" (kèm đồng hồ đếm ngược
//   đến 0h thứ Hai giờ Việt Nam). Hạng nào đạt chỉ tiêu mới được nhận thưởng, chưa đạt thì không có (không dồn xuống hạng dưới).
//   Đang TẮT (PRIZE_RACE_ON = false) vì tuần này chưa có đợt đua top; đổi thành true khi mở đợt mới.
// - LbAvatar vẫn được export cho PublicProfile.jsx / ProfileCard.jsx dùng (thêm userId => hiện khung avatar đã mua)
import React, { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Check, ChevronDown, Flag, Info, Trophy } from "lucide-react";

import TopHeader from "../components/TopHeader.jsx";
import BottomNav from "../components/BottomNav.jsx";
import useSession from "../hooks/useSession.js";
import { supabase } from "../lib/supabaseClient.js";
import VerifiedBadge from "../components/VerifiedBadge.jsx"; // ✓
import { CosmeticFrame } from "../components/cosmetics/Cosmetics.jsx";

const MODES = [
  { key: "tasks", label: "Làm nhiệm vụ" },
  { key: "coins", label: "Tổng Coin" },
];
const PERIODS = [
  { key: "week", label: "Tuần này", text: "tuần này" },
  { key: "last_week", label: "Tuần trước", text: "tuần trước" },
  { key: "month", label: "Tháng này", text: "tháng này" },
  { key: "last_month", label: "Tháng trước", text: "tháng trước" },
  { key: "all", label: "Tất cả thời gian", text: "mọi thời gian" },
];

// CHỈ TIÊU tối thiểu (sửa số ở đây): coins = số Coin kiếm được, tasks = số lượt nhiệm vụ hoàn thành. Không có key = không có chỉ tiêu
const TARGETS = {
  coins: { week: 25000, last_week: 25000, month: 4000, last_month: 4000 },
  tasks: { week: 10, last_week: 10, month: 40, last_month: 40 },
};
const targetOf = (mode, period) => TARGETS[mode]?.[period] || 0;

// PHẦN THƯỞNG đua top tuần (đơn vị: xu). Chỉ hiện ở bảng Tổng Coin, khung "Tuần này"
// Đã giảm 30% (trước đây: 25000 / 15000 / 10000)
const PRIZES = { 1: 17500, 2: 10500, 3: 7000 };
// Công tắc: false = ẩn khung "Phần thưởng đua top tuần" + dòng thưởng ở thẻ top 3 (chưa có đợt đua mới); true = hiện lại
const PRIZE_RACE_ON = false;
const hasPrize = (mode, period) => PRIZE_RACE_ON && mode === "coins" && period === "week";

const POLL_MS = 10000;
const TOP_N = 10;
const fmt = (n) => Number(n || 0).toLocaleString("vi-VN");
const nameOf = (u) => u?.display_name || u?.username || "Người dùng";

// Nhãn mục (giống kiểu Higgsfield); màu nhấn xanh chanh là #d9ff3f
const LABEL = "text-[12.5px] font-bold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400";

/* Số mili-giây còn lại đến 0h thứ Hai tới (giờ Việt Nam, UTC+7, không có giờ mùa hè) */
const VN_OFFSET_MS = 7 * 3600 * 1000;
function msToNextMonday() {
  const vn = new Date(Date.now() + VN_OFFSET_MS); // đọc bằng getUTC* = giờ Việt Nam
  const daysUntil = ((8 - vn.getUTCDay()) % 7) || 7; // Chủ nhật=1 ngày, thứ Hai=7 ngày
  const target = Date.UTC(vn.getUTCFullYear(), vn.getUTCMonth(), vn.getUTCDate() + daysUntil) - VN_OFFSET_MS;
  return Math.max(0, target - Date.now());
}

/* ---------- Avatar có chữ cái dự phòng (+ khung đã mua nếu có userId) ---------- */
export function LbAvatar({ src, name, size = "h-12 w-12", text = "text-base", ring = "", userId, frameW = 3 }) {
  const [failed, setFailed] = useState(false);
  const initial = (name || "U").charAt(0).toUpperCase();

  const body =
    src && !failed ? (
      <img
        src={src}
        alt=""
        onError={() => setFailed(true)}
        className={`${size} ${ring} shrink-0 rounded-full object-cover`}
      />
    ) : (
      <div
        className={`${size} ${text} ${ring} flex shrink-0 items-center justify-center rounded-full bg-slate-100 font-bold text-slate-500 dark:bg-slate-800`}
      >
        {initial}
      </div>
    );

  if (!userId) return body;
  return (
    <span className="relative inline-flex shrink-0 rounded-full">
      {body}
      <CosmeticFrame userId={userId} w={frameW} />
    </span>
  );
}

function Card({ className = "", children }) {
  return (
    <section
      className={`rounded-2xl border border-black/10 bg-slate-50 dark:border-white/10 dark:bg-[#0b0b0c] ${className}`}
    >
      {children}
    </section>
  );
}

/* Nhãn xanh "Đạt chỉ tiêu" (hiện ở bảng Top 10) */
function TargetPill({ className = "" }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border border-emerald-500/60 bg-emerald-50 px-2 py-0.5 text-[11.5px] font-bold text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400 ${className}`}
    >
      <Check size={12} strokeWidth={3} /> Đạt chỉ tiêu
    </span>
  );
}

/* Đồng hồ đếm ngược đến lúc reset bảng tuần (0h thứ Hai giờ Việt Nam) */
function WeekCountdown() {
  const [left, setLeft] = useState(msToNextMonday);
  useEffect(() => {
    const id = setInterval(() => setLeft(msToNextMonday()), 1000);
    return () => clearInterval(id);
  }, []);
  const s = Math.floor(left / 1000);
  const d = Math.floor(s / 86400);
  const pad = (n) => String(n).padStart(2, "0");
  const clock = `${pad(Math.floor((s % 86400) / 3600))}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`;
  return (
    <span className="inline-block rounded-full border border-amber-400/50 bg-amber-50 px-2.5 py-0.5 text-[12px] font-extrabold tabular-nums text-amber-700 dark:bg-amber-400/10 dark:text-yellow-300">
      Còn {d > 0 ? `${d} ngày ` : ""}
      {clock}
    </span>
  );
}

/* Khung "Phần thưởng đua top tuần" (gọn): tiêu đề + đếm ngược, Top 1/2/3, chỉ tiêu */
function PrizeBanner({ target }) {
  return (
    <Card className="px-3.5 py-3">
      <h2 className="flex items-center gap-1.5 text-[14.5px] font-extrabold leading-tight">
        <Trophy size={15} className="shrink-0 text-amber-500" />
        Phần thưởng đua top tuần
      </h2>
      <div className="mt-1.5">
        <WeekCountdown />
      </div>
      <div className="mt-2 space-y-1">
        {[1, 2, 3].map((r) => (
          <div
            key={r}
            className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[13px] dark:border-white/10 dark:bg-black"
          >
            <span className="font-bold">Top {r}</span>
            <span className="font-extrabold text-yellow-600 dark:text-yellow-300">
              {fmt(PRIZES[r])} xu{" "}
              <span className="text-[11px] font-semibold opacity-70">(≈ {fmt(PRIZES[r])}đ)</span>
            </span>
          </div>
        ))}
      </div>
      <p className="mt-2 rounded-lg border border-amber-400/40 bg-amber-50 px-2.5 py-1.5 text-[12px] leading-snug text-slate-600 dark:bg-amber-400/10 dark:text-slate-300">
        <b className="text-amber-700 dark:text-amber-300">Chỉ tiêu: ≥ {fmt(target)} xu/tuần.</b> Top 1, 2, 3 đạt chỉ tiêu
        mới nhận thưởng, chưa đạt thì không có.
      </p>
    </Card>
  );
}

/* Vòng nguyệt quế hai bên giá trị (giống phần thưởng $200,000 ở trang mẫu) */
function Laurel({ flip = false }) {
  return (
    <svg
      width="15"
      height="23"
      viewBox="0 0 22 34"
      fill="currentColor"
      aria-hidden="true"
      className={`shrink-0 ${flip ? "-scale-x-100" : ""}`}
    >
      <path d="M15 2 Q3 13 9 32" stroke="currentColor" strokeWidth="1.1" fill="none" />
      {[
        [16, 6, -55],
        [12, 12, -45],
        [9, 18, -30],
        [8, 24, -15],
        [9, 29, 0],
      ].map(([x, y, r], i) => (
        <ellipse key={i} cx={x} cy={y} rx="2.2" ry="4.4" transform={`rotate(${r} ${x} ${y})`} />
      ))}
    </svg>
  );
}

/* ---------- Thẻ top 1-2-3 (nhỏ gọn, trượt ngang, luôn nền đen) ----------
 * Có ảnh bìa: ảnh phủ kín thẻ, tối dần xuống dưới. Chưa có ảnh bìa: nền xám đen pha nhẹ màu nhấn (accent) của web.
 * Muốn to/nhỏ hơn: đổi w-[58%] / max-w-[240px] / aspect-[3/4] ở dòng đầu của return bên dưới. */
function PodiumCard({ user, rank, mode, target, prizeOn, onOpen }) {
  const [coverOk, setCoverOk] = useState(true);
  if (!user) return null;
  const name = nameOf(user);
  const showCover = Boolean(user.cover_url) && coverOk;
  const reached = target > 0 && Number(user.value || 0) >= target;
  const first = rank === 1;

  return (
    <div
      className={`relative aspect-[3/4] w-[58%] max-w-[240px] shrink-0 snap-start overflow-hidden rounded-[22px] border bg-black ${
        first ? "border-[#d9ff3f]/60" : "border-white/10"
      }`}
    >
      {showCover ? (
        <img
          src={user.cover_url}
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setCoverOk(false)}
          className="absolute inset-0 h-full w-full object-cover"
        />
      ) : (
        <div className="absolute inset-0 bg-gradient-to-br from-accent-600/40 via-zinc-900 to-black" />
      )}
      <div className="absolute inset-0 bg-gradient-to-b from-black/45 via-black/10 to-black/90" />

      {/* Viên trạng thái trên cùng */}
      <div className="absolute inset-x-0 top-3 flex flex-wrap justify-center gap-1.5 px-2">
        <span
          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[12px] font-semibold backdrop-blur ${
            first
              ? "border-[#d9ff3f]/70 bg-[#d9ff3f]/15 text-[#d9ff3f]"
              : "border-white/15 bg-black/50 text-slate-300"
          }`}
        >
          {first ? <span className="h-1.5 w-1.5 rounded-full bg-[#d9ff3f]" /> : <Flag size={11} />}
          Hạng {rank}
        </span>
        {reached && (
          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/50 bg-black/50 px-2.5 py-0.5 text-[12px] font-semibold text-emerald-300 backdrop-blur">
            <Check size={11} strokeWidth={3} /> Đạt chỉ tiêu
          </span>
        )}
      </div>

      {/* Avatar giữa thẻ */}
      <button
        onClick={() => onOpen(user)}
        aria-label={`Xem trang cá nhân ${name}`}
        className="absolute left-1/2 top-[40%] -translate-x-1/2 -translate-y-1/2 transition active:scale-95"
      >
        <LbAvatar
          src={user.avatar_url}
          name={name}
          size="h-16 w-16"
          text="text-2xl"
          ring="ring-2 ring-white/30"
          userId={user.id}
          frameW={3}
        />
      </button>

      {/* Giá trị + tên dưới cùng */}
      <button onClick={() => onOpen(user)} className="absolute inset-x-0 bottom-0 px-2 pb-3.5 text-center">
        <span className="flex items-center justify-center gap-1.5 text-white/70">
          <Laurel />
          <span className="text-[19px] font-bold leading-none text-white">
            {fmt(user.value)}
            {mode === "tasks" ? " lượt" : " Coin"}
          </span>
          <Laurel flip />
        </span>
        <span className="mt-1.5 flex items-center justify-center gap-1 text-[14px] font-semibold text-white">
          <span className="truncate">{name}</span>
          {user.is_verified === true && <VerifiedBadge size={13} />}
        </span>
        {mode === "coins" && (
          <span className="block text-[11.5px] text-slate-400">(≈ {fmt(user.value)}đ)</span>
        )}
        {/* Thưởng đua top tuần: đạt chỉ tiêu mới nhận, chưa đạt thì không */}
        {prizeOn &&
          (reached ? (
            <span className="mt-1 block text-[12px] font-extrabold text-emerald-400">
              Nhận thưởng +{fmt(PRIZES[rank])} xu
            </span>
          ) : (
            <span className="mt-1 block text-[11.5px] font-bold text-rose-400">Chưa đạt chỉ tiêu — không nhận thưởng</span>
          ))}
      </button>
    </div>
  );
}

/* ---------- Dòng trong danh sách Top 10 ---------- */
function Row({ user, mode, target, mine, onOpen }) {
  const name = nameOf(user);
  const reached = target > 0 && Number(user.value || 0) >= target;
  const rankColor =
    user.rank === 1
      ? "text-amber-400"
      : user.rank === 2
      ? "text-slate-400"
      : user.rank === 3
      ? "text-orange-500"
      : "text-slate-500 dark:text-slate-400";
  return (
    <button
      onClick={() => onOpen(user)}
      className={`flex w-full items-center gap-3 border-t border-black/10 px-1 py-3 text-left transition active:bg-black/5 dark:border-white/10 dark:active:bg-white/5 ${
        mine ? "bg-[#d9ff3f]/10" : ""
      }`}
    >
      <span className={`w-9 shrink-0 text-center text-[17px] font-black ${rankColor}`}>#{user.rank}</span>
      <LbAvatar src={user.avatar_url} name={name} size="h-14 w-14" text="text-lg" userId={user.id} />
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5">
          <span className="truncate text-[16px] font-bold text-slate-900 dark:text-white">{name}</span>
          {user.is_verified === true && <VerifiedBadge size={15} />}
        </span>
        {user.username && (
          <span className="block truncate text-[13.5px] text-slate-500 dark:text-slate-400">@{user.username}</span>
        )}
      </span>
      <span className="flex shrink-0 flex-col items-end text-right">
        {mode === "tasks" ? (
          <span className="text-[17px] font-extrabold text-slate-900 dark:text-white">{fmt(user.value)}</span>
        ) : (
          <>
            <span className="block text-[16px] font-extrabold text-slate-900 dark:text-white">
              {fmt(user.value)} Coin
            </span>
            <span className="block text-[12.5px] text-slate-500 dark:text-slate-400">(≈ {fmt(user.value)}đ)</span>
          </>
        )}
        {reached && <TargetPill className="mt-1" />}
      </span>
    </button>
  );
}

export default function Leaderboard() {
  const navigate = useNavigate();
  const { session } = useSession();
  const myId = session?.user?.id;

  // Mỗi lần vào bảng xếp hạng mặc định mở tab "Tổng Coin"
  const [mode, setMode] = useState("coins");
  const [period, setPeriod] = useState("week");
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState({ items: [], me: null, total: 0 });
  const [guideOpen, setGuideOpen] = useState(false);

  const load = useCallback(
    async (silent, isAlive) => {
      if (!silent) setLoading(true);
      try {
        const { data: res, error } = await supabase.rpc("get_leaderboard_v2", {
          p_mode: mode,
          p_period: period,
          p_limit: TOP_N,
        });
        if (error) throw error;
        if (!isAlive()) return;
        setData({ items: res?.items || [], me: res?.me || null, total: res?.total || 0 });
      } catch (err) {
        console.error("Load leaderboard error:", err);
        if (!silent && isAlive()) setData({ items: [], me: null, total: 0 });
      } finally {
        if (!silent && isAlive()) setLoading(false);
      }
    },
    [mode, period]
  );

  useEffect(() => {
    let alive = true;
    const isAlive = () => alive;
    load(false, isAlive);

    const id = setInterval(() => {
      if (!document.hidden) load(true, isAlive);
    }, POLL_MS);
    const onVisible = () => {
      if (!document.hidden) load(true, isAlive);
    };
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      alive = false;
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [load]);

  // Bấm vào chính mình -> trang cá nhân của mình; người khác -> /u/:id
  const openUser = (u) => {
    if (!u?.id) return;
    if (u.id === myId) navigate("/profile", { state: { screen: "profile" } });
    else navigate(`/u/${u.id}`);
  };

  const { items, me } = data;
  const p = PERIODS.find((x) => x.key === period) || PERIODS[0];
  const subtitle =
    mode === "tasks"
      ? `Những người vượt link xuất sắc nhất ${p.text}.`
      : `Những người kiếm được nhiều Coin nhất ${p.text}.`;
  const unit = mode === "tasks" ? "lượt" : "Coin";
  const verb = mode === "tasks" ? "hoàn thành thêm" : "kiếm thêm";

  const meta = session?.user?.user_metadata || {};
  const myName = me
    ? nameOf(me)
    : meta.full_name || meta.name || session?.user?.email?.split("@")[0] || "Bạn";
  const myAvatar = me?.avatar_url || meta.avatar_url || meta.picture;
  const myUsername = me?.username || meta.username || "";

  const tenth = items.length >= TOP_N ? Number(items[TOP_N - 1]?.value || 0) : 0;
  const need = me && me.rank > TOP_N ? Math.max(1, tenth - Number(me.value || 0) + 1) : 0;

  // chỉ tiêu của chế độ + khung thời gian đang xem (0 = không có)
  const target = targetOf(mode, period);
  const prizeOn = hasPrize(mode, period) && target > 0;
  const myValue = me ? Number(me.value || 0) : 0;
  const reached = target > 0 && myValue >= target;
  const pct = target > 0 ? Math.min(100, Math.round((myValue / target) * 100)) : 0;
  const gap = target > 0 ? Math.max(0, target - myValue) : 0;

  const rankText = !me
    ? "Bạn chưa có thành tích trong khoảng thời gian này. Làm nhiệm vụ để lên bảng xếp hạng!"
    : me.rank <= TOP_N
    ? `Bạn đang ở vị trí #${me.rank} — trong Top ${TOP_N}. Giữ vững phong độ nhé!`
    : `Bạn đang ở vị trí #${me.rank}. Cần ${verb} ${fmt(need)} ${unit} nữa để chen chân vào Top ${TOP_N}.`;
  const targetText =
    target > 0 && me
      ? reached
        ? ` Bạn đã đạt chỉ tiêu ${p.text} (tối thiểu ${fmt(target)} ${unit}).`
        : ` Cần ${verb} ${fmt(gap)} ${unit} nữa để đạt chỉ tiêu ${p.text} (tối thiểu ${fmt(target)} ${unit}).`
      : "";

  const hideBar = "[scrollbar-width:none] [&::-webkit-scrollbar]:hidden";

  return (
    <div className="min-h-screen bg-white pb-32 text-slate-900 dark:bg-black dark:text-white">
      <TopHeader />

      <main className="mx-auto max-w-md px-4 pb-4 md:max-w-3xl">
        <h1 className="sr-only">Bảng xếp hạng</h1>

        {/* Hàng tab gạch chân: chế độ xem */}
        <div
          role="tablist"
          className={`-mx-4 flex gap-7 overflow-x-auto border-b border-black/10 px-4 dark:border-white/10 ${hideBar}`}
        >
          {MODES.map((m) => (
            <button
              key={m.key}
              role="tab"
              aria-selected={mode === m.key}
              onClick={() => setMode(m.key)}
              className={`relative shrink-0 py-3 text-[15px] font-semibold transition ${
                mode === m.key ? "text-slate-900 dark:text-white" : "text-slate-400 dark:text-slate-500"
              }`}
            >
              {m.label}
              {mode === m.key && (
                <span className="absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-slate-900 dark:bg-white" />
              )}
            </button>
          ))}
        </div>

        {/* Hàng chip khung thời gian (cuộn ngang) */}
        <div className={`-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1 ${hideBar}`}>
          {PERIODS.map((x) => (
            <button
              key={x.key}
              onClick={() => setPeriod(x.key)}
              aria-pressed={period === x.key}
              className={`shrink-0 rounded-full border px-3.5 py-1 text-[13.5px] font-semibold transition ${
                period === x.key
                  ? "border-transparent bg-[#d9ff3f] text-black"
                  : "border-black/15 text-slate-600 dark:border-white/15 dark:text-slate-300"
              }`}
            >
              {x.label}
            </button>
          ))}
        </div>

        <p className="mt-3 text-[13.5px] leading-snug text-slate-500 dark:text-slate-400">{subtitle}</p>

        {/* Phần thưởng đua top tuần (chỉ bảng Tổng Coin, khung "Tuần này"; đang tắt bằng PRIZE_RACE_ON) */}
        {prizeOn && (
          <div className="mt-4">
            <PrizeBanner target={target} />
          </div>
        )}

        {loading ? (
          <div className={`-mx-4 mt-3 flex gap-3 overflow-hidden px-4 ${hideBar}`}>
            <div className="aspect-[3/4] w-[58%] max-w-[240px] shrink-0 animate-pulse rounded-[22px] bg-black/80 dark:bg-white/10" />
            <div className="aspect-[3/4] w-[58%] max-w-[240px] shrink-0 animate-pulse rounded-[22px] bg-black/80 dark:bg-white/10" />
          </div>
        ) : items.length === 0 ? (
          <Card className="mt-4 p-8 text-center text-[15px] text-slate-500 dark:text-slate-400">
            Chưa có ai trên bảng xếp hạng trong khoảng thời gian này.
          </Card>
        ) : (
          <>
            {/* Top 3: thẻ nhỏ trượt ngang */}
            <div className={`-mx-4 mt-3 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1 ${hideBar}`}>
              {[0, 1, 2].map((i) => (
                <PodiumCard
                  key={items[i]?.id || i}
                  user={items[i]}
                  rank={i + 1}
                  mode={mode}
                  target={target}
                  prizeOn={prizeOn}
                  onOpen={openUser}
                />
              ))}
            </div>

            {/* Top hiện tại của bạn */}
            {myId && (
              <section className="mt-6">
                <h2 className={LABEL}>Top hiện tại của bạn · {p.text}</h2>

                <Card className="mt-3 p-4">
                  <div className="flex items-center gap-3">
                    <LbAvatar src={myAvatar} name={myName} size="h-14 w-14" text="text-xl" userId={myId} frameW={3} />
                    <div className="min-w-0">
                      <p className="flex items-center gap-2 text-[18px] font-bold">
                        <span className="truncate">{myName}</span>
                        <span className="shrink-0 text-[13.5px] font-semibold text-slate-500 dark:text-slate-400">
                          (Bạn)
                        </span>
                      </p>
                      {myUsername && (
                        <p className="truncate text-[14.5px] text-slate-500 dark:text-slate-400">@{myUsername}</p>
                      )}
                    </div>
                  </div>

                  <div
                    className={`mt-4 grid divide-x divide-black/10 border-t border-black/10 pt-4 dark:divide-white/10 dark:border-white/10 ${
                      target > 0 ? "grid-cols-3" : "grid-cols-2"
                    }`}
                  >
                    {/* Thứ hạng */}
                    <div className="px-1 text-center">
                      <p className="text-[26px] font-black leading-tight text-slate-900 dark:text-[#d9ff3f]">
                        {me ? `#${me.rank}` : "—"}
                      </p>
                      <p className="mt-1 text-[11.5px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Thứ hạng
                      </p>
                    </div>

                    {/* Đã kiếm / đã hoàn thành */}
                    <div className="px-1 text-center">
                      <p className="text-[22px] font-black leading-tight">
                        {fmt(myValue)}
                        <span className="ml-1 text-[12.5px] font-bold text-slate-500 dark:text-slate-400">{unit}</span>
                      </p>
                      {mode === "coins" && (
                        <p className="text-[12px] font-semibold text-slate-500 dark:text-slate-400">(≈ {fmt(myValue)}đ)</p>
                      )}
                      <p className="mt-1 text-[11.5px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        {mode === "tasks" ? "Hoàn thành" : "Kiếm được"}
                      </p>
                    </div>

                    {/* Chỉ tiêu + thanh tiến độ (chỉ hiện khi khung thời gian này có chỉ tiêu) */}
                    {target > 0 && (
                      <div className="flex flex-col items-center px-1 text-center">
                        <p
                          className={`text-[20px] font-black leading-tight ${
                            reached ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"
                          }`}
                        >
                          {fmt(myValue)}
                          <span className="text-[13px] font-bold"> / {fmt(target)}</span>
                        </p>
                        <p className="mt-1 text-[11.5px] font-bold uppercase leading-tight tracking-wider text-slate-500 dark:text-slate-400">
                          {reached ? "Đạt chỉ tiêu" : "Chưa đạt chỉ tiêu"}
                        </p>
                        <div className="mt-2 h-1.5 w-[80%] overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
                          <div
                            className={`h-full rounded-full ${reached ? "bg-emerald-500" : "bg-rose-500"}`}
                            style={{ width: `${Math.max(pct, myValue > 0 ? 4 : 0)}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  <p className="mt-4 text-[15px] leading-6 text-slate-600 dark:text-slate-300">
                    {rankText}
                    {targetText}
                  </p>
                  {!me && (
                    <button
                      onClick={() => navigate("/tasks")}
                      className="mt-3 w-full rounded-full bg-[#d9ff3f] py-3 text-[16px] font-bold text-black active:scale-[0.98]"
                    >
                      Làm nhiệm vụ
                    </button>
                  )}
                </Card>
              </section>
            )}

            {/* Danh sách Top 10 */}
            <section className="mt-6">
              <div className="flex items-baseline justify-between gap-3">
                <h2 className={LABEL}>
                  Top {TOP_N} {mode === "tasks" ? "làm nhiệm vụ" : "Coin kiếm được"} · {p.text}
                </h2>
                <span className="shrink-0 text-[13px] text-slate-500 dark:text-slate-400">
                  {items.length} người chơi
                </span>
              </div>
              <div className="mt-2 border-b border-black/10 dark:border-white/10">
                {items.map((u) => (
                  <Row key={u.id} user={u} mode={mode} target={target} mine={u.id === myId} onOpen={openUser} />
                ))}
              </div>
            </section>
          </>
        )}

        {/* Hướng dẫn (thu gọn) */}
        <Card className="mt-6">
          <button
            onClick={() => setGuideOpen((v) => !v)}
            aria-expanded={guideOpen}
            className="flex w-full items-center gap-3 px-4 py-4 text-left"
          >
            <Info size={20} className="shrink-0 text-slate-500 dark:text-[#d9ff3f]" />
            <span className="flex-1 text-[16px] font-bold leading-snug">Hướng dẫn bảng xếp hạng</span>
            <ChevronDown
              size={20}
              className={`shrink-0 text-slate-500 transition-transform dark:text-slate-300 ${
                guideOpen ? "rotate-180" : ""
              }`}
            />
          </button>
          {guideOpen && (
            <div className="space-y-2.5 px-4 pb-4">
              {[
                [
                  "Phân loại xếp hạng:",
                  ' Hệ thống chia làm 2 bảng: "Làm nhiệm vụ" (tính số lượt nhiệm vụ hoàn thành) và "Tổng Coin" (tính toàn bộ Coin kiếm được từ nhiệm vụ, điểm danh, mốc thưởng, mini game...).',
                ],
                [
                  "Khung thời gian lọc:",
                  " Bạn có thể xem thành tích theo Tuần này, Tuần trước, Tháng này, Tháng trước hoặc Tất cả thời gian. Tuần tính từ 0h thứ Hai đến hết Chủ nhật (giờ Việt Nam), sang thứ Hai bảng tuần tự về 0. Tháng tính theo 30 ngày gần nhất.",
                ],
                [
                  "Chỉ tiêu và thưởng:",
                  PRIZE_RACE_ON
                    ? ` Mỗi khung thời gian (trừ Tất cả thời gian) có một mức tối thiểu. Người chơi đạt mức này sẽ có nhãn Đạt chỉ tiêu; thanh tiến độ trong thẻ "Top hiện tại của bạn" cho biết bạn còn thiếu bao nhiêu. Ở bảng Tổng Coin tuần này, Top 1 / 2 / 3 đạt chỉ tiêu ${fmt(
                        TARGETS.coins.week
                      )} xu sẽ nhận thưởng ${fmt(PRIZES[1])} / ${fmt(PRIZES[2])} / ${fmt(
                        PRIZES[3]
                      )} xu; hạng nào chưa đạt chỉ tiêu thì không có thưởng.`
                    : ` Mỗi khung thời gian (trừ Tất cả thời gian) có một mức tối thiểu. Người chơi đạt mức này sẽ có nhãn Đạt chỉ tiêu; thanh tiến độ trong thẻ "Top hiện tại của bạn" cho biết bạn còn thiếu bao nhiêu.`,
                ],
                [
                  "Xem trang cá nhân:",
                  " Bấm vào một người chơi bất kỳ để xem trang cá nhân của họ. Bảng tự làm mới sau mỗi vài giây.",
                ],
              ].map(([b, t], i) => (
                <div
                  key={i}
                  className="flex gap-3 rounded-2xl border border-black/10 bg-white p-3.5 dark:border-white/10 dark:bg-black/40"
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#d9ff3f] text-[14px] font-extrabold text-black">
                    {i + 1}
                  </span>
                  <p className="text-[15px] leading-6 text-slate-600 dark:text-slate-300">
                    <b className="text-slate-900 dark:text-white">{b}</b>
                    {t}
                  </p>
                </div>
              ))}
            </div>
          )}
        </Card>
      </main>

      <BottomNav />
    </div>
  );
}
