import React, { useState } from "react";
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
  History,
} from "lucide-react";
import useSession from "../hooks/useSession.js";
import useProfile from "../hooks/useProfile.js";
import useLevelProgress from "../hooks/useLevelProgress.js";
import useHomeData from "../hooks/useHomeData.js";
import useHomeStats from "../hooks/useHomeStats.js";
import useHomeBg from "../hooks/useHomeBg.js";
import { useAppTheme } from "../lib/appTheme.js";
import BottomNav from "../components/BottomNav.jsx";
import TopHeader from "../components/TopHeader.jsx";
import Footer from "../components/Footer.jsx";
import LeaderboardCard from "../components/LeaderboardCard.jsx";
import HomeTutorial from "../components/HomeTutorial.jsx";
import { DashboardSkeleton } from "../components/DashboardParts.jsx";
import { AnnouncementsCard, ActivityCard } from "../components/home/HomeSections.jsx";
import { LevelCard, ReferralCard } from "../components/home/HomeLevelReferral.jsx";
import { CosmeticAvatar } from "../components/cosmetics/Cosmetics.jsx";
import CheckinCard from "../components/home/CheckinCard.jsx";
import EnablePushCard from "../components/home/EnablePushCard.jsx";
import HomeBgSheet from "../components/home/HomeBgSheet.jsx";
import { DCard, StatCard, LineCard, TopCard } from "../components/home/HomeStatsParts.jsx";
import { BigTile, MiniTile } from "../components/home/HomeTiles.jsx";
import { useI18n } from "../i18n/index.js";
import "../styles/homeTheme.css";

function Chip({ children }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[13px] font-semibold text-slate-700 dark:border-white/15 dark:bg-black/20 dark:text-slate-200">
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
      <Icon size={18} className="mt-0.5 shrink-0 text-accent-600 dark:text-accent-400" />
      <span className="text-slate-600 dark:text-slate-300">{label}</span>
      <span className="min-w-0 flex-1 font-bold">{children}</span>
      {onClick && <ChevronRight size={16} className="mt-1 shrink-0 text-slate-400" />}
    </Tag>
  );
}

