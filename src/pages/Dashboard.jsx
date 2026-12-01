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
  LayoutGrid,
  ChevronRight,
} from "lucide-react";
import useSession from "../hooks/useSession.js";
import useProfile from "../hooks/useProfile.js";
import useLevelProgress from "../hooks/useLevelProgress.js";
import useHomeData from "../hooks/useHomeData.js";
import BottomNav from "../components/BottomNav.jsx";
import TopHeader from "../components/TopHeader.jsx";
import Footer from "../components/Footer.jsx";
import LeaderboardCard from "../components/LeaderboardCard.jsx";
import HomeTutorial from "../components/HomeTutorial.jsx";
import CoinChart from "../components/CoinChart.jsx";
import { DashboardSkeleton } from "../components/DashboardParts.jsx";
import { AnnouncementsCard, ActivityCard } from "../components/home/HomeSections.jsx";
import { LevelCard, ReferralCard } from "../components/home/HomeLevelReferral.jsx";
import { Avatar, Panel, MilestoneRow } from "../components/home/HomeUI.jsx";
import CheckinCard from "../components/home/CheckinCard.jsx";
import EnablePushCard from "../components/home/EnablePushCard.jsx";
import { useI18n } from "../i18n/index.js";

const MILESTONES = [
  { m: 1, reward: 50 },
  { m: 5, reward: 200 },
  { m: 10, reward: 400 },
];

const TONES = {
  yellow: "border-yellow-500/50 bg-yellow-500/10 text-yellow-400",
  purple: "border-purple-500/50 bg-purple-500/10 text-purple-400",
  orange: "border-orange-500/50 bg-orange-500/10 text-orange-400",
  green: "border-emerald-500/50 bg-emerald-500/10 text-emerald-400",
  sky: "border-sky-500/50 bg-sky-500/10 text-sky-400",
  rose: "border-rose-500/50 bg-rose-500/10 text-rose-400",
};

/* ---------- Thẻ kính tối kiểu duckmoney ---------- */
function DCard({ className = "", children, ...rest }) {
  return (
    <section
      {...rest}
      className={`rounded-[26px] border border-white/10 bg-[#0b0d12]/75 text-white shadow-[0_10px_30px_rgba(0,0,0,0.35)] ${className}`}
    >
      {children}
    </section>
  );
}

