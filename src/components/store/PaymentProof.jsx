import React, { useEffect, useRef, useState } from "react";
import {
  ShieldCheck,
  CheckCircle2,
  CreditCard,
  Gamepad2,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { supabase } from "../../lib/supabaseClient.js";
import { useI18n } from "../../i18n/index.js";
import { GAME_INFO } from "../../lib/robloxData.js";

const PAGE_SIZE = 8;
const TZ = "Asia/Ho_Chi_Minh";

// Thứ tự khai báo ở đây = thứ tự các tab (Game Pass đứng đầu)
const KINDS = {
  pass: {
    icon: Gamepad2,
    logo: true,
    cls: "border-slate-800 bg-slate-900 text-white",
    vi: "Game Pass",
    en: "Game Pass",
  },
  game: {
    icon: Gamepad2,
    cls: "border-violet-300/60 text-violet-600",
    vi: "Nạp game",
    en: "Game top-up",
  },
  card: {
    icon: CreditCard,
    cls: "border-amber-300/70 text-amber-600",
    vi: "Thẻ cào",
    en: "Cards",
  },
};

const money = (n) => `${Math.round(Number(n) || 0).toLocaleString("vi-VN")}đ`;

function fmtTime(iso) {
  try {
    return new Date(iso).toLocaleString("vi-VN", {
      timeZone: TZ,
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
  } catch {
    return "";
  }
}

function ago(iso, en) {
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  const m = Math.floor(s / 60);
  const h = Math.floor(m / 60);
  const d = Math.floor(h / 24);
  if (s < 60) return en ? "Just now" : "Vừa xong";
  if (m < 60) return en ? `${m} min ago` : `${m} phút trước`;
  if (h < 24) return en ? `${h} h ago` : `${h} giờ trước`;
  return en ? `${d} d ago` : `${d} ngày trước`;
}

function Avatar({ src, name }) {
  const [bad, setBad] = useState(false);
  const initial =
    (name || "?").replace(/\*/g, "").charAt(0).toUpperCase() || "?";
  if (src && !bad) {
    return (
      <img
        src={src}
        alt=""
        loading="lazy"
        decoding="async"
        onError={() => setBad(true)}
        className="h-10 w-10 shrink-0 rounded-full border border-slate-200 object-cover"
      />
    );
  }
  return (
    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-100 text-sm font-extrabold text-slate-500">
      {initial}
    </div>
  );
}

// Ô thống kê trong suốt: chỉ có viền mỏng, không nền, không đổ bóng
function Stat({ label, value, sub, tone }) {
  return (
    <div className="rounded-2xl border border-slate-200 p-3">
      <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
        {label}
      </p>
      <p
        className={`mt-1 font-mono text-[15px] font-extrabold leading-tight ${tone}`}
      >
        {value}
      </p>
      <p className="mt-0.5 text-[10px] text-slate-400">{sub}</p>
    </div>
  );
}

function RowSkeleton() {
  return (
    <li className="animate-pulse px-3 py-3">
      <div className="h-3 w-28 rounded bg-slate-100" />
      <div className="mt-3 flex items-center gap-3">
        <div className="h-10 w-10 shrink-0 rounded-full bg-slate-100" />
        <div className="flex-1 space-y-2">
          <div className="h-3 w-24 rounded bg-slate-100" />
          <div className="h-3 w-36 rounded bg-slate-100" />
        </div>
        <div className="h-8 w-16 rounded bg-slate-100" />
      </div>
    </li>
  );
}

// Huy hiệu loại đơn: Game Pass thì hiện logo Roblox
function KindBadge({ meta, en }) {
  const Icon = meta.icon;
  const [logoFailed, setLogoFailed] = useState(false);
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-[10px] font-bold ${meta.cls}`}
    >
      {meta.logo && !logoFailed ? (
        <img
          src={GAME_INFO.icon}
          alt=""
          loading="lazy"
          decoding="async"
          onError={() => setLogoFailed(true)}
          className="h-3 w-3 rounded-sm object-cover"
        />
      ) : (
        <Icon size={10} />
      )}
      {en ? meta.en : meta.vi}
    </span>
  );
}

export default function PaymentProof() {
  const { lang } = useI18n();
  const en = lang === "en";
  const [kind, setKind] = useState("all");
  const [page, setPage] = useState(0);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const topRef = useRef(null);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError(false);
    (async () => {
      try {
        const { data: res, error: err } = await supabase.rpc(
          "get_payment_proof",
          { p_kind: kind, p_limit: PAGE_SIZE, p_offset: page * PAGE_SIZE }
        );
        if (err) throw err;
        if (alive) setData(res);
      } catch (e) {
        console.error("Payment proof error:", e);
        if (alive) setError(true);
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [kind, page]);

  // Lỗi tải lần đầu thì ẩn khối này, không làm hỏng trang Store
  if (error && !data) return null;

  const stats = data?.stats || {};
  const counts = stats.counts || {};
  const rows = data?.rows || [];
  const total = data?.total || 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const tabs = [
    { id: "all", label: en ? "All" : "Tất cả", count: counts.all },
    ...Object.keys(KINDS).map((k) => ({
      id: k,
      label: en ? KINDS[k].en : KINDS[k].vi,
      count: counts[k],
    })),
  ];

  const changeKind = (id) => {
    setKind(id);
    setPage(0);
  };

  const goPage = (p) => {
    setPage(p);
    topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <section ref={topRef} className="scroll-mt-20">
      <div className="space-y-4">
        {/* Tiêu đề phẳng, trong suốt (không còn khung to) */}
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/40 px-3 py-1 text-[10.5px] font-extrabold uppercase tracking-wide text-emerald-600">
            <ShieldCheck size={13} />
            {en
              ? "Automatic & transparent 24/7"
              : "Thanh toán tự động & minh bạch 24/7"}
          </span>
          <h2 className="mt-3 text-xl font-extrabold leading-tight tracking-tight text-slate-900">
            {en ? "Payment proof" : "Bằng chứng thanh toán"}
          </h2>
          <p className="mt-1.5 text-[13px] leading-relaxed text-slate-500">
            {en
              ? "Redemptions completed for members, including Roblox Game Pass orders. Recipient names are partially hidden for privacy."
              : "Tổng hợp các đơn đổi thưởng đã hoàn tất cho thành viên, gồm cả đơn Roblox Game Pass. Tên người nhận được ẩn một phần để bảo mật."}
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <Stat
            label={en ? "Paid out" : "Đã thanh toán"}
            value={money(stats.total_amount)}
            sub={en ? "Total value" : "Tổng giá trị"}
            tone="text-emerald-600"
          />
          <Stat
            label={en ? "Completed" : "Đơn hoàn tất"}
            value={`${stats.total_count ?? 0}`}
            sub={en ? "Successful" : "Thành công"}
            tone="text-slate-900"
          />
          <Stat
            label={en ? "Today" : "Hôm nay"}
            value={`${stats.today_count ?? 0} ${en ? "orders" : "đơn"}`}
            sub={money(stats.today_amount)}
            tone="text-amber-600"
          />
        </div>

        <div className="flex gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {tabs.map((tab) => {
            const active = kind === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => changeKind(tab.id)}
                className={`flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 font-mono text-[11px] font-extrabold uppercase tracking-wider transition ${
                  active
                    ? "bg-slate-900 text-white"
                    : "border border-slate-200 text-slate-500"
                }`}
              >
                {tab.label}
                <span className={active ? "text-slate-300" : "text-slate-400"}>
                  {tab.count ?? 0}
                </span>
              </button>
            );
          })}
        </div>

        {/* Danh sách trong suốt: chỉ có viền mỏng + đường kẻ ngang */}
        <ul className="divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200">
          {loading && rows.length === 0 ? (
            Array.from({ length: 4 }).map((_, i) => <RowSkeleton key={i} />)
          ) : rows.length === 0 ? (
            <li className="px-4 py-8 text-center text-sm text-slate-400">
              {en ? "No transactions yet" : "Chưa có giao dịch nào"}
            </li>
          ) : (
            rows.map((r) => {
              const meta = KINDS[r.kind] || KINDS.game;
              return (
                <li
                  key={r.code}
                  className={`px-3 py-3 transition ${loading ? "opacity-60" : ""}`}
                >
                  {/* Mã đơn đứng đầu hàng */}
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[12px] font-extrabold tracking-wide text-amber-600">
                      #{r.code}
                    </span>
                    <span className="text-[10px] text-slate-400">
                      {ago(r.paid_at, en)} · {fmtTime(r.paid_at)}
                    </span>
                  </div>

                  <div className="mt-2.5 flex items-center gap-3">
                    <Avatar src={r.avatar} name={r.name} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate text-sm font-bold text-slate-900">
                          {r.name}
                        </span>
                        {r.uid != null && (
                          <span className="shrink-0 font-mono text-[10px] text-slate-400">
                            ID: #{r.uid}
                          </span>
                        )}
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5">
                        <KindBadge meta={meta} en={en} />
                        <span className="truncate text-[11px] text-slate-500">
                          {r.label}
                          {r.detail ? ` · ${r.detail}` : ""}
                        </span>
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="font-mono text-sm font-extrabold text-amber-600">
                        {money(r.amount)}
                      </p>
                      <span className="mt-1 inline-flex items-center gap-1 rounded-full border border-emerald-500/40 px-2 py-0.5 text-[10px] font-bold text-emerald-600">
                        <CheckCircle2 size={10} />
                        {en ? "Paid" : "Đã thanh toán"}
                      </span>
                    </div>
                  </div>
                </li>
              );
            })
          )}
        </ul>

        {total > PAGE_SIZE && (
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              disabled={page === 0 || loading}
              onClick={() => goPage(page - 1)}
              className="inline-flex items-center gap-1 rounded-full border border-slate-200 px-3.5 py-2 text-xs font-bold text-slate-600 transition disabled:opacity-40"
            >
              <ChevronLeft size={14} />
              {en ? "Prev" : "Trước"}
            </button>
            <span className="text-center text-[11px] text-slate-400">
              {en
                ? `Page ${page + 1}/${totalPages} (${total} transactions)`
                : `Trang ${page + 1}/${totalPages} (Tổng ${total} giao dịch)`}
            </span>
            <button
              type="button"
              disabled={page + 1 >= totalPages || loading}
              onClick={() => goPage(page + 1)}
              className="inline-flex items-center gap-1 rounded-full border border-slate-200 px-3.5 py-2 text-xs font-bold text-slate-600 transition disabled:opacity-40"
            >
              {en ? "Next" : "Sau"}
              <ChevronRight size={14} />
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
