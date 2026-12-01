import React, { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Check } from "lucide-react";
import { supabase } from "../lib/supabaseClient.js";
import useSession from "../hooks/useSession.js";
import TopHeader from "../components/TopHeader.jsx";
import BottomNav from "../components/BottomNav.jsx";
import Footer from "../components/Footer.jsx";
import { DCard } from "../components/home/HomeStatsParts.jsx";
import { useI18n } from "../i18n/index.js";

const TONE = {
  emerald: {
    dot: "bg-emerald-500 dark:bg-emerald-400",
    pill: "border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-400/40 dark:bg-emerald-400/10 dark:text-emerald-300",
    bar: "bg-emerald-500 dark:bg-emerald-400",
  },
  accent: {
    dot: "bg-accent-500 dark:bg-accent-400",
    pill: "border-accent-500/30 bg-accent-500/10 text-accent-600 dark:border-accent-400/40 dark:bg-accent-400/10 dark:text-accent-400",
    bar: "bg-accent-500 dark:bg-accent-400",
  },
  violet: {
    dot: "bg-violet-500 dark:bg-violet-400",
    pill: "border-violet-300 bg-violet-50 text-violet-700 dark:border-violet-400/40 dark:bg-violet-400/10 dark:text-violet-300",
    bar: "bg-violet-500 dark:bg-violet-400",
  },
};

function Section({ tone, title, sub, pill, doneText, done, tiers, busyKey, onClaim, en, fmt }) {
  const c = TONE[tone];
  const max = tiers[tiers.length - 1].need;
  const pct = Math.min(100, Math.round((done / max) * 100));
  const unit = en ? "tasks" : "nhiệm vụ";
  return (
    <DCard className="p-4">
      <div className="flex items-center gap-2.5">
        <span className={`h-3.5 w-3.5 shrink-0 rounded-full ${c.dot}`} />
        <h2 className="text-[20px] font-extrabold">{title}</h2>
      </div>
      <p className="mt-1 text-[14.5px] text-slate-500 dark:text-slate-400">{sub}</p>
      <span
        className={`mt-3 inline-block rounded-full border px-3.5 py-1.5 text-[14px] font-bold ${c.pill}`}
      >
        {pill}
      </span>

      <div className="mt-4 flex items-end justify-between gap-3">
        <p className="text-[15px] font-bold">
          {doneText}: {fmt(done)} / {fmt(max)}
        </p>
        <span className="shrink-0 text-[15px] font-bold">{pct}%</span>
      </div>
      <div className="mt-2 h-3 overflow-hidden rounded-full border border-slate-200 bg-slate-100 dark:border-white/10 dark:bg-black/30">
        <div className={`h-full rounded-full ${c.bar}`} style={{ width: `${pct}%` }} />
      </div>

      <div className="mt-4 space-y-3">
        {tiers.map((t) => {
          const reached = done >= t.need;
          const busy = busyKey === t.key;
          return (
            <div
              key={t.key}
              className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-center dark:border-white/10 dark:bg-black/20"
            >
              <p className="text-[18px] font-extrabold">
                {en ? `${fmt(t.need)} tasks` : `Mốc ${fmt(t.need)} Nhiệm vụ`}
              </p>
              <p className="mt-1 text-[17px] font-extrabold text-accent-600 dark:text-accent-400">
                +{fmt(t.reward)} Coin{" "}
                <span className="text-[14px] font-medium text-slate-500 dark:text-slate-400">
                  (≈ {fmt(t.reward)}đ)
                </span>
              </p>
              <p className="mt-0.5 text-[14px] text-slate-500 dark:text-slate-400">
                {en ? "Progress" : "Tiến độ"}: {fmt(Math.min(done, t.need))}/{fmt(t.need)} {unit}
              </p>

              {t.claimed ? (
                <div className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 py-3 text-[15.5px] font-bold text-emerald-700 dark:border-emerald-400/40 dark:bg-emerald-400/10 dark:text-emerald-300">
                  <Check size={18} />
                  {en ? "Claimed" : "Đã nhận"}
                </div>
              ) : reached ? (
                <button
                  type="button"
                  disabled={!!busyKey}
                  onClick={() => onClaim(t)}
                  className="mt-3 w-full rounded-xl bg-accent-500 py-3 text-[16px] font-extrabold text-white transition active:scale-[0.98] disabled:opacity-60 dark:bg-accent-400 dark:text-slate-950"
                >
                  {busy ? "..." : `${en ? "Claim" : "Nhận"} +${fmt(t.reward)} Coin`}
                </button>
              ) : (
                <div className="mt-3 w-full rounded-xl bg-slate-200 py-3 text-[15.5px] font-bold text-slate-500 dark:bg-white/10 dark:text-slate-400">
                  {en ? "Not yet" : "Chưa đạt"} ({fmt(Math.min(done, t.need))}/{fmt(t.need)})
                </div>
              )}
            </div>
          );
        })}
      </div>
    </DCard>
  );
}