function Chip({ tone = "slate", children }) {
  const cls =
    tone === "yellow"
      ? "border-yellow-500/60 bg-yellow-500/10 text-yellow-300"
      : "border-white/15 bg-white/5 text-slate-200";
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[14px] font-semibold ${cls}`}
    >
      {children}
    </span>
  );
}

function InfoRow({ icon: Icon, label, children, tone = "text-sky-400" }) {
  return (
    <div className="flex items-start gap-2.5 text-[15px] leading-6">
      <Icon size={18} className={`mt-1 shrink-0 ${tone}`} />
      <span className="text-slate-300">{label}</span>
      <span className="min-w-0 flex-1 font-bold text-white">{children}</span>
    </div>
  );
}

function DLink({ icon: Icon, title, sub, tone = "yellow", onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center gap-4 rounded-[22px] border border-white/10 bg-[#0b0d12]/75 p-4 text-left shadow-[0_8px_24px_rgba(0,0,0,0.3)] transition active:scale-[0.99]"
    >
      <span
        className={`flex h-[54px] w-[54px] shrink-0 items-center justify-center rounded-2xl border ${TONES[tone]}`}
      >
        <Icon size={26} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[18px] font-extrabold text-white">{title}</span>
        <span className="block truncate text-[14.5px] text-slate-400">{sub}</span>
      </span>
      <ChevronRight size={18} className="shrink-0 text-slate-500" />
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
  const { chartData, chartLoading, claimingMilestone, handleClaimMilestone } = useHomeData(
    user,
    setProfile,
    t
  );

  // Trang chủ luôn dùng giao diện đen (như ảnh mẫu); rời trang thì trả về đúng chế độ đã chọn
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

  const fmt = (n) => Number(n || 0).toLocaleString(lang === "en" ? "en-US" : "vi-VN");
  const en = lang === "en";

  const hour = new Date().getHours();
  const getGreeting = () => {
    if (hour < 11) return t("dash.greetMorning");
    if (hour < 18) return t("dash.greetAfternoon");
    return t("dash.greetEvening");
  };
  const GreetIcon = hour >= 6 && hour < 18 ? Sun : Moon;

  const displayName =
    profile?.username ||
    user?.user_metadata?.username ||
    user?.email?.split("@")[0] ||
    t("dash.fallbackName");
  const avatarUrl =
    profile?.avatar_url || user?.user_metadata?.avatar_url || user?.user_metadata?.picture || "";
  const todayTasksDone = profile?.tasks_completed_today || 0;
  const todayTasksTotal = 3;
  const todayTaskPct = Math.min(100, Math.round((todayTasksDone / todayTasksTotal) * 100));
  const earnedToday = profile?.coins_earned_today || 0;
  const streak = profile?.streak_days || 0;
  const joined = profile?.created_at
    ? new Date(profile.created_at).toLocaleDateString(en ? "en-US" : "vi-VN")
    : "";

  const goto = (id) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="duck-home relative min-h-screen overflow-hidden bg-[#090b10] pb-32 font-['Be_Vietnam_Pro',sans-serif] text-white">
      <style>{`
        .duck-home .bg-white:not(.fixed):not(.shadow-xl):not(.shadow-2xl) { background-color: rgb(11 13 18 / 0.75) !important; border-color: rgb(255 255 255 / 0.1) !important; }
        @keyframes shimmer { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }
        .skeleton-shimmer { background-image: linear-gradient(90deg, #1a1d24 0%, #262a33 50%, #1a1d24 100%); background-size: 200% 100%; animation: shimmer 1.5s infinite linear; }
      `}</style>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[460px]"
        style={{
          background:
            "radial-gradient(520px 300px at 85% 0,rgba(250,204,21,.13),transparent 70%),radial-gradient(420px 260px at 0 25%,rgba(16,185,129,.10),transparent 70%)",
        }}
      />

      <TopHeader />

      <main className="relative mx-auto max-w-md space-y-4 px-4 py-3 md:max-w-3xl">
        {/* ===== TIÊU ĐỀ ===== */}
        <div className="px-1 pt-1">
          <h2 className="flex items-center gap-2.5 text-[30px] font-extrabold leading-tight">
            <LayoutGrid size={30} className="text-yellow-400" />
            {en ? "Dashboard" : "Bảng Thống Kê"}
          </h2>
          <p className="mt-1 text-[16px] leading-6 text-slate-300">
            {en
              ? "Overview of your account, balance and coin activity"
              : "Tổng quan tài khoản, số dư và hoạt động kiếm Coin của bạn"}
          </p>
        </div>

        {loading && <DashboardSkeleton />}

        {!loading && (
          <>
            {/* ===== THẺ HỒ SƠ ===== */}
            <DCard className="p-5">
              <div className="flex items-center gap-4">
                <Avatar
                  src={avatarUrl}
                  name={displayName}
                  size={86}
                  className="shrink-0 bg-black ring-[3px] ring-yellow-500/70"
                />
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-2 text-[16px] text-slate-300">
                    <GreetIcon size={17} className="text-yellow-400" />
                    {getGreeting()},
                  </p>
                  <h1 className="truncate text-[30px] font-extrabold leading-tight tracking-tight">
                    {displayName}
                  </h1>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                {lv && (
                  <Chip>
                    <Crown size={15} />
                    {t("dash2.lvNow", { level: lv.level })}
                  </Chip>
                )}
                <Chip tone="yellow">
                  <Star size={15} />
                  {t("dash.streak")}: {streak} {t("dash.days")}
                </Chip>
                {joined && (
                  <Chip>
                    {en ? "Joined" : "Tham gia"} {joined}
                  </Chip>
                )}
              </div>

              <p className="mt-6 text-[15px] font-bold uppercase tracking-wider text-slate-300">
                {en ? "Available balance" : "Số dư khả dụng"}
              </p>
              <div className="mt-1 flex items-end gap-2.5">
                <span className="text-[52px] font-black leading-none tracking-tight text-yellow-400 tabular-nums">
                  {fmt(profile?.coins)}
                </span>
                <span className="pb-1.5 text-[20px] font-bold text-slate-300">{t("dash.coin")}</span>
              </div>
              <p className="mt-1 text-[16px] text-slate-400">
                {en ? "Earned today" : "Kiếm được hôm nay"}: +{fmt(earnedToday)} {t("dash.coin")}
              </p>

              <div className="my-4 border-t border-white/10" />

              <div className="space-y-2.5">
                <InfoRow icon={ListChecks} label={en ? "Today:" : "Hôm nay:"} tone="text-yellow-400">
                  {todayTasksDone}/{todayTasksTotal} {en ? "tasks" : "nhiệm vụ"}
                  <span className="mt-1.5 block h-2 overflow-hidden rounded-full bg-white/10">
                    <span
                      className="progress-animate block h-full rounded-full bg-gradient-to-r from-yellow-400 to-orange-400"
                      style={{ width: `${todayTaskPct}%` }}
                    />
                  </span>
                </InfoRow>
                <InfoRow icon={CalendarCheck} label={en ? "Streak:" : "Chuỗi:"} tone="text-orange-400">
                  <span className="text-emerald-400">
                    {streak} {t("dash.days")}
                  </span>
                </InfoRow>
                <InfoRow icon={Users} label={en ? "Invited:" : "Đã mời:"}>
                  {profile?.referrals_count || 0} {en ? "friends" : "bạn"}
                </InfoRow>
              </div>

              <button
                type="button"
                onClick={() => navigate("/tasks")}
                className="mt-5 flex w-full items-center justify-between rounded-2xl bg-yellow-400 py-3 pl-5 pr-3 text-[17px] font-extrabold text-black transition active:scale-[0.99]"
              >
                {t("dash.startTasks")}
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-black text-yellow-400">
                  <ListChecks size={19} strokeWidth={2.4} />
                </span>
              </button>
            </DCard>

            {/* ===== LỐI TẮT ===== */}
            <DLink
              icon={CheckSquare}
              title={en ? "Tasks" : "Nhiệm Vụ"}
              sub={en ? "Do tasks to earn coins" : "Làm nhiệm vụ kiếm Coin"}
              tone="yellow"
              onClick={() => navigate("/tasks")}
            />
            <DLink
              icon={Trophy}
              title={en ? "Milestones" : "Mốc Thưởng"}
              sub={en ? "Bonus for tasks done today" : "Thưởng theo số nhiệm vụ hôm nay"}
              tone="purple"
              onClick={() => goto("moc-thuong")}
            />
            <DLink
              icon={CalendarCheck}
              title={en ? "Check-in" : "Điểm Danh"}
              sub={en ? "Claim coins & keep your streak" : "Nhận Coin & giữ chuỗi"}
              tone="orange"
              onClick={() => goto("diem-danh")}
            />
            <DLink
              icon={ShoppingBag}
              title={en ? "Store" : "Cửa Hàng"}
              sub={en ? "Redeem coins for rewards" : "Đổi Coin lấy quà"}
              tone="green"
              onClick={() => navigate("/store")}
            />
            <DLink
              icon={Wallet}
              title={en ? "Wallet" : "Ví"}
              sub={en ? "Balance, top-up & withdraw" : "Số dư, nạp và rút"}
              tone="sky"
              onClick={() => navigate("/wallet")}
            />
            <DLink
              icon={Users}
              title={en ? "Invite friends" : "Mời Bạn"}
              sub={en ? "Earn when friends join" : "Rủ bạn bè nhận thưởng"}
              tone="rose"
              onClick={() => navigate("/invite")}
            />
            <DLink
              icon={Gamepad2}
              title={en ? "Mini games" : "Mini Game"}
              sub={t("dash.turns", { n: profile?.game_tickets || 0 })}
              tone="purple"
              onClick={() => navigate("/minigames")}
            />
            <DLink
              icon={Headphones}
              title={en ? "Support" : "Hỗ Trợ"}
              sub={en ? "Contact us when you need help" : "Liên hệ khi cần giúp"}
              tone="sky"
              onClick={() => navigate("/contact")}
            />

            {/* ===== ĐIỂM DANH ===== */}
            <div id="diem-danh" className="scroll-mt-24">
              <CheckinCard
                userId={user?.id}
                onClaimed={(r) => setProfile((p) => ({ ...p, coins: (p?.coins || 0) + r }))}
              />
            </div>

            <EnablePushCard userId={user?.id} />
            <AnnouncementsCard />
            <HomeTutorial />

            {/* ===== MỐC THƯỞNG ===== */}
            <div id="moc-thuong" className="scroll-mt-24">
              <Panel
                title={t("dash.milestoneTitle")}
                bodyClass="divide-y divide-slate-100"
                right={
                  <span className="text-[11px] text-slate-400">
                    {t("dash.done", { n: todayTasksDone })}
                  </span>
                }
              >
                {MILESTONES.map(({ m, reward }) => (
                  <MilestoneRow
                    key={m}
                    milestone={m}
                    reward={reward}
                    tasksDone={todayTasksDone}
                    claimed={profile?.[`milestone_${m}_claimed`]}
                    claiming={claimingMilestone === m}
                    onClaim={handleClaimMilestone}
                    lang={lang}
                  />
                ))}
              </Panel>
            </div>

            <LevelCard state={{ loading: lvLoading, data: lv }} />
            <CoinChart chartData={chartData} chartLoading={chartLoading} />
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
