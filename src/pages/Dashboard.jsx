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
import SeasonHero from "../components/SeasonHero.jsx";
import { useI18n } from "../i18n/index.js";
import "../styles/homeTheme.css";
import "../styles/vjHome.css";

function Chip({ children }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#ffe28a] bg-[#fff6d6] px-3 py-1 text-[13px] font-bold text-[#a30d13] dark:border-white/15 dark:bg-white/10 dark:text-slate-100">
      {children}
    </span>
  );
}

/* Thanh chuyển tab nhỏ để gộp 2 thẻ thành 1 (biểu đồ, Top nhiệm vụ). */
function Seg({ value, onChange, options }) {
  return (
    <div className="flex gap-1 rounded-full border border-slate-200 bg-slate-50 p-1 dark:border-white/10 dark:bg-black/30">
      {options.map((o) => (
        <button
          key={o.v}
          type="button"
          onClick={() => onChange(o.v)}
          className={`flex-1 rounded-full py-1.5 text-[13px] font-bold transition ${
            value === o.v
              ? "bg-accent-500 text-white dark:bg-accent-400 dark:text-slate-950"
              : "text-slate-600 dark:text-slate-300"
          }`}
        >
          {o.l}
        </button>
      ))}
    </div>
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
      <span className="min-w-0 flex-1 font-bold">{children}</span>
      {onClick && <ChevronRight size={16} className="mt-1 shrink-0 text-slate-400" />}
    </Tag>
  );
}

/* Màu ô biểu tượng trong lưới tiện ích (sáng / tối) */
const APP_TONES = {
  red: "bg-[#ffe9ea] text-[#d9141b] dark:bg-[#d9141b]/20 dark:text-[#ff7478]",
  amber: "bg-[#fff3cf] text-[#b45309] dark:bg-amber-400/15 dark:text-amber-300",
  violet: "bg-violet-100 text-violet-600 dark:bg-violet-400/15 dark:text-violet-300",
  emerald: "bg-emerald-100 text-emerald-600 dark:bg-emerald-400/15 dark:text-emerald-300",
  sky: "bg-sky-100 text-sky-600 dark:bg-sky-400/15 dark:text-sky-300",
  rose: "bg-rose-100 text-rose-600 dark:bg-rose-400/15 dark:text-rose-300",
};

