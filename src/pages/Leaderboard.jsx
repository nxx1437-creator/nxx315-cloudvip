// src/pages/Leaderboard.jsx — bảng xếp hạng (bấm avatar/tên để xem trang cá nhân)
// - Giao diện mới: 2 chế độ (Làm nhiệm vụ / Tổng Coin) + bộ lọc thời gian, 3 thẻ top (có ảnh bìa người dùng),
//   thẻ "Top hiện tại của bạn" (3 ô: Thứ hạng / đã kiếm / Chỉ tiêu có thanh tiến độ), bảng Top 10 và phần hướng dẫn thu gọn.
//   Dữ liệu lấy từ RPC get_leaderboard_v2 (tự làm mới mỗi 10 giây).
// - CHỈ TIÊU: sửa số ở hằng số TARGETS bên dưới (theo chế độ + khung thời gian). "Tất cả thời gian" không có chỉ tiêu.
// - PHẦN THƯỞNG ĐUA TOP: sửa số ở hằng số PRIZES bên dưới. Top 1/2/3 phải ĐẠT CHỈ TIÊU mới nhận thưởng, không đạt thì không có thưởng.
//   (Chỉ HIỂN THỊ trên bảng xếp hạng — việc cộng Coin thưởng cho người thắng chưa tự động.)
// - LbAvatar vẫn được export cho PublicProfile.jsx / ProfileCard.jsx dùng (thêm userId => hiện khung avatar đã mua)
import React, { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Check, ChevronDown, Crown, Info, Trophy } from "lucide-react";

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

// PHẦN THƯỞNG đua top (sửa số ở đây): { hạng: số Coin thưởng }. Không có key = không có thưởng.
const WEEK_PRIZES = { 1: 25000, 2: 15000, 3: 10000 };
const PRIZES = {
  coins: { week: WEEK_PRIZES, last_week: WEEK_PRIZES },
};
const prizesOf = (mode, period) => PRIZES[mode]?.[period] || null;

// Đếm ngược tới 0h thứ 2 tiếp theo (giờ Việt Nam, UTC+7, không có giờ mùa hè)
const VN_OFFSET_MS = 7 * 3600 * 1000;
function msUntilNextMondayVN(now = Date.now()) {
  const vn = new Date(now + VN_OFFSET_MS); // đọc bằng getUTC* để ra giờ VN
  const dow = vn.getUTCDay(); // 0 = Chủ nhật
  const daysToMonday = (8 - dow) % 7 || 7;
  const nextMonday = Date.UTC(vn.getUTCFullYear(), vn.getUTCMonth(), vn.getUTCDate() + daysToMonday) - VN_OFFSET_MS;
  return nextMonday - now;
}
function fmtCountdown(ms) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const d = Math.floor(s / 86400);
  const hh = String(Math.floor((s % 86400) / 3600)).padStart(2, "0");
  const mm = String(Math.floor((s % 3600) / 60)).padStart(2, "0");
  const ss = String(s % 60).padStart(2, "0");
  return `${d} ngày ${hh}:${mm}:${ss}`;
}

const POLL_MS = 10000;
const TOP_N = 10;
const fmt = (n) => Number(n || 0).toLocaleString("vi-VN");
const nameOf = (u) => u?.display_name || u?.username || "Người dùng";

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
      className={`rounded-[28px] border border-slate-200 bg-white shadow-sm dark:border-white/10 dark:bg-[#0d1117]/95 dark:shadow-none ${className}`}
    >
      {children}
    </section>
  );
}

/* Nhãn xanh "Đạt chỉ tiêu" (hiện ở thẻ top 3 và bảng Top 10) */
function TargetPill({ className = "" }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border border-emerald-500/60 bg-emerald-50 px-2 py-0.5 text-[11.5px] font-bold text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400 ${className}`}
    >
      <Check size={12} strokeWidth={3} /> Đạt chỉ tiêu
    </span>
  );
}

/* Nhãn vàng "Nhận X Coin" — hạng này đạt chỉ tiêu nên nhận thưởng */
function PrizePill({ amount, className = "" }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border border-yellow-400/70 bg-yellow-50 px-2 py-0.5 text-[11.5px] font-bold text-yellow-700 dark:bg-yellow-400/10 dark:text-yellow-300 ${className}`}
    >
      <Trophy size={12} strokeWidth={2.5} /> Nhận {fmt(amount)} Coin
    </span>
  );
}

