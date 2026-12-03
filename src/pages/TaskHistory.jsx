import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Copy,
  Check,
  FileText,
  Coins,
  LayoutGrid,
  Link2,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
} from "lucide-react";
import useSession from "../hooks/useSession.js";
import { supabase } from "../lib/supabaseClient.js";
import { DONE_STATUSES, formatDateTime, getDisplayName } from "../lib/taskHelpers.js";
import TopHeader from "../components/TopHeader.jsx";
import BottomNav from "../components/BottomNav.jsx";
import { DCard } from "../components/home/HomeStatsParts.jsx";
import { useI18n } from "../i18n/index.js";

const PAGE_SIZE = 15;

// Gom trạng thái token thành các nhóm hiển thị
function groupOf(status) {
  const s = String(status || "").toLowerCase();
  if (DONE_STATUSES.includes(s)) return "success";
  if (s === "pending" || s === "redirected") return "waiting";
  if (s === "pending_review") return "review";
  if (s === "expired") return "expired";
  return "rejected"; // cancelled, failed, ...
}

const GROUPS = {
  success: {
    vi: "Thành công",
    en: "Success",
    dot: "bg-emerald-400",
    chip: "border-emerald-400/50 bg-emerald-400/10 text-emerald-700 dark:text-emerald-300",
  },
  waiting: {
    vi: "Đang chờ",
    en: "Waiting",
    dot: "bg-amber-400",
    chip: "border-amber-400/50 bg-amber-400/10 text-amber-700 dark:text-amber-300",
  },
  review: {
    vi: "Đợi duyệt",
    en: "In review",
    dot: "bg-blue-400",
    chip: "border-blue-400/50 bg-blue-400/10 text-blue-700 dark:text-blue-300",
  },
  expired: {
    vi: "Hết hạn",
    en: "Expired",
    dot: "bg-orange-400",
    chip: "border-orange-400/50 bg-orange-400/10 text-orange-700 dark:text-orange-300",
  },
  rejected: {
    vi: "Bị hủy",
    en: "Cancelled",
    dot: "bg-red-500",
    chip: "border-red-400/50 bg-red-400/10 text-red-700 dark:text-red-300",
  },
};

const NOTE = {
  success: { vi: "Hoàn thành", en: "Completed", cls: "text-emerald-600 dark:text-emerald-400" },
  waiting: { vi: "Đang chờ", en: "Waiting", cls: "text-amber-600 dark:text-amber-300" },
  review: { vi: "Chờ duyệt", en: "In review", cls: "text-blue-600 dark:text-blue-300" },
  expired: { vi: "Đã hết hạn", en: "Expired", cls: "text-orange-600 dark:text-orange-300" },
  rejected: { vi: "Không hoàn thành", en: "Not completed", cls: "text-red-600 dark:text-red-400" },
};

