// src/pages/PublicProfile.jsx — hồ sơ của người khác: /u/:userId
// Giao diện mới (một trang cuộn): thẻ hồ sơ → Chỉ số hoạt động → Phân bổ thu nhập → Bộ sưu tập huy hiệu.
// Riêng tư: chỉ hiện TỔNG coin đã kiếm (không trừ), không hiện số dư hiện tại và lịch sử rút tiền.
// Danh sách theo dõi vẫn mở bằng /u/:userId?list=followers | following (hồ sơ ở trên, danh sách ở dưới).
import React, { useEffect, useRef, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft, BadgeCheck, Check, CheckCircle2, Copy, Share2 } from "lucide-react";

import useSession from "../hooks/useSession.js";
import { supabase } from "../lib/supabaseClient.js";
import { getBadges } from "../lib/profileBadges.js";
import TopHeader from "../components/TopHeader.jsx";
import FollowList, { FollowCounts } from "../components/profile/FollowList.jsx";
import { GH_BTN, GH_INK, GH_LINE, GhTabs } from "../components/profile/GhProfile.jsx";
import { LbAvatar } from "./Leaderboard.jsx";

const fmt = (n) => Number(n || 0).toLocaleString("vi-VN");
const compact = (n) => {
  const v = Number(n || 0);
  if (v >= 1e6) return `${(v / 1e6).toFixed(1).replace(/\.0$/, "")}M`;
  if (v >= 1e3) return `${(v / 1e3).toFixed(1).replace(/\.0$/, "")}k`;
  return fmt(v);
};

const CARD =
  "rounded-2xl border border-slate-200 bg-white dark:border-white/10 dark:bg-[#0d1117]";
const MUTED = "text-slate-500 dark:text-slate-400";

const INCOME = [
  { key: "tasks", label: "Vượt link", color: "bg-yellow-400" },
  { key: "checkin", label: "Điểm danh", color: "bg-emerald-500" },
  { key: "minigame", label: "Mini game", color: "bg-violet-400" },
  { key: "bonus", label: "Thưởng mốc & sự kiện", color: "bg-sky-400" },
  { key: "other", label: "Khác", color: "bg-orange-500" },
];

function roleLabel(d) {
  if (d.role === "admin") return "Quản trị viên";
  if (d.role === "moderator") return "Điều hành viên";
  if (d.is_official) return "Chính thức";
  return "Thành viên";
}

function InfoRow({ label, children }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 px-4 py-3 dark:border-white/10 dark:bg-white/[0.03]">
      <span className={`text-[14.5px] ${MUTED}`}>{label}</span>
      <span className="text-right text-[15px] font-bold text-slate-900 dark:text-white">{children}</span>
    </div>
  );
}

function SectionTitle({ children, hint }) {
  return (
    <div className="mb-3 flex items-baseline justify-between gap-2 px-1">
      <h2 className="text-[20px] font-extrabold text-slate-900 dark:text-white">{children}</h2>
      {hint && <span className={`text-[12.5px] ${MUTED}`}>{hint}</span>}
    </div>
  );
}

function StatCard({ title, value, unit, children }) {
  return (
    <div className={`${CARD} p-4`}>
      <p className={`text-[14.5px] ${MUTED}`}>{title}</p>
      <p className="mt-2 flex items-baseline gap-2 text-slate-900 dark:text-white">
        <span className="text-[32px] font-black leading-none tabular-nums">{value}</span>
        <span className={`text-[14px] font-semibold ${MUTED}`}>{unit}</span>
      </p>
      <p className={`mt-2 text-[13.5px] ${MUTED}`}>{children}</p>
    </div>
  );
}

const B = ({ children }) => <b className="font-bold text-slate-900 dark:text-white">{children}</b>;