/* Nhãn đỏ "Chưa đạt chỉ tiêu — không nhận thưởng" */
function NoPrizePill({ className = "" }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border border-rose-500/60 bg-rose-50 px-2 py-0.5 text-[11.5px] font-bold text-rose-700 dark:bg-rose-500/10 dark:text-rose-400 ${className}`}
    >
      Chưa đạt chỉ tiêu · không nhận thưởng
    </span>
  );
}

/* Khung "Phần thưởng đua top" (chỉ hiện ở khung thời gian có thưởng). Đếm ngược chỉ cho "Tuần này". */
function PrizeBox({ prizes, target, unit, title, showCountdown }) {
  const [left, setLeft] = useState(() => msUntilNextMondayVN());
  useEffect(() => {
    if (!showCountdown) return undefined;
    setLeft(msUntilNextMondayVN());
    const id = setInterval(() => setLeft(msUntilNextMondayVN()), 1000);
    return () => clearInterval(id);
  }, [showCountdown]);

  return (
    <Card className="p-4">
      <h2 className="flex items-center gap-2 text-[18px] font-extrabold leading-snug">
        <Trophy size={18} className="shrink-0 text-amber-500 dark:text-yellow-300" />
        {title}
      </h2>
      {showCountdown && (
        <span className="mt-2 inline-block rounded-full border border-yellow-400/70 bg-yellow-50 px-3 py-1 text-[14px] font-bold text-yellow-700 dark:bg-yellow-400/10 dark:text-yellow-300">
          Còn {fmtCountdown(left)}
        </span>
      )}
      <div className="mt-3 space-y-2">
        {[1, 2, 3].map((r) =>
          prizes[r] ? (
            <div
              key={r}
              className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 dark:border-white/10 dark:bg-black"
            >
              <span className="text-[16px] font-extrabold">Top {r}</span>
              <span className="text-[16px] font-black text-amber-600 dark:text-yellow-300">
                {fmt(prizes[r])} {unit}
              </span>
            </div>
          ) : null
        )}
      </div>
      <div className="mt-3 rounded-2xl border border-amber-400/40 bg-amber-50 p-3.5 dark:bg-amber-400/5">
        <p className="text-[15px] font-extrabold text-amber-700 dark:text-yellow-300">
          Chỉ tiêu: ≥ {fmt(target)} {unit}/tuần
        </p>
        <p className="mt-1 text-[14px] leading-5 text-slate-600 dark:text-slate-300">
          Hạng nào đạt chỉ tiêu thì nhận thưởng của hạng đó. Hạng nào chưa đạt chỉ tiêu thì không nhận thưởng.
        </p>
      </div>
    </Card>
  );
}

/* Giá trị hiển thị theo chế độ */
function Value({ mode, v, className = "" }) {
  return mode === "tasks" ? (
    <span className={className}>{fmt(v)}</span>
  ) : (
    <span className={className}>
      {fmt(v)} Coin <span className="text-[0.78em] font-semibold opacity-70">(≈ {fmt(v)}đ)</span>
    </span>
  );
}

/* ---------- Thẻ top 1-2-3 (gọn, vuông vức, nền đen) ----------
 * Luôn nền đen (cả chế độ sáng). Có ảnh bìa: ảnh phủ đầu thẻ rồi mờ dần xuống đen.
 * Chưa có ảnh bìa: nền xám đen pha nhẹ màu nhấn (accent) của web. */
const PODIUM = {
  1: { border: "border-amber-400", badge: "from-amber-300 to-orange-500", ring: "ring-amber-300" },
  2: { border: "border-slate-400/80", badge: "from-slate-200 to-slate-400", ring: "ring-slate-300" },
  3: { border: "border-orange-500/80", badge: "from-orange-300 to-orange-600", ring: "ring-orange-400" },
};

function PodiumCard({ user, rank, mode, target, prize, onOpen }) {
  const [coverOk, setCoverOk] = useState(true);
  if (!user) return null;
  const s = PODIUM[rank];
  const name = nameOf(user);
  const showCover = Boolean(user.cover_url) && coverOk;
  const reached = target > 0 && Number(user.value || 0) >= target;

  return (
    <div className={`overflow-hidden rounded-xl border ${s.border} bg-black`}>
      <div
        className={`relative h-[84px] ${
          showCover ? "bg-black" : "bg-gradient-to-br from-accent-600/50 via-zinc-900 to-black"
        }`}
      >
        {showCover && (
          <img
            src={user.cover_url}
            alt=""
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setCoverOk(false)}
            className="h-full w-full object-cover"
          />
        )}
        {/* Mờ dần xuống đen cho liền mạch */}
        <div className="absolute inset-0 bg-gradient-to-b from-black/10 via-transparent to-black" />

        {/* Avatar nhỏ nằm giữa ảnh bìa */}
        <div className="absolute inset-x-0 top-6 flex justify-center">
          <button
            onClick={() => onOpen(user)}
            aria-label={`Xem trang cá nhân ${name}`}
            className="relative block transition active:scale-95"
          >
            {rank === 1 && (
              <Crown
                size={24}
                className="absolute -top-6 left-1/2 -translate-x-1/2 fill-amber-400 text-amber-500 drop-shadow"
              />
            )}
            <LbAvatar
              src={user.avatar_url}
              name={name}
              size="h-[48px] w-[48px]"
              text="text-lg"
              ring={`ring-2 ${s.ring}`}
              userId={user.id}
              frameW={3}
            />
            <span
              className={`absolute -bottom-2 left-1/2 flex h-[18px] min-w-[24px] -translate-x-1/2 items-center justify-center rounded-full bg-gradient-to-b px-1.5 text-[10.5px] font-black text-slate-900 shadow ring-2 ring-black ${s.badge}`}
            >
              #{rank}
            </span>
          </button>
        </div>
      </div>

      <button
        onClick={() => onOpen(user)}
        className="mx-2 mb-2 mt-1 block w-[calc(100%-1rem)] rounded-lg border border-white/10 bg-zinc-950 px-3 py-1.5 text-center transition active:scale-[0.99]"
      >
        <span className="flex items-center justify-center gap-1.5 text-[15px] font-extrabold text-white">
          <span className="truncate">{name}</span>
          {user.is_verified === true && <VerifiedBadge size={14} />}
        </span>
        <Value mode={mode} v={user.value} className="block text-[18px] font-black leading-tight text-yellow-300" />
        <span className="mt-0.5 flex flex-wrap items-center justify-center gap-2">
          <span className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-400">
            {mode === "tasks" ? "Hoàn thành" : "Kiếm được"}
          </span>
          {reached && <TargetPill />}
          {prize ? reached ? <PrizePill amount={prize} /> : <NoPrizePill /> : null}
        </span>
      </button>
    </div>
  );
}

/* ---------- Dòng trong bảng Top 10 ---------- */
function Row({ user, mode, target, prize, mine, onOpen }) {
  const name = nameOf(user);
  const reached = target > 0 && Number(user.value || 0) >= target;
  const rankColor =
    user.rank === 1
      ? "text-amber-400"
      : user.rank === 2
      ? "text-slate-300"
      : user.rank === 3
      ? "text-orange-500"
      : "text-slate-500 dark:text-slate-300";
  return (
    <button
      onClick={() => onOpen(user)}
      className={`grid w-full grid-cols-[3rem_minmax(0,1fr)_auto] items-center gap-2 border-t border-slate-100 px-4 py-3 text-left transition active:bg-slate-50 dark:border-white/10 dark:active:bg-white/5 ${
        user.rank === 1 ? "bg-amber-50 dark:bg-amber-400/5" : ""
      } ${mine ? "bg-emerald-50 dark:bg-emerald-400/10" : ""}`}
    >
      <span className={`text-[17px] font-black ${rankColor}`}>#{user.rank}</span>
      <span className="flex min-w-0 items-center gap-3">
        <LbAvatar src={user.avatar_url} name={name} size="h-11 w-11" userId={user.id} />
        <span className="min-w-0">
          <span className="flex items-center gap-1.5">
            <span className="truncate text-[16px] font-bold text-slate-900 dark:text-white">{name}</span>
            {user.is_verified === true && <VerifiedBadge size={15} />}
          </span>
          {user.username && (
            <span className="block truncate text-[13.5px] text-slate-500 dark:text-slate-400">@{user.username}</span>
          )}
        </span>
      </span>
      <span className="flex flex-col items-end text-right">
        {mode === "tasks" ? (
          <span className="text-[17px] font-extrabold text-slate-900 dark:text-white">{fmt(user.value)}</span>
        ) : (
          <>
            <span className="block text-[16px] font-extrabold text-yellow-600 dark:text-yellow-300">
              {fmt(user.value)} Coin
            </span>
            <span className="block text-[12.5px] text-slate-500 dark:text-slate-400">(≈ {fmt(user.value)}đ)</span>
          </>
        )}
        {reached && <TargetPill className="mt-1" />}
        {prize ? (
          reached ? (
            <PrizePill amount={prize} className="mt-1" />
          ) : (
            <NoPrizePill className="mt-1" />
          )
        ) : null}
      </span>
    </button>
  );
}

export default function Leaderboard() {
  const navigate = useNavigate();
  const { session } = useSession();
  const myId = session?.user?.id;

  const [mode, setMode] = useState("tasks");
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
  // phần thưởng đua top của chế độ + khung thời gian đang xem (null = không có)
  const prizes = target > 0 ? prizesOf(mode, period) : null;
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

  return (
    <div className="min-h-screen bg-[#f6f8fa] pb-32 text-slate-900 dark:bg-[#080c12] dark:text-white">
      <TopHeader />

      <main className="mx-auto max-w-md space-y-3 px-4 py-4 md:max-w-3xl">
        {/* Tiêu đề + bộ lọc (gọn, không icon) */}
        <Card className="p-5">
          <h1 className="text-[26px] font-extrabold leading-tight tracking-tight">Bảng xếp hạng</h1>
          <p className="mt-1.5 text-[14.5px] leading-snug text-slate-500 dark:text-slate-400">{subtitle}</p>

          <div
            role="tablist"
            className="mt-4 grid grid-cols-2 gap-1 rounded-2xl bg-slate-100 p-1 dark:bg-white/5"
          >
            {MODES.map((m) => (
              <button
                key={m.key}
                role="tab"
                aria-selected={mode === m.key}
                onClick={() => setMode(m.key)}
                className={`rounded-xl py-2.5 text-[15px] font-bold transition ${
                  mode === m.key
                    ? "bg-yellow-300 text-slate-900 shadow-sm"
                    : "text-slate-500 dark:text-slate-300"
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <div className="relative mt-2.5">
            <select
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
              aria-label="Khung thời gian"
              className="w-full appearance-none rounded-xl border border-slate-200 bg-white px-4 py-3 pr-11 text-[15px] font-semibold text-slate-900 outline-none focus-visible:ring-2 focus-visible:ring-yellow-300 dark:border-white/10 dark:bg-black dark:text-white"
            >
              {PERIODS.map((x) => (
                <option key={x.key} value={x.key}>
                  {x.label}
                </option>
              ))}
            </select>
            <ChevronDown
              size={18}
              className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 dark:text-slate-300"
            />
          </div>
        </Card>

        {/* Phần thưởng đua top tuần (chỉ hiện ở bảng Coin theo tuần) */}
        {prizes && (
          <PrizeBox
            prizes={prizes}
            target={target}
            unit={unit}
            title={period === "week" ? "Phần thưởng đua top tuần" : "Phần thưởng đua top tuần trước"}
            showCountdown={period === "week"}
          />
        )}

        {loading ? (
          <div className="space-y-2.5">
            <div className="h-32 animate-pulse rounded-xl bg-black/80" />
            <div className="h-32 animate-pulse rounded-xl bg-black/80" />
            <div className="h-32 animate-pulse rounded-xl bg-black/80" />
          </div>
        ) : items.length === 0 ? (
          <Card className="p-8 text-center text-[15px] text-slate-500 dark:text-slate-400">
            Chưa có ai trên bảng xếp hạng trong khoảng thời gian này.
          </Card>
        ) : (
          <>
            {/* Top 3 */}
            <div className="space-y-2.5">
              <PodiumCard
                key={items[0]?.id}
                user={items[0]}
                rank={1}
                mode={mode}
                target={target}
                prize={prizes?.[1]}
                onOpen={openUser}
              />
              <PodiumCard
                key={items[1]?.id}
                user={items[1]}
                rank={2}
                mode={mode}
                target={target}
                prize={prizes?.[2]}
                onOpen={openUser}
              />
              <PodiumCard
                key={items[2]?.id}
                user={items[2]}
                rank={3}
                mode={mode}
                target={target}
                prize={prizes?.[3]}
                onOpen={openUser}
              />
            </div>

            {/* Top hiện tại của bạn: 3 ô (Thứ hạng / Đã kiếm / Chỉ tiêu có thanh tiến độ) */}
            {myId && (
              <Card className="border-amber-400/40 p-4">
                <div className="flex items-baseline justify-between gap-2">
                  <h2 className="text-[22px] font-extrabold">Top hiện tại của bạn</h2>
                  <span className="shrink-0 text-[13px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    {p.text}
                  </span>
                </div>

                <div className="mt-3 flex items-center gap-3">
                  <LbAvatar src={myAvatar} name={myName} size="h-14 w-14" text="text-xl" userId={myId} frameW={3} />
                  <div className="min-w-0">
                    <p className="flex items-center gap-2 text-[20px] font-extrabold">
                      <span className="truncate">{myName}</span>
                      <span className="shrink-0 text-[14px] font-bold text-amber-500 dark:text-amber-400">(Bạn)</span>
                    </p>
                    {myUsername && (
                      <p className="truncate text-[15px] text-slate-500 dark:text-slate-400">@{myUsername}</p>
                    )}
                  </div>
                </div>

                <div className={`mt-3 grid gap-2 ${target > 0 ? "grid-cols-3" : "grid-cols-2"}`}>
                  {/* Ô 1: thứ hạng */}
                  <div className="flex flex-col items-center justify-center rounded-2xl border border-amber-400/60 bg-amber-50 px-1.5 py-3 text-center dark:bg-amber-400/10">
                    <p className="text-[28px] font-black leading-tight text-amber-600 dark:text-yellow-300">
                      {me ? `#${me.rank}` : "—"}
                    </p>
                    <p className="mt-1 text-[11.5px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Thứ hạng
                    </p>
                  </div>

                  {/* Ô 2: đã kiếm / đã hoàn thành */}
                  <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 px-1.5 py-3 text-center dark:border-white/10 dark:bg-black">
                    <p className="text-[24px] font-black leading-tight">
                      {fmt(myValue)}
                      <span className="ml-1 text-[13px] font-bold text-slate-500 dark:text-slate-400">{unit}</span>
                    </p>
                    {mode === "coins" && (
                      <p className="text-[12px] font-semibold text-slate-500 dark:text-slate-400">(≈ {fmt(myValue)}đ)</p>
                    )}
                    <p className="mt-1 text-[11.5px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      {mode === "tasks" ? "Hoàn thành" : "Kiếm được"} {p.text}
                    </p>
                  </div>

                  {/* Ô 3: chỉ tiêu + thanh tiến độ (chỉ hiện khi khung thời gian này có chỉ tiêu) */}
                  {target > 0 && (
                    <div
                      className={`flex flex-col items-center justify-center rounded-2xl border px-1.5 py-3 text-center ${
                        reached
                          ? "border-emerald-500/60 bg-emerald-50 dark:bg-emerald-500/10"
                          : "border-rose-500/50 bg-rose-50 dark:bg-rose-500/10"
                      }`}
                    >
                      <p
                        className={`text-[22px] font-black leading-tight ${
                          reached ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"
                        }`}
                      >
                        {fmt(myValue)}
                        <span className="text-[15px] font-bold"> / {fmt(target)}</span>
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

                <p className="mt-3 text-[15.5px] leading-6 text-slate-600 dark:text-slate-300">
                  {rankText}
                  {targetText}
                </p>
                {!me && (
                  <button
                    onClick={() => navigate("/tasks")}
                    className="mt-3 w-full rounded-2xl bg-yellow-300 py-3 text-[16px] font-extrabold text-slate-900 active:scale-[0.98]"
                  >
                    Làm nhiệm vụ
                  </button>
                )}
              </Card>
            )}

            {/* Bảng Top 10 */}
            <Card className="overflow-hidden">
              <div className="p-4 pb-3">
                <h2 className="text-[20px] font-extrabold leading-snug">
                  Xếp hạng Top {TOP_N} {mode === "tasks" ? "làm nhiệm vụ" : "Coin kiếm được"} ({p.text})
                </h2>
                <span className="mt-2 inline-block rounded-full border border-slate-200 bg-slate-50 px-3.5 py-1 text-[15px] font-semibold dark:border-white/15 dark:bg-black">
                  {items.length} người chơi
                </span>
              </div>
              <div className="grid grid-cols-[3rem_minmax(0,1fr)_auto] gap-2 border-t border-slate-100 bg-slate-50 px-4 py-3 text-[13px] font-extrabold uppercase tracking-wider text-slate-500 dark:border-white/10 dark:bg-white/5 dark:text-slate-400">
                <span>Hạng</span>
                <span>Người chơi</span>
                <span className="text-right">{mode === "tasks" ? "Lượt hoàn thành" : "Coin kiếm được"}</span>
              </div>
              {items.map((u) => (
                <Row
                  key={u.id}
                  user={u}
                  mode={mode}
                  target={target}
                  prize={prizes?.[u.rank]}
                  mine={u.id === myId}
                  onOpen={openUser}
                />
              ))}
            </Card>
          </>
        )}

        {/* Hướng dẫn (thu gọn) */}
        <Card>
          <button
            onClick={() => setGuideOpen((v) => !v)}
            aria-expanded={guideOpen}
            className="flex w-full items-center gap-3 px-4 py-4 text-left"
          >
            <Info size={20} className="shrink-0 text-amber-500 dark:text-yellow-300" />
            <span
              className={`flex-1 text-[17px] font-extrabold leading-snug ${
                guideOpen ? "text-amber-600 dark:text-yellow-300" : ""
              }`}
            >
              Hướng dẫn bảng xếp hạng
            </span>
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
                  " Bạn có thể xem thành tích theo Tuần này, Tuần trước, Tháng này, Tháng trước hoặc Tất cả thời gian. Tuần tính từ 0h thứ 2 (giờ Việt Nam) và tự reset về 0 vào thứ 2 tiếp theo, tháng tính theo 30 ngày gần nhất.",
                ],
                [
                  "Chỉ tiêu:",
                  " Mỗi khung thời gian (trừ Tất cả thời gian) có một mức tối thiểu. Người chơi đạt mức này sẽ có nhãn Đạt chỉ tiêu; thanh tiến độ trong thẻ \"Top hiện tại của bạn\" cho biết bạn còn thiếu bao nhiêu.",
                ],
                [
                  "Thưởng đua top tuần:",
                  ` Ở bảng Tổng Coin theo tuần, Top 1 nhận ${fmt(WEEK_PRIZES[1])} Coin, Top 2 nhận ${fmt(WEEK_PRIZES[2])} Coin, Top 3 nhận ${fmt(WEEK_PRIZES[3])} Coin. Hạng nào đạt chỉ tiêu thì nhận thưởng của hạng đó; chưa đạt chỉ tiêu thì không nhận thưởng.`,
                ],
                [
                  "Xem trang cá nhân:",
                  " Bấm vào một người chơi bất kỳ để xem trang cá nhân của họ. Bảng tự làm mới sau mỗi vài giây.",
                ],
              ].map(([b, t], i) => (
                <div
                  key={i}
                  className="flex gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-3.5 dark:border-white/10 dark:bg-black/40"
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-amber-100 text-[14px] font-extrabold text-amber-700 dark:bg-yellow-300/15 dark:text-yellow-300">
                    {i + 1}
                  </span>
                  <p className="text-[15.5px] leading-6 text-slate-600 dark:text-slate-300">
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
