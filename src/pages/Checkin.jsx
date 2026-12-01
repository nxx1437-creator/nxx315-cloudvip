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
import { useAppTheme } from "../lib/appTheme.js";
import useSession from "../hooks/useSession.js";
import useProfile from "../hooks/useProfile.js";
import useHomeBg from "../hooks/useHomeBg.js";
import TopHeader from "../components/TopHeader.jsx";
import BottomNav from "../components/BottomNav.jsx";
import { useI18n } from "../i18n/index.js";
import "../styles/homeTheme.css";

// Lịch sử từng ngày chỉ được ghi từ ngày này; ngày trước đó không tô đỏ để khỏi báo sai
const TRACK_START = "2026-12-01";
const pad = (n) => String(n).padStart(2, "0");
const vnToday = () =>
  new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Ho_Chi_Minh" });

// Màu theo bảng màu của web (xanh da trời là màu chính)
const TONES = {
  sky: "border-sky-400/40 bg-sky-400/10 text-sky-300",
  violet: "border-violet-400/40 bg-violet-400/10 text-violet-300",
  emerald: "border-emerald-400/40 bg-emerald-400/10 text-emerald-300",
};

// Thẻ vuông, bo góc nhẹ (màu nền/viền lấy từ src/styles/homeTheme.css)
function Card({ className = "", children }) {
  return <section className={`dcard rounded-xl border ${className}`}>{children}</section>;
}