export default function Dashboard() {
  const { t, lang } = useI18n();
  const navigate = useNavigate();
  const { dark } = useAppTheme();
  const { session } = useSession();
  const user = session?.user;

  const { profile, loading, setProfile } = useProfile();
  const { loading: lvLoading, data: lv } = useLevelProgress(user?.id);
  useHomeData(user, setProfile, t);
  const stats = useHomeStats(user?.id);
  const { bg, save: saveBg, remove: removeBg } = useHomeBg(user?.id);
  const [bgOpen, setBgOpen] = useState(false);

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
  const joined = profile?.created_at
    ? new Date(profile.created_at).toLocaleDateString(en ? "en-US" : "vi-VN")
    : "";

  const unitTask = en ? "tasks" : "lượt";
  // Lớp phủ đen luôn làm tối ảnh nền (không bao giờ làm sáng). Chế độ tối phủ đậm như ảnh mẫu,
  // chế độ sáng chỉ phủ nhẹ để ảnh không bị xám đục.
  const veil = dark ? "rgba(0,0,0,.5)" : "rgba(0,0,0,.14)";

  return (
    <div
      className="duck-home relative isolate min-h-screen overflow-hidden bg-[#f6f8fa] pb-32 font-['Be_Vietnam_Pro',sans-serif] text-slate-900 dark:bg-[#080c12] dark:text-white"
      style={{ "--card-a": bg ? bg.opacity / 100 : 1 }}
    >
      <style>{`
        .cv { content-visibility: auto; contain-intrinsic-size: auto 220px; }
        @keyframes shimmer { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }
        .skeleton-shimmer { background-image: linear-gradient(90deg, #e2e8f0 0%, #f1f5f9 50%, #e2e8f0 100%); background-size: 200% 100%; animation: shimmer 1.5s infinite linear; }
        .dark .skeleton-shimmer { background-image: linear-gradient(90deg, #1a1d24 0%, #262a33 50%, #1a1d24 100%); }
      `}</style>

      {bg && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 -z-10"
          style={{
            backgroundImage: `linear-gradient(${veil},${veil}),url("${bg.url}")`,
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
                className="absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 active:scale-95 dark:border-white/15 dark:bg-black/30 dark:text-slate-200"
              >
                <ImagePlus size={18} />
              </button>

              <div className="flex items-center gap-2 pr-10">
                {/* Avatar + khung đang dùng (khung lớn hơn avatar nên chừa lề) */}
                <div className="shrink-0 p-2">
                  <CosmeticAvatar
                    userId={user?.id}
                    src={avatarUrl}
                    name={displayName}
                    size={72}
                    className="bg-slate-200 dark:bg-black"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-1.5 text-[14px] text-slate-600 dark:text-slate-300">
                    <GreetIcon size={15} className="text-accent-600 dark:text-accent-400" />
                    {greeting},
                  </p>
                  <h1 className="truncate text-[24px] font-extrabold leading-tight">{displayName}</h1>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                {stats?.member_no ? <Chip>#{stats.member_no}</Chip> : null}
                {lv && (
                  <Chip>
                    <Crown size={14} className="text-accent-600 dark:text-accent-400" />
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
                <p className="text-[12.5px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {en ? "Available balance" : "Số dư khả dụng"}
                </p>
                <p className="mt-0.5 flex items-end gap-2">
                  <span className="text-[42px] font-black leading-none text-accent-600 tabular-nums dark:text-accent-400">
                    {fmt(profile?.coins)}
                  </span>
                  <span className="pb-1 text-[16px] font-bold text-slate-600 dark:text-slate-300">{coin}</span>
                </p>
                <p className="mt-1 text-[14.5px] text-slate-500 dark:text-slate-400">
                  ≈ {fmt(profile?.coins)}đ
                </p>
                <button
                  type="button"
                  onClick={() => navigate("/tasks")}
                  className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl bg-accent-500 py-3 text-[16px] font-extrabold text-white transition active:scale-[0.98] dark:bg-accent-400 dark:text-slate-950"
                >
                  <ListChecks size={19} strokeWidth={2.4} />
                  {en ? "Do tasks" : "Làm nhiệm vụ"}
                </button>
              </div>

              <div className="mt-4 space-y-2.5 border-t border-slate-200 pt-4 dark:border-white/10">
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
                    <span className="text-emerald-600 dark:text-emerald-400">
                      {en ? "Claimed" : "Đã nhận"} ({en ? "streak" : "Chuỗi"} {s.checkin_streak}{" "}
                      {t("dash.days")})
                    </span>
                  ) : (
                    <span className="text-amber-600 dark:text-amber-300">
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

            {/* ===== LỐI TẮT (mỗi ô một hàng như ảnh mẫu) ===== */}
            <div className="space-y-2.5">
              <BigTile
                tone="accent"
                icon={CheckSquare}
                title={en ? "Tasks" : "Nhiệm Vụ"}
                sub={en ? "Earn coins" : "Làm nhiệm vụ kiếm coin"}
                onClick={() => navigate("/tasks")}
              />
              <BigTile
                tone="violet"
                icon={Trophy}
                title={en ? "Milestones" : "Mốc Thưởng"}
                sub={en ? "Day, week, month rewards" : "Thưởng ngày, tuần, tháng"}
                onClick={() => navigate("/milestones")}
              />
              <BigTile
                tone="amber"
                icon={CalendarCheck}
                title={en ? "Check-in" : "Điểm Danh"}
                sub={en ? "Claim coins & keep your streak" : "Nhận coin & giữ chuỗi"}
                onClick={() => navigate("/checkin")}
              />
              <BigTile
                tone="emerald"
                icon={Wallet}
                title={en ? "Withdraw" : "Rút Tiền"}
                sub={en ? "Wallet, bank & e-wallet" : "Ví, ngân hàng & ví điện tử"}
                onClick={() => navigate("/wallet")}
              />
              <BigTile
                tone="sky"
                icon={History}
                title={en ? "Task history" : "Lịch Sử Nhiệm Vụ"}
                sub={en ? "View status & token" : "Xem trạng thái & token"}
                onClick={() => navigate("/link-history")}
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <MiniTile tone="emerald" icon={ShoppingBag} title={en ? "Store" : "Cửa Hàng"} sub={en ? "Redeem" : "Đổi quà"} onClick={() => navigate("/store")} />
              <MiniTile tone="rose" icon={Users} title={en ? "Invite" : "Mời Bạn"} sub={en ? "Earn bonus" : "Nhận thưởng"} onClick={() => navigate("/invite")} />
              <MiniTile tone="violet" icon={Gamepad2} title={en ? "Mini games" : "Mini Game"} sub={t("dash.turns", { n: profile?.game_tickets || 0 })} onClick={() => navigate("/minigames")} />
              <MiniTile tone="accent" icon={Headphones} title={en ? "Support" : "Hỗ Trợ"} sub={en ? "Need help?" : "Khi cần giúp"} onClick={() => navigate("/contact")} />
            </div>

            {/* ===== LƯỢT HOÀN THÀNH ===== */}
            <StatCard
              icon={CheckCircle2}
              title={en ? "Completed" : "Lượt Hoàn Thành"}
              badge={`${en ? "This month" : "Tháng này"}: ${num(s.count_month)}`}
              items={[
                { label: en ? "Today" : "Hôm nay", value: num(s.count_today), unit: unitTask },
                { label: en ? "This week" : "Tuần này", value: num(s.count_week), unit: unitTask },
                { label: en ? "This month" : "Tháng này", value: num(s.count_month), unit: unitTask },
              ]}
            />

            {/* ===== COIN TÍCH LŨY ===== */}
            <StatCard
              icon={Coins}
              title={en ? "Coins earned" : "Coin Tích Lũy"}
              badge={`${en ? "Total" : "Tổng"}: ${num(s.coins_total)} ${coin}`}
              items={[
                { label: en ? "Today" : "Hôm nay", value: plus(s.coins_today), unit: coin, sub: vnd(s.coins_today) },
                { label: en ? "This week" : "Tuần này", value: plus(s.coins_week), unit: coin, sub: vnd(s.coins_week) },
                { label: en ? "This month" : "Tháng này", value: plus(s.coins_month), unit: coin, sub: vnd(s.coins_month) },
              ]}
            />

            {/* ===== BIỂU ĐỒ (chạm vào điểm để xem chi tiết) ===== */}
            <LineCard
              id="gw7"
              icon={TrendingUp}
              title={en ? "Last 7 days" : "Hoàn Thành 7 Ngày Qua"}
              badge={en ? "Daily" : "Theo ngày"}
              data={s.week7 || []}
              tipLabel={en ? "Completed" : "Hoàn thành"}
              unit={unitTask}
            />
            <LineCard
              id="gm"
              icon={BarChart3}
              title={`${en ? "Month" : "Diễn Biến Tháng"} ${s.month_label || ""}`}
              badge={en ? "Monthly" : "Theo tháng"}
              data={s.month_days || []}
              labelEvery={4}
              tipLabel={en ? "Completed" : "Hoàn thành"}
              unit={unitTask}
            />

            {/* ===== TOP NHIỆM VỤ ===== */}
            <TopCard
              icon={Star}
              title={en ? "Top tasks this week" : "Top Nhiệm Vụ Tuần Này"}
              items={s.top_week || []}
              unit={en ? "done" : "lượt làm"}
              emptyText={stats ? (en ? "No data yet" : "Chưa có dữ liệu") : "..."}
              moreLabel={en ? "View all" : "Xem tất cả"}
              onMore={() => navigate("/tasks")}
            />
            <TopCard
              icon={TrendingUp}
              title={en ? "Top tasks this month" : "Top Nhiệm Vụ Tháng Này"}
              items={s.top_month || []}
              unit={en ? "done" : "lượt làm"}
              emptyText={stats ? (en ? "No data yet" : "Chưa có dữ liệu") : "..."}
              moreLabel={en ? "View all" : "Xem tất cả"}
              onMore={() => navigate("/tasks")}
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
