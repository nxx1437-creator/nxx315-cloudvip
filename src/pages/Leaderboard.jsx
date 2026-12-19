// src/pages/Leaderboard.jsx — bảng xếp hạng (bấm avatar/tên để xem trang cá nhân)
// - Giao diện kiểu trang Contests của Higgsfield, THEO ĐÚNG chế độ sáng/tối của web (nền trắng khi sáng, đen khi tối):
//   hàng tab gạch chân (Làm nhiệm vụ / Tổng Coin), hàng chip khung thời gian cuộn ngang,
//   3 THẺ TOP LỚN dọc (rộng ~90% màn hình, vuốt ngang, thẻ kế bên ló ra, LUÔN nền đen ở cả 2 chế độ),
//   tiêu đề mục chữ condensed ánh kim, rồi danh sách Top 10 dạng hàng: ô ảnh lớn bên trái (44% bề ngang) + chữ bên phải.
//   Màu nhấn: xanh chanh #d1fe17.
//   KÍCH CỠ THẺ TOP 3: sửa ở PodiumCard (w-[90%], max-w-[380px], aspect-[0.64]) và 2 ô skeleton ở phần loading.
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

// Font giống Higgsfield: Inter cho chữ thường, Barlow Condensed cho tiêu đề mục
const FONT_CSS =
  "@import url('https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700&family=Inter:wght@400;500;600;700;800&display=swap');";
const COND = "font-['Barlow_Condensed',Impact,sans-serif]";

// Tiêu đề mục: chữ in hoa condensed, ánh kim (sáng: đen → xám, tối: trắng → xám) giống "WEEKLY CHALLENGES"
const LABEL = `${COND} bg-gradient-to-b from-slate-900 to-slate-500 bg-clip-text text-[21px] font-bold uppercase leading-tight tracking-[0.06em] text-transparent dark:from-white dark:to-[#8c8c92]`;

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
      className={`rounded-[22px] border border-black/10 bg-slate-50 dark:border-[#1d1d22] dark:bg-[#07070a] dark:shadow-[inset_0_0_40px_rgba(255,255,255,0.03)] ${className}`}
    >
      {children}
    </section>
  );
}

