import React, { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Flame,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Droplets,
  Loader2,
} from "lucide-react";
import { supabase } from "../lib/supabaseClient.js";
import { useAppTheme } from "../lib/appTheme.js";
import useSession from "../hooks/useSession.js";
import useProfile from "../hooks/useProfile.js";
import useHomeBg from "../hooks/useHomeBg.js";
import TopHeader from "../components/TopHeader.jsx";
import BottomNav from "../components/BottomNav.jsx";
import PlantArt from "../components/checkin/PlantArt.jsx";
import { useI18n } from "../i18n/index.js";
import "../styles/homeTheme.css";

// Lịch sử từng ngày chỉ được ghi từ ngày này; ngày trước đó không tô đỏ để khỏi báo sai
const TRACK_START = "2026-12-01";
const pad = (n) => String(n).padStart(2, "0");
const vnToday = () =>
  new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Ho_Chi_Minh" });
const addDays = (ymd, n) => {
  const d = new Date(`${ymd}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

// ===== Nuôi cây =====
// Mỗi nhiệm vụ trong ngày +XP_PER_TASK; mỗi ngày điểm danh đủ 5 nhiệm vụ = XP_PER_DAY.
// XP tổng = (số ngày đã điểm danh × XP_PER_DAY) + XP các nhiệm vụ hôm nay (nếu chưa điểm danh).
// Không lưu XP riêng: tính từ coin_checkin_days nên không thể lệch, và bỏ lỡ ngày thì cây không héo.
const XP_PER_TASK = 20;
const XP_PER_DAY = 100;
const STAGE_XP = [0, 300, 700, 1400, 2100, 3000]; // mốc XP của 6 giai đoạn (30 ngày để kết trái)
const MAX_XP = STAGE_XP[STAGE_XP.length - 1];

const STAGES = {
  vi: [
    { name: "Hạt giống", short: "Hạt giống", desc: "Mỗi ngày làm đủ 5 nhiệm vụ để điểm danh và tưới cho hạt. Cây lớn dần theo số ngày bạn chăm." },
    { name: "Nảy mầm", short: "Nảy mầm", desc: "Hạt đã nảy mầm! Giữ đều mỗi ngày để mầm non lớn nhanh hơn." },
    { name: "Phát triển thân", short: "Phát triển thân", desc: "Thân cây vút cao, lá đầu tiên đã mọc. Thêm vài ngày nữa là cây phân cành." },
    { name: "Phân cành", short: "Phân cành", desc: "Cây bắt đầu ra cành. Đã đi được nửa chặng đường rồi!" },
    { name: "Ra lá", short: "Ra lá", desc: "Tán lá xanh tốt, gần đến lúc cây ra trái." },
    { name: "Kết trái", short: "Kết trái", desc: "Cây đã kết trái! Cảm ơn bạn đã chăm mỗi ngày, cứ giữ chuỗi điểm danh nhé." },
  ],
  en: [
    { name: "Seed", short: "Seed", desc: "Do 5 tasks every day to check in and water the seed. The plant grows with every day you care for it." },
    { name: "Sprout", short: "Sprout", desc: "The seed has sprouted! Keep going every day to help it grow faster." },
    { name: "Stem growth", short: "Stem", desc: "The stem is getting taller and the first leaves are out. A few more days until it branches." },
    { name: "Branching", short: "Branches", desc: "The plant is growing branches. You are halfway there!" },
    { name: "Leafing", short: "Leaves", desc: "A lush green canopy. Fruit is coming soon." },
    { name: "Fruiting", short: "Fruit", desc: "Your tree is bearing fruit! Thanks for caring every day. Keep your check-in streak going." },
  ],
};

const stageOf = (xp) => {
  let s = 0;
  for (let i = 0; i < STAGE_XP.length; i++) if (xp >= STAGE_XP[i]) s = i;
  return s;
};

// Thẻ bo góc (màu nền/viền lấy từ src/styles/homeTheme.css)
function Card({ className = "", children }) {
  return <section className={`dcard rounded-2xl border ${className}`}>{children}</section>;
}

export default function Checkin() {
  const navigate = useNavigate();
  const { lang } = useI18n();
  const en = lang === "en";
  const { dark } = useAppTheme();
  const { session } = useSession();
  const user = session?.user;
  const { profile, setProfile } = useProfile();
  const { bg } = useHomeBg(user?.id);

  const now = vnToday();
  const [viewY, setViewY] = useState(Number(now.slice(0, 4)));
  const [viewM, setViewM] = useState(Number(now.slice(5, 7)));
  const [ov, setOv] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    const { data } = await supabase.rpc("get_checkin_overview", {
      p_year: viewY,
      p_month: viewM,
    });
    if (data && data.success) setOv(data);
    setLoading(false);
  }, [viewY, viewM]);

  useEffect(() => {
    if (!user?.id) return;
    load();
  }, [user?.id, load]);

  const today = ov?.today || now;
  const todayY = Number(today.slice(0, 4));
  const todayM = Number(today.slice(5, 7));
  const isCurrentMonth = viewY === todayY && viewM === todayM;

  const goPrev = () => {
    const m = viewM - 1;
    if (m < 1) {
      setViewY(viewY - 1);
      setViewM(12);
    } else setViewM(m);
  };
  const goNext = () => {
    if (isCurrentMonth) return;
    const m = viewM + 1;
    if (m > 12) {
      setViewY(viewY + 1);
      setViewM(1);
    } else setViewM(m);
  };

  const daysInMonth = new Date(viewY, viewM, 0).getDate();
  const offset = (new Date(viewY, viewM - 1, 1).getDay() + 6) % 7; // T2 là cột đầu
  const checkedSet = new Set(ov?.days || []);
  const checkedCount = checkedSet.size;

  const tasksToday = ov?.tasks_today || 0;
  const required = ov?.required || 5;
  const tasksShown = Math.min(tasksToday, required);
  const unlocked = tasksToday >= required;
  const done = !!ov?.checked_today;
  const fmt = (n) => Number(n || 0).toLocaleString(en ? "en-US" : "vi-VN");
  const dayWord = en ? "days" : "ngày";

  // XP và giai đoạn của cây
  const totalDays = ov?.total_days || 0;
  const xp = Math.min(
    MAX_XP,
    totalDays * XP_PER_DAY + (done ? 0 : tasksShown * XP_PER_TASK)
  );
  const stage = stageOf(xp);
  const stages = STAGES[en ? "en" : "vi"];
  const atMax = stage === STAGE_XP.length - 1;
  const nextXp = atMax ? MAX_XP : STAGE_XP[stage + 1];
  const toNext = Math.max(0, nextXp - xp);
  const overallPct = Math.min(100, Math.floor((xp / MAX_XP) * 100));

  const claim = async () => {
    if (busy || done || !unlocked) return;
    setBusy(true);
    setMsg("");
    try {
      const { data, error } = await supabase.rpc("claim_daily_checkin");
      if (error) throw error;
      if (data?.success) {
        setMsg(
          en
            ? `+${fmt(data.reward)} Coin · your plant grew!`
            : `+${fmt(data.reward)} Coin · cây đã lớn thêm!`
        );
        setProfile((p) => ({ ...p, coins: (p?.coins || 0) + data.reward }));
        await load();
      } else {
        setMsg(data?.message || (en ? "Could not check in" : "Chưa điểm danh được"));
        await load();
      }
    } catch {
      setMsg(en ? "Error, please try again" : "Có lỗi, thử lại nhé");
    } finally {
      setBusy(false);
    }
  };

  // Lịch tháng
  const cells = [];
  for (let i = 0; i < offset; i++) cells.push(<div key={`b${i}`} />);
  for (let d = 1; d <= daysInMonth; d++) {
    const ds = `${viewY}-${pad(viewM)}-${pad(d)}`;
    const checked = checkedSet.has(ds);
    const isToday = ds === today;
    const future = ds > today;
    const missed = !checked && !isToday && !future && ds >= TRACK_START;

    let cls = "border-white/10 bg-black/30";
    if (checked) cls = "border-emerald-500/50 bg-emerald-500/10";
    else if (missed) cls = "border-rose-500/50 bg-rose-500/10";
    if (isToday) cls = `border-yellow-400 ${checked ? "bg-emerald-500/10" : "bg-yellow-400/10"}`;

    cells.push(
      <div
        key={d}
        className={`flex h-[58px] flex-col items-center justify-between rounded-xl border py-1.5 ${cls} ${
          isToday ? "border-2" : ""
        }`}
      >
        <span className="text-[16px] font-bold leading-none">{d}</span>
        {checked ? (
          <Check size={14} className="text-emerald-400" strokeWidth={3} />
        ) : isToday ? (
          <span className="rounded-lg bg-yellow-400/15 px-1.5 py-0.5 text-center text-[10px] font-bold leading-[12px] text-yellow-400">
            {en ? "Today" : "Hôm nay"}
          </span>
        ) : (
          <span className={`h-1 w-1 rounded-full ${missed ? "bg-rose-400" : "bg-slate-500/60"}`} />
        )}
      </div>
    );
  }

  const weekdays = en
    ? ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
    : ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];

  // Tuần hiện tại (T2..CN) cho hàng vòng tròn của thẻ chuỗi
  const weekStart = ov?.week_start || addDays(today, -((new Date(`${today}T00:00:00Z`).getUTCDay() + 6) % 7));
  const weekSet = new Set(ov?.week_days || []);

  // Lớp phủ đen luôn làm tối ảnh nền (không bao giờ làm sáng). Chế độ tối phủ đậm,
  // chế độ sáng chỉ phủ nhẹ để ảnh không bị xám đục.
  const veil = dark ? "rgba(0,0,0,.5)" : "rgba(0,0,0,.14)";

  const notes = en
    ? [
        "Each account can check in only once per day.",
        `Complete at least ${required} link tasks today to unlock check-in.`,
        `Each task waters your plant (+${XP_PER_TASK} XP). A full day of check-in gives ${XP_PER_DAY} XP.`,
        "Missing a day never withers your plant; it only breaks your streak.",
        "Days are counted in Vietnam standard time.",
        "The check-in reward is added directly to your Coin balance right after you claim it.",
      ]
    : [
        "Mỗi tài khoản chỉ được điểm danh 1 lần duy nhất trong mỗi ngày.",
        `Cần hoàn thành tối thiểu ${required} nhiệm vụ vượt link trong ngày để mở khóa điểm danh.`,
        `Mỗi nhiệm vụ tưới cho cây +${XP_PER_TASK} XP. Một ngày điểm danh đủ được ${XP_PER_DAY} XP.`,
        "Bỏ lỡ một ngày cây không bị héo, chỉ bị đứt chuỗi điểm danh.",
        "Hệ thống tính ngày theo khung giờ chuẩn Việt Nam.",
        "Phần thưởng điểm danh sẽ được cộng trực tiếp vào số dư Coin ngay sau khi bấm nhận.",
      ];

  return (
    <div
      className="duck-home relative isolate min-h-screen overflow-hidden pb-32 font-['Be_Vietnam_Pro',sans-serif]"
      style={{ "--card-a": bg ? bg.opacity / 100 : 1 }}
    >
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

      <main className="relative mx-auto max-w-md space-y-3 px-2.5 py-3 md:max-w-3xl">
        <div className="px-1.5 pb-0.5 pt-1">
          <h1 className="text-[28px] font-extrabold leading-tight">
            {en ? "Daily Check-in" : "Điểm Danh Hàng Ngày"}
          </h1>
          <p className="mt-1.5 text-[15px] leading-6 text-slate-400">
            {en
              ? `Do ${required} tasks a day to check in and grow your plant`
              : `Mỗi ngày làm ${required} nhiệm vụ để điểm danh và nuôi cây lớn`}
          </p>
          <p className="mt-1 text-[14px] text-slate-400">
            {en ? "Balance: " : "Số dư: "}
            <span className="font-extrabold tabular-nums text-yellow-400">
              {fmt(profile?.coins)} Coin
            </span>
          </p>
        </div>

        {loading && (
          <div className="flex justify-center py-8 text-slate-400">
            <Loader2 className="animate-spin" />
          </div>
        )}

        {!loading && ov && (
          <>
            {/* Cây */}
            <Card className="p-2.5">
              <div className="relative aspect-[300/220] overflow-hidden rounded-xl">
                <PlantArt stage={stage} label={stages[stage].name} />
                <span className="absolute left-2.5 top-2.5 rounded-full bg-white/80 px-2.5 py-1 text-[12px] font-bold text-emerald-900">
                  {en ? `Stage ${stage + 1}/6` : `Giai đoạn ${stage + 1}/6`}
                </span>
              </div>
              <div className="px-2 pb-2 pt-3">
                <h2 className="text-[30px] font-extrabold leading-tight tracking-tight">
                  {stages[stage].name}
                </h2>
                <p className="mt-1.5 text-[15px] leading-6 text-slate-400">
                  {stages[stage].desc}
                </p>
              </div>
            </Card>

            {/* Tiến độ lớn của cây */}
            <Card className="p-3.5">
              <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-[16px] font-bold leading-snug">
                    {atMax
                      ? en
                        ? "Fully grown!"
                        : "Cây đã lớn hết cỡ!"
                      : en
                      ? `${fmt(toNext)} XP to reach ${stages[stage + 1].short}`
                      : `Còn ${fmt(toNext)} XP để đạt ${stages[stage + 1].short}`}
                  </p>
                  <span className="shrink-0 rounded-full bg-white/85 px-3.5 py-2 text-[15px] font-extrabold text-emerald-900">
                    {overallPct}%
                  </span>
                </div>
                <div className="mt-3 h-[10px] overflow-hidden rounded-full bg-emerald-500/20">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-emerald-600 transition-[width] duration-500"
                    style={{ width: `${overallPct}%` }}
                  />
                </div>

                <div className="mt-4 grid grid-cols-6 gap-1 text-center">
                  {stages.map((st, i) => {
                    const active = i === stage;
                    const reached = i < stage;
                    return (
                      <div key={st.name} className="flex flex-col items-center">
                        <span
                          className={`flex h-9 w-9 items-center justify-center rounded-full text-[13px] font-extrabold tabular-nums ${
                            active
                              ? "bg-emerald-800 text-white ring-4 ring-emerald-400/50"
                              : reached
                              ? "bg-emerald-500 text-white"
                              : "bg-emerald-500/15 text-slate-400"
                          }`}
                        >
                          {pad(i + 1)}
                        </span>
                        <span
                          className={`mt-1.5 text-[11px] font-semibold leading-[14px] ${
                            active ? "" : "text-slate-400"
                          }`}
                        >
                          {st.short}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </Card>

            {/* 5 nhiệm vụ hôm nay + nút điểm danh */}
            <Card className="p-3.5">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-[21px] font-extrabold leading-snug">
                  {en ? "Today's watering" : "Tưới cây hôm nay"}
                </h2>
                <span className="shrink-0 rounded-full border border-yellow-500/40 bg-yellow-500/10 px-3 py-1 text-[14px] font-bold tabular-nums text-yellow-400">
                  {tasksShown}/{required}
                </span>
              </div>
              <p className="mt-1 text-[14px] leading-5 text-slate-400">
                {en
                  ? `Each task waters the plant (+${XP_PER_TASK} XP).`
                  : `Mỗi nhiệm vụ tưới cho cây +${XP_PER_TASK} XP.`}
              </p>

              <div className="mt-3 flex justify-between gap-2">
                {Array.from({ length: required }).map((_, i) => {
                  const on = i < tasksShown;
                  return (
                    <span
                      key={i}
                      className={`flex h-12 w-12 items-center justify-center rounded-full border-2 ${
                        on
                          ? "border-emerald-500 bg-emerald-500 text-white"
                          : "border-white/10 bg-black/20 text-slate-500"
                      }`}
                    >
                      {on ? <Check size={20} strokeWidth={3} /> : <Droplets size={20} />}
                    </span>
                  );
                })}
              </div>

              {!unlocked && !done && (
                <div className="mt-3 flex items-center justify-between gap-3">
                  <p className="text-[14px] leading-5 text-slate-400">
                    {en ? "You need " : "Bạn còn thiếu "}
                    <span className="font-bold text-yellow-400">{required - tasksToday}</span>
                    {en ? " more tasks to check in." : " nhiệm vụ nữa để điểm danh."}
                  </p>
                  <button
                    type="button"
                    onClick={() => navigate("/tasks")}
                    className="shrink-0 text-[14px] font-bold text-yellow-400"
                  >
                    {en ? "Do tasks →" : "Làm nhiệm vụ →"}
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={claim}
                disabled={busy || done || !unlocked}
                className={`mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-xl text-[17px] font-extrabold transition active:scale-[0.99] ${
                  done || !unlocked
                    ? "bg-white/10 text-slate-400"
                    : "bg-yellow-400 text-slate-950"
                }`}
              >
                {busy && <Loader2 size={16} className="animate-spin" />}
                {done
                  ? en
                    ? "Checked in today"
                    : "Đã điểm danh hôm nay"
                  : unlocked
                  ? en
                    ? `Check in +${fmt(ov.next_reward)} Coin`
                    : `Điểm danh +${fmt(ov.next_reward)} Coin`
                  : en
                  ? `Complete ${required} tasks (${tasksShown}/${required})`
                  : `Cần làm đủ ${required} nhiệm vụ (${tasksShown}/${required})`}
              </button>
              {msg && (
                <p className="mt-2 text-center text-[13px] font-semibold text-yellow-400">{msg}</p>
              )}
            </Card>

            {/* Chuỗi ngày */}
            <Card className="p-4">
              <div className="flex items-start gap-4">
                <Flame
                  size={52}
                  className={`mt-1 shrink-0 ${
                    ov.streak > 0 ? "fill-orange-400 text-orange-500" : "fill-slate-500/40 text-slate-500/60"
                  }`}
                />
                <div className="min-w-0">
                  <p className="leading-tight">
                    <span className="text-[44px] font-black tabular-nums">{ov.streak}</span>
                    <span className="ml-2 text-[19px] font-extrabold">
                      {en ? "day streak" : "ngày điểm danh liên tiếp"}
                    </span>
                  </p>
                  <p className="mt-1 text-[15px] leading-6 text-slate-400">
                    {done
                      ? en
                        ? "Checked in today. Come back tomorrow to keep the streak."
                        : "Đã điểm danh hôm nay. Mai quay lại để giữ chuỗi nhé."
                      : en
                      ? "Do your tasks and check in to extend the streak."
                      : "Làm đủ nhiệm vụ rồi điểm danh, chuỗi dài thêm một ngày."}
                  </p>
                  <p className="mt-1 text-[13px] text-slate-400">
                    {en ? "Best: " : "Kỷ lục: "}
                    <span className="font-bold">
                      {ov.best_streak} {dayWord}
                    </span>
                  </p>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-7 gap-1.5 text-center">
                {weekdays.map((w, i) => {
                  const ds = addDays(weekStart, i);
                  const checked = weekSet.has(ds);
                  const isToday = ds === today;
                  return (
                    <div key={w} className="flex flex-col items-center gap-1.5">
                      <span
                        className={`text-[13px] font-bold ${
                          isToday ? "" : "text-slate-400"
                        }`}
                      >
                        {w}
                      </span>
                      <span
                        className={`flex h-10 w-10 items-center justify-center rounded-full ${
                          checked
                            ? "bg-emerald-500 text-white"
                            : isToday
                            ? "border-2 border-dashed border-orange-400"
                            : ds > today
                            ? "bg-slate-500/10"
                            : "bg-slate-500/20"
                        }`}
                      >
                        {checked && <Check size={18} strokeWidth={3} />}
                      </span>
                    </div>
                  );
                })}
              </div>
            </Card>

            {/* Lịch */}
            <Card className="p-4">
              <div className="flex items-start justify-between gap-3">
                <h2 className="flex items-center gap-2.5 text-[21px] font-extrabold leading-snug">
                  <CalendarDays size={18} className="shrink-0 text-yellow-400" />
                  <span>
                    {en ? "Check-in calendar" : "Lịch Điểm Danh"}
                    <br />
                    {en ? `Month ${viewM}/${viewY}` : `Tháng ${viewM}/${viewY}`}
                  </span>
                </h2>
                <span className="shrink-0 rounded-2xl border border-yellow-500/40 bg-yellow-500/10 px-3 py-1.5 text-center text-[14px] font-bold leading-snug text-yellow-400">
                  {en ? "Checked in:" : "Đã điểm danh:"}
                  <br />
                  {checkedCount}/{daysInMonth} {dayWord}
                </span>
              </div>

              <div className="mt-3 flex gap-2.5">
                <button
                  type="button"
                  onClick={goPrev}
                  className="flex h-11 items-center gap-2 rounded-xl border border-white/15 bg-black/30 px-4 text-[16px] font-semibold"
                >
                  <ChevronLeft size={16} />
                  {en ? "Previous" : "Tháng trước"}
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  disabled={isCurrentMonth}
                  className={`flex h-11 items-center gap-2 rounded-xl border border-white/15 bg-black/30 px-4 text-[16px] font-semibold ${
                    isCurrentMonth ? "text-slate-500 opacity-60" : ""
                  }`}
                >
                  {en ? "Next" : "Tháng sau"}
                  <ChevronRight size={16} />
                </button>
              </div>

              <div className="mt-4 grid grid-cols-7 gap-1.5 text-center text-[14px] font-bold text-slate-400">
                {weekdays.map((w) => (
                  <div key={w} className="py-1">
                    {w}
                  </div>
                ))}
              </div>
              <div className="mt-1 grid grid-cols-7 gap-1.5">{cells}</div>

              <div className="mt-4 flex flex-wrap justify-center gap-x-5 gap-y-2 border-t border-white/10 pt-4 text-[15px] text-slate-300">
                <span className="flex items-center gap-2">
                  <span className="h-3.5 w-3.5 rounded-[4px] border-2 border-emerald-500" />
                  {en ? "Checked in" : "Đã điểm danh"}
                </span>
                <span className="flex items-center gap-2">
                  <span className="h-3.5 w-3.5 rounded-[4px] border-2 border-yellow-400" />
                  {en ? "Today" : "Hôm nay"}
                </span>
                <span className="flex items-center gap-2">
                  <span className="h-3.5 w-3.5 rounded-[4px] border-2 border-rose-500" />
                  {en ? "Missed" : "Không điểm danh"}
                </span>
              </div>
            </Card>

            {/* Lưu ý */}
            <Card className="px-4 py-4">
              <h3 className="text-[21px] font-extrabold text-yellow-400">
                {en ? "Check-in notes" : "Lưu ý khi điểm danh"}
              </h3>
              <ul className="mt-3 space-y-2 text-[16px] leading-[24px] text-slate-300">
                {notes.map((line) => (
                  <li key={line} className="flex gap-3">
                    <span className="mt-[10px] h-2 w-2 shrink-0 rounded-full bg-yellow-400" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </Card>
          </>
        )}
      </main>

      <BottomNav />
    </div>
  );
}