export default function Milestones() {
  const { lang } = useI18n();
  const en = lang === "en";
  const navigate = useNavigate();
  const { session } = useSession();
  const user = session?.user;

  const [d, setD] = useState(null);
  const [tab, setTab] = useState("all");
  const [busyKey, setBusyKey] = useState("");
  const [toast, setToast] = useState(null);

  const fmt = (n) => Number(n || 0).toLocaleString(en ? "en-US" : "vi-VN");

  const load = useCallback(async () => {
    const { data } = await supabase.rpc("get_milestones_overview");
    if (data?.ok) setD(data);
  }, []);

  useEffect(() => {
    if (user?.id) load();
  }, [user?.id, load]);

  useEffect(() => {
    if (!toast) return undefined;
    const id = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(id);
  }, [toast]);

  const claim = async (kind, t) => {
    if (busyKey) return;
    setBusyKey(t.key);
    try {
      let ok = false;
      let msg = "";
      if (kind === "daily") {
        const { data, error } = await supabase.rpc("claim_task_milestone", {
          p_user_id: user.id,
          p_milestone: t.need,
        });
        ok = !error && !!data?.success;
        msg = data?.message;
      } else {
        const fn = kind === "weekly" ? "claim_weekly_mission" : "claim_monthly_mission";
        const { data, error } = await supabase.rpc(fn, { p_tier: t.tier });
        ok = !error && !!data?.ok;
        msg = data?.message;
      }
      setToast({
        ok,
        text: ok
          ? `+${fmt(t.reward)} Coin`
          : msg || (en ? "Something went wrong, try again" : "Có lỗi, thử lại nhé"),
      });
      await load();
    } finally {
      setBusyKey("");
    }
  };

  const daily = d?.daily;
  const weekly = d?.weekly;
  const monthly = d?.monthly;

  const dailyTiers = (daily?.tiers || []).map((t) => ({ ...t, key: `d${t.need}` }));
  const weeklyTiers = (weekly?.tiers || []).map((t) => ({ ...t, key: `w${t.tier}` }));
  const monthlyTiers = (monthly?.tiers || []).map((t) => ({ ...t, key: `m${t.tier}` }));

  const show = (k) => tab === "all" || tab === k;
  const unit = en ? "tasks" : "nhiệm vụ";
  const tabs = [
    ["all", en ? "All" : "Tất cả"],
    ["daily", en ? "Daily" : "Hàng Ngày"],
    ["weekly", en ? "Weekly" : "Hàng Tuần"],
    ["monthly", en ? "Monthly" : "Hàng Tháng"],
  ];

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#f6f8fa] pb-32 font-['Be_Vietnam_Pro',sans-serif] text-slate-900 dark:bg-[#080c12] dark:text-white">
      <TopHeader />

      <main className="relative mx-auto max-w-md space-y-3 px-4 py-3 md:max-w-3xl">
        <div className="px-1 pt-1">
          <h1 className="text-[30px] font-extrabold leading-tight">
            {en ? "Milestones" : "Mốc Thưởng"}
          </h1>
          <p className="mt-1.5 text-[16px] leading-snug text-slate-600 dark:text-slate-300">
            {en
              ? "Complete daily, weekly and monthly task milestones to earn extra Coins."
              : "Hoàn thành các mốc nhiệm vụ Hàng Ngày, Hàng Tuần và Hàng Tháng để nhận thêm Coin."}
          </p>
          <button
            type="button"
            onClick={() => navigate("/tasks")}
            className="mt-3 inline-flex items-center gap-2 rounded-2xl bg-accent-500 px-5 py-3 text-[16px] font-extrabold text-white transition active:scale-[0.97] dark:bg-accent-400 dark:text-slate-950"
          >
            {en ? "Do tasks now" : "Làm nhiệm vụ ngay"}
            <ArrowRight size={18} strokeWidth={2.6} />
          </button>
        </div>

        <DCard className="p-4">
          <p className="text-[13px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {en ? "Current balance" : "Số dư hiện tại"}
          </p>
          <p className="mt-1 flex flex-wrap items-baseline gap-x-2">
            <span className="text-[34px] font-black leading-none text-accent-600 tabular-nums dark:text-accent-400">
              {d ? fmt(d.coins) : "–"}
            </span>
            <span className="text-[18px] font-bold text-accent-600 dark:text-accent-400">Coin</span>
            <span className="text-[15px] text-slate-500 dark:text-slate-400">
              (≈ {d ? fmt(d.coins) : "0"}đ)
            </span>
          </p>
          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[15px] text-slate-600 dark:text-slate-300">
            <span>
              {en ? "Today" : "Hôm nay"}:{" "}
              <b className="text-emerald-600 dark:text-emerald-400">{d ? fmt(daily.done) : "–"}</b> {unit}
            </span>
            <span>
              {en ? "This week" : "Tuần này"}:{" "}
              <b className="text-accent-600 dark:text-accent-400">{d ? fmt(weekly.done) : "–"}</b> {unit}
            </span>
            <span>
              {en ? "This month" : "Tháng này"}:{" "}
              <b className="text-violet-600 dark:text-violet-400">{d ? fmt(monthly.done) : "–"}</b> {unit}
            </span>
          </div>
        </DCard>

        <DCard className="p-2">
          <div className="grid grid-cols-2 gap-1.5">
            {tabs.map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => setTab(k)}
                className={`rounded-xl border py-3 text-[16px] font-bold transition ${
                  tab === k
                    ? "border-accent-500/40 bg-accent-500/10 text-accent-600 dark:border-accent-400/50 dark:bg-accent-400/15 dark:text-accent-400"
                    : "border-transparent text-slate-600 dark:text-slate-300"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </DCard>

        {!d && (
          <DCard className="p-6 text-center text-[15px] text-slate-500 dark:text-slate-400">
            {en ? "Loading..." : "Đang tải..."}
          </DCard>
        )}

        {d && show("daily") && dailyTiers.length > 0 && (
          <Section
            tone="emerald"
            title={en ? "Daily tasks" : "Nhiệm Vụ Hàng Ngày"}
            sub={en ? "Resets at 00:00 every day" : "Reset lúc 00:00 mỗi ngày"}
            pill={`${en ? "Today" : "Hôm nay"} (${daily.date})`}
            doneText={en ? "Tasks done today" : "Số nhiệm vụ đã làm hôm nay"}
            done={daily.done}
            tiers={dailyTiers}
            busyKey={busyKey}
            onClaim={(t) => claim("daily", t)}
            en={en}
            fmt={fmt}
          />
        )}

        {d && show("weekly") && weeklyTiers.length > 0 && (
          <Section
            tone="accent"
            title={en ? "Weekly tasks" : "Nhiệm Vụ Hàng Tuần"}
            sub={en ? "Monday to Sunday every week" : "Tính từ Thứ 2 đến Chủ Nhật hàng tuần"}
            pill={`${en ? "This week" : "Tuần này"} (${weekly.from} - ${weekly.to})`}
            doneText={en ? "Tasks done this week" : "Số nhiệm vụ đã làm trong tuần"}
            done={weekly.done}
            tiers={weeklyTiers}
            busyKey={busyKey}
            onClaim={(t) => claim("weekly", t)}
            en={en}
            fmt={fmt}
          />
        )}

        {d && show("monthly") && monthlyTiers.length > 0 && (
          <Section
            tone="violet"
            title={en ? "Monthly tasks" : "Nhiệm Vụ Hàng Tháng"}
            sub={en ? "From the 1st to the end of the month" : "Tính từ đầu tháng đến cuối tháng"}
            pill={`${en ? "Month" : "Tháng"} ${monthly.label}`}
            doneText={en ? "Tasks done this month" : "Số nhiệm vụ đã làm trong tháng"}
            done={monthly.done}
            tiers={monthlyTiers}
            busyKey={busyKey}
            onClaim={(t) => claim("monthly", t)}
            en={en}
            fmt={fmt}
          />
        )}

        <DCard className="p-4">
          <h3 className="text-[19px] font-extrabold text-accent-600 dark:text-accent-400">
            {en ? "Notes" : "Lưu ý mốc thưởng"}
          </h3>
          <ul className="mt-3 space-y-2.5 text-[15px] leading-snug text-slate-600 dark:text-slate-300">
            {(en
              ? [
                  "Daily: counts tasks completed today and resets at 00:00 every day.",
                  "Weekly: counts tasks from Monday 00:00 to Sunday 23:59.",
                  "Monthly: counts tasks from the 1st to the last day of the month.",
                  "One completed task counts towards the daily, weekly and monthly progress at the same time.",
                ]
              : [
                  "Nhiệm vụ Hàng Ngày: tính các nhiệm vụ hoàn thành trong ngày và làm mới vào 00:00 mỗi ngày.",
                  "Nhiệm vụ Hàng Tuần: tính tổng số nhiệm vụ từ Thứ 2 (00:00) đến hết Chủ Nhật (23:59).",
                  "Nhiệm vụ Hàng Tháng: tính tổng số nhiệm vụ từ ngày 01 đến ngày cuối cùng của tháng.",
                  "Một nhiệm vụ hoàn thành được tính đồng thời vào cả tiến độ Ngày, Tuần và Tháng.",
                ]
            ).map((line) => (
              <li key={line} className="flex gap-2.5">
                <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-accent-500 dark:bg-accent-400" />
                <span>{line}</span>
              </li>
            ))}
          </ul>
        </DCard>
      </main>

      <Footer />
      <BottomNav />

      {toast && (
        <div
          className={`fixed inset-x-4 bottom-28 z-[90] mx-auto max-w-sm rounded-2xl px-4 py-3 text-center text-[15px] font-bold shadow-lg ${
            toast.ok ? "bg-emerald-500 text-white" : "bg-rose-500 text-white"
          }`}
        >
          {toast.text}
        </div>
      )}
    </div>
  );
}
