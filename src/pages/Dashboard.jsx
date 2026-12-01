import React, { useEffect, useState } from "react";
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
  ChevronRight,
  ImagePlus,
} from "lucide-react";
import useSession from "../hooks/useSession.js";
import useProfile from "../hooks/useProfile.js";
import useLevelProgress from "../hooks/useLevelProgress.js";
import useHomeData from "../hooks/useHomeData.js";
import useHomeStats from "../hooks/useHomeStats.js";
import useHomeBg from "../hooks/useHomeBg.js";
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
import HomeBgSheet from "../components/home/HomeBgSheet.jsx";
import { DCard, StatCard, LineCard, TopCard } from "../components/home/HomeStatsParts.jsx";
import { useI18n } from "../i18n/index.js";

const MILESTONES = [
  { m: 1, reward: 50 },
  { m: 5, reward: 200 },
  { m: 10, reward: 400 },
];

const TONES = {
  sky: "border-sky-400/40 bg-sky-400/10 text-sky-300",
  violet: "border-violet-400/40 bg-violet-400/10 text-violet-300",
  amber: "border-amber-400/40 bg-amber-400/10 text-amber-300",
  emerald: "border-emerald-400/40 bg-emerald-400/10 text-emerald-300",
  rose: "border-rose-400/40 bg-rose-400/10 text-rose-300",
};

function Chip({ children }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-black/20 px-2.5 py-1 text-[13px] font-semibold text-slate-200">
      {children}
    </span>
  );
}

function InfoRow({ icon: Icon, label, children, onClick }) {
  const Tag = onClick ? "button" : "div";
  return (
    <Tag
      type={onClick ? "button" : undefined}
      onClick={onClick}
      className="flex w-full items-start gap-2.5 text-left text-[15px] leading-6"
    >
      <Icon size={18} className="mt-0.5 shrink-0 text-sky-300" />
      <span className="text-slate-300">{label}</span>
      <span className="min-w-0 flex-1 font-bold">{children}</span>
      {onClick && <ChevronRight size={16} className="mt-1 shrink-0 text-slate-500" />}
    </Tag>
  );
}