/* Viên trạng thái kiểu Higgsfield (Active / Finished) — dùng trên thẻ top nền đen: lime = nổi bật */
function Pill({ children, lime = false, green = false }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-[7px] text-[13px] font-medium backdrop-blur ${
        lime
          ? "border-[#6f8a0a] bg-[#506400]/35 text-[#d1fe17]"
          : green
          ? "border-emerald-400/50 bg-black/50 text-emerald-300"
          : "border-[#2a2a2e] bg-black/45 text-white"
      }`}
    >
      {children}
    </span>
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
              {fmt(PRIZES[r])} xu <span className="text-[11px] font-semibold opacity-70">(≈ {fmt(PRIZES[r])}đ)</span>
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
      width="20"
      height="28"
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

/* ---------- Thẻ top 1-2-3 (LỚN, dọc, vuốt ngang, LUÔN nền đen ở cả sáng và tối — y hệt thẻ cuộc thi Higgsfield) ----------
 * Có ảnh bìa: ảnh phủ kín thẻ, tối dần xuống dưới. Chưa có ảnh bìa: nền đen pha nhẹ màu nhấn (accent) của web.
 * Muốn to/nhỏ hơn: đổi w-[90%] / max-w-[380px] / aspect-[0.64] ở dòng đầu của return bên dưới. */
function PodiumCard({ user, rank, mode, target, prizeOn, onOpen }) {
  const [coverOk, setCoverOk] = useState(true);
  if (!user) return null;
  const name = nameOf(user);
  const showCover = Boolean(user.cover_url) && coverOk;
  const reached = target > 0 && Number(user.value || 0) >= target;
  const first = rank === 1;

  return (
    <div
      className={`relative aspect-[0.64] w-[90%] max-w-[380px] shrink-0 snap-center overflow-hidden rounded-[26px] border bg-black shadow-[inset_0_0_40px_rgba(255,255,255,0.03)] ${
        first ? "border-[#4a5a07]" : "border-[#1d1d22]"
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
      {/* Ánh lime loang ở mép trên của thẻ hạng 1 */}
      {first && <div className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-[#d1fe17]/25 to-transparent" />}
      <div className="absolute inset-0 bg-gradient-to-b from-black/45 via-black/10 to-black/90" />

      {/* Viên trạng thái trên cùng */}
      <div className="absolute inset-x-0 top-3.5 z-10 flex flex-wrap justify-center gap-1.5 px-2">
        {first ? (
          <Pill lime>
            <span className="h-1.5 w-1.5 rounded-full bg-[#d1fe17]" />
            Hạng {rank}
          </Pill>
        ) : (
          <Pill>
            <Flag size={13} className="text-slate-300" />
            Hạng {rank}
          </Pill>
        )}
        {reached && (
          <Pill green>
            <Check size={13} strokeWidth={3} /> Đạt chỉ tiêu
          </Pill>
        )}
      </div>

      {/* Avatar giữa thẻ (vị trí của logo cuộc thi) */}
      <button
        onClick={() => onOpen(user)}
        aria-label={`Xem trang cá nhân ${name}`}
        className="absolute left-1/2 top-[44%] z-10 -translate-x-1/2 -translate-y-1/2 transition active:scale-95"
      >
        <LbAvatar
          src={user.avatar_url}
          name={name}
          size="h-32 w-32"
          text="text-5xl"
          ring="ring-[3px] ring-white/30"
          userId={user.id}
          frameW={4}
        />
      </button>

      {/* Giá trị + tên dưới cùng (giống "$200,000" + "Runtime Sakuga") */}
      <button onClick={() => onOpen(user)} className="absolute inset-x-0 bottom-0 z-10 px-3 pb-[22px] text-center">
        <span className="flex items-center justify-center gap-2 text-[#9c9ca2]">
          <Laurel />
          <span className="text-[25px] font-semibold leading-none text-[#e9e9ec]">
            {fmt(user.value)}
            {mode === "tasks" ? " lượt" : " Coin"}
          </span>
          <Laurel flip />
        </span>
        <span className="mt-2 flex items-center justify-center gap-1 text-[15px] font-semibold text-[#f1f1f3]">
          <span className="truncate">{name}</span>
          {user.is_verified === true && <VerifiedBadge size={14} />}
        </span>
        {mode === "coins" && <span className="mt-0.5 block text-[12px] text-[#8a8a8f]">(≈ {fmt(user.value)}đ)</span>}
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

/* ---------- Dòng trong danh sách Top 10: ô ảnh lớn bên trái + chữ bên phải (giống dòng WCC của Higgsfield) ---------- */
function Row({ user, mode, target, mine, onOpen }) {
  const [coverOk, setCoverOk] = useState(true);
  const name = nameOf(user);
  const reached = target > 0 && Number(user.value || 0) >= target;
  const showCover = Boolean(user.cover_url) && coverOk;
  const rankPill =
    user.rank === 1
      ? "text-amber-600 dark:text-amber-300"
      : user.rank === 2
      ? "text-slate-600 dark:text-slate-200"
      : user.rank === 3
      ? "text-orange-600 dark:text-orange-300"
      : "text-slate-900 dark:text-white";
  return (
    <button
      onClick={() => onOpen(user)}
      className="flex w-full items-center gap-[18px] border-t border-black/10 py-3 text-left transition active:bg-black/5 dark:border-[#1c1c1e] dark:active:bg-white/5"
    >
      <span
        className={`relative flex aspect-[3/2] w-[44%] shrink-0 items-center justify-center overflow-hidden rounded-[14px] border bg-gradient-to-b ${
          mine
            ? "border-[#6f8a0a] from-[#f4ffc2] to-[#d1fe17]/50 dark:from-[#3a4a06] dark:to-[#0a0d00]"
            : "border-black/10 from-slate-100 to-slate-200 dark:border-[#2a2a2e] dark:from-[#26262b] dark:to-[#070709]"
        }`}
      >
        {showCover && (
          <img
            src={user.cover_url}
            alt=""
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setCoverOk(false)}
            className="absolute inset-0 h-full w-full object-cover"
          />
        )}
        {showCover && <span className="absolute inset-0 bg-black/25" />}
        <span
          className={`absolute left-2 top-2 rounded-full border border-black/10 bg-white/85 px-2 py-0.5 text-[12px] font-semibold backdrop-blur dark:border-[#2a2a2e] dark:bg-black/55 ${rankPill}`}
        >
          #{user.rank}
        </span>
        <span className="relative">
          <LbAvatar
            src={user.avatar_url}
            name={name}
            size="h-14 w-14"
            text="text-xl"
            ring="ring-2 ring-white/60 dark:ring-white/25"
            userId={user.id}
          />
        </span>
      </span>

      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5">
          <span
            className={`line-clamp-2 text-[19px] font-semibold leading-tight ${
              mine ? "text-slate-900 dark:text-white" : "text-slate-800 dark:text-[#dcdce0]"
            }`}
          >
            {name}
            {mine && <span className="ml-1.5 text-[13px] font-semibold text-lime-700 dark:text-[#d1fe17]">(Bạn)</span>}
          </span>
          {user.is_verified === true && <VerifiedBadge size={15} />}
        </span>
        {user.username && (
          <span className="mt-1 block truncate text-[14px] text-slate-500 dark:text-[#8a8a8f]">@{user.username}</span>
        )}
        <span className="mt-1 block text-[14px] font-semibold text-slate-700 dark:text-[#c9c9ce]">
          {fmt(user.value)} {mode === "tasks" ? "lượt" : "Coin"}
          {mode === "coins" && (
            <span className="ml-1 text-[12.5px] font-normal text-slate-500 dark:text-[#8a8a8f]">(≈ {fmt(user.value)}đ)</span>
          )}
        </span>
        {reached && <TargetPill className="mt-1.5" />}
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
    <div className="min-h-screen bg-white pb-32 font-['Inter','Be_Vietnam_Pro',sans-serif] text-slate-900 dark:bg-black dark:text-white">
      <style>{FONT_CSS}</style>
      <TopHeader />

      <main className="mx-auto max-w-md px-4 pb-4 md:max-w-3xl">
        <h1 className="sr-only">Bảng xếp hạng</h1>

        {/* Hàng tab gạch chân: chế độ xem */}
        <div
          role="tablist"
          className={`-mx-4 flex gap-[22px] overflow-x-auto border-b border-black/10 px-4 dark:border-[#1c1c1e] ${hideBar}`}
        >
          {MODES.map((m) => (
            <button
              key={m.key}
              role="tab"
              aria-selected={mode === m.key}
              onClick={() => setMode(m.key)}
              className={`relative shrink-0 py-3 text-[16px] font-medium transition ${
                mode === m.key ? "text-slate-900 dark:text-white" : "text-slate-400 dark:text-[#8a8a8f]"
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
              className={`shrink-0 rounded-full border px-3.5 py-1.5 text-[13.5px] font-semibold transition ${
                period === x.key
                  ? "border-transparent bg-[#d1fe17] text-[#111]"
                  : "border-black/15 text-slate-600 dark:border-[#2a2a2e] dark:text-[#b4b4ba]"
              }`}
            >
              {x.label}
            </button>
          ))}
        </div>

        <p className="mt-3 text-[13.5px] leading-snug text-slate-500 dark:text-[#8a8a8f]">{subtitle}</p>

        {/* Phần thưởng đua top tuần (chỉ bảng Tổng Coin, khung "Tuần này"; đang tắt bằng PRIZE_RACE_ON) */}
        {prizeOn && (
          <div className="mt-4">
            <PrizeBanner target={target} />
          </div>
        )}

        {loading ? (
          <div className={`-mx-4 mt-4 flex gap-3.5 overflow-hidden px-4 ${hideBar}`}>
            <div className="aspect-[0.64] w-[90%] max-w-[380px] shrink-0 animate-pulse rounded-[26px] bg-black/80 dark:bg-white/10" />
            <div className="aspect-[0.64] w-[90%] max-w-[380px] shrink-0 animate-pulse rounded-[26px] bg-black/80 dark:bg-white/10" />
          </div>
        ) : items.length === 0 ? (
          <Card className="mt-4 p-8 text-center text-[15px] text-slate-500 dark:text-[#8a8a8f]">
            Chưa có ai trên bảng xếp hạng trong khoảng thời gian này.
          </Card>
        ) : (
          <>
            {/* Top 3: thẻ lớn dọc trượt ngang */}
            <div className={`-mx-4 mt-4 flex snap-x snap-mandatory gap-3.5 overflow-x-auto px-4 pb-2 ${hideBar}`}>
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
              <section className="mt-9">
                <h2 className={LABEL}>Top hiện tại của bạn · {p.text}</h2>

                <Card className="mt-4 p-4">
                  <div className="flex items-center gap-3">
                    <LbAvatar src={myAvatar} name={myName} size="h-14 w-14" text="text-xl" userId={myId} frameW={3} />
                    <div className="min-w-0">
                      <p className="flex items-center gap-2 text-[19px] font-semibold">
                        <span className="truncate">{myName}</span>
                        <span className="shrink-0 text-[13.5px] font-semibold text-slate-500 dark:text-[#8a8a8f]">
                          (Bạn)
                        </span>
                      </p>
                      {myUsername && (
                        <p className="truncate text-[14.5px] text-slate-500 dark:text-[#8a8a8f]">@{myUsername}</p>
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
                      <p className="text-[26px] font-black leading-tight text-slate-900 dark:text-[#d1fe17]">
                        {me ? `#${me.rank}` : "—"}
                      </p>
                      <p className="mt-1 text-[11.5px] font-bold uppercase tracking-wider text-slate-500 dark:text-[#8a8a8f]">
                        Thứ hạng
                      </p>
                    </div>

                    {/* Đã kiếm / đã hoàn thành */}
                    <div className="px-1 text-center">
                      <p className="text-[22px] font-black leading-tight">
                        {fmt(myValue)}
                        <span className="ml-1 text-[12.5px] font-bold text-slate-500 dark:text-[#8a8a8f]">{unit}</span>
                      </p>
                      {mode === "coins" && (
                        <p className="text-[12px] font-semibold text-slate-500 dark:text-[#8a8a8f]">(≈ {fmt(myValue)}đ)</p>
                      )}
                      <p className="mt-1 text-[11.5px] font-bold uppercase tracking-wider text-slate-500 dark:text-[#8a8a8f]">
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
                        <p className="mt-1 text-[11.5px] font-bold uppercase leading-tight tracking-wider text-slate-500 dark:text-[#8a8a8f]">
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

                  <p className="mt-4 text-[15px] leading-6 text-slate-600 dark:text-[#b4b4ba]">
                    {rankText}
                    {targetText}
                  </p>
                  {!me && (
                    <button
                      onClick={() => navigate("/tasks")}
                      className="mt-3 w-full rounded-xl bg-[#d1fe17] py-3 text-[16px] font-semibold text-[#111] active:scale-[0.98]"
                    >
                      Làm nhiệm vụ
                    </button>
                  )}
                </Card>
              </section>
            )}

            {/* Danh sách Top 10 */}
            <section className="mt-9">
              <div className="flex items-baseline justify-between gap-3">
                <h2 className={LABEL}>
                  Top {TOP_N} {mode === "tasks" ? "làm nhiệm vụ" : "Coin kiếm được"} · {p.text}
                </h2>
                <span className="shrink-0 text-[13px] text-slate-500 dark:text-[#8a8a8f]">{items.length} người chơi</span>
              </div>
              <div className="mt-4 border-b border-black/10 dark:border-[#1c1c1e]">
                {items.map((u) => (
                  <Row key={u.id} user={u} mode={mode} target={target} mine={u.id === myId} onOpen={openUser} />
                ))}
              </div>
            </section>
          </>
        )}

        {/* Hướng dẫn (thu gọn) */}
        <Card className="mt-8">
          <button
            onClick={() => setGuideOpen((v) => !v)}
            aria-expanded={guideOpen}
            className="flex w-full items-center gap-3 px-4 py-4 text-left"
          >
            <Info size={20} className="shrink-0 text-slate-500 dark:text-[#d1fe17]" />
            <span className="flex-1 text-[16px] font-semibold leading-snug">Hướng dẫn bảng xếp hạng</span>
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
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#d1fe17] text-[14px] font-extrabold text-[#111]">
                    {i + 1}
                  </span>
                  <p className="text-[15px] leading-6 text-slate-600 dark:text-[#b4b4ba]">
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