function StatRow({ icon: Icon, tone, label, value, sub, highlight }) {
  return (
    <Card className="relative flex items-center gap-3.5 px-4 py-3.5">
      {highlight && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-xl border border-sky-400/40 bg-gradient-to-r from-sky-400/15 via-transparent to-transparent"
        />
      )}
      <span
        className={`relative flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-lg border ${TONES[tone]}`}
      >
        <Icon size={25} />
      </span>
      <div className="relative min-w-0">
        <p className="text-[12.5px] font-bold uppercase tracking-wider text-slate-400">{label}</p>
        <p className="text-[24px] font-extrabold leading-tight tabular-nums">{value}</p>
        <p className="text-[13.5px] text-slate-400">{sub}</p>
      </div>
    </Card>
  );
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
  const required = ov?.required || 2;
  const unlocked = tasksToday >= required;
  const done = !!ov?.checked_today;
  const pct = Math.min(100, Math.round((Math.min(tasksToday, required) / required) * 100));
  const fmt = (n) => Number(n || 0).toLocaleString(en ? "en-US" : "vi-VN");
  const dayWord = en ? "days" : "ngày";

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

    let cls = "border-white/10 bg-black/20";
    if (checked) cls = "border-emerald-400/40 bg-emerald-400/10";
    else if (missed) cls = "border-rose-400/40 bg-rose-400/10";
    if (isToday) cls = `border-sky-400 ${checked ? "bg-emerald-400/10" : "bg-sky-400/10"}`;
    if (future) cls += " opacity-60";

    cells.push(
      <div
        key={d}
        className={`flex h-[56px] flex-col items-center justify-between rounded-md border py-1.5 ${cls}`}
      >
        <span className="text-[16px] font-bold leading-none">{d}</span>
        {checked ? (
          <Check size={15} className="text-emerald-400" strokeWidth={3} />
        ) : isToday ? (
          <span className="rounded bg-sky-400/10 px-1.5 text-[10.5px] font-bold leading-[18px] text-sky-300">
            {en ? "Today" : "Hôm nay"}
          </span>
        ) : (
          <span className={`h-1.5 w-1.5 rounded-full ${missed ? "bg-rose-400" : "bg-slate-500/60"}`} />
        )}
      </div>
    );
  }

  const weekdays = en
    ? ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
    : ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];

  const veil = dark ? "rgba(0,0,0,.28)" : "rgba(255,255,255,.2)";

  const notes = en
    ? [
        "Each account can check in only once per day.",
        `Complete at least ${required} link tasks today to unlock check-in.`,
        "Check in daily to keep your streak. The reward grows through a 7-day cycle.",
        "Days are counted in Vietnam time (GMT+7).",
        "The reward is added to your balance right after you tap Check in.",
      ]
    : [
        "Mỗi tài khoản chỉ được điểm danh 1 lần duy nhất trong mỗi ngày.",
        `Cần hoàn thành tối thiểu ${required} nhiệm vụ vượt link trong ngày để mở khóa điểm danh.`,
        "Điểm danh liên tục mỗi ngày để giữ chuỗi. Phần thưởng tăng dần theo chu kỳ 7 ngày.",
        "Hệ thống tính ngày theo giờ Việt Nam (GMT+7).",
        "Phần thưởng được cộng thẳng vào số dư Coin ngay sau khi bấm nhận.",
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

      <main className="relative mx-auto max-w-md space-y-3 px-4 py-3 md:max-w-3xl">
        <div className="px-1 pt-1">
          <h1 className="text-[28px] font-extrabold leading-tight">
            {en ? "Daily Check-in" : "Điểm Danh Hàng Ngày"}
          </h1>
          <p className="mt-1 text-[14.5px] leading-6 text-slate-400">
            {en
              ? "Check in every day to keep your streak and earn more Coin"
              : "Điểm danh mỗi ngày để giữ chuỗi và nhận thêm Coin"}
          </p>
        </div>

        {/* Số dư */}
        <Card className="p-4">
          <p className="text-[13px] font-bold uppercase tracking-wider text-slate-400">
            {en ? "Current balance" : "Số dư hiện tại"}
          </p>
          <p className="mt-1.5 flex flex-wrap items-end gap-x-2 gap-y-1">
            <span className="text-[36px] font-black leading-none text-sky-300 tabular-nums">
              {fmt(profile?.coins)}
            </span>
            <span className="pb-0.5 text-[18px] font-extrabold text-sky-300">Coin</span>
            <span className="pb-0.5 text-[14.5px] text-slate-400">
              (~{fmt(profile?.coins)} {en ? "VND" : "VNĐ"})
            </span>
          </p>
          <div className="mt-3 inline-flex rounded-lg border border-white/15 bg-black/20 px-3.5 py-2 text-[14.5px] font-bold">
            {en ? "Rate: 1 Coin = 1đ" : "Tỉ giá: 1 Coin = 1đ"}
          </div>
        </Card>

        {loading && (
          <div className="flex justify-center py-8 text-slate-400">
            <Loader2 className="animate-spin" />
          </div>
        )}

        {!loading && ov && (
          <>
            <StatRow
              highlight
              icon={Flame}
              tone="sky"
              label={en ? "Current streak" : "Chuỗi hiện tại"}
              value={`${ov.streak} ${dayWord}`}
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
            <StatRow
              icon={Trophy}
              tone="violet"
              label={en ? "Best streak" : "Kỷ lục chuỗi"}
              value={`${ov.best_streak} ${dayWord}`}
              sub={en ? "Your longest streak" : "Chuỗi dài nhất của bạn"}
            />
            <StatRow
              icon={CalendarDays}
              tone="emerald"
              label={en ? `Month ${viewM}/${viewY}` : `Tháng ${viewM}/${viewY}`}
              value={`${checkedCount} / ${daysInMonth} ${dayWord}`}
              sub={en ? "Checked in this month" : "Đã điểm danh trong tháng"}
            />

            {/* Điều kiện + nút điểm danh */}
            <Card className="p-3.5">
              <div className="rounded-lg border border-white/10 bg-black/20 p-3.5">
                <p className="text-[15.5px] font-bold leading-snug">
                  {en ? "Today's check-in requirement: complete at least " : "Điều kiện điểm danh hôm nay: Vượt tối thiểu "}
                  <span className="text-sky-300">{required}</span>
                  {en ? " links" : " link"}
                </p>
                <p className="mt-2 text-[15.5px] font-bold text-sky-300">
                  {Math.min(tasksToday, required)} / {required} link
                </p>
                <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-white/10">
                  <div
                    className="progress-animate h-full rounded-full bg-gradient-to-r from-sky-400 to-cyan-300"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                {!unlocked && !done && (
                  <>
                    <p className="mt-2.5 text-[14px] leading-6 text-slate-400">
                      {en ? "You need " : "Bạn còn thiếu "}
                      <span className="font-bold text-sky-300">{required - tasksToday}</span>
                      {en ? " more links to unlock today's check-in." : " link nữa để mở khóa điểm danh hôm nay."}
                    </p>
                    <button
                      type="button"
                      onClick={() => navigate("/tasks")}
                      className="mt-1.5 text-[14.5px] font-bold text-sky-300"
                    >
                      {en ? "Go do links now →" : "Đi vượt link ngay →"}
                    </button>
                  </>
                )}
              </div>

              <button
                type="button"
                onClick={claim}
                disabled={busy || done || !unlocked}
                className={`mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-lg text-[16.5px] font-extrabold transition active:scale-[0.99] ${
                  done || !unlocked ? "bg-white/10 text-slate-400" : "bg-sky-400 text-slate-950"
                }`}
              >
                {busy && <Loader2 size={17} className="animate-spin" />}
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
              {msg && <p className="mt-2 text-center text-[14px] font-semibold text-sky-300">{msg}</p>}
            </Card>

            {/* Lịch */}
            <Card className="p-3.5">
              <div className="flex items-start justify-between gap-3">
                <h2 className="flex items-center gap-2 text-[18px] font-extrabold leading-tight">
                  <CalendarDays size={19} className="shrink-0 text-sky-300" />
                  <span>
                    {en ? "Check-in calendar" : "Lịch Điểm Danh"}
                    <br />
                    {en ? `Month ${viewM}/${viewY}` : `Tháng ${viewM}/${viewY}`}
                  </span>
                </h2>
                <span className="shrink-0 rounded-lg border border-sky-400/40 bg-sky-400/10 px-3 py-1.5 text-center text-[13px] font-bold leading-tight text-sky-300">
                  {en ? "Checked in:" : "Đã điểm danh:"}
                  <br />
                  {checkedCount}/{daysInMonth} {dayWord}
                </span>
              </div>

              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  onClick={goPrev}
                  className="flex h-10 items-center gap-1 rounded-lg border border-white/15 bg-black/20 px-3.5 text-[14.5px] font-semibold"
                >
                  <ChevronLeft size={16} />
                  {en ? "Previous" : "Tháng trước"}
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  disabled={isCurrentMonth}
                  className={`flex h-10 items-center gap-1 rounded-lg border border-white/15 bg-black/20 px-3.5 text-[14.5px] font-semibold ${
                    isCurrentMonth ? "opacity-40" : ""
                  }`}
                >
                  {en ? "Next" : "Tháng sau"}
                  <ChevronRight size={16} />
                </button>
              </div>

              <div className="mt-3.5 grid grid-cols-7 gap-1.5 text-center text-[13.5px] font-bold text-slate-400">
                {weekdays.map((w) => (
                  <div key={w} className="py-0.5">
                    {w}
                  </div>
                ))}
              </div>
              <div className="mt-1 grid grid-cols-7 gap-1.5">{cells}</div>

              <div className="mt-3.5 flex flex-wrap justify-center gap-x-5 gap-y-2 border-t border-white/10 pt-3.5 text-[13.5px] text-slate-300">
                <span className="flex items-center gap-2">
                  <span className="h-3.5 w-3.5 rounded-[3px] border-2 border-emerald-400" />
                  {en ? "Checked in" : "Đã điểm danh"}
                </span>
                <span className="flex items-center gap-2">
                  <span className="h-3.5 w-3.5 rounded-[3px] border-2 border-sky-400" />
                  {en ? "Today" : "Hôm nay"}
                </span>
                <span className="flex items-center gap-2">
                  <span className="h-3.5 w-3.5 rounded-[3px] border-2 border-rose-400" />
                  {en ? "Missed" : "Không điểm danh"}
                </span>
              </div>
            </Card>

            {/* Lưu ý */}
            <Card className="p-4">
              <h3 className="text-[18px] font-extrabold text-sky-300">
                {en ? "Check-in notes" : "Lưu ý khi điểm danh"}
              </h3>
              <ul className="mt-2.5 space-y-2 text-[14.5px] leading-6 text-slate-300">
                {notes.map((line) => (
                  <li key={line} className="flex gap-3">
                    <span className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full bg-sky-400" />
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
