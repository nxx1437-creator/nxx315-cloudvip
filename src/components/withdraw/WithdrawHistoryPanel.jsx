import React, { useMemo, useState } from "react";
import { Loader2, RotateCw, Inbox, ChevronRight } from "lucide-react";
import { BANKS, WALLETS, formatMoney, getImageUrl } from "../../lib/withdrawData.js";

// Màu trạng thái dùng mã màu cố định để không bị theme của web đổi màu
const ST = {
  pending: { label: "Chờ duyệt", color: "#d97706" },
  processing: { label: "Đang xử lý", color: "#0284c7" },
  completed: { label: "Đã chuyển", color: "#16a34a" },
  rejected: { label: "Từ chối", color: "#e11d48" },
  cancelled: { label: "Đã hủy", color: "#64748b" },
};

const FILTERS = [
  { id: "all", label: "Tất cả" },
  { id: "pending", label: "Chờ duyệt" },
  { id: "completed", label: "Đã chuyển" },
  { id: "rejected", label: "Từ chối" },
];

const pad = (n) => String(n).padStart(2, "0");
const timeOf = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
const dayKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

function dayLabel(d) {
  const now = new Date();
  const y = new Date();
  y.setDate(now.getDate() - 1);
  if (dayKey(d) === dayKey(now)) return "Hôm nay";
  if (dayKey(d) === dayKey(y)) return "Hôm qua";
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
}

function Avatar({ w }) {
  const [failed, setFailed] = useState(false);
  const wallet = WALLETS.find((x) => x.id === w.method);
  const bank = BANKS.find((b) => b.code === w.bank_code);

  if (wallet) {
    if (!failed) {
      return (
        <img
          src={getImageUrl(wallet.logo)}
          alt=""
          onError={() => setFailed(true)}
          className="h-10 w-10 shrink-0 rounded-full border border-slate-100 object-contain p-1.5"
        />
      );
    }
    return (
      <span
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[12px] font-black text-white"
        style={{ background: wallet.color }}
      >
        {wallet.name.slice(0, 2)}
      </span>
    );
  }
  return (
    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-100 text-[10.5px] font-black text-slate-600">
      {(bank?.code || w.bank_code || "BANK").slice(0, 4)}
    </span>
  );
}

const nameOf = (w) =>
  w.method === "bank"
    ? BANKS.find((b) => b.code === w.bank_code)?.name || w.bank_code || "Ngân hàng"
    : WALLETS.find((x) => x.id === w.method)?.name || w.method;

export default function WithdrawHistoryPanel({ hist, loading, onReload, onWithdraw, onSelect }) {
  const [filter, setFilter] = useState("all");

  const summary = useMemo(
    () => ({
      total: hist.length,
      pending: hist.filter((w) => w.status === "pending" || w.status === "processing").length,
      paid: hist.filter((w) => w.status === "completed").reduce((s, w) => s + (w.amount || 0), 0),
    }),
    [hist]
  );

  const groups = useMemo(() => {
    const list = filter === "all" ? hist : hist.filter((w) => w.status === filter);
    const map = new Map();
    list.forEach((w) => {
      const d = new Date(w.created_at);
      const k = dayKey(d);
      if (!map.has(k)) map.set(k, { label: dayLabel(d), items: [] });
      map.get(k).items.push(w);
    });
    return Array.from(map.values());
  }, [hist, filter]);

  return (
    <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-4">
      {/* Tổng quan gọn */}
      <div className="mx-4 mt-4 flex items-center gap-3 rounded-2xl bg-slate-50 px-4 py-3">
        <div className="min-w-0 flex-1">
          <p className="text-[12px] text-slate-500">Đã rút thành công</p>
          <p className="truncate text-[22px] font-black leading-tight text-slate-900">
            {formatMoney(summary.paid)}
          </p>
          <p className="mt-0.5 text-[12px] text-slate-500">
            {summary.total} yêu cầu
            {summary.pending > 0 && (
              <span style={{ color: "#d97706" }} className="font-semibold">
                {" "}
                · {summary.pending} đang chờ
              </span>
            )}
          </p>
        </div>
        <button
          type="button"
          onClick={onReload}
          aria-label="Tải lại"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-slate-600 shadow-sm active:scale-95"
        >
          <RotateCw size={16} className={loading ? "animate-spin" : ""} />
        </button>
      </div>

      {/* Bộ lọc */}
      <div className="mt-3 flex gap-1.5 overflow-x-auto px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFilter(f.id)}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-[13px] font-semibold ${
              filter === f.id ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-600"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Danh sách theo ngày */}
      {loading && hist.length === 0 ? (
        <div className="flex justify-center py-14">
          <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
        </div>
      ) : groups.length === 0 ? (
        <div className="px-6 py-12 text-center">
          <Inbox size={34} className="mx-auto text-slate-300" />
          <p className="mt-2 text-[14px] font-semibold text-slate-700">
            {hist.length === 0 ? "Chưa có yêu cầu rút nào" : "Không có yêu cầu phù hợp"}
          </p>
          {hist.length === 0 && (
            <button
              type="button"
              onClick={onWithdraw}
              className="mt-3 rounded-xl bg-slate-900 px-5 py-2 text-[13px] font-bold text-white"
            >
              Rút tiền ngay
            </button>
          )}
        </div>
      ) : (
        groups.map((g) => (
          <div key={g.label}>
            <p className="px-5 pb-1 pt-4 text-[12px] font-semibold text-slate-400">{g.label}</p>
            {g.items.map((w) => {
              const st = ST[w.status] || ST.pending;
              return (
                <div key={w.id} className="border-b border-slate-100 last:border-0">
                  <button
                    type="button"
                    onClick={() => onSelect?.(w)}
                    className="flex w-full items-center gap-3 px-5 py-3 text-left active:bg-slate-50"
                  >
                    <Avatar w={w} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[15px] font-semibold text-slate-900">{nameOf(w)}</p>
                      <p className="mt-0.5 text-[12px] text-slate-400">
                        {timeOf(new Date(w.created_at))} · Phí {formatMoney(w.fee)}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-[16px] font-bold text-slate-900">-{formatMoney(w.amount)}</p>
                      <p
                        className="mt-0.5 flex items-center justify-end gap-1 text-[12px] font-semibold"
                        style={{ color: st.color }}
                      >
                        <span
                          className="inline-block h-1.5 w-1.5 rounded-full"
                          style={{ background: st.color }}
                        />
                        {st.label}
                      </p>
                    </div>
                    <ChevronRight size={16} className="shrink-0 text-slate-300" />
                  </button>
                  {w.rejected_reason && (
                    <p className="mx-5 mb-3 rounded-lg bg-rose-50 px-3 py-2 text-[12px] text-rose-600">
                      Lý do: {w.rejected_reason}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        ))
      )}
    </div>
  );
}
