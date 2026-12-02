// src/pages/Leaderboard.jsx — bảng xếp hạng (bấm avatar/tên để xem trang cá nhân)
// - Giao diện mới: 2 chế độ (Làm nhiệm vụ / Tổng Coin) + bộ lọc thời gian, 3 thẻ top (có ảnh bìa người dùng),
//   thẻ "Top hiện tại của bạn", bảng Top 10 và phần hướng dẫn thu gọn.
//   Dữ liệu lấy từ RPC get_leaderboard_v2 (tự làm mới mỗi 10 giây).
// - LbAvatar vẫn được export cho PublicProfile.jsx dùng (thêm userId => hiện khung avatar đã mua)
import React, { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronDown, Crown, Info, Trophy } from "lucide-react";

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

/* ---------- Thẻ top 1-2-3 (gọn) ----------
 * Thẻ nền trung tính (trắng / tối) hợp với web. Có ảnh bìa: ảnh phủ đầu thẻ rồi mờ dần xuống nền thẻ.
 * Chưa có ảnh bìa: dùng màu nhấn (accent) của web làm nền phần đầu thẻ. */
const PODIUM = {
  1: { border: "border-amber-400", badge: "from-amber-300 to-orange-500", ring: "ring-amber-300" },
  2: { border: "border-slate-300 dark:border-slate-400/70", badge: "from-slate-200 to-slate-400", ring: "ring-slate-300" },
  3: { border: "border-orange-400/80", badge: "from-orange-300 to-orange-600", ring: "ring-orange-400" },
};

