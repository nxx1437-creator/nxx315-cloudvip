import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, ShoppingCart } from "lucide-react";
import { supabase } from "../../lib/supabaseClient.js";
import { fmt, imgUrl, fmtDate, fetchBalance, isSoldOut, shopError } from "../../lib/shopApi.js";
import ShopShell, { CARD, MUTED, SUB } from "./ShopShell.jsx";

export default function ShopItem() {
  const { id } = useParams();
  const nav = useNavigate();
  const [item, setItem] = useState(null);
  const [balance, setBalance] = useState(0);
  const [last, setLast] = useState(null);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [qty, setQty] = useState(1);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    (async () => {
      const [a, b, c] = await Promise.all([
        supabase.rpc("get_shop_items"),
        fetchBalance(),
        supabase.from("shop_orders").select("created_at").eq("item_id", id).neq("status", "cancelled").order("created_at", { ascending: false }).limit(1),
      ]);
      setItem((a.data || []).find((x) => x.id === id) || null);
      setBalance(b);
      setLast(c.data?.[0]?.created_at || null);
      setLoading(false);
    })();
  }, [id]);

  if (loading) {
    return <ShopShell><p className={`py-10 text-center text-sm ${MUTED}`}>Đang tải...</p></ShopShell>;
  }
  if (!item) {
    return (
      <ShopShell>
        <div className={`${CARD} p-8 text-center`}>
          <p className="font-bold">Sản phẩm không tồn tại hoặc đã ngừng bán.</p>
          <button onClick={() => nav("/shop")} className="mt-4 rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-bold text-white">Về Cửa hàng</button>
        </div>
      </ShopShell>
    );
  }

  const out = isSoldOut(item);
  const img = imgUrl(item.image_url);
  const maxByBalance = item.price > 0 ? Math.floor(balance / item.price) : item.max_per_order;
  const maxQty = Math.max(1, Math.min(item.max_per_order, item.stock_left ?? Infinity, maxByBalance || 1));
  const total = item.price * qty;
  const enough = balance >= total;
  const isAuto = item.kind === "auto";

  const openConfirm = () => {
    setQty(1);
    setErr("");
    setOpen(true);
  };

  const confirm = async () => {
    if (busy) return;
    setBusy(true);
    setErr("");
    const { data, error } = await supabase.rpc("shop_buy_item", { p_item_id: item.id, p_qty: qty });
    setBusy(false);
    if (error) return setErr(shopError(error));
    nav("/shop/history", { state: { justBought: data?.order_id, status: data?.status } });
  };

  const row = "flex items-start justify-between gap-4 py-1.5 text-[14.5px]";

  return (
    <ShopShell>
      <div>
        <h1 className="text-[28px] font-black leading-tight tracking-tight">Chi tiết sản phẩm</h1>
        <p className={`mt-1 text-[14.5px] ${MUTED}`}>Xem thông tin và mua sản phẩm bằng xu.</p>
        <button
          onClick={() => nav("/shop")}
          className={`${CARD} mt-3 inline-flex items-center gap-2 px-4 py-2.5 text-sm font-bold`}
        >
          <ArrowLeft size={16} /> Về Cửa hàng
        </button>
      </div>

      <div className={`${CARD} overflow-hidden`}>
        <div className="aspect-[16/10] bg-slate-100 dark:bg-slate-800">
          {img && <img src={img} alt="" className="h-full w-full object-cover" />}
        </div>
        <div className="space-y-4 p-5">
          <h2 className="text-2xl font-black leading-tight">{item.name}</h2>
          <div className="flex flex-wrap gap-2 text-sm font-bold">
            <span className="rounded-full border border-emerald-300 bg-emerald-50 px-3 py-1 text-emerald-700 dark:border-emerald-500/40 dark:bg-emerald-500/10 dark:text-emerald-300">
              {isAuto ? "Auto" : "Đặt trước"}
            </span>
            <span className={`rounded-full border border-slate-200 px-3 py-1 dark:border-slate-700 ${MUTED}`}>Đã bán {fmt(item.sold_count)}</span>
            {item.bought_by_me > 0 && (
              <span className="rounded-full border border-emerald-300 bg-emerald-50 px-3 py-1 text-emerald-700 dark:border-emerald-500/40 dark:bg-emerald-500/10 dark:text-emerald-300">
                Bạn đã mua {item.bought_by_me} sản phẩm
              </span>
            )}
          </div>
          <p>
            <span className="text-4xl font-black text-emerald-600">{fmt(item.price)} xu</span>{" "}
            <span className={`text-sm ${MUTED}`}>(tương đương {fmt(item.price)}đ)</span>
          </p>
          {item.description && (
            <p className={`whitespace-pre-line text-[14.5px] leading-7 ${MUTED}`}>{item.description}</p>
          )}
          <div className={`${SUB} flex items-center justify-between px-4 py-3`}>
            <span className="font-bold">Số dư của bạn</span>
            <span className="font-extrabold text-emerald-600">{fmt(balance)} xu <span className={`text-xs font-normal ${MUTED}`}>(~{fmt(balance)}đ)</span></span>
          </div>
          <button
            disabled={out}
            onClick={openConfirm}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500 py-4 text-lg font-extrabold text-white transition active:scale-[.99] disabled:bg-slate-200 disabled:text-slate-400 dark:disabled:bg-slate-800"
          >
            <ShoppingCart size={20} />
            {out ? "Hết hàng" : isAuto ? "Mua Auto" : "Đặt trước"}
          </button>
        </div>
      </div>

      <div className={`${CARD} flex items-start justify-between gap-3 p-5`}>
        <div>
          <h3 className="text-lg font-extrabold">Lịch sử mua của bạn</h3>
          <p className={`mt-1 text-[14.5px] ${MUTED}`}>
            {item.bought_by_me > 0 ? (
              <>Bạn đã mua <b className="text-emerald-600">{item.bought_by_me}</b> sản phẩm — lần gần nhất vào <b className="text-emerald-600">{last ? fmtDate(last) : ""}</b>.</>
            ) : (
              "Bạn chưa mua sản phẩm này."
            )}
          </p>
        </div>
        <button onClick={() => nav("/shop/history")} className="shrink-0 text-sm font-bold text-emerald-600">Xem tất cả</button>
      </div>

      {open && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/60 p-4" onClick={() => !busy && setOpen(false)}>
          <div className={`${CARD} w-full max-w-md p-5 shadow-2xl`} onClick={(e) => e.stopPropagation()}>
            <h3 className="text-xl font-black">Xác nhận mua hàng</h3>
            <p className={`mt-2 text-[14px] leading-6 ${MUTED}`}>
              Bạn đang mua sản phẩm dưới đây bằng xu. Thao tác này không thể hoàn tác.
            </p>
            <div className={`${SUB} mt-4 space-y-0.5 px-4 py-3`}>
              <div className={row}><span className={MUTED}>Sản phẩm</span><b className="text-right">{item.name}</b></div>
              <div className={row}><span className={MUTED}>Giá</span><b className="text-emerald-600">{fmt(item.price)} xu</b></div>
              <div className={row}><span className={MUTED}>Còn lại trong kho</span><b className="text-emerald-600">{item.stock_left === null ? "Không giới hạn" : item.stock_left}</b></div>
              <div className={`${row} items-center`}>
                <span className={MUTED}>Số lượng</span>
                <div className="flex items-center gap-2">
                  <button onClick={() => setQty((q) => Math.max(1, q - 1))} className="h-9 w-9 rounded-lg border border-slate-300 text-lg font-bold dark:border-slate-600">−</button>
                  <span className="w-10 rounded-lg border border-slate-300 py-1.5 text-center font-bold dark:border-slate-600">{qty}</span>
                  <button onClick={() => setQty((q) => Math.min(maxQty, q + 1))} className="h-9 w-9 rounded-lg border border-slate-300 text-lg font-bold dark:border-slate-600">+</button>
                  <button onClick={() => setQty(maxQty)} className="rounded-lg border border-emerald-300 px-2 py-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">Tối đa</button>
                </div>
              </div>
              <div className={row}><span className={MUTED}>Số dư hiện tại</span><b className="text-emerald-600">{fmt(balance)} xu</b></div>
              <div className={row}><span className={MUTED}>Tổng thanh toán</span><b className="text-emerald-600">{fmt(total)} xu</b></div>
              <div className={row}>
                <span className={MUTED}>Số dư sau khi mua</span>
                <b className={enough ? "text-emerald-600" : "text-rose-500"}>{enough ? `${fmt(balance - total)} xu` : "Không đủ xu"}</b>
              </div>
            </div>
            {err && <p className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-sm font-semibold text-rose-600 dark:bg-rose-500/10">{err}</p>}
            <div className="mt-4 grid grid-cols-2 gap-3">
              <button disabled={busy} onClick={() => setOpen(false)} className="rounded-xl border border-slate-300 py-3 font-bold dark:border-slate-600">Hủy bỏ</button>
              <button disabled={busy || !enough} onClick={confirm} className="rounded-xl bg-emerald-500 py-3 font-extrabold text-white disabled:opacity-50">
                {busy ? "Đang xử lý..." : "Xác nhận mua"}
              </button>
            </div>
          </div>
        </div>
      )}
    </ShopShell>
  );
}
