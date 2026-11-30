import React, { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft, Copy } from "lucide-react";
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

export default function ShopHistory() {
  const nav = useNavigate();
  const { state } = useLocation();
  const [orders, setOrders] = useState([]);
  const [balance, setBalance] = useState(0);
  const [filter, setFilter] = useState("all");
  const [open, setOpen] = useState(state?.justBought || null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState("");

  useEffect(() => {
    (async () => {
      const [a, b] = await Promise.all([
        supabase.from("shop_orders").select("*").order("created_at", { ascending: false }),
        fetchBalance(),
      ]);
      setOrders(a.data || []);
      setBalance(b);
      setLoading(false);
    })();
  }, []);

  const valid = orders.filter((o) => o.status !== "cancelled");
  const spent = valid.reduce((s, o) => s + o.total, 0);
  const list = useMemo(() => (filter === "all" ? orders : orders.filter((o) => o.status === filter)), [orders, filter]);

  const copy = async (text, key) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      setTimeout(() => setCopied(""), 1500);
    } catch {
      /* bỏ qua */
    }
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

      {state?.justBought && (
        <div className="rounded-2xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800 dark:border-emerald-500/40 dark:bg-emerald-500/10 dark:text-emerald-200">
          {state.status === "success"
            ? "Mua hàng thành công! Mã của bạn nằm ở đơn mới nhất bên dưới."
            : "Đặt hàng thành công! Đơn đang chờ quản trị viên duyệt."}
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
          const isOpen = open === o.id;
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

              {isOpen && (
                <div className="space-y-3">
                  {o.delivery ? (
                    <div className={`${SUB} p-3`}>
                      <p className={`mb-2 text-xs font-extrabold tracking-widest ${MUTED}`}>THÔNG TIN / MÃ NHẬN ĐƯỢC</p>
                      {o.delivery.split("\n").map((line, i) => (
                        <div key={i} className="flex items-center justify-between gap-2 py-1">
                          <code className="min-w-0 break-all text-[13.5px] font-bold">{line}</code>
                          <button onClick={() => copy(line, `${o.id}-${i}`)} className="flex shrink-0 items-center gap-1 rounded-lg border border-slate-300 px-2 py-1 text-xs font-bold dark:border-slate-600">
                            <Copy size={12} /> {copied === `${o.id}-${i}` ? "Đã copy" : "Copy"}
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className={`text-sm ${MUTED}`}>
                      {o.status === "cancelled" ? "Đơn đã huỷ, xu đã được hoàn lại." : "Đơn đang được xử lý, thông tin sẽ hiển thị tại đây khi hoàn tất."}
                    </p>
                  )}
                  {o.admin_note && (
                    <div className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-200">
                      <b>Ghi chú từ quản trị viên:</b> {o.admin_note}
                    </div>
                  )}
                </div>
              )}

              <button onClick={() => setOpen(isOpen ? null : o.id)} className="w-full rounded-xl border border-slate-300 py-3 text-sm font-bold dark:border-slate-600">
                {isOpen ? "Thu gọn ‹" : "Xem chi tiết ›"}
              </button>
            </div>
          );
        })
      )}
    </ShopShell>
  );
}