function PodiumCard({ user, rank, mode, onOpen }) {
  if (!user) return null;
  const s = PODIUM[rank];
  const name = nameOf(user);
  const hasCover = Boolean(user.cover_url);
  const [coverOk, setCoverOk] = useState(true);
  const showCover = hasCover && coverOk;

  return (
    <div className={`overflow-hidden rounded-3xl border-2 ${s.border} bg-white dark:bg-[#0d1117]`}>
      <div
        className={`relative h-[100px] ${
          showCover ? "" : "bg-gradient-to-br from-accent-400 via-accent-500 to-accent-600"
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
        {/* Mờ dần xuống màu nền thẻ cho liền mạch */}
        <div className="absolute inset-0 bg-gradient-to-b from-black/10 via-transparent to-white dark:to-[#0d1117]" />

        {/* Avatar nhỏ nằm giữa ảnh bìa */}
        <div className="absolute inset-x-0 top-7 flex justify-center">
          <button
            onClick={() => onOpen(user)}
            aria-label={`Xem trang cá nhân ${name}`}
            className="relative block transition active:scale-95"
          >
            {rank === 1 && (
              <Crown
                size={28}
                className="absolute -top-7 left-1/2 -translate-x-1/2 fill-amber-400 text-amber-500 drop-shadow"
              />
            )}
            <LbAvatar
              src={user.avatar_url}
              name={name}
              size="h-[56px] w-[56px]"
              text="text-xl"
              ring={`ring-2 ${s.ring}`}
              userId={user.id}
              frameW={3}
            />
            <span
              className={`absolute -bottom-2 left-1/2 flex h-5 min-w-[26px] -translate-x-1/2 items-center justify-center rounded-full bg-gradient-to-b px-1.5 text-[11px] font-black text-slate-900 shadow ring-2 ring-white dark:ring-[#0d1117] ${s.badge}`}
            >
              #{rank}
            </span>
          </button>
        </div>
      </div>

      <button
        onClick={() => onOpen(user)}
        className="mx-2.5 mb-2.5 block w-[calc(100%-1.25rem)] rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-center transition active:scale-[0.99] dark:border-white/10 dark:bg-white/5"
      >
        <span className="flex items-center justify-center gap-1.5 text-[16px] font-extrabold text-slate-900 dark:text-white">
          <span className="truncate">{name}</span>
          {user.is_verified === true && <VerifiedBadge size={15} />}
        </span>
        <Value
          mode={mode}
          v={user.value}
          className="block text-[20px] font-black leading-tight text-amber-600 dark:text-yellow-300"
        />
        <span className="block text-[11.5px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          {mode === "tasks" ? "Hoàn thành" : "Kiếm được"}
        </span>
      </button>
    </div>
  );
}

/* ---------- Dòng trong bảng Top 10 ---------- */
function Row({ user, mode, mine, onOpen }) {
  const name = nameOf(user);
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
      <span className="text-right">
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

  return (
    <div className="min-h-screen bg-[#f6f8fa] pb-32 text-slate-900 dark:bg-[#080c12] dark:text-white">
      <TopHeader />

      <main className="mx-auto max-w-md space-y-3 px-4 py-4 md:max-w-3xl">
        {/* Tiêu đề + bộ lọc */}
        <Card className="p-4">
          <div className="flex items-center gap-4">
            <span className="flex h-[60px] w-[60px] shrink-0 items-center justify-center rounded-2xl bg-gradient-to-b from-amber-300 to-amber-500 text-slate-900 shadow-lg shadow-amber-500/20">
              <Trophy size={28} strokeWidth={2.4} />
            </span>
            <div className="min-w-0">
              <h1 className="text-[30px] font-extrabold leading-tight">Bảng xếp hạng</h1>
              <p className="text-[16px] leading-snug text-slate-500 dark:text-slate-400">{subtitle}</p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-1.5 rounded-2xl border border-slate-200 bg-slate-100 p-1.5 dark:border-white/10 dark:bg-black">
            {MODES.map((m) => (
              <button
                key={m.key}
                onClick={() => setMode(m.key)}
                className={`rounded-xl py-3 text-[16px] font-bold transition ${
                  mode === m.key
                    ? "bg-yellow-300 text-slate-900 shadow"
                    : "text-slate-500 dark:text-slate-300"
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <div className="relative mt-3">
            <select
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
              aria-label="Khung thời gian"
              className="w-full appearance-none rounded-2xl border border-slate-200 bg-white px-4 py-3.5 pr-11 text-[17px] font-bold text-slate-900 outline-none dark:border-white/10 dark:bg-black dark:text-white"
            >
              {PERIODS.map((x) => (
                <option key={x.key} value={x.key}>
                  {x.label}
                </option>
              ))}
            </select>
            <ChevronDown
              size={20}
              className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 dark:text-slate-300"
            />
          </div>
        </Card>

        {loading ? (
          <div className="space-y-3">
            <div className="h-36 animate-pulse rounded-3xl bg-white dark:bg-[#0d1117]" />
            <div className="h-36 animate-pulse rounded-3xl bg-white dark:bg-[#0d1117]" />
            <div className="h-36 animate-pulse rounded-3xl bg-white dark:bg-[#0d1117]" />
          </div>
        ) : items.length === 0 ? (
          <Card className="p-8 text-center text-[15px] text-slate-500 dark:text-slate-400">
            Chưa có ai trên bảng xếp hạng trong khoảng thời gian này.
          </Card>
        ) : (
          <>
            {/* Top 3 */}
            <div className="space-y-3">
              <PodiumCard key={items[0]?.id} user={items[0]} rank={1} mode={mode} onOpen={openUser} />
              <PodiumCard key={items[1]?.id} user={items[1]} rank={2} mode={mode} onOpen={openUser} />
              <PodiumCard key={items[2]?.id} user={items[2]} rank={3} mode={mode} onOpen={openUser} />
            </div>

            {/* Top hiện tại của bạn */}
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

                <div className="mt-3 grid grid-cols-2 gap-2.5">
                  <div className="rounded-2xl border border-amber-400/60 bg-amber-50 py-3 text-center dark:bg-amber-400/10">
                    <p className="text-[28px] font-black leading-tight text-amber-600 dark:text-yellow-300">
                      {me ? `#${me.rank}` : "—"}
                    </p>
                    <p className="text-[13px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Thứ hạng
                    </p>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 py-3 text-center dark:border-white/10 dark:bg-black">
                    <p className="text-[24px] font-black leading-tight">
                      {me ? fmt(me.value) : 0}
                      <span className="ml-1 text-[14px] font-bold text-slate-500 dark:text-slate-400">{unit}</span>
                    </p>
                    <p className="text-[13px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      {mode === "tasks" ? "Hoàn thành" : "Kiếm được"} {p.text}
                    </p>
                  </div>
                </div>

                <p className="mt-3 text-[15.5px] leading-6 text-slate-600 dark:text-slate-300">
                  {!me
                    ? "Bạn chưa có thành tích trong khoảng thời gian này. Làm nhiệm vụ để lên bảng xếp hạng!"
                    : me.rank <= TOP_N
                    ? `Bạn đang ở vị trí #${me.rank} — trong Top ${TOP_N}. Giữ vững phong độ nhé!`
                    : `Bạn đang ở vị trí #${me.rank}. Cần ${verb} ${fmt(need)} ${unit} nữa để chen chân vào Top ${TOP_N}.`}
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
                <Row key={u.id} user={u} mode={mode} mine={u.id === myId} onOpen={openUser} />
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
                  " Bạn có thể xem thành tích theo Tuần này, Tuần trước, Tháng này, Tháng trước hoặc Tất cả thời gian. Tuần tính theo 7 ngày gần nhất, tháng tính theo 30 ngày gần nhất.",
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
