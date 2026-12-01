import React, { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  CheckSquare,
  ShoppingBag,
  Wallet,
  Headphones,
  Gamepad2,
  Crown,
  Users,
  ListChecks,
  Trophy,
  CalendarCheck,
  Sun,
  Moon,
  Star,
  CheckCircle2,
  Coins,
  TrendingUp,
  BarChart3,
} from "lucide-react";
import useSession from "../hooks/useSession.js";
import useProfile from "../hooks/useProfile.js";
import useLevelProgress from "../hooks/useLevelProgress.js";
import useHomeData from "../hooks/useHomeData.js";
import useHomeStats from "../hooks/useHomeStats.js";
import BottomNav from "../components/BottomNav.jsx";
import TopHeader from "../components/TopHeader.jsx";
import Footer from "../components/Footer.jsx";
import LeaderboardCard from "../components/LeaderboardCard.jsx";
import HomeTutorial from "../components/HomeTutorial.jsx";
import { DashboardSkeleton } from "../components/DashboardParts.jsx";
import { AnnouncementsCard, ActivityCard } from "../components/home/HomeSections.jsx";
import { LevelCard, ReferralCard } from "../components/home/HomeLevelReferral.jsx";
import { Avatar, Panel, MilestoneRow } from "../components/home/HomeUI.jsx";
import CheckinCard from "../components/home/CheckinCard.jsx";
import EnablePushCard from "../components/home/EnablePushCard.jsx";
import { DCard, StatCard, LineCard, TopCard } from "../components/home/HomeStatsParts.jsx";
import { useI18n } from "../i18n/index.js";

const MILESTONES = [
  { m: 1, reward: 50 },
  { m: 5, reward: 200 },
  { m: 10, reward: 400 },
];

function Chip({ children }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-[13px] font-semibold text-slate-200">
      {children}
    </span>
  );
}

