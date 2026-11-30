import React, { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft, Copy, ShoppingBag, X } from "lucide-react";
import { supabase } from "../../lib/supabaseClient.js";
import { fmt, imgUrl, fmtDate, STATUS, fetchBalance } from "../../lib/shopApi.js";
import ShopShell, { CARD, MUTED, SUB, CHIP } from "./ShopShell.jsx";

const FILTERS = [
  { k: "all", l: "Tất cả" },
  { k: "success", l: "Thành công" },
  { k: "processing", l: "Đang xử lý" },
  { k: "pending", l: "Chờ duyệt" },
  { k: "cancelled", l: "Đã huỷ" },
];

const PREVIEW_LEN = 70;

export default function ShopHistory() {
  const nav = useNavigate();
  const { state } = useLocation();
  const [orders, setOrders] = useState([]);
  const [balance, setBalance] = useState(0);
  const [filter, setFilter] = useState("all");
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    (async () => {
      const [a, b] = await Promise.all([
        supabase.from("shop_orders").select("*").order("created_at", { ascending: false }),
        fetchBalance(),
      ]);
      const rows = a.data || [];
      setOrders(rows);
      setBalance(b);
      setLoading(false);
      // Vừa mua xong → mở luôn chi tiết đơn đó để khách copy mã
      if (state?.justBought) {
        const o = rows.find((x) => x.id === state.justBought);
        if (o) setDetail(o);
      }
    })();
  }, [state?.justBought]);

  const valid = orders.filter((o) => o.status !== "cancelled");
  const spent = valid.reduce((s, o) => s + o.total, 0);
  const list = useMemo(() => (filter === "all" ? orders : orders.filter((o) => o.status === filter)), [orders, filter]);

  const copyAll = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy"); } catch { /* bỏ qua */ }
      document.body.removeChild(ta);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const closeDetail = () => {
    setDetail(null);
    setCopied(false);
  };

  const stat = (label, value, unit, sub) => (
    <div className={`${CARD} p-5`}>
      <p className="text-xs font-extrabold tracking-widest text-emerald-700 dark:text-emerald-300">{label}</p>
      <p className="mt-2 text-3xl font-black text-emerald-600">
        {value} <span className="text-lg">{unit}</span>
      </p>
      <p className={`text-sm ${MUTED}`}>{sub}</p>
    </div>
  );

  const lines = detail?.delivery ? detail.delivery.split("\n").filter(Boolean) : [];
  const first = lines[0] || "";
  const preview = first.length > PREVIEW_LEN ? first.slice(0, PREVIEW_LEN) + "..." : first;
  const isLong = first.length > PREVIEW_LEN || lines.length > 1;
  const row = "flex items-start justify-between gap-4 py-1.5 text-[14.5px]";

  return (
    <ShopShell>
      <div>
        <span className="inline-flex rounded-full border border-emerald-300 bg-emerald-50 px-3 py-1 text-xs font-extrabold tracking-widest text-emerald-700 dark:border-emerald-500/40 dark:bg-emerald-500/10 dark:text-emerald-300">
          SHOP ORDERS
        </span>
        <h1 className="mt-3 text-[30px] font-black leading-[1.15] tracking-tight">Lịch sử mua hàng</h1>
        <p className={`mt-2 text-[15px] leading-6 ${MUTED}`}>Theo dõi toàn bộ đơn hàng, thông tin tài khoản và mã vật phẩm bạn đã đổi.</p>
        <button onClick={() => nav("/shop")} className={`${CARD} mt-4 flex w-full items-center justify-center gap-2 py-3 text-sm font-bold`}>
          <ArrowLeft size={16} /> Về Cửa hàng
        </button>
      </div>

      {state?.justBought && state.status !== "success" && (
        <div className="rounded-2xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800 dark:border-emerald-500/40 dark:bg-emerald-500/10 dark:text-emerald-200">
          Đặt hàng thành công! Đơn đang chờ quản trị viên duyệt.
        </div>
      )}

      {stat("TỔNG ĐƠN ĐÃ MUA", valid.length, "đơn", "Tất cả thời gian")}
      {stat("TỔNG XU ĐÃ CHI", fmt(spent), "xu", `≈ ${fmt(spent)}đ`)}
      {stat("SỐ DƯ HIỆN TẠI", fmt(balance), "xu", `≈ ${fmt(balance)}đ`)}

      <div className={`${CARD} flex flex-wrap gap-2 p-4`}>
        {FILTERS.map((f) => (
          <button key={f.k} onClick={() => setFilter(f.k)} className={CHIP(filter === f.k)}>{f.l}</button>
        ))}
      </div>

      {loading ? (
        <p className={`py-10 text-center text-sm ${MUTED}`}>Đang tải...</p>
      ) : list.length === 0 ? (
        <div className={`${CARD} p-8 text-center text-sm ${MUTED}`}>Chưa có đơn hàng nào.</div>
      ) : (
        list.map((o) => {
          const img = imgUrl(o.item_image);
          const st = STATUS[o.status];
          return (
            <div key={o.id} className={`${CARD} space-y-4 p-5`}>
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-100 dark:border-slate-700 dark:bg-slate-800">
                  {img && <img src={img} alt="" className="h-full w-full object-cover" />}
                </div>
                <p className="min-w-0 flex-1 text-[16px] font-extrabold leading-tight">{o.item_name}</p>
              </div>
              <div className="space-y-3 text-[14px]">
                <div className="flex items-center justify-between"><span className={`font-bold tracking-wide ${MUTED}`}>SỐ LƯỢNG</span><b>× {o.quantity}</b></div>
                <div className="flex items-center justify-between">
                  <span className={`font-bold tracking-wide ${MUTED}`}>THÀNH TIỀN</span>
                  <span><b className="text-emerald-600">{fmt(o.total)} xu</b> <span className={MUTED}>≈ {fmt(o.total)}đ</span></span>
                </div>
                <div className="flex items-center justify-between">
                  <span className={`font-bold tracking-wide ${MUTED}`}>TRẠNG THÁI</span>
                  <span className={`rounded-full border px-3 py-1 text-xs font-bold ${st.cls}`}>{st.label}</span>
                </div>
                <div className="flex items-center justify-between"><span className={`font-bold tracking-wide ${MUTED}`}>THỜI GIAN</span><span className={MUTED}>{fmtDate(o.created_at)}</span></div>
              </div>
              <button onClick={() => setDetail(o)} className="w-full rounded-xl border border-slate-300 py-3 text-sm font-bold dark:border-slate-600">
                Xem chi tiết ›
              </button>
            </div>
          );
        })
      )}

      {detail && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/60 p-4" onClick={closeDetail}>
          <div className={`${CARD} max-h-[90vh] w-full max-w-md overflow-y-auto p-5 shadow-2xl`} onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <ShoppingBag size={20} className="text-emerald-600" />
                <h3 className="text-lg font-black">Chi tiết đơn mua hàng</h3>
              </div>
              <button onClick={closeDetail} aria-label="Đóng" className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-300 dark:border-slate-600">
                <X size={16} />
              </button>
            </div>

            <div className={`${SUB} mt-4 px-4 py-3`}>
              <div className={row}><span className={MUTED}>Sản phẩm</span><b className="text-right">{detail.item_name}</b></div>
              <div className={row}><span className={MUTED}>Số lượng</span><b>{detail.quantity} sản phẩm</b></div>
              <div className={row}><span className={MUTED}>Thành tiền</span><b className="text-emerald-600">{fmt(detail.total)} xu (≈ {fmt(detail.total)}đ)</b></div>
              <div className={row}><span className={MUTED}>Thời gian</span><b>{fmtDate(detail.created_at)}</b></div>
              <div className={row}><span className={MUTED}>Trạng thái</span><b>{STATUS[detail.status].label}</b></div>
            </div>

            {detail.delivery ? (
              <>
                <div className="mt-4 rounded-2xl border border-dashed border-emerald-400 p-4">
                  <p className={`text-xs font-extrabold tracking-widest ${MUTED}`}>THÔNG TIN TÀI KHOẢN / MÃ NHẬN ĐƯỢC</p>
                  <p className="mt-2 break-all font-mono text-[14px] font-bold leading-6 text-emerald-700 dark:text-emerald-300">{preview}</p>
                  {lines.length > 1 && <p className={`mt-1 text-xs ${MUTED}`}>+ {lines.length - 1} mã khác</p>}
                  {isLong && (
                    <p className={`mt-3 text-[13.5px] leading-5 ${MUTED}`}>
                      (Dữ liệu dài, bấm "Sao chép thông tin" để lấy đầy đủ)
                    </p>
                  )}
                </div>
                <button
                  onClick={() => copyAll(detail.delivery)}
                  className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl border border-emerald-400 bg-emerald-50 py-3.5 font-bold text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300"
                >
                  <Copy size={17} /> {copied ? "Đã sao chép!" : "Sao chép thông tin"}
                </button>
              </>
            ) : (
              <p className={`mt-4 rounded-2xl border border-dashed border-slate-300 p-4 text-sm dark:border-slate-600 ${MUTED}`}>
                {detail.status === "cancelled"
                  ? "Đơn đã huỷ, xu đã được hoàn lại."
                  : "Đơn đang được xử lý, thông tin sẽ hiển thị tại đây khi hoàn tất."}
              </p>
            )}

            {detail.admin_note && (
              <div className="mt-3 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-200">
                <b>Ghi chú từ quản trị viên:</b> {detail.admin_note}
              </div>
            )}

            <button onClick={closeDetail} className="mt-3 w-full rounded-2xl border border-slate-300 py-3.5 font-bold dark:border-slate-600">
              Đóng cửa sổ
            </button>
          </div>
        </div>
      )}
    </ShopShell>
  );
}
