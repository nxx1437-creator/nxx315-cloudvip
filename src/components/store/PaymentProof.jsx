import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ShieldCheck,
  CheckCircle2,
  Check,
  Clock,
  CreditCard,
  Gamepad2,
  Banknote,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { supabase } from "../../lib/supabaseClient.js";
import { useI18n } from "../../i18n/index.js";
import { GAME_INFO } from "../../lib/robloxData.js";
import { fmtCode } from "./proofFormat.js";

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
  withdraw: {
    icon: Banknote,
    cls: "border-sky-300/70 text-sky-600",
    vi: "Rút tiền",
    en: "Withdrawals",
  },
};

// Các cột của bảng (vuốt ngang để xem thêm)
const COLS = [
  { vi: "Mã GD", en: "Order ID" },
  { vi: "Người nhận", en: "Recipient" },
  { vi: "Phương thức", en: "Method" },
  { vi: "Số tiền (VNĐ)", en: "Amount (VND)" },
  { vi: "Trạng thái", en: "Status" },
  { vi: "Được thanh toán lúc", en: "Paid on" },
  { vi: "Thời gian", en: "Time" },
];

const money = (n) => `${Math.round(Number(n) || 0).toLocaleString("vi-VN")}đ`;

// Số cuối của mã (OD000524 -> 524) để xếp mã lớn lên trên
const codeNum = (c) => {
  const m = String(c ?? "").match(/(\d+)\s*$/);
  return m ? Number(m[1]) : -1;
};

// Trong mỗi trang: các đơn (không phải rút tiền) xếp mã lớn lên trên; đơn rút tiền giữ nguyên vị trí theo thời gian.
function orderRows(list) {
  const slots = [];
  const items = [];
  list.forEach((r, i) => {
    if (r.kind !== "withdraw") {
      slots.push(i);
      items.push(r);
    }
  });
  items.sort((a, b) => codeNum(b.code) - codeNum(a.code));
  const out = [...list];
  slots.forEach((pos, j) => {
    out[pos] = items[j];
  });
  return out;
}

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

const dayKey = (d) =>
  new Date(d).toLocaleDateString("en-CA", { timeZone: TZ });

// "Hôm nay" / "Hôm qua" / ngày tháng
function dayLabel(iso, en) {
  const k = dayKey(iso);
  if (k === dayKey(Date.now())) return en ? "Today" : "Hôm nay";
  if (k === dayKey(Date.now() - 86400000)) return en ? "Yesterday" : "Hôm qua";
  return new Date(iso).toLocaleDateString("vi-VN", {
    timeZone: TZ,
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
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
        className="h-9 w-9 shrink-0 rounded-full border border-slate-200 object-cover"
      />
    );
  }
  return (
    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-sm font-extrabold text-slate-500">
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
        className={`mt-1 text-[15px] font-extrabold leading-tight tabular-nums ${tone}`}
      >
        {value}
      </p>
      <p className="mt-0.5 text-[10px] text-slate-400">{sub}</p>
    </div>
  );
}