function hostOf(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

function Row({ label, children }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="shrink-0 text-[14px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
        {label}
      </span>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

function StatCard({ icon: Icon, tone, label, children, sub }) {
  return (
    <DCard className={`flex items-center gap-4 p-5 ${tone}`}>
      <span className="flex h-[62px] w-[62px] shrink-0 items-center justify-center rounded-2xl border border-current/30 bg-current/10">
        <Icon size={28} />
      </span>
      <div className="min-w-0">
        <p className="text-[14px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          {label}
        </p>
        <div className="mt-0.5">{children}</div>
        {sub && <p className="text-[15px] text-slate-500 dark:text-slate-400">{sub}</p>}
      </div>
    </DCard>
  );
}

export default function TaskHistory() {
  const { lang } = useI18n();
  const en = lang === "en";
  const L = (vi, e) => (en ? e : vi);
  const navigate = useNavigate();
  const { session } = useSession();
  const uid = session?.user?.id;

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [copied, setCopied] = useState(null);

  useEffect(() => {
    if (!uid) return;
    let alive = true;
    (async () => {
      setLoading(true);
      try {
        const { data: tokens, error } = await supabase
          .from("task_tokens")
          .select("*")
          .eq("user_id", uid)
          .order("created_at", { ascending: false })
          .limit(500);
        if (error) throw error;

        const ids = [...new Set((tokens || []).map((x) => x.task_id).filter(Boolean))];
        const map = {};
        if (ids.length) {
          const { data: ts } = await supabase.from("tasks").select("*").in("id", ids);
          (ts || []).forEach((x) => {
            map[x.id] = x;
          });
        }

        if (!alive) return;
        setRows(
          (tokens || []).map((x) => {
            const task = map[x.task_id];
            return {
              id: x.id || x.token,
              group: groupOf(x.status),
              name: task ? getDisplayName(task) : "—",
              kind: task?.kind === "direct" ? "DIRECT" : "SHORTLINK",
              host: hostOf(x.short_url),
              link: x.short_url || "",
              reward: Number(x.reward_coins) || Number(task?.reward_coins) || 0,
              at: x.created_at,
            };
          })
        );
      } catch (err) {
        console.error("Task history error:", err);
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [uid]);

  const totalEarned = useMemo(
    () => rows.reduce((s, r) => s + (r.group === "success" ? r.reward : 0), 0),
    [rows]
  );
  const list = useMemo(
    () => (filter === "all" ? rows : rows.filter((r) => r.group === filter)),
    [rows, filter]
  );
  const pages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
  const cur = Math.min(page, pages);
  const slice = list.slice((cur - 1) * PAGE_SIZE, cur * PAGE_SIZE);
  const fmt = (n) => Number(n || 0).toLocaleString(en ? "en-US" : "vi-VN");

  const copy = async (id, text) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand("copy");
      } catch {
        /* bỏ qua */
      }
      document.body.removeChild(ta);
    }
    setCopied(id);
    setTimeout(() => setCopied(null), 1600);
  };

  const filters = [
    { k: "all", label: L("Tất cả", "All"), icon: true },
    ...Object.keys(GROUPS).map((k) => ({ k, label: en ? GROUPS[k].en : GROUPS[k].vi })),
  ];

  return (
    <div className="relative min-h-screen bg-[#f3f6fa] pb-32 font-['Be_Vietnam_Pro',sans-serif] text-slate-900 dark:bg-[#080c12] dark:text-white">
      <TopHeader />

      <main className="mx-auto max-w-md space-y-3 px-3.5 py-3 md:max-w-3xl">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full border border-amber-400/50 bg-amber-400/10 px-3.5 py-1.5 text-[14px] font-extrabold tracking-widest text-amber-700 dark:text-amber-300">
            <span className="font-black">$</span> TASK HISTORY
          </span>
          <h1 className="mt-3 text-[32px] font-black leading-[1.1] tracking-tight">
            {L("Lịch Sử Nhiệm Vụ", "Task History")}
          </h1>
          <p className="mt-2 text-[16px] leading-6 text-slate-500 dark:text-slate-400">
            {L(
              "Tra cứu chi tiết tất cả các nhiệm vụ đã thực hiện",
              "Review every task you have started"
            )}
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate("/tasks")}
          className="flex w-full items-center justify-center gap-2.5 rounded-2xl border border-slate-200 bg-white py-4 text-[17px] font-bold transition active:scale-[0.98] dark:border-white/10 dark:bg-[#0d1117]"
        >
          <ArrowLeft size={19} />
          {L("Quay lại Nhiệm Vụ", "Back to Tasks")}
        </button>

        <StatCard
          icon={FileText}
          tone="text-amber-500"
          label={L("Tổng nhiệm vụ", "Total tasks")}
          sub={L("lượt làm nhiệm vụ", "task runs")}
        >
          <p className="text-[34px] font-black leading-none text-slate-900 dark:text-white">
            {fmt(rows.length)}
          </p>
        </StatCard>

        <StatCard
          icon={Coins}
          tone="text-emerald-500"
          label={L("Tổng xu nhận được", "Total coins earned")}
          sub={`≈ ${fmt(totalEarned)}đ`}
        >
          <p className="text-[34px] font-black leading-none text-amber-500">
            {fmt(totalEarned)} <span className="text-[18px] text-slate-500 dark:text-slate-400">xu</span>
          </p>
        </StatCard>

        <StatCard
          icon={LayoutGrid}
          tone="text-sky-500"
          label={L("Trang hiện tại", "Current page")}
          sub={L(`${PAGE_SIZE} bản ghi mỗi trang`, `${PAGE_SIZE} records per page`)}
        >
          <p className="text-[34px] font-black leading-none text-slate-900 dark:text-white">
            {cur} <span className="text-[18px] text-slate-500 dark:text-slate-400">/ {pages}</span>
          </p>
        </StatCard>

        <DCard className="flex flex-wrap gap-2 p-3.5">
          {filters.map((f) => {
            const active = filter === f.k;
            return (
              <button
                key={f.k}
                type="button"
                onClick={() => {
                  setFilter(f.k);
                  setPage(1);
                }}
                className={`inline-flex items-center gap-2 rounded-full border px-4 py-2.5 text-[15px] font-bold transition ${
                  active
                    ? "border-yellow-400 bg-yellow-400 text-slate-900"
                    : "border-slate-200 bg-slate-50 text-slate-700 dark:border-white/10 dark:bg-black/20 dark:text-slate-200"
                }`}
              >
                {f.icon ? (
                  <AlertCircle size={0} className="hidden" />
                ) : (
                  <span className={`h-3 w-3 rounded-full ${GROUPS[f.k].dot}`} />
                )}
                {f.k === "all" && <span className="text-[16px] leading-none">≡</span>}
                {f.label}
              </button>
            );
          })}
        </DCard>

        {loading && (
          <div className="space-y-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-52 animate-pulse rounded-3xl bg-slate-200 dark:bg-white/10" />
            ))}
          </div>
        )}

        {!loading && slice.length === 0 && (
          <DCard className="p-10 text-center">
            <Link2 size={34} className="mx-auto text-slate-300 dark:text-slate-600" />
            <p className="mt-2 text-[15px] font-bold text-slate-600 dark:text-slate-300">
              {L("Chưa có nhiệm vụ nào", "No tasks yet")}
            </p>
          </DCard>
        )}

        {!loading &&
          slice.map((r, i) => {
            const g = GROUPS[r.group];
            const note = NOTE[r.group];
            const no = (cur - 1) * PAGE_SIZE + i + 1;
            return (
              <DCard key={r.id} className="p-5">
                <div className="flex items-center justify-between border-b border-slate-200 pb-3 text-[16px] font-extrabold text-slate-500 dark:border-white/10 dark:text-slate-400">
                  <span>#</span>
                  <span>#{no}</span>
                </div>

                <div className="mt-4 space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <span className="pt-1 text-[14px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      {L("Nhiệm vụ", "Task")}
                    </span>
                    <div className="flex min-w-0 flex-1 flex-wrap items-start justify-end gap-2">
                      <div className="min-w-0">
                        <span className="inline-block rounded-lg border border-amber-400/50 bg-amber-400/10 px-2.5 py-0.5 text-[13px] font-extrabold tracking-wide text-amber-700 dark:text-amber-300">
                          {r.kind}
                        </span>
                        <p className="mt-1 break-words text-[19px] font-extrabold leading-tight">{r.name}</p>
                      </div>
                      {r.host && (
                        <span className="inline-flex max-w-full items-center gap-1.5 truncate rounded-xl border border-amber-400/40 bg-amber-400/10 px-3 py-1.5 text-[14px] font-semibold text-amber-700 dark:text-amber-300">
                          <Link2 size={14} className="shrink-0" />
                          <span className="truncate">{r.host}</span>
                        </span>
                      )}
                      {r.link && (
                        <button
                          type="button"
                          onClick={() => copy(r.id, r.link)}
                          aria-label="copy"
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-600 active:scale-95 dark:border-white/15 dark:text-slate-300"
                        >
                          {copied === r.id ? (
                            <Check size={16} className="text-emerald-500" />
                          ) : (
                            <Copy size={16} />
                          )}
                        </button>
                      )}
                    </div>
                  </div>

                  <Row label={L("Phần thưởng", "Reward")}>
                    <div className="text-right">
                      <p className="text-[20px] font-black text-amber-500">
                        {r.group === "success" ? "+" : ""}
                        {fmt(r.reward)} xu
                      </p>
                      <p className="text-[14px] text-slate-500 dark:text-slate-400">≈ {fmt(r.reward)}đ</p>
                    </div>
                  </Row>

                  <Row label={L("Trạng thái", "Status")}>
                    <span className={`inline-block rounded-full border px-4 py-1.5 text-[15px] font-bold ${g.chip}`}>
                      {en ? g.en : g.vi}
                    </span>
                  </Row>

                  <Row label={L("Thời gian", "Time")}>
                    <div className="flex flex-wrap items-center justify-end gap-x-3 gap-y-1">
                      <span className="text-[16px] font-semibold">{formatDateTime(r.at, lang)}</span>
                      <span className={`text-[15px] font-bold ${note.cls}`}>{en ? note.en : note.vi}</span>
                    </div>
                  </Row>
                </div>
              </DCard>
            );
          })}

        {!loading && pages > 1 && (
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              disabled={cur <= 1}
              onClick={() => setPage(cur - 1)}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-2xl border border-slate-200 bg-white py-3.5 text-[16px] font-bold disabled:opacity-40 dark:border-white/10 dark:bg-[#0d1117]"
            >
              <ChevronLeft size={18} /> {L("Trước", "Prev")}
            </button>
            <span className="text-[15px] font-bold text-slate-500 dark:text-slate-400">
              {cur}/{pages}
            </span>
            <button
              type="button"
              disabled={cur >= pages}
              onClick={() => setPage(cur + 1)}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-2xl border border-slate-200 bg-white py-3.5 text-[16px] font-bold disabled:opacity-40 dark:border-white/10 dark:bg-[#0d1117]"
            >
              {L("Sau", "Next")} <ChevronRight size={18} />
            </button>
          </div>
        )}
      </main>

      <BottomNav />
    </div>
  );
}
