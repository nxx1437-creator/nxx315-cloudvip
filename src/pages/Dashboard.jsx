import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  CheckSquare,
  ShoppingBag,
  Wallet,
  Headphones,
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
  ArrowRight,
  X,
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
import LeaderboardCard from "../components/LeaderboardCard.jsx";
import { DashboardSkeleton } from "../components/DashboardParts.jsx";
import { AnnouncementsCard } from "../components/home/HomeSections.jsx";
import { CosmeticAvatar } from "../components/cosmetics/Cosmetics.jsx";
import EnablePushCard from "../components/home/EnablePushCard.jsx";
import HomeBgSheet from "../components/home/HomeBgSheet.jsx";
import { DCard, StatCard, LineCard, TopCard } from "../components/home/HomeStatsParts.jsx";
import { Shelf, ShelfItem, ShortcutTile } from "../components/home/HomeShelf.jsx";
import SeasonHero from "../components/SeasonHero.jsx";
import { useI18n } from "../i18n/index.js";
import "../styles/homeTheme.css";

function Chip({ children }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[13px] font-medium text-slate-700 dark:border-white/15 dark:bg-black/20 dark:text-slate-200">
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
      className="flex w-full items-start gap-2.5 text-left text-[14.5px] leading-6"
    >
      <Icon size={17} className="mt-0.5 shrink-0 text-accent-600 dark:text-accent-400" />
      <span className="text-slate-600 dark:text-slate-300">{label}</span>
      <span className="min-w-0 flex-1 font-semibold">{children}</span>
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
  const { data: lv } = useLevelProgress(user?.id);
  useHomeData(user, setProfile, t);
  const stats = useHomeStats(user?.id);
  const { bg, save: saveBg, remove: removeBg } = useHomeBg(user?.id);
  const [bgOpen, setBgOpen] = useState(false);
  const [showPromo, setShowPromo] = useState(true);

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
  // Lớp phủ đen luôn làm tối ảnh nền (không bao giờ làm sáng). Chế độ tối phủ đậm,
  // chế độ sáng chỉ phủ nhẹ để ảnh không bị xám đục.
  const veil = dark ? "rgba(0,0,0,.5)" : "rgba(0,0,0,.14)";

  const emptyTop = stats ? (en ? "No data yet" : "Chưa có dữ liệu") : "...";
  const moreLabel = en ? "View all" : "Xem tất cả";

  return (
    <div
      // LƯU Ý: dùng overflow-x:clip thay vì overflow-hidden. overflow-hidden biến khung này thành
      // "vùng cuộn" nên thanh đầu trang (sticky top-0) bị trôi mất khi cuộn; clip thì vẫn cắt phần
      // tràn ngang nhưng không phá sticky.
      className="duck-home relative isolate min-h-screen [overflow-x:clip] bg-[#f6f8fa] pb-32 font-['Be_Vietnam_Pro',sans-serif] text-slate-900 dark:bg-[#0b0b0b] dark:text-white"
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

      <TopHeader variant="krea" />

      {/* ===== BANNER ĐIỂM DANH (chỉ hiện khi hôm nay chưa nhận, bấm X để ẩn) ===== */}
      {!loading && showPromo && stats && !s.checkin_done && (
        <div className="flex min-h-[60px] items-stretch border-y border-slate-200 bg-sky-50 dark:border-white/10 dark:bg-[#0e1a4d]">
          <p className="flex min-w-0 flex-1 items-center px-4 text-[15px] font-semibold leading-tight tracking-tight">
            {en ? "Today's check-in is waiting" : "Điểm danh hôm nay đang chờ bạn"}
          </p>
          <button
            type="button"
            onClick={() => navigate("/checkin")}
            className="flex shrink-0 items-center gap-1.5 bg-[#c5b6e4] px-5 text-[14px] font-semibold text-[#14142b]"
          >
            {en ? "Claim" : "Nhận ngay"}
            <ArrowRight size={15} />
          </button>
          <button
            type="button"
            aria-label={en ? "Close" : "Đóng"}
            onClick={() => setShowPromo(false)}
            className="flex w-12 shrink-0 items-center justify-center text-slate-500 dark:text-white"
          >
            <X size={20} />
          </button>
        </div>
      )}

      <main className="relative mx-auto max-w-md space-y-7 px-3.5 py-3 md:max-w-3xl">
        {loading && <DashboardSkeleton />}

        {!loading && (
          <>
            {/* ===== BANNER GIÁNG SINH / TẾT (tự ẩn nếu chưa có ảnh trong public/hero) ===== */}
            <SeasonHero />

            {/* ===== THẺ CHÍNH: hồ sơ + số dư + 2 nút lớn ===== */}
            <DCard className="relative overflow-hidden p-4">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 hidden bg-gradient-to-b from-[#1b2a6b]/60 to-transparent dark:block"
              />

              <button
                type="button"
                onClick={() => setBgOpen(true)}
                aria-label={en ? "Change background" : "Đổi hình nền"}
                className="absolute right-3 top-3 z-10 flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-slate-50 text-slate-600 active:scale-95 dark:border-white/15 dark:bg-black/30 dark:text-slate-200"
              >
                <ImagePlus size={18} />
              </button>

              <div className="relative">
                <div className="flex items-center gap-2 pr-11">
                  {/* Avatar + khung đang dùng (khung lớn hơn avatar nên chừa lề) */}
                  <div className="shrink-0 p-2">
                    <CosmeticAvatar
                      userId={user?.id}
                      src={avatarUrl}
                      name={displayName}
                      size={64}
                      className="bg-slate-200 dark:bg-black"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-1.5 text-[13.5px] text-slate-600 dark:text-slate-300">
                      <GreetIcon size={15} className="text-accent-600 dark:text-accent-400" />
                      {greeting},
                    </p>
                    <h1 className="truncate text-[26px] font-semibold leading-tight tracking-tight">
                      {displayName}
                    </h1>
                  </div>
                </div>

                <div className="mt-2.5 flex flex-wrap gap-1.5">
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
                  <p className="text-[13px] text-slate-500 dark:text-[#9b9b9b]">
                    {en ? "Available balance" : "Số dư khả dụng"}
                  </p>
                  <p className="mt-1 flex items-end gap-2">
                    <span className="text-[44px] font-semibold leading-none tracking-tight tabular-nums">
                      {fmt(profile?.coins)}
                    </span>
                    <span className="pb-1 text-[15px] font-medium text-slate-600 dark:text-slate-300">
                      {coin}
                    </span>
                    <span className="ml-auto pb-1 text-[14px] text-slate-500 dark:text-[#9b9b9b]">
                      ≈ {fmt(profile?.coins)}đ
                    </span>
                  </p>

                  <div className="mt-4 space-y-2.5">
                    <button
                      type="button"
                      onClick={() => navigate("/tasks")}
                      className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-slate-900 text-[16px] font-semibold text-white transition active:scale-[0.98] dark:bg-white dark:text-black"
                    >
                      <ListChecks size={18} strokeWidth={2.2} />
                      {en ? "Do tasks" : "Làm nhiệm vụ"}
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate("/wallet")}
                      className="flex h-12 w-full items-center justify-center gap-2 rounded-full border border-slate-200 bg-white text-[16px] font-semibold text-slate-900 transition active:scale-[0.98] dark:border-white/15 dark:bg-[#131313]/80 dark:text-white"
                    >
                      <Wallet size={18} strokeWidth={2.2} />
                      {en ? "Withdraw" : "Rút tiền"}
                    </button>
                  </div>
                </div>

                <div className="mt-4 space-y-2 border-t border-slate-200 pt-3 dark:border-white/10">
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
              </div>
            </DCard>

            {/* ===== TRUY CẬP NHANH: hàng thẻ cuộn ngang ===== */}
            <Shelf title={en ? "Quick access" : "Truy cập nhanh"}>
              <ShortcutTile tone="accent" icon={CheckSquare} title={en ? "Tasks" : "Nhiệm Vụ"} sub={en ? "Earn coins" : "Kiếm coin"} onClick={() => navigate("/tasks")} />
              <ShortcutTile tone="violet" icon={Trophy} title={en ? "Milestones" : "Mốc Thưởng"} sub={en ? "Day/week/month" : "Ngày, tuần, tháng"} onClick={() => navigate("/milestones")} />
              <ShortcutTile tone="amber" icon={CalendarCheck} title={en ? "Check-in" : "Điểm Danh"} sub={en ? "Keep your streak" : "Nhận coin, giữ chuỗi"} onClick={() => navigate("/checkin")} />
              <ShortcutTile tone="emerald" icon={Wallet} title={en ? "Withdraw" : "Rút Tiền"} sub={en ? "Bank & e-wallet" : "Ví & ngân hàng"} onClick={() => navigate("/wallet")} />
              <ShortcutTile tone="sky" icon={History} title={en ? "Task history" : "Lịch Sử"} sub={en ? "Status & token" : "Trạng thái & token"} onClick={() => navigate("/tasks/history")} />
              <ShortcutTile tone="emerald" icon={ShoppingBag} title={en ? "Store" : "Cửa Hàng"} sub={en ? "Redeem" : "Đổi quà"} onClick={() => navigate("/store")} />
              <ShortcutTile tone="rose" icon={Users} title={en ? "Invite" : "Mời Bạn"} sub={en ? "Earn bonus" : "Nhận thưởng"} onClick={() => navigate("/invite")} />
              <ShortcutTile tone="accent" icon={Headphones} title={en ? "Support" : "Hỗ Trợ"} sub={en ? "Need help?" : "Khi cần giúp"} onClick={() => navigate("/contact")} />
            </Shelf>

            {/* ===== THỐNG KÊ: vuốt ngang qua từng thẻ ===== */}
            <Shelf title={en ? "Your stats" : "Thống kê của bạn"}>
              <ShelfItem>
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
              </ShelfItem>
              <ShelfItem>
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
              </ShelfItem>
              <ShelfItem>
                <LineCard
                  id="gw7"
                  icon={TrendingUp}
                  title={en ? "Last 7 days" : "Hoàn Thành 7 Ngày Qua"}
                  badge={en ? "Daily" : "Theo ngày"}
                  data={s.week7 || []}
                  tipLabel={en ? "Completed" : "Hoàn thành"}
                  unit={unitTask}
                />
              </ShelfItem>
              <ShelfItem>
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
              </ShelfItem>
              <ShelfItem>
                <TopCard
                  icon={Star}
                  title={en ? "Top tasks this week" : "Top Nhiệm Vụ Tuần Này"}
                  items={s.top_week || []}
                  unit={en ? "done" : "lượt làm"}
                  emptyText={emptyTop}
                  moreLabel={moreLabel}
                  onMore={() => navigate("/tasks")}
                />
              </ShelfItem>
              <ShelfItem>
                <TopCard
                  icon={TrendingUp}
                  title={en ? "Top tasks this month" : "Top Nhiệm Vụ Tháng Này"}
                  items={s.top_month || []}
                  unit={en ? "done" : "lượt làm"}
                  emptyText={emptyTop}
                  moreLabel={moreLabel}
                  onMore={() => navigate("/tasks")}
                />
              </ShelfItem>
            </Shelf>

            <div className="space-y-2.5">
              <EnablePushCard userId={user?.id} />
              <AnnouncementsCard />

              {/* Vinh danh tuần này (Top 2) */}
              <LeaderboardCard />
            </div>
          </>
        )}
      </main>

      <BottomNav variant="krea" />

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
