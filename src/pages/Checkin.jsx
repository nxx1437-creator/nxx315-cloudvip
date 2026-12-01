import React, { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Flame,
  Trophy,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Loader2,
} from "lucide-react";
import { supabase } from "../lib/supabaseClient.js";
import useSession from "../hooks/useSession.js";
import useProfile from "../hooks/useProfile.js";
import useForceDark from "../hooks/useForceDark.js";
import useHomeBg from "../hooks/useHomeBg.js";
import TopHeader from "../components/TopHeader.jsx";
import BottomNav from "../components/BottomNav.jsx";
import { useI18n } from "../i18n/index.js";

// Lịch sử từng ngày chỉ được ghi từ ngày này; ngày trước đó không tô đỏ để khỏi báo sai
const TRACK_START = "2026-12-01";
const pad = (n) => String(n).padStart(2, "0");
const vnToday = () =>
  new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Ho_Chi_Minh" });

// Nền thẻ: tối, hơi trong để lộ hình nền (độ trong lấy từ cài đặt hình nền của người dùng)
const CARD_BG = { backgroundColor: "rgb(11 13 18 / var(--card-a, 0.9))" };

function DCard({ className = "", children }) {
  return (
    <section
      style={CARD_BG}
      className={`rounded-[22px] border border-white/10 text-white shadow-[0_8px_26px_rgba(0,0,0,0.35)] ${className}`}
    >
      {children}
    </section>
  );
}

const STAT_TONES = {
  orange: {
    card: "border-orange-500/60 bg-gradient-to-r from-orange-500/20 via-[#0b0d12]/90 to-[#0b0d12]/90",
    icon: "border-orange-500/50 bg-orange-500/15 text-orange-400",
  },
  yellow: {
    card: "border-white/10",
    icon: "border-yellow-500/50 bg-yellow-500/15 text-yellow-400",
  },
  green: {
    card: "border-white/10",
    icon: "border-emerald-500/50 bg-emerald-500/15 text-emerald-400",
  },
};

function StatCard({ icon: Icon, tone, label, value, sub }) {
  const c = STAT_TONES[tone];
  return (
    <section
      style={tone === "orange" ? undefined : CARD_BG}
      className={`flex items-center gap-4 rounded-[22px] border p-4 text-white shadow-[0_8px_26px_rgba(0,0,0,0.35)] ${c.card}`}
    >
      <span
        className={`flex h-[62px] w-[62px] shrink-0 items-center justify-center rounded-2xl border ${c.icon}`}
      >
        <Icon size={30} />
      </span>
      <div className="min-w-0">
        <p className="text-[14px] font-bold uppercase tracking-wider text-slate-400">{label}</p>
        <p className="text-[30px] font-extrabold leading-tight">{value}</p>
        <p className="text-[15px] text-slate-400">{sub}</p>
      </div>
    </section>
  );
}