function AppItem({ icon: Icon, label, tone, onClick }) {
  return (
    <button type="button" onClick={onClick} className="vj-app">
      <span className={`vj-ico ${APP_TONES[tone]}`}>
        <Icon size={26} strokeWidth={2.1} />
      </span>
      <span className="vj-app-label">{label}</span>
    </button>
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
  const [chartTab, setChartTab] = useState("w7");
  const [topTab, setTopTab] = useState("week");
  const [panelTab, setPanelTab] = useState("tasks"); // tasks | checkin | withdraw
  const [appsOpen, setAppsOpen] = useState(true);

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

  // 3 tab trong thẻ nổi (giống "Đặt vé / Khách sạn / Skyshop")
  const PANEL_TABS = [
    { v: "tasks", icon: ListChecks, l: en ? "Tasks" : "Nhiệm vụ" },
    { v: "checkin", icon: CalendarCheck, l: en ? "Check-in" : "Điểm danh" },
    { v: "withdraw", icon: Wallet, l: en ? "Withdraw" : "Rút tiền" },
  ];

  // 8 lối tắt trong lưới "Ứng dụng và tiện ích"
  const APPS = [
    { icon: CheckSquare, tone: "red", l: en ? "Tasks" : "Nhiệm vụ", to: "/tasks" },
    { icon: Trophy, tone: "violet", l: en ? "Milestones" : "Mốc thưởng", to: "/milestones" },
    { icon: CalendarCheck, tone: "amber", l: en ? "Check-in" : "Điểm danh", to: "/checkin" },
    { icon: Wallet, tone: "emerald", l: en ? "Withdraw" : "Rút tiền", to: "/wallet" },
    { icon: History, tone: "sky", l: en ? "History" : "Lịch sử", to: "/tasks/history" },
    { icon: ShoppingBag, tone: "rose", l: en ? "Store" : "Cửa hàng", to: "/store" },
    { icon: Users, tone: "amber", l: en ? "Invite" : "Mời bạn", to: "/invite" },
    { icon: Headphones, tone: "red", l: en ? "Support" : "Hỗ trợ", to: "/contact" },
  ];

  const balance = (
    <div>
      <p className="text-[12px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
        {en ? "Available balance" : "Số dư khả dụng"}
      </p>
      <p className="mt-0.5 flex items-end gap-2">
        <span className="text-[36px] font-black leading-none tabular-nums text-[#d9141b] dark:text-[#ff7478]">
          {fmt(profile?.coins)}
        </span>
        <span className="pb-0.5 text-[15px] font-bold text-slate-600 dark:text-slate-300">{coin}</span>
        <span className="ml-auto pb-0.5 text-[14px] text-slate-500 dark:text-slate-400">
          ≈ {fmt(profile?.coins)}đ
        </span>
      </p>
    </div>
  );

  return (
    <div
      className="duck-home vj-home relative isolate min-h-screen overflow-hidden bg-[#f6f8fa] pb-32 font-['Be_Vietnam_Pro',sans-serif] text-slate-900 dark:bg-[#080c12] dark:text-white"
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

      <main className="relative mx-auto max-w-md space-y-2.5 px-3.5 py-2.5 md:max-w-3xl">
        {loading && <DashboardSkeleton />}

        {!loading && (
          <>
            {/* ===== BANNER GIÁNG SINH / TẾT (tự ẩn nếu chưa có ảnh trong public/hero) ===== */}
            <SeasonHero />

            {/* ===== THẺ NỔI: tab đỏ + thẻ trắng (hồ sơ + nội dung theo tab) ===== */}
            <section className="vj-panel">
              <div className="vj-tabs" role="tablist">
                {PANEL_TABS.map(({ v, icon: Icon, l }) => (
                  <button
                    key={v}
                    type="button"
                    role="tab"
                    aria-selected={panelTab === v}
                    onClick={() => setPanelTab(v)}
                    className="vj-tab"
                  >
                    <Icon size={18} strokeWidth={2.3} />
                    {l}
                  </button>
                ))}
              </div>

              <DCard className="relative p-3.5 !rounded-[22px]">
                <button
                  type="button"
                  onClick={() => setBgOpen(true)}
                  aria-label={en ? "Change background" : "Đổi hình nền"}
                  className="absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-slate-50 text-slate-600 active:scale-95 dark:border-white/15 dark:bg-black/30 dark:text-slate-200"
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
                      size={58}
                      className="bg-slate-200 dark:bg-black"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-1.5 text-[13.5px] text-slate-600 dark:text-slate-300">
                      <GreetIcon size={15} className="text-accent-600 dark:text-accent-400" />
                      {greeting},
                    </p>
                    <h1 className="truncate text-[21px] font-extrabold leading-tight">{displayName}</h1>
                  </div>
                </div>

                <div className="mt-2 flex flex-wrap gap-1.5">
                  {stats?.member_no ? <Chip>#{stats.member_no}</Chip> : null}
                  {lv && (
                    <Chip>
                      <Crown size={14} className="text-[#d9141b] dark:text-[#ff7478]" />
                      {t("dash2.lvNow", { level: lv.level })}
                    </Chip>
                  )}
                  {joined && (
                    <Chip>
                      {en ? "Joined" : "Tham gia"} {joined}
                    </Chip>
                  )}
                </div>

                <div className="mt-3 border-t border-slate-200 pt-3 dark:border-white/10">
                  {panelTab === "tasks" && (
                    <>
                      {balance}
                      <button type="button" onClick={() => navigate("/tasks")} className="vj-cta mt-3">
                        <ListChecks size={19} strokeWidth={2.4} />
                        {en ? "Do tasks" : "Làm nhiệm vụ"}
                      </button>
                      <div className="mt-3 space-y-2">
                        <InfoRow icon={ListChecks} label={en ? "Today:" : "Hôm nay:"}>
                          {stats
                            ? `${fmt(s.count_today)} ${en ? "tasks" : "nhiệm vụ"} (+${fmt(s.coins_today)} ${coin} ≈ ${fmt(s.coins_today)}đ)`
                            : "–"}
                        </InfoRow>
                      </div>
                    </>
                  )}

                  {panelTab === "checkin" && (
                    <>
                      <div className="space-y-2">
                        <InfoRow icon={CalendarCheck} label={en ? "Check-in:" : "Điểm danh:"}>
                          {!stats ? (
                            "–"
                          ) : s.checkin_done ? (
                            <span className="text-emerald-600 dark:text-emerald-400">
                              {en ? "Claimed" : "Đã nhận"}
                            </span>
                          ) : (
                            <span className="text-amber-600 dark:text-amber-300">
                              {en ? "Not claimed – claim now!" : "Chưa nhận – Nhận ngay!"}
                            </span>
                          )}
                        </InfoRow>
                        <InfoRow icon={Star} label={en ? "Streak:" : "Chuỗi:"}>
                          {stats ? `${s.checkin_streak} ${t("dash.days")}` : "–"}
                        </InfoRow>
                      </div>
                      <button type="button" onClick={() => navigate("/checkin")} className="vj-cta mt-3">
                        <CalendarCheck size={19} strokeWidth={2.4} />
                        {stats?.checkin_done
                          ? en
                            ? "View check-in"
                            : "Xem điểm danh"
                          : en
                          ? "Check in now"
                          : "Điểm danh ngay"}
                      </button>
                    </>
                  )}

                  {panelTab === "withdraw" && (
                    <>
                      {balance}
                      <div className="mt-3 space-y-2">
                        <InfoRow
                          icon={Wallet}
                          label={en ? "Pending withdrawals:" : "Đơn rút chờ duyệt:"}
                          onClick={() => navigate("/wallet")}
                        >
                          {num(s.pending_withdrawals)} {en ? "orders" : "đơn"}
                        </InfoRow>
                      </div>
                      <button type="button" onClick={() => navigate("/wallet")} className="vj-cta mt-3">
                        <Wallet size={19} strokeWidth={2.4} />
                        {en ? "Withdraw now" : "Rút tiền ngay"}
                      </button>
                    </>
                  )}
                </div>
              </DCard>
            </section>

            {/* ===== ỨNG DỤNG VÀ TIỆN ÍCH (lưới 4 cột, có nút Thu gọn / Mở rộng) ===== */}
            <DCard className="p-3.5 !rounded-[22px]">
              <div className="flex items-center justify-between">
                <h2 className="text-[17px] font-extrabold">
                  {en ? "Apps & utilities" : "Ứng dụng và tiện ích"}
                </h2>
                <button
                  type="button"
                  onClick={() => setAppsOpen((v) => !v)}
                  className="text-[14px] font-bold text-[#e0151c] dark:text-[#ff7478]"
                >
                  {appsOpen ? (en ? "Collapse" : "Thu gọn") : en ? "Expand" : "Mở rộng"}
                </button>
              </div>
              <div className="mt-3.5 grid grid-cols-4 gap-x-2 gap-y-4">
                {(appsOpen ? APPS : APPS.slice(0, 4)).map((a) => (
                  <AppItem key={a.to} icon={a.icon} tone={a.tone} label={a.l} onClick={() => navigate(a.to)} />
                ))}
              </div>
            </DCard>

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

            {/* ===== BIỂU ĐỒ: 1 thẻ, chuyển tab 7 ngày / tháng ===== */}
            <Seg
              value={chartTab}
              onChange={setChartTab}
              options={[
                { v: "w7", l: en ? "Last 7 days" : "7 ngày qua" },
                { v: "m", l: en ? "This month" : "Diễn biến tháng" },
              ]}
            />
            {chartTab === "w7" ? (
              <LineCard
                id="gw7"
                icon={TrendingUp}
                title={en ? "Last 7 days" : "Hoàn Thành 7 Ngày Qua"}
                badge={en ? "Daily" : "Theo ngày"}
                data={s.week7 || []}
                tipLabel={en ? "Completed" : "Hoàn thành"}
                unit={unitTask}
              />
            ) : (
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
            )}

            {/* ===== TOP NHIỆM VỤ: 1 thẻ, chuyển tab tuần / tháng ===== */}
            <Seg
              value={topTab}
              onChange={setTopTab}
              options={[
                { v: "week", l: en ? "Top this week" : "Top tuần này" },
                { v: "month", l: en ? "Top this month" : "Top tháng này" },
              ]}
            />
            {topTab === "week" ? (
              <TopCard
                icon={Star}
                title={en ? "Top tasks this week" : "Top Nhiệm Vụ Tuần Này"}
                items={s.top_week || []}
                unit={en ? "done" : "lượt làm"}
                emptyText={stats ? (en ? "No data yet" : "Chưa có dữ liệu") : "..."}
                moreLabel={en ? "View all" : "Xem tất cả"}
                onMore={() => navigate("/tasks")}
              />
            ) : (
              <TopCard
                icon={TrendingUp}
                title={en ? "Top tasks this month" : "Top Nhiệm Vụ Tháng Này"}
                items={s.top_month || []}
                unit={en ? "done" : "lượt làm"}
                emptyText={stats ? (en ? "No data yet" : "Chưa có dữ liệu") : "..."}
                moreLabel={en ? "View all" : "Xem tất cả"}
                onMore={() => navigate("/tasks")}
              />
            )}

            <EnablePushCard userId={user?.id} />
            <AnnouncementsCard />

            {/* Vinh danh tuần này (Top 2) */}
            <LeaderboardCard />
          </>
        )}
      </main>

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