// Huy hiệu loại đơn: Game Pass thì hiện logo Roblox
function KindBadge({ meta, en }) {
  const Icon = meta.icon;
  const [logoFailed, setLogoFailed] = useState(false);
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-bold ${meta.cls}`}
    >
      {meta.logo && !logoFailed ? (
        <img
          src={GAME_INFO.icon}
          alt=""
          loading="lazy"
          decoding="async"
          onError={() => setLogoFailed(true)}
          className="h-3.5 w-3.5 rounded-sm object-cover"
        />
      ) : (
        <Icon size={11} />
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

  // Vuốt ngang: theo dõi đầu/cuối bảng để hiện bóng mờ gợi ý + kéo bằng chuột trên máy tính
  const scroller = useRef(null);
  const drag = useRef(null);
  const [edge, setEdge] = useState({ left: false, right: true });

  const updateEdge = useCallback(() => {
    const el = scroller.current;
    if (!el) return;
    const left = el.scrollLeft > 6;
    const right = el.scrollLeft + el.clientWidth < el.scrollWidth - 6;
    setEdge((p) => (p.left === left && p.right === right ? p : { left, right }));
  }, []);

  const onPointerDown = (e) => {
    if (e.pointerType !== "mouse" || !scroller.current) return;
    drag.current = { x: e.clientX, left: scroller.current.scrollLeft };
  };
  const onPointerMove = (e) => {
    if (!drag.current || !scroller.current) return;
    scroller.current.scrollLeft = drag.current.left - (e.clientX - drag.current.x);
  };
  const endDrag = () => {
    drag.current = null;
  };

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

  useEffect(() => {
    updateEdge();
    window.addEventListener("resize", updateEdge);
    return () => window.removeEventListener("resize", updateEdge);
  }, [data, updateEdge]);

  // Lỗi tải lần đầu thì ẩn khối này, không làm hỏng trang Store
  if (error && !data) return null;

  const stats = data?.stats || {};
  const counts = stats.counts || {};
  // Mã lớn xếp trên (trong mỗi trang) để không bị nhảy 517 / 518 lộn xộn
  const rows = orderRows(data?.rows || []);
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
              ? "Redemptions and withdrawals completed for members, including Roblox Game Pass orders. Recipient names are partially hidden for privacy."
              : "Tổng hợp các đơn đổi thưởng và đơn rút tiền đã hoàn tất cho thành viên, gồm cả đơn Roblox Game Pass. Tên người nhận được ẩn một phần để bảo mật."}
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
                className={`flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-[12px] font-extrabold uppercase tracking-wide transition ${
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

        {/* Bảng: vuốt / kéo ngang để xem thêm cột (giống mẫu duckmoney) */}
        <div>
          <div className="relative">
            <div
              ref={scroller}
              onScroll={updateEdge}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={endDrag}
              onPointerLeave={endDrag}
              onPointerCancel={endDrag}
              className="overflow-x-auto overscroll-x-contain rounded-2xl border border-slate-200 [-webkit-overflow-scrolling:touch] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:cursor-grab md:active:cursor-grabbing"
              style={{ touchAction: "pan-x pan-y" }}
            >
              <table className="w-full min-w-[980px] select-none border-collapse text-left">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50">
                    {COLS.map((c) => (
                      <th
                        key={c.vi}
                        className="whitespace-nowrap px-4 py-3.5 text-[11px] font-extrabold uppercase tracking-wide text-slate-400"
                      >
                        {en ? c.en : c.vi}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody
                  className={loading ? "opacity-60 transition" : "transition"}
                >
                  {loading && rows.length === 0 ? (
                    Array.from({ length: 4 }).map((_, i) => (
                      <tr
                        key={i}
                        className="animate-pulse border-b border-slate-100"
                      >
                        <td colSpan={COLS.length} className="px-4 py-4">
                          <div className="h-4 w-2/3 rounded bg-slate-100" />
                        </td>
                      </tr>
                    ))
                  ) : rows.length === 0 ? (
                    <tr>
                      <td
                        colSpan={COLS.length}
                        className="px-4 py-8 text-center text-sm text-slate-400"
                      >
                        {en ? "No transactions yet" : "Chưa có giao dịch nào"}
                      </td>
                    </tr>
                  ) : (
                    rows.map((r) => {
                      const meta = KINDS[r.kind] || KINDS.game;
                      return (
                        <tr
                          key={r.code}
                          className="border-b border-slate-100 last:border-0"
                        >
                          {/* Mã GD */}
                          <td className="whitespace-nowrap px-4 py-3.5">
                            <span className="font-mono text-[13px] font-extrabold tabular-nums tracking-tight text-amber-600">
                              {fmtCode(r.code, r.kind)}
                            </span>
                          </td>

                          {/* Người nhận */}
                          <td className="px-4 py-3.5">
                            <div className="flex items-center gap-2.5 whitespace-nowrap">
                              <Avatar src={r.avatar} name={r.name} />
                              <div>
                                <p className="text-[14px] font-bold leading-tight text-slate-900">
                                  {r.name}
                                </p>
                                {r.uid != null && (
                                  <p className="mt-0.5 text-[11px] leading-tight text-slate-400">
                                    ID: #{r.uid}
                                  </p>
                                )}
                              </div>
                            </div>
                          </td>

                          {/* Phương thức */}
                          <td className="px-4 py-3.5">
                            <div className="flex items-center gap-2 whitespace-nowrap">
                              <KindBadge meta={meta} en={en} />
                              <span className="text-[13px] font-semibold text-slate-700">
                                {r.label}
                                {r.detail ? ` · ${r.detail}` : ""}
                              </span>
                            </div>
                          </td>

                          {/* Số tiền */}
                          <td className="whitespace-nowrap px-4 py-3.5">
                            <span className="text-[14px] font-extrabold tabular-nums text-amber-600">
                              {money(r.amount)}
                            </span>
                          </td>

                          {/* Trạng thái */}
                          <td className="whitespace-nowrap px-4 py-3.5">
                            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/40 px-2.5 py-1 text-[11px] font-bold text-emerald-600">
                              <CheckCircle2 size={12} />
                              {en ? "Paid" : "Đã thanh toán"}
                            </span>
                          </td>

                          {/* Được thanh toán lúc */}
                          <td className="whitespace-nowrap px-4 py-3.5">
                            <span className="inline-flex items-center gap-1 text-[13px] font-bold text-sky-600">
                              <Check size={13} />
                              {dayLabel(r.paid_at, en)}
                            </span>
                          </td>

                          {/* Thời gian */}
                          <td className="whitespace-nowrap px-4 py-3.5">
                            <p className="flex items-center gap-1 text-[13px] font-semibold text-slate-700">
                              <Clock size={12} className="text-slate-400" />
                              {ago(r.paid_at, en)}
                            </p>
                            <p className="mt-0.5 text-[11px] tabular-nums text-slate-400">
                              {fmtTime(r.paid_at)}
                            </p>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Bóng mờ ở mép cho biết còn cột để vuốt */}
            <div
              className={`pointer-events-none absolute inset-y-px right-px w-12 rounded-r-2xl bg-gradient-to-l from-white to-transparent transition-opacity ${
                edge.right ? "opacity-100" : "opacity-0"
              }`}
            />
            <div
              className={`pointer-events-none absolute inset-y-px left-px w-8 rounded-l-2xl bg-gradient-to-r from-white to-transparent transition-opacity ${
                edge.left ? "opacity-100" : "opacity-0"
              }`}
            />
          </div>
          <p className="mt-2 text-center text-[11px] text-slate-400">
            {en ? "← Swipe sideways to see more →" : "← Vuốt ngang để xem thêm →"}
          </p>
        </div>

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