function Tile({ icon: Icon, title, sub, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex items-center gap-2.5 rounded-2xl border border-white/10 bg-[#0c1219] p-3 text-left transition active:scale-[0.98]"
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-sky-400/40 bg-sky-400/10 text-sky-300">
        <Icon size={20} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[14.5px] font-extrabold">{title}</span>
        <span className="block truncate text-[12px] text-slate-400">{sub}</span>
      </span>
    </button>
  );
}

export default function Dashboard() {
  const { t, lang } = useI18n();
  const navigate = useNavigate();
  const { session } = useSession();
  const user = session?.user;

  const { profile, loading, setProfile } = useProfile();
  const { loading: lvLoading, data: lv } = useLevelProgress(user?.id);
  const { claimingMilestone, handleClaimMilestone } = useHomeData(user, setProfile, t);
  const stats = useHomeStats(user?.id);

  // Trang chủ luôn dùng giao diện tối; rời trang thì trả về đúng chế độ đã chọn
  useEffect(() => {
    const el = document.documentElement;
    const force = () => {
      if (!el.classList.contains("dark")) el.classList.add("dark");
    };
    force();
    const mo = new MutationObserver(force);
    mo.observe(el, { attributes: true, attributeFilter: ["class"] });
    return () => {
      mo.disconnect();
      let mode = "light";
      try {
        mode = localStorage.getItem("theme_mode") || "light";
      } catch {}
      const dark =
        mode === "dark" ||
        (mode === "system" &&
          window.matchMedia &&
          window.matchMedia("(prefers-color-scheme: dark)").matches);
      el.classList.toggle("dark", dark);
    };
  }, []);

  const en = lang === "en";
  const fmt = (n) => Number(n || 0).toLocaleString(en ? "en-US" : "vi-VN");
  const s = stats || {};
  const num = (v) => (stats ? fmt(v) : "–");
  const plus = (v) => (stats ? `+${fmt(v)}` : "–");
  const vnd = (v) => (stats ? `≈ ${fmt(v)}đ` : "");

  const hour = new Date().getHours();
  const greeting =
    hour < 11 ? t("dash.greetMorning") : hour < 18 ? t("dash.greetAfternoon") : t("dash.greetEvening");
  const GreetIcon = hour >= 6 && hour < 18 ? Sun : Moon;

  const displayName =
    profile?.username ||
    user?.user_metadata?.username ||
    user?.email?.split("@")[0] ||
    t("dash.fallbackName");
  const avatarUrl =
    profile?.avatar_url || user?.user_metadata?.avatar_url || user?.user_metadata?.picture || "";
  const todayDone = profile?.tasks_completed_today || 0;
  const todayTotal = 3;
  const todayPct = Math.min(100, Math.round((todayDone / todayTotal) * 100));
  const streak = profile?.streak_days || 0;
  const joined = profile?.created_at
    ? new Date(profile.created_at).toLocaleDateString(en ? "en-US" : "vi-VN")
    : "";

  const goto = (id) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const unitTask = en ? "tasks" : "lượt";

  return (
    <div className="duck-home relative min-h-screen overflow-hidden bg-[#080c12] pb-32 font-['Be_Vietnam_Pro',sans-serif] text-white">
      <style>{`
        .duck-home .bg-white:not(.fixed):not(.shadow-xl):not(.shadow-2xl) { background-color: #0c1219 !important; border-color: rgb(255 255 255 / 0.1) !important; }
        .duck-home .cv { content-visibility: auto; contain-intrinsic-size: auto 220px; }
        @keyframes shimmer { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }
        .skeleton-shimmer { background-image: linear-gradient(90deg, #1a1d24 0%, #262a33 50%, #1a1d24 100%); background-size: 200% 100%; animation: shimmer 1.5s infinite linear; }
      `}</style>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[420px]"
        style={{
          background:
            "radial-gradient(520px 300px at 85% 0,rgba(56,189,248,.14),transparent 70%),radial-gradient(420px 260px at 0 25%,rgba(20,184,166,.10),transparent 70%)",
        }}
      />

      <TopHeader />

      <main className="relative mx-auto max-w-md space-y-3 px-4 py-3 md:max-w-3xl">
        {loading && <DashboardSkeleton />}

        {!loading && (
          <>
            {/* ===== HỒ SƠ ===== */}
            <DCard className="p-4">
              <div className="flex items-center gap-3.5">
                <Avatar
                  src={avatarUrl}
                  name={displayName}
                  size={68}
                  className="shrink-0 bg-black ring-[3px] ring-sky-400/70"
                />
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-1.5 text-[14px] text-slate-300">
                    <GreetIcon size={15} className="text-sky-300" />
                    {greeting},
                  </p>
                  <h1 className="truncate text-[24px] font-extrabold leading-tight">{displayName}</h1>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                {lv && (
                  <Chip>
                    <Crown size={14} />
                    {t("dash2.lvNow", { level: lv.level })}
                  </Chip>
                )}
                <Chip>
                  <Star size={14} className="text-sky-300" />
                  {t("dash.streak")}: {streak} {t("dash.days")}
                </Chip>
                {joined && (
                  <Chip>
                    {en ? "Joined" : "Tham gia"} {joined}
                  </Chip>
                )}
              </div>

              <div className="mt-4 flex items-end justify-between gap-3">
                <div>
                  <p className="text-[12.5px] font-bold uppercase tracking-wider text-slate-400">
                    {en ? "Available balance" : "Số dư khả dụng"}
                  </p>
                  <p className="mt-0.5 flex items-end gap-2">
                    <span className="text-[42px] font-black leading-none text-sky-300 tabular-nums">
                      {fmt(profile?.coins)}
                    </span>
                    <span className="pb-1 text-[16px] font-bold text-slate-300">{t("dash.coin")}</span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate("/tasks")}
                  className="flex shrink-0 items-center gap-2 rounded-2xl bg-gradient-to-r from-sky-400 to-cyan-300 px-4 py-3 text-[15px] font-extrabold text-slate-950 transition active:scale-[0.97]"
                >
                  <ListChecks size={18} strokeWidth={2.4} />
                  {en ? "Do tasks" : "Làm nhiệm vụ"}
                </button>
              </div>

              <div className="mt-4 rounded-2xl border border-white/10 bg-white/[0.03] p-3">
                <div className="flex items-center justify-between text-[14px]">
                  <span className="text-slate-300">{en ? "Today" : "Hôm nay"}</span>
                  <span className="font-bold">
                    {todayDone}/{todayTotal} {en ? "tasks" : "nhiệm vụ"}
                  </span>
                </div>
                <span className="mt-2 block h-2 overflow-hidden rounded-full bg-white/10">
                  <span
                    className="block h-full rounded-full bg-gradient-to-r from-sky-400 to-cyan-300"
                    style={{ width: `${todayPct}%` }}
                  />
                </span>
                <div className="mt-2.5 flex items-center justify-between text-[13.5px] text-slate-300">
                  <span className="flex items-center gap-1.5">
                    <CalendarCheck size={15} className="text-sky-300" />
                    {streak} {t("dash.days")}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Users size={15} className="text-sky-300" />
                    {profile?.referrals_count || 0} {en ? "friends" : "bạn"}
                  </span>
                </div>
              </div>
            </DCard>

            {/* ===== LỐI TẮT ===== */}
            <div className="grid grid-cols-2 gap-2.5">
              <Tile icon={CheckSquare} title={en ? "Tasks" : "Nhiệm Vụ"} sub={en ? "Earn coins" : "Kiếm Coin"} onClick={() => navigate("/tasks")} />
              <Tile icon={Trophy} title={en ? "Milestones" : "Mốc Thưởng"} sub={en ? "Daily bonus" : "Thưởng theo ngày"} onClick={() => goto("moc-thuong")} />
              <Tile icon={CalendarCheck} title={en ? "Check-in" : "Điểm Danh"} sub={en ? "Keep streak" : "Giữ chuỗi"} onClick={() => goto("diem-danh")} />
              <Tile icon={ShoppingBag} title={en ? "Store" : "Cửa Hàng"} sub={en ? "Redeem rewards" : "Đổi Coin lấy quà"} onClick={() => navigate("/store")} />
              <Tile icon={Wallet} title={en ? "Wallet" : "Ví"} sub={en ? "Top-up & withdraw" : "Nạp và rút"} onClick={() => navigate("/wallet")} />
              <Tile icon={Users} title={en ? "Invite" : "Mời Bạn"} sub={en ? "Earn with friends" : "Rủ bạn nhận thưởng"} onClick={() => navigate("/invite")} />
              <Tile icon={Gamepad2} title={en ? "Mini games" : "Mini Game"} sub={t("dash.turns", { n: profile?.game_tickets || 0 })} onClick={() => navigate("/minigames")} />
              <Tile icon={Headphones} title={en ? "Support" : "Hỗ Trợ"} sub={en ? "Need help?" : "Liên hệ khi cần"} onClick={() => navigate("/contact")} />
            </div>

            {/* ===== LƯỢT HOÀN THÀNH ===== */}
            <StatCard
              icon={CheckCircle2}
              title={en ? "Completed" : "Lượt Hoàn Thành"}
              badge={`${en ? "This month" : "Tháng này"}: ${num(s.count_month)}`}
              items={[
                { label: en ? "Today" : "Hôm nay", value: num(s.count_today), sub: unitTask },
                { label: en ? "This week" : "Tuần này", value: num(s.count_week), sub: unitTask },
                { label: en ? "This month" : "Tháng này", value: num(s.count_month), sub: unitTask },
              ]}
            />

            {/* ===== COIN TÍCH LŨY ===== */}
            <StatCard
              icon={Coins}
              title={en ? "Coins earned" : "Coin Tích Lũy"}
              badge={`${en ? "Total" : "Tổng"}: ${num(s.coins_total)}`}
              items={[
                { label: en ? "Today" : "Hôm nay", value: plus(s.coins_today), sub: vnd(s.coins_today) },
                { label: en ? "This week" : "Tuần này", value: plus(s.coins_week), sub: vnd(s.coins_week) },
                { label: en ? "This month" : "Tháng này", value: plus(s.coins_month), sub: vnd(s.coins_month) },
              ]}
            />

            {/* ===== BIỂU ĐỒ ===== */}
            <LineCard
              id="gw7"
              icon={TrendingUp}
              title={en ? "Last 7 days" : "Hoàn Thành 7 Ngày Qua"}
              badge={en ? "Daily" : "Theo ngày"}
              data={s.week7 || []}
            />
            <LineCard
              id="gm"
              icon={BarChart3}
              title={`${en ? "Month" : "Diễn Biến Tháng"} ${s.month_label || ""}`}
              badge={en ? "Monthly" : "Theo tháng"}
              data={s.month_days || []}
              labelEvery={4}
            />

            {/* ===== TOP NHIỆM VỤ ===== */}
            <TopCard
              icon={Star}
              title={en ? "Top tasks this week" : "Top Nhiệm Vụ Tuần Này"}
              items={s.top_week || []}
              unit={en ? "done" : "lượt làm"}
              emptyText={stats ? (en ? "No data yet" : "Chưa có dữ liệu") : "..."}
            />
            <TopCard
              icon={TrendingUp}
              title={en ? "Top tasks this month" : "Top Nhiệm Vụ Tháng Này"}
              items={s.top_month || []}
              unit={en ? "done" : "lượt làm"}
              emptyText={stats ? (en ? "No data yet" : "Chưa có dữ liệu") : "..."}
            />

            {/* ===== ĐIỂM DANH ===== */}
            <div id="diem-danh" className="cv scroll-mt-24">
              <CheckinCard
                userId={user?.id}
                onClaimed={(r) => setProfile((p) => ({ ...p, coins: (p?.coins || 0) + r }))}
              />
            </div>

            <EnablePushCard userId={user?.id} />
            <AnnouncementsCard />
            <HomeTutorial />

            {/* ===== MỐC THƯỞNG ===== */}
            <div id="moc-thuong" className="cv scroll-mt-24">
              <Panel
                title={t("dash.milestoneTitle")}
                bodyClass="divide-y divide-slate-100"
                right={
                  <span className="text-[11px] text-slate-400">{t("dash.done", { n: todayDone })}</span>
                }
              >
                {MILESTONES.map(({ m, reward }) => (
                  <MilestoneRow
                    key={m}
                    milestone={m}
                    reward={reward}
                    tasksDone={todayDone}
                    claimed={profile?.[`milestone_${m}_claimed`]}
                    claiming={claimingMilestone === m}
                    onClaim={handleClaimMilestone}
                    lang={lang}
                  />
                ))}
              </Panel>
            </div>

            <LevelCard state={{ loading: lvLoading, data: lv }} />
            <LeaderboardCard />
            <ActivityCard userId={user?.id} />
            <ReferralCard profile={profile} />
          </>
        )}
      </main>

      {!loading && <Footer />}
      <BottomNav />
    </div>
  );
}