export default function PublicProfile() {
  const { userId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { session } = useSession();
  const rawList = searchParams.get("list");
  const list = rawList === "followers" || rawList === "following" ? rawList : null;
  const inList = !!list;
  const listRef = useRef(null);

  const [data, setData] = useState(undefined); // undefined = đang tải, null = không có
  // null = chưa tải được / server chưa hỗ trợ theo dõi (khi đó ẩn nút, không làm hỏng trang)
  const [follow, setFollow] = useState(null);
  const [followBusy, setFollowBusy] = useState(false);
  const [badgeFilter, setBadgeFilter] = useState("all");
  const [note, setNote] = useState("");

  useEffect(() => {
    if (!userId) return;
    // trang của chính mình thì chuyển sang /profile; riêng danh sách theo dõi của mình thì vẫn mở ở đây
    if (session?.user?.id === userId && !inList) {
      navigate("/profile", { replace: true, state: { screen: "profile" } });
      return;
    }
    let alive = true;
    setFollow(null);
    setBadgeFilter("all");
    (async () => {
      const [prof, fol] = await Promise.all([
        supabase.rpc("get_public_profile", { p_user_id: userId }),
        supabase.rpc("get_follow_info", { p_user_id: userId }),
      ]);
      if (!alive) return;
      setData(prof.error ? null : prof.data);
      setFollow(fol.error || !fol.data ? null : fol.data);
    })();
    return () => {
      alive = false;
    };
  }, [userId, session?.user?.id]);

  // mở danh sách (hoặc chuyển tab Người theo dõi / Đang theo dõi) thì tự cuộn thẳng xuống phần danh sách
  const hasData = !!data;
  useEffect(() => {
    if (!list || !hasData) return undefined;
    const id = requestAnimationFrame(() => listRef.current?.scrollIntoView({ block: "start" }));
    return () => cancelAnimationFrame(id);
  }, [list, hasData]);

  // Theo dõi / Bỏ theo dõi: đổi ngay, lỗi thì trả về như cũ.
  const applyFollow = async (want) => {
    if (!follow || followBusy || !!follow.is_following === want) return;
    const prev = follow;
    setFollowBusy(true);
    setFollow({
      ...prev,
      is_following: want,
      followers: Math.max(0, Number(prev.followers || 0) + (want ? 1 : -1)),
    });
    const { data: r, error } = await supabase.rpc("set_follow", { p_user_id: userId, p_follow: want });
    if (error || !r) setFollow(prev);
    else setFollow((cur) => ({ ...cur, is_following: r.is_following, followers: r.followers }));
    setFollowBusy(false);
  };

  const flash = (msg) => {
    setNote(msg);
    setTimeout(() => setNote(""), 1800);
  };
  const copyText = async (text, msg) => {
    try {
      await navigator.clipboard.writeText(text);
      flash(msg);
    } catch {
      flash("Không copy được");
    }
  };
  const share = async () => {
    const url = `${window.location.origin}/u/${userId}`;
    try {
      if (navigator.share) await navigator.share({ title: data?.name || "Hồ sơ", url });
      else await copyText(url, "Đã copy liên kết");
    } catch {
      /* người dùng huỷ chia sẻ */
    }
  };

  const openList = (kind) => setSearchParams({ list: kind });
  const back = () => {
    if (inList) return navigate(`/u/${userId}`, { replace: true });
    return window.history.length > 1 ? navigate(-1) : navigate("/leaderboard");
  };

  const listTabs = [
    { id: "followers", label: "Người theo dõi" },
    { id: "following", label: "Đang theo dõi" },
  ];

  // ----- dữ liệu hiển thị -----
  const d = data || {};
  const lifetime = Number(d.lifetime_coins || 0);
  const joinedDays = d.joined_at ? Math.max(0, Math.floor((Date.now() - new Date(d.joined_at).getTime()) / 864e5)) : 0;
  const income = d.income || {};
  const incomeTotal = INCOME.reduce((s, x) => s + Number(income[x.key] || 0), 0);
  const allBadges = data ? getBadges(data) : [];
  const shownBadges = allBadges.filter((b) =>
    badgeFilter === "earned" ? b.earned : badgeFilter === "locked" ? !b.earned : true
  );
  const earnedCount = allBadges.filter((b) => b.earned).length;
  const filters = [
    { id: "all", label: `Tất cả (${allBadges.length})` },
    { id: "earned", label: `Đã mở (${earnedCount})` },
    { id: "locked", label: `Chưa mở (${allBadges.length - earnedCount})` },
  ];

  const overview = data && (
    <div className="space-y-6 px-4 pt-4">
      {/* ===== Thẻ hồ sơ ===== */}
      <section className={`${CARD} overflow-hidden`}>
        <div className="relative h-36 bg-gradient-to-br from-amber-300 via-orange-400 to-rose-500">
          {d.cover_url && (
            <img
              src={d.cover_url}
              alt=""
              referrerPolicy="no-referrer"
              onError={(e) => {
                e.currentTarget.style.display = "none";
              }}
              className="h-full w-full object-cover"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-black/30" />
        </div>

        <div className="px-4 pb-4">
          <div className="-mt-11 flex items-end gap-3">
            <LbAvatar
              src={d.avatar_url}
              name={d.name}
              size="h-[88px] w-[88px]"
              text="text-3xl"
              ring="ring-4 ring-white dark:ring-[#0d1117]"
              userId={userId}
              frameW={4}
            />
          </div>

          <div className="mt-3 min-w-0">
            <h1 className="flex items-center gap-1.5 text-[24px] font-black leading-tight text-slate-900 dark:text-white">
              <span className="truncate">{d.name}</span>
              {d.is_verified === true && <BadgeCheck size={22} className="shrink-0 text-sky-500" />}
            </h1>
            {d.username && <p className={`text-[15px] ${MUTED}`}>@{d.username}</p>}
            <span className="mt-2 inline-block rounded-full border border-sky-300 bg-sky-50 px-3 py-1 text-[13.5px] font-bold text-sky-700 dark:border-sky-400/40 dark:bg-sky-400/10 dark:text-sky-300">
              {roleLabel(d)}
            </span>
            {d.headline && <p className="mt-2 text-[14.5px] text-slate-600 dark:text-slate-300">{d.headline}</p>}
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => copyText(userId, "Đã copy ID")}
              className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 py-3 text-[15px] font-bold text-slate-800 active:scale-[0.98] dark:border-white/10 dark:text-white"
            >
              <Copy size={17} /> Copy ID
            </button>
            <button
              type="button"
              onClick={share}
              className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 py-3 text-[15px] font-bold text-slate-800 active:scale-[0.98] dark:border-white/10 dark:text-white"
            >
              <Share2 size={17} /> Chia sẻ
            </button>
          </div>
          {note && (
            <p className="mt-2 flex items-center justify-center gap-1.5 text-[13.5px] font-semibold text-emerald-600 dark:text-emerald-400">
              <Check size={15} /> {note}
            </p>
          )}

          {follow && (
            <div className="mt-3 space-y-3">
              <FollowCounts followers={follow.followers} following={follow.following} onOpen={openList} />
              <button
                type="button"
                onClick={() => applyFollow(!follow.is_following)}
                disabled={followBusy}
                className={`${GH_BTN} w-full !transition-none active:!scale-100`}
              >
                {follow.is_following ? "Bỏ theo dõi" : "Theo dõi"}
              </button>
            </div>
          )}

          <div className="mt-4 space-y-2.5">
            <InfoRow label="Tổng coin đã kiếm">
              <span className="text-amber-600 dark:text-yellow-300">{fmt(lifetime)} Coin</span>
            </InfoRow>
            <InfoRow label="Tham gia">
              {d.joined_at ? new Date(d.joined_at).toLocaleDateString("vi-VN") : "—"} ({fmt(joinedDays)} ngày)
            </InfoRow>
            <InfoRow label="Top Kiếm Coin">
              <span className="text-amber-600 dark:text-yellow-300">
                {d.rank_coins ? `#${fmt(d.rank_coins)} toàn server` : "—"}
              </span>
            </InfoRow>
            <InfoRow label="Top Vượt Link">
              <span className="text-sky-600 dark:text-sky-400">
                {d.rank_tasks ? `#${fmt(d.rank_tasks)} toàn server` : "—"}
              </span>
            </InfoRow>
          </div>
        </div>
      </section>

      {/* ===== Chỉ số hoạt động ===== */}
      <section>
        <SectionTitle hint="1 Coin ≈ 1đ">Chỉ số hoạt động</SectionTitle>
        <div className="space-y-3">
          <div className="rounded-2xl border border-amber-400/50 bg-amber-50 p-4 dark:bg-amber-400/5">
            <p className={`text-[14.5px] ${MUTED}`}>Tổng Coin tích lũy</p>
            <p className="mt-2 flex items-baseline gap-2">
              <span className="text-[40px] font-black leading-none tabular-nums text-amber-600 dark:text-yellow-300">
                {compact(lifetime)}
              </span>
              <span className="text-[16px] font-extrabold text-amber-600 dark:text-yellow-300">Coin</span>
            </p>
            <p className={`mt-2 text-[13.5px] ${MUTED}`}>
              ≈ {fmt(lifetime)}đ • {fmt(d.tasks_done)} lượt hoàn thành
            </p>
          </div>

          <StatCard title="Nhiệm vụ vượt link" value={fmt(d.tasks_done)} unit="lượt">
            Hôm nay: <B>{fmt(d.tasks_today)}</B> • Tuần: <B>{fmt(d.tasks_week)}</B> • Tháng: <B>{fmt(d.tasks_month)}</B>
          </StatCard>

          <StatCard title="Điểm danh hằng ngày" value={fmt(d.checkin_days)} unit="ngày">
            Chuỗi hiện tại: <B>{fmt(d.streak_days)}</B> • Kỷ lục: <B>{fmt(d.streak_record)}</B>
          </StatCard>

          <StatCard title="Mạng lưới bạn bè" value={fmt(d.referrals_count)} unit="người">
            Kiếm <B>{fmt(d.earned_week)}</B> Coin trong 7 ngày • <B>{fmt(d.earned_month)}</B> Coin trong 30 ngày
          </StatCard>
        </div>
      </section>

      {/* ===== Phân bổ nguồn thu nhập ===== */}
      <section className={`${CARD} p-4`}>
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-[18px] font-extrabold text-slate-900 dark:text-white">Phân bổ nguồn thu nhập</h2>
          <span className={`text-[13px] ${MUTED}`}>
            Tổng: <b className="text-amber-600 dark:text-yellow-300">{fmt(incomeTotal)} Coin</b>
          </span>
        </div>
        {incomeTotal > 0 ? (
          <>
            <div className="mt-3 flex h-3 overflow-hidden rounded-full bg-slate-100 dark:bg-white/10">
              {INCOME.map((x) => {
                const v = Number(income[x.key] || 0);
                return v > 0 ? (
                  <span key={x.key} className={x.color} style={{ width: `${(v / incomeTotal) * 100}%` }} />
                ) : null;
              })}
            </div>
            <ul className="mt-4 space-y-2.5">
              {INCOME.filter((x) => Number(income[x.key] || 0) > 0).map((x) => {
                const v = Number(income[x.key] || 0);
                return (
                  <li key={x.key} className="flex items-center gap-2.5 text-[14.5px]">
                    <span className={`h-3 w-3 shrink-0 rounded-full ${x.color}`} />
                    <span className={MUTED}>{x.label}:</span>
                    <b className="text-slate-900 dark:text-white">{compact(v)} Coin</b>
                    <span className={MUTED}>({((v / incomeTotal) * 100).toFixed(1)}%)</span>
                  </li>
                );
              })}
            </ul>
          </>
        ) : (
          <p className={`mt-3 text-[14px] ${MUTED}`}>Chưa có dữ liệu thu nhập.</p>
        )}
      </section>

      {/* ===== Bộ sưu tập huy hiệu ===== */}
      <section>
        <SectionTitle>Bộ sưu tập huy hiệu</SectionTitle>
        <div className="mb-3 flex flex-wrap gap-2">
          {filters.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setBadgeFilter(f.id)}
              className={`rounded-full border px-3.5 py-1.5 text-[14px] font-bold transition ${
                badgeFilter === f.id
                  ? "border-yellow-400 bg-yellow-300 text-slate-900"
                  : "border-slate-200 text-slate-600 dark:border-white/10 dark:text-slate-300"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="space-y-3">
          {shownBadges.map((b) => {
            const pct = Math.min(100, Math.round((Math.min(b.cur, b.goal) / b.goal) * 100));
            return (
              <div
                key={b.id}
                className={`${CARD} flex gap-3 p-4 ${b.earned ? "border-amber-400/40" : ""}`}
              >
                <span
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-white ${
                    b.earned ? b.grad : "from-slate-300 to-slate-400 opacity-70 dark:from-slate-600 dark:to-slate-700"
                  }`}
                >
                  <b.Icon size={22} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[16.5px] font-extrabold text-slate-900 dark:text-white">{b.name}</p>
                  <p className={`text-[13.5px] ${MUTED}`}>{b.desc}</p>
                  {b.earned ? (
                    <p className="mt-2 flex items-center gap-1.5 text-[14px] font-bold text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 size={16} /> Đã mở khóa
                    </p>
                  ) : (
                    <div className="mt-2">
                      <div className="h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-white/10">
                        <div className="h-full rounded-full bg-yellow-400" style={{ width: `${pct}%` }} />
                      </div>
                      <p className={`mt-1 text-[12.5px] ${MUTED}`}>
                        {fmt(Math.min(b.cur, b.goal))}/{fmt(b.goal)}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#f6f8fa] pb-12 dark:bg-[#080c12]">
      <TopHeader variant="gh" />

      {/* thanh trên cùng luôn hiện (kể cả lúc đang tải / không tìm thấy) nên nút quay lại không bao giờ mất */}
      <div className="sticky top-[64px] z-20 bg-[#f6f8fa]/95 backdrop-blur dark:bg-[#080c12]/95">
        <GhTabs
          tabs={inList && data ? listTabs : []}
          value={inList ? list : ""}
          onChange={inList ? (id) => setSearchParams({ list: id }, { replace: true }) : () => {}}
          leading={
            <button
              onClick={back}
              aria-label="Quay lại"
              className={`flex w-12 shrink-0 items-center justify-center py-3 ${GH_INK}`}
            >
              <ArrowLeft size={20} />
            </button>
          }
        />
      </div>

      <main className="mx-auto max-w-md md:max-w-3xl">
        {data === undefined && <div className="m-4 h-80 animate-pulse rounded-2xl bg-slate-200 dark:bg-white/5" />}

        {data === null && (
          <div className="px-6 py-16 text-center">
            <p className={`text-[18px] font-semibold ${GH_INK}`}>Không tìm thấy người dùng</p>
            <p className="mt-1 text-[14px] text-slate-500">Tài khoản này không tồn tại hoặc không còn hiển thị.</p>
            <button onClick={back} className="mt-5 rounded-md bg-accent-500 px-6 py-2.5 text-[14px] font-semibold text-white">
              Quay lại
            </button>
          </div>
        )}

        {/* TRANG DANH SÁCH: hồ sơ ở trên, danh sách (hoặc thông báo trống) ở dưới; mở ra là tự cuộn xuống đây */}
        {inList && data && (
          <>
            {overview}
            {/* scroll-mt = chiều cao TopHeader (64px) + thanh trên (48px) để danh sách không bị che */}
            <div ref={listRef} className={`mt-6 scroll-mt-[116px] border-t ${GH_LINE}`}>
              <FollowList
                key={`${userId}-${list}`}
                userId={userId}
                kind={list}
                meId={session?.user?.id}
                ownerName={data.name}
              />
            </div>
          </>
        )}

        {!inList && data && overview}
      </main>
    </div>
  );
}