export default function Checkin() {
  useForceDark();
  const navigate = useNavigate();
  const { lang } = useI18n();
  const en = lang === "en";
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
  const required = ov?.required || 2;
  const unlocked = tasksToday >= required;
  const done = !!ov?.checked_today;
  const pct = Math.min(100, Math.round((Math.min(tasksToday, required) / required) * 100));
  const fmt = (n) => Number(n || 0).toLocaleString(en ? "en-US" : "vi-VN");

  const claim = async () => {
    if (busy || done || !unlocked) return;
    setBusy(true);
    setMsg("");
    try {
      const { data, error } = await supabase.rpc("claim_daily_checkin");
      if (error) throw error;
      if (data?.success) {
        setMsg(`+${fmt(data.reward)} Coin`);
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

  const cells = [];
  for (let i = 0; i < offset; i++) cells.push(<div key={`b${i}`} />);
  for (let d = 1; d <= daysInMonth; d++) {
    const ds = `${viewY}-${pad(viewM)}-${pad(d)}`;
    const checked = checkedSet.has(ds);
    const isToday = ds === today;
    const future = ds > today;
    const missed = !checked && !isToday && !future && ds >= TRACK_START;

    let cls = "border-white/10 bg-white/[0.03] text-slate-200";
    if (checked) cls = "border-emerald-500/70 bg-emerald-500/10 text-white";
    else if (missed) cls = "border-rose-500/60 bg-rose-500/10 text-slate-200";
    if (isToday) cls = `${checked ? "bg-emerald-500/10" : "bg-yellow-400/10"} border-yellow-400 text-white`;
    if (future) cls += " opacity-60";

    cells.push(
      <div
        key={d}
        className={`flex h-[64px] flex-col items-center justify-between rounded-xl border py-1.5 ${cls}`}
      >
        <span className="text-[18px] font-bold leading-none">{d}</span>
        {checked ? (
          <Check size={16} className="text-emerald-400" strokeWidth={3} />
        ) : isToday ? (
          <span className="rounded-full bg-yellow-400/20 px-2 py-0.5 text-[11px] font-bold leading-tight text-yellow-300">
            {en ? "Today" : "Hôm nay"}
          </span>
        ) : (
          <span className={`h-1.5 w-1.5 rounded-full ${missed ? "bg-rose-400/70" : "bg-slate-600"}`} />
        )}
      </div>
    );
  }

  const weekdays = en
    ? ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
    : ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];

  return (
    <div
      className="duck-home relative isolate min-h-screen overflow-hidden bg-[#090b10] pb-32 text-white"
      style={{ "--card-a": bg ? bg.opacity / 100 : 0.9 }}
    >
      <style>{`
        .duck-home .bg-white:not(.fixed):not(.shadow-xl):not(.shadow-2xl) { background-color: rgb(11 13 18 / var(--card-a, 0.9)) !important; border-color: rgb(255 255 255 / 0.1) !important; }
      `}</style>

      {bg ? (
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
      ) : (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[460px]"
          style={{
            background:
              "radial-gradient(520px 300px at 85% 0,rgba(250,204,21,.12),transparent 70%),radial-gradient(420px 260px at 0 25%,rgba(249,115,22,.10),transparent 70%)",
          }}
        />
      )}

      <TopHeader />

      <main className="relative mx-auto max-w-md space-y-4 px-4 py-3 md:max-w-3xl">
        <div className="px-1 pt-1">
          <h1 className="text-[32px] font-extrabold leading-tight">
            {en ? "Daily Check-in" : "Điểm Danh Hàng Ngày"}
          </h1>
          <p className="mt-1 text-[16px] leading-6 text-slate-300">
            {en
              ? "Check in every day to keep your streak and earn more Coin"
              : "Thực hiện điểm danh mỗi ngày để giữ chuỗi và tích lũy thêm Coin"}
          </p>
        </div>

        {/* Số dư */}
        <DCard className="p-5">
          <p className="text-[15px] font-bold uppercase tracking-wider text-slate-300">
            {en ? "Current balance" : "Số dư hiện tại"}
          </p>
          <p className="mt-1.5 flex flex-wrap items-end gap-x-2.5 gap-y-1">
            <span className="text-[40px] font-black leading-none text-yellow-400 tabular-nums">
              {fmt(profile?.coins)}
            </span>
            <span className="pb-1 text-[22px] font-black text-yellow-400">Coin</span>
            <span className="pb-1 text-[17px] text-slate-400">
              (~{fmt(profile?.coins)} {en ? "VND" : "VNĐ"})
            </span>
          </p>
          <div className="mt-3.5 inline-flex rounded-2xl border border-white/15 bg-white/[0.05] px-4 py-2.5 text-[17px] font-bold">
            {en ? "Rate: 1 Coin = 1đ" : "Tỉ giá: 1 Coin = 1đ"}
          </div>
        </DCard>

        {loading && (
          <div className="flex justify-center py-10 text-slate-400">
            <Loader2 className="animate-spin" />
          </div>
        )}

        {!loading && ov && (
          <>
            <StatCard
              icon={Flame}
              tone="orange"
              label={en ? "Current streak" : "Chuỗi hiện tại"}
              value={`${ov.streak} ${en ? "days" : "ngày"}`}
              sub={
                done
                  ? en
                    ? "Checked in today!"
                    : "Đã điểm danh hôm nay!"
                  : en
                  ? "Check in now to continue your streak!"
                  : "Điểm danh ngay để nối chuỗi!"
              }
            />
            <StatCard
              icon={Trophy}
              tone="yellow"
              label={en ? "Best streak" : "Kỷ lục chuỗi"}
              value={`${ov.best_streak} ${en ? "days" : "ngày"}`}
              sub={en ? "Your longest streak" : "Chuỗi dài nhất của bạn"}
            />
            <StatCard
              icon={CalendarDays}
              tone="green"
              label={en ? `Month ${viewM}/${viewY}` : `Tháng ${viewM}/${viewY}`}
              value={`${checkedCount} / ${daysInMonth} ${en ? "days" : "ngày"}`}
              sub={en ? "Checked in this month" : "Đã điểm danh trong tháng"}
            />

            {/* Điều kiện + nút điểm danh */}
            <DCard className="p-4">
              <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
                <p className="text-[18px] font-bold leading-snug">
                  {en ? "Today's check-in requirement: complete at least " : "Điều kiện điểm danh hôm nay: Vượt tối thiểu "}
                  <span className="text-yellow-400">{required}</span>
                  {en ? " links" : " link"}
                </p>
                <p className="mt-3 text-[18px] font-bold text-orange-400">
                  {Math.min(tasksToday, required)} / {required} link
                </p>
                <div className="mt-2.5 h-2.5 overflow-hidden rounded-full border border-white/10 bg-black/40">
                  <div
                    className="progress-animate h-full rounded-full bg-gradient-to-r from-yellow-400 to-orange-400"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                {!unlocked && !done && (
                  <>
                    <p className="mt-3 text-[16.5px] leading-6 text-slate-300">
                      {en ? "You need " : "Bạn còn thiếu "}
                      <span className="font-bold text-yellow-400">{required - tasksToday}</span>
                      {en ? " more links to unlock today's check-in." : " link nữa để mở khóa điểm danh hôm nay."}
                    </p>
                    <button
                      type="button"
                      onClick={() => navigate("/tasks")}
                      className="mt-2.5 inline-flex items-center gap-1.5 text-[17px] font-bold text-yellow-400"
                    >
                      {en ? "Go complete links now" : "Đi vượt link ngay"} →
                    </button>
                  </>
                )}
              </div>

              <button
                type="button"
                onClick={claim}
                disabled={busy || done || !unlocked}
                className={`mt-3 flex h-[56px] w-full items-center justify-center gap-2 rounded-2xl text-[19px] font-extrabold transition active:scale-[0.99] ${
                  done || !unlocked
                    ? "bg-white/10 text-slate-400"
                    : "bg-yellow-400 text-black"
                }`}
              >
                {busy && <Loader2 size={18} className="animate-spin" />}
                {done
                  ? en
                    ? "Checked in today"
                    : "Đã điểm danh hôm nay"
                  : unlocked
                  ? en
                    ? `Check in +${fmt(ov.next_reward)} Coin`
                    : `Điểm danh +${fmt(ov.next_reward)} Coin`
                  : en
                  ? `Complete ${required} links (${Math.min(tasksToday, required)}/${required})`
                  : `Cần vượt đủ ${required} link (${Math.min(tasksToday, required)}/${required})`}
              </button>
              {msg && <p className="mt-2 text-center text-[15px] font-semibold text-yellow-300">{msg}</p>}
            </DCard>

            {/* Lịch */}
            <DCard className="p-4">
              <div className="flex items-start justify-between gap-3">
                <h2 className="flex items-center gap-2 text-[22px] font-extrabold leading-tight">
                  <CalendarDays size={20} className="shrink-0 text-yellow-400" />
                  <span>
                    {en ? "Check-in calendar" : "Lịch Điểm Danh"}
                    <br />
                    {en ? `Month ${viewM}/${viewY}` : `Tháng ${viewM}/${viewY}`}
                  </span>
                </h2>
                <span className="shrink-0 rounded-2xl border border-yellow-500/50 bg-yellow-500/10 px-3 py-2 text-center text-[15px] font-bold leading-tight text-yellow-300">
                  {en ? "Checked in:" : "Đã điểm danh:"}
                  <br />
                  {checkedCount}/{daysInMonth} {en ? "days" : "ngày"}
                </span>
              </div>

              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  onClick={goPrev}
                  className="flex h-11 items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] px-4 text-[16px] font-semibold"
                >
                  <ChevronLeft size={17} />
                  {en ? "Previous" : "Tháng trước"}
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  disabled={isCurrentMonth}
                  className={`flex h-11 items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] px-4 text-[16px] font-semibold ${
                    isCurrentMonth ? "text-slate-500" : ""
                  }`}
                >
                  {en ? "Next" : "Tháng sau"}
                  <ChevronRight size={17} />
                </button>
              </div>

              <div className="mt-4 grid grid-cols-7 gap-1.5 text-center text-[15px] font-bold text-slate-400">
                {weekdays.map((w) => (
                  <div key={w} className="py-1">
                    {w}
                  </div>
                ))}
              </div>
              <div className="mt-1 grid grid-cols-7 gap-1.5">{cells}</div>

              <div className="mt-4 flex flex-wrap justify-center gap-x-5 gap-y-2 border-t border-white/10 pt-4 text-[15.5px] text-slate-300">
                <span className="flex items-center gap-2">
                  <span className="h-4 w-4 rounded border-2 border-emerald-500" />
                  {en ? "Checked in" : "Đã điểm danh"}
                </span>
                <span className="flex items-center gap-2">
                  <span className="h-4 w-4 rounded border-2 border-yellow-400" />
                  {en ? "Today" : "Hôm nay"}
                </span>
                <span className="flex items-center gap-2">
                  <span className="h-4 w-4 rounded border-2 border-rose-500" />
                  {en ? "Missed" : "Không điểm danh"}
                </span>
              </div>
            </DCard>

            {/* Lưu ý */}
            <DCard className="p-5">
              <h3 className="text-[22px] font-extrabold text-yellow-400">
                {en ? "Check-in notes" : "Lưu ý khi điểm danh"}
              </h3>
              <ul className="mt-3 space-y-2.5 text-[16.5px] leading-7 text-slate-200">
                {(en
                  ? [
                      "Each account can check in only once per day.",
                      `Complete at least ${required} link tasks today to unlock check-in.`,
                      "Check in every day to keep your streak unbroken. The reward grows through a 7-day cycle.",
                      "Days are counted in Vietnam time (GMT+7).",
                      "The reward is added to your balance right after you tap Check in.",
                    ]
                  : [
                      "Mỗi tài khoản chỉ được điểm danh 1 lần duy nhất trong mỗi ngày.",
                      `Cần hoàn thành tối thiểu ${required} nhiệm vụ vượt link trong ngày để mở khóa điểm danh.`,
                      "Điểm danh liên tục mỗi ngày để duy trì chuỗi ngày điểm danh không bị đứt quãng. Phần thưởng tăng dần theo chu kỳ 7 ngày.",
                      "Hệ thống tính ngày theo khung giờ chuẩn Việt Nam.",
                      "Phần thưởng điểm danh sẽ được cộng trực tiếp vào số dư Coin ngay sau khi bấm nhận.",
                    ]
                ).map((line) => (
                  <li key={line} className="flex gap-3">
                    <span className="mt-3 h-2 w-2 shrink-0 rounded-full bg-yellow-400" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </DCard>
          </>
        )}
      </main>

      <BottomNav />
    </div>
  );
}
