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
} from "lucide-react";
import useSession from "../hooks/useSession.js";
import { supabase } from "../lib/supabaseClient.js";
import { DONE_STATUSES, formatDateTime, getDisplayName } from "../lib/taskHelpers.js";
import TopHeader from "../components/TopHeader.jsx";
import BottomNav from "../components/BottomNav.jsx";
import { TCard, NO_SCROLLBAR } from "../components/tasks/TaskUi.jsx";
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
    chip: "border-emerald-200 bg-emerald-50 text-emerald-700",
  },
  waiting: {
    vi: "Đang chờ",
    en: "Waiting",
    dot: "bg-amber-400",
    chip: "border-amber-200 bg-amber-50 text-amber-700",
  },
  review: {
    vi: "Đợi duyệt",
    en: "In review",
    dot: "bg-blue-400",
    chip: "border-blue-200 bg-blue-50 text-blue-700",
  },
  expired: {
    vi: "Hết hạn",
    en: "Expired",
    dot: "bg-orange-400",
    chip: "border-orange-200 bg-orange-50 text-orange-700",
  },
  rejected: {
    vi: "Bị hủy",
    en: "Cancelled",
    dot: "bg-red-500",
    chip: "border-red-200 bg-red-50 text-red-700",
  },
};

const NOTE = {
  success: { vi: "Hoàn thành", en: "Completed", cls: "text-emerald-600" },
  waiting: { vi: "Đang chờ", en: "Waiting", cls: "text-amber-600" },
  review: { vi: "Chờ duyệt", en: "In review", cls: "text-blue-600" },
  expired: { vi: "Đã hết hạn", en: "Expired", cls: "text-orange-600" },
  rejected: { vi: "Không hoàn thành", en: "Not completed", cls: "text-red-600" },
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
      <span className="shrink-0 text-[12px] font-extrabold uppercase tracking-wider text-slate-500">
        {label}
      </span>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

function StatCard({ icon: Icon, tone, label, children, sub }) {
  return (
    <TCard className="flex items-center gap-3.5 p-4">
      <span
        className={`flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-xl border ${tone}`}
      >
        <Icon size={21} />
      </span>
      <div className="min-w-0">
        <p className="text-[12px] font-extrabold uppercase tracking-wider text-slate-500">{label}</p>
        <div className="mt-0.5">{children}</div>
        {sub && <p className="text-[13px] text-slate-500">{sub}</p>}
      </div>
    </TCard>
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
    <div className="relative min-h-screen bg-[#f8fafc] pb-32 font-['Be_Vietnam_Pro',sans-serif] text-slate-900 dark:bg-[#0b1120] dark:text-white">
      <TopHeader />

      <main className="mx-auto max-w-md space-y-3 px-3.5 py-3 md:max-w-3xl">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-[12px] font-extrabold tracking-widest text-amber-700">
            <span className="font-black">$</span> TASK HISTORY
          </span>
          <h1 className="mt-2.5 text-[26px] font-black leading-[1.15] tracking-tight text-slate-900">
            {L("Lịch Sử Nhiệm Vụ", "Task History")}
          </h1>
          <p className="mt-1.5 text-[14px] leading-6 text-slate-500">
            {L(
              "Tra cứu chi tiết tất cả các nhiệm vụ đã thực hiện",
              "Review every task you have started"
            )}
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate("/tasks")}
          className="flex h-12 w-full items-center justify-center gap-2.5 rounded-2xl border border-slate-200 bg-white text-[16px] font-bold text-slate-900 shadow-sm transition active:scale-[0.98]"
        >
          <ArrowLeft size={18} />
          {L("Quay lại Nhiệm Vụ", "Back to Tasks")}
        </button>

        <StatCard
          icon={FileText}
          tone="border-amber-200 bg-amber-50 text-amber-600"
          label={L("Tổng nhiệm vụ", "Total tasks")}
          sub={L("lượt làm nhiệm vụ", "task runs")}
        >
          <p className="text-[26px] font-black leading-none text-slate-900">{fmt(rows.length)}</p>
        </StatCard>

        <StatCard
          icon={Coins}
          tone="border-emerald-200 bg-emerald-50 text-emerald-600"
          label={L("Tổng xu nhận được", "Total coins earned")}
          sub={`≈ ${fmt(totalEarned)}đ`}
        >
          <p className="text-[26px] font-black leading-none text-amber-600">
            {fmt(totalEarned)} <span className="text-[15px] text-slate-500">xu</span>
          </p>
        </StatCard>

        <StatCard
          icon={LayoutGrid}
          tone="border-sky-200 bg-sky-50 text-sky-600"
          label={L("Trang hiện tại", "Current page")}
          sub={L(`${PAGE_SIZE} bản ghi mỗi trang`, `${PAGE_SIZE} records per page`)}
        >
          <p className="text-[26px] font-black leading-none text-slate-900">
            {cur} <span className="text-[15px] text-slate-500">/ {pages}</span>
          </p>
        </StatCard>

        <div className={`-mx-3.5 flex gap-2 overflow-x-auto px-3.5 pb-1 ${NO_SCROLLBAR}`}>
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
                className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-2 text-[14px] font-bold transition ${
                  active
                    ? "border-emerald-500 bg-emerald-50 text-emerald-700"
                    : "border-slate-200 bg-white text-slate-600"
                }`}
              >
                {f.k !== "all" && <span className={`h-2.5 w-2.5 rounded-full ${GROUPS[f.k].dot}`} />}
                {f.label}
              </button>
            );
          })}
        </div>

        {loading && (
          <div className="space-y-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-44 animate-pulse rounded-2xl bg-slate-200" />
            ))}
          </div>
        )}

        {!loading && slice.length === 0 && (
          <TCard className="p-10 text-center">
            <Link2 size={32} className="mx-auto text-slate-300" />
            <p className="mt-2 text-[14px] font-bold text-slate-600">
              {L("Chưa có nhiệm vụ nào", "No tasks yet")}
            </p>
          </TCard>
        )}

        {!loading &&
          slice.map((r, i) => {
            const g = GROUPS[r.group];
            const note = NOTE[r.group];
            const no = (cur - 1) * PAGE_SIZE + i + 1;
            return (
              <TCard key={r.id} className="p-4">
                <div className="flex items-center justify-between border-b border-slate-200 pb-2.5 text-[14px] font-extrabold text-slate-500">
                  <span>#</span>
                  <span>#{no}</span>
                </div>

                <div className="mt-3.5 space-y-3.5">
                  <div className="flex items-start justify-between gap-3">
                    <span className="pt-1 text-[12px] font-extrabold uppercase tracking-wider text-slate-500">
                      {L("Nhiệm vụ", "Task")}
                    </span>
                    <div className="flex min-w-0 flex-1 flex-wrap items-start justify-end gap-2">
                      <div className="min-w-0">
                        <span className="inline-block rounded-lg border border-amber-200 bg-amber-50 px-2 py-px text-[11px] font-extrabold tracking-wide text-amber-700">
                          {r.kind}
                        </span>
                        <p className="mt-1 break-words text-[16px] font-extrabold leading-tight text-slate-900">
                          {r.name}
                        </p>
                      </div>
                      {r.host && (
                        <span className="inline-flex max-w-full items-center gap-1.5 truncate rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1 text-[12.5px] font-semibold text-slate-600">
                          <Link2 size={13} className="shrink-0" />
                          <span className="truncate">{r.host}</span>
                        </span>
                      )}
                      {r.link && (
                        <button
                          type="button"
                          onClick={() => copy(r.id, r.link)}
                          aria-label="copy"
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-500 active:scale-95"
                        >
                          {copied === r.id ? (
                            <Check size={15} className="text-emerald-500" />
                          ) : (
                            <Copy size={15} />
                          )}
                        </button>
                      )}
                    </div>
                  </div>

                  <Row label={L("Phần thưởng", "Reward")}>
                    <div className="text-right">
                      <p className="text-[17px] font-black text-amber-600">
                        {r.group === "success" ? "+" : ""}
                        {fmt(r.reward)} xu
                      </p>
                      <p className="text-[12.5px] text-slate-500">≈ {fmt(r.reward)}đ</p>
                    </div>
                  </Row>

                  <Row label={L("Trạng thái", "Status")}>
                    <span className={`inline-block rounded-full border px-3.5 py-1 text-[13px] font-bold ${g.chip}`}>
                      {en ? g.en : g.vi}
                    </span>
                  </Row>

                  <Row label={L("Thời gian", "Time")}>
                    <div className="flex flex-wrap items-center justify-end gap-x-3 gap-y-1">
                      <span className="text-[14px] font-semibold text-slate-800">
                        {formatDateTime(r.at, lang)}
                      </span>
                      <span className={`text-[13px] font-bold ${note.cls}`}>{en ? note.en : note.vi}</span>
                    </div>
                  </Row>
                </div>
              </TCard>
            );
          })}

        {!loading && pages > 1 && (
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              disabled={cur <= 1}
              onClick={() => setPage(cur - 1)}
              className="flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white text-[15px] font-bold text-slate-800 shadow-sm disabled:opacity-40"
            >
              <ChevronLeft size={17} /> {L("Trước", "Prev")}
            </button>
            <span className="text-[14px] font-bold text-slate-500">
              {cur}/{pages}
            </span>
            <button
              type="button"
              disabled={cur >= pages}
              onClick={() => setPage(cur + 1)}
              className="flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white text-[15px] font-bold text-slate-800 shadow-sm disabled:opacity-40"
            >
              {L("Sau", "Next")} <ChevronRight size={17} />
            </button>
          </div>
        )}
      </main>

      <BottomNav />
    </div>
  );
}