function Tile({ icon: Icon, title, sub, tone = "sky", onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="dcard flex items-center gap-2.5 rounded-2xl border border-white/10 bg-[#0c1219] p-3 text-left transition active:scale-[0.98]"
    >
      <span
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${TONES[tone]}`}
      >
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
  const { bg, save: saveBg, remove: removeBg } = useHomeBg(user?.id);
  const [bgOpen, setBgOpen] = useState(false);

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
  const coin = t("dash.coin");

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
  const joined = profile?.created_at
    ? new Date(profile.created_at).toLocaleDateString(en ? "en-US" : "vi-VN")
    : "";

  const goto = (id) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const unitTask = en ? "tasks" : "lượt";
  const lbl7 = en ? "7 days" : "7 ngày";
  const lbl30 = en ? "30 days" : "30 ngày";

  return (
    <div
      className="duck-home relative isolate min-h-screen overflow-hidden bg-[#080c12] pb-32 font-['Be_Vietnam_Pro',sans-serif] text-white"
      style={{ "--card-a": bg ? bg.opacity / 100 : 1 }}
    >
      <style>{`
        .duck-home .dcard, .duck-home .bg-white:not(.fixed):not(.shadow-xl):not(.shadow-2xl) { background-color: rgb(12 18 25 / var(--card-a, 1)) !important; border-color: rgb(255 255 255 / 0.1) !important; }
        .duck-home .cv { content-visibility: auto; contain-intrinsic-size: auto 220px; }
        @keyframes shimmer { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }
        .skeleton-shimmer { background-image: linear-gradient(90deg, #1a1d24 0%, #262a33 50%, #1a1d24 100%); background-size: 200% 100%; animation: shimmer 1.5s infinite linear; }
      `}</style>

      {bg && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 -z-10"
          style={{
            backgroundImage: `linear-gradient(rgba(0,0,0,.28),rgba(0,0,0,.28)),url("${bg.url}")`,
            backgroundSize: "cover",
            backgroundPosition: "center",
            transform: "translateZ(0)",
          }}
        />
      )}

      <TopHeader />

      <main className="relative mx-auto max-w-md space-y-3 px-4 py-3 md:max-w-3xl">
        {loading && <DashboardSkeleton />}

        {!loading && (
          <>
            {/* ===== HỒ SƠ ===== */}
            <DCard className="relative p-4">
              <button
                type="button"
                onClick={() => setBgOpen(true)}
                aria-label={en ? "Change background" : "Đổi hình nền"}
                className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-black/30 text-slate-200 active:scale-95"
              >
                <ImagePlus size={18} />
              </button>

              <div className="flex items-center gap-3.5 pr-10">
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
                {stats?.member_no ? <Chip>#{stats.member_no}</Chip> : null}
                {lv && (
                  <Chip>
                    <Crown size={14} className="text-sky-300" />
                    {t("dash2.lvNow", { level: lv.level })}
                  </Chip>
                )}
                {joined && (
                  <Chip>
                    {en ? "Joined" : "Tham gia"} {joined}
                  </Chip>
                )}
              </div>

              <div className="mt-4">
                <p className="text-[12.5px] font-bold uppercase tracking-wider text-slate-400">
                  {en ? "Available balance" : "Số dư khả dụng"}
                </p>
                <p className="mt-0.5 flex items-end gap-2">
                  <span className="text-[42px] font-black leading-none text-sky-300 tabular-nums">
                    {fmt(profile?.coins)}
                  </span>
                  <span className="pb-1 text-[16px] font-bold text-slate-300">{coin}</span>
                </p>
                <p className="mt-1 text-[14.5px] text-slate-400">≈ {fmt(profile?.coins)}đ</p>
                <button
                  type="button"
                  onClick={() => navigate("/tasks")}
                  className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl bg-sky-400 py-3 text-[16px] font-extrabold text-slate-950 transition active:scale-[0.98]"
                >
                  <ListChecks size={19} strokeWidth={2.4} />
                  {en ? "Do tasks" : "Làm nhiệm vụ"}
                </button>
              </div>

              <div className="mt-4 space-y-2.5 border-t border-white/10 pt-4">
                <InfoRow icon={ListChecks} label={en ? "Today:" : "Hôm nay:"}>
                  {stats
                    ? `${fmt(s.count_today)} ${en ? "tasks" : "nhiệm vụ"} (+${fmt(s.coins_today)} ${coin} ≈ ${fmt(s.coins_today)}đ)`
                    : "–"}
                </InfoRow>
                <InfoRow
                  icon={CalendarCheck}
                  label={en ? "Check-in:" : "Điểm danh:"}
                  onClick={() => navigate("/checkin")}
                >
                  {!stats ? (
                    "–"
                  ) : s.checkin_done ? (
                    <span className="text-emerald-400">
                      {en ? "Claimed" : "Đã nhận"} ({en ? "streak" : "Chuỗi"} {s.checkin_streak}{" "}
                      {t("dash.days")})
                    </span>
                  ) : (
                    <span className="text-amber-300">
                      {en ? "Not claimed – claim now!" : "Chưa nhận – Nhận ngay!"} (
                      {en ? "streak" : "Chuỗi"} {s.checkin_streak} {t("dash.days")})
                    </span>
                  )}
                </InfoRow>
                <InfoRow
                  icon={Wallet}
                  label={en ? "Pending withdrawals:" : "Đơn rút chờ duyệt:"}
                  onClick={() => navigate("/wallet")}
                >
                  {num(s.pending_withdrawals)} {en ? "orders" : "đơn"}
                </InfoRow>
              </div>
            </DCard>

            {/* ===== LỐI TẮT ===== */}
            <div className="grid grid-cols-2 gap-2.5">
              <Tile tone="sky" icon={CheckSquare} title={en ? "Tasks" : "Nhiệm Vụ"} sub={en ? "Earn coins" : "Kiếm Coin"} onClick={() => navigate("/tasks")} />
              <Tile tone="violet" icon={Trophy} title={en ? "Milestones" : "Mốc Thưởng"} sub={en ? "Daily bonus" : "Thưởng ngày"} onClick={() => goto("moc-thuong")} />
              <Tile tone="amber" icon={CalendarCheck} title={en ? "Check-in" : "Điểm Danh"} sub={en ? "Keep streak" : "Giữ chuỗi"} onClick={() => navigate("/checkin")} />
              <Tile tone="emerald" icon={ShoppingBag} title={en ? "Store" : "Cửa Hàng"} sub={en ? "Redeem" : "Đổi quà"} onClick={() => navigate("/store")} />
              <Tile tone="sky" icon={Wallet} title={en ? "Wallet" : "Ví"} sub={en ? "Withdraw" : "Nạp và rút"} onClick={() => navigate("/wallet")} />
              <Tile tone="rose" icon={Users} title={en ? "Invite" : "Mời Bạn"} sub={en ? "Earn bonus" : "Nhận thưởng"} onClick={() => navigate("/invite")} />
              <Tile tone="violet" icon={Gamepad2} title={en ? "Mini games" : "Mini Game"} sub={t("dash.turns", { n: profile?.game_tickets || 0 })} onClick={() => navigate("/minigames")} />
              <Tile tone="sky" icon={Headphones} title={en ? "Support" : "Hỗ Trợ"} sub={en ? "Need help?" : "Khi cần giúp"} onClick={() => navigate("/contact")} />
            </div>

            {/* ===== LƯỢT HOÀN THÀNH (hôm nay / 7 ngày / 30 ngày gần nhất) ===== */}
            <StatCard
              icon={CheckCircle2}
              title={en ? "Completed" : "Lượt Hoàn Thành"}
              badge={`${lbl30}: ${num(s.count_month)}`}
              items={[
                { label: en ? "Today" : "Hôm nay", value: num(s.count_today), sub: unitTask },
                { label: lbl7, value: num(s.count_week), sub: unitTask },
                { label: lbl30, value: num(s.count_month), sub: unitTask },
              ]}
            />

            {/* ===== COIN TÍCH LŨY (hôm nay / 7 ngày / 30 ngày gần nhất) ===== */}
            <StatCard
              icon={Coins}
              title={en ? "Coins earned" : "Coin Tích Lũy"}
              badge={`${en ? "Total" : "Tổng"}: ${num(s.coins_total)}`}
              items={[
                { label: en ? "Today" : "Hôm nay", value: plus(s.coins_today), sub: vnd(s.coins_today) },
                { label: lbl7, value: plus(s.coins_week), sub: vnd(s.coins_week) },
                { label: lbl30, value: plus(s.coins_month), sub: vnd(s.coins_month) },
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

            {/* ===== TOP NHIỆM VỤ (toàn hệ thống, tính theo 7 / 30 ngày gần nhất) ===== */}
            <TopCard
              icon={Star}
              title={en ? "Top tasks – last 7 days" : "Top Nhiệm Vụ 7 Ngày Qua"}
              items={s.top_week || []}
              unit={en ? "done" : "lượt làm"}
              emptyText={stats ? (en ? "No data yet" : "Chưa có dữ liệu") : "..."}
            />
            <TopCard
              icon={TrendingUp}
              title={en ? "Top tasks – last 30 days" : "Top Nhiệm Vụ 30 Ngày Qua"}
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

      <HomeBgSheet
        open={bgOpen}
        onClose={() => setBgOpen(false)}
        bg={bg}
        onSave={saveBg}
        onRemove={removeBg}
        en={en}
      />
    </div>
  );
}
