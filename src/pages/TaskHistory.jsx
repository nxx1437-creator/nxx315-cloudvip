import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Copy,
  Check,
  Link2,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import useSession from "../hooks/useSession.js";
import { supabase } from "../lib/supabaseClient.js";
import { DONE_STATUSES, formatDateTime, getDisplayName } from "../lib/taskHelpers.js";
import TopHeader from "../components/TopHeader.jsx";
import BottomNav from "../components/BottomNav.jsx";
import { TCard } from "../components/tasks/TaskUi.jsx";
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

function hostOf(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

function Stat({ label, children }) {
  return (
    <div className="min-w-0 px-3 py-2.5">
      <p className="truncate text-[10.5px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
        {label}
      </p>
      <div className="mt-0.5 text-[17px] font-extrabold leading-tight">{children}</div>
    </div>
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
    { k: "all", label: L("Tất cả", "All") },
    ...Object.keys(GROUPS).map((k) => ({ k, label: en ? GROUPS[k].en : GROUPS[k].vi })),
  ];

  return (
    <div className="relative min-h-screen bg-[#f3f6fa] pb-32 font-['Be_Vietnam_Pro',sans-serif] text-slate-900 dark:bg-[#080c12] dark:text-white">
      <TopHeader />

      <main className="mx-auto max-w-md space-y-2.5 px-3 py-2.5 md:max-w-3xl">
        <div className="flex items-end justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-[22px] font-extrabold leading-tight tracking-tight">
              {L("Lịch sử nhiệm vụ", "Task history")}
            </h1>
            <p className="mt-0.5 text-[12.5px] text-slate-500 dark:text-slate-400">
              {L("Tra cứu tất cả nhiệm vụ đã thực hiện", "Review every task you have started")}
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate("/tasks")}
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-[13px] font-semibold transition active:scale-95 dark:border-white/10 dark:bg-[#0d1117]"
          >
            <ArrowLeft size={15} />
            {L("Nhiệm vụ", "Tasks")}
          </button>
        </div>

        <TCard className="grid grid-cols-3 divide-x divide-slate-200 dark:divide-white/10">
          <Stat label={L("Tổng lượt", "Total runs")}>{fmt(rows.length)}</Stat>
          <Stat label={L("Xu nhận được", "Coins earned")}>
            <span className="text-amber-500">{fmt(totalEarned)}</span>
          </Stat>
          <Stat label={L("Trang", "Page")}>
            {cur} <span className="text-[12px] font-semibold text-slate-500 dark:text-slate-400">/ {pages}</span>
          </Stat>
        </TCard>

        <div className="-mx-3 flex gap-1.5 overflow-x-auto px-3 pb-0.5">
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
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[13px] font-semibold transition ${
                  active
                    ? "border-yellow-400 bg-yellow-400 text-slate-900"
                    : "border-slate-200 bg-white text-slate-600 dark:border-white/10 dark:bg-[#0d1117] dark:text-slate-300"
                }`}
              >
                {f.k !== "all" && <span className={`h-2 w-2 rounded-full ${GROUPS[f.k].dot}`} />}
                {f.label}
              </button>
            );
          })}
        </div>

        {loading && (
          <div className="space-y-2.5">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-[88px] animate-pulse rounded-2xl bg-slate-200 dark:bg-white/10" />
            ))}
          </div>
        )}

        {!loading && slice.length === 0 && (
          <TCard className="p-8 text-center">
            <Link2 size={28} className="mx-auto text-slate-300 dark:text-slate-600" />
            <p className="mt-2 text-[13.5px] font-semibold text-slate-600 dark:text-slate-300">
              {L("Chưa có nhiệm vụ nào", "No tasks yet")}
            </p>
          </TCard>
        )}

        {!loading && (
          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
            {slice.map((r, i) => {
              const g = GROUPS[r.group];
              const no = (cur - 1) * PAGE_SIZE + i + 1;
              return (
                <TCard key={r.id} className="p-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="rounded-md border border-amber-400/40 bg-amber-400/10 px-1.5 py-px text-[10px] font-extrabold tracking-wide text-amber-700 dark:text-amber-300">
                          {r.kind}
                        </span>
                        <span className="text-[11px] text-slate-400">#{no}</span>
                      </div>
                      <p className="mt-1 truncate text-[15px] font-bold leading-tight">{r.name}</p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-[15px] font-extrabold leading-tight text-amber-500">
                        {r.group === "success" ? "+" : ""}
                        {fmt(r.reward)} xu
                      </p>
                      <p className="text-[11px] text-slate-400">≈ {fmt(r.reward)}đ</p>
                    </div>
                  </div>

                  <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5 dark:border-white/5">
                    <div className="flex min-w-0 items-center gap-2">
                      <span
                        className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11.5px] font-bold ${g.chip}`}
                      >
                        {en ? g.en : g.vi}
                      </span>
                      <span className="truncate text-[12px] text-slate-500 dark:text-slate-400">
                        {formatDateTime(r.at, lang)}
                      </span>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      {r.host && (
                        <span className="max-w-[96px] truncate text-[11.5px] font-semibold text-amber-700 dark:text-amber-300">
                          {r.host}
                        </span>
                      )}
                      {r.link && (
                        <button
                          type="button"
                          onClick={() => copy(r.id, r.link)}
                          aria-label="copy"
                          className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 text-slate-500 active:scale-95 dark:border-white/10 dark:text-slate-300"
                        >
                          {copied === r.id ? (
                            <Check size={13} className="text-emerald-500" />
                          ) : (
                            <Copy size={13} />
                          )}
                        </button>
                      )}
                    </div>
                  </div>
                </TCard>
              );
            })}
          </div>
        )}

        {!loading && pages > 1 && (
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              disabled={cur <= 1}
              onClick={() => setPage(cur - 1)}
              className="flex h-10 flex-1 items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white text-[13.5px] font-semibold disabled:opacity-40 dark:border-white/10 dark:bg-[#0d1117]"
            >
              <ChevronLeft size={16} /> {L("Trước", "Prev")}
            </button>
            <span className="text-[13px] font-semibold text-slate-500 dark:text-slate-400">
              {cur}/{pages}
            </span>
            <button
              type="button"
              disabled={cur >= pages}
              onClick={() => setPage(cur + 1)}
              className="flex h-10 flex-1 items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white text-[13.5px] font-semibold disabled:opacity-40 dark:border-white/10 dark:bg-[#0d1117]"
            >
              {L("Sau", "Next")} <ChevronRight size={16} />
            </button>
          </div>
        )}
      </main>

      <BottomNav />
    </div>
  );
}
