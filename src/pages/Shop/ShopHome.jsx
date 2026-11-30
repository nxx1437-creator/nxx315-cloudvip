import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search } from "lucide-react";
import { supabase } from "../../lib/supabaseClient.js";
import { fmt, imgUrl, ago, fmtDate, STATUS, fetchBalance, isSoldOut } from "../../lib/shopApi.js";
import ShopShell, { CARD, MUTED, SUB, CHIP } from "./ShopShell.jsx";

const FILTERS = [
  { k: "all", l: "Tất cả" },
  { k: "instock", l: "Có hàng sẵn" },
  { k: "auto", l: "Tự động / Auto" },
  { k: "preorder", l: "Đặt trước" },
  { k: "afford", l: "Đủ xu mua" },
  { k: "soldout", l: "Hết hàng" },
];
const SORTS = [
  { k: "default", l: "Mặc định (ưu tiên còn hàng)" },
  { k: "price_asc", l: "Giá thấp → cao" },
  { k: "price_desc", l: "Giá cao → thấp" },
  { k: "sold", l: "Bán chạy nhất" },
];

export default function ShopHome() {
  const nav = useNavigate();
  const [items, setItems] = useState([]);
  const [balance, setBalance] = useState(0);
  const [mine, setMine] = useState([]);
  const [myCount, setMyCount] = useState(0);
  const [recent, setRecent] = useState([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("all");
  const [sort, setSort] = useState("default");
  const [tick, setTick] = useState(0);

  useEffect(() => {
    (async () => {
      const [a, b, c, d] = await Promise.all([
        supabase.rpc("get_shop_items"),
        fetchBalance(),
        supabase.from("shop_orders").select("*", { count: "exact" }).order("created_at", { ascending: false }).limit(3),
        supabase.rpc("get_shop_recent_orders", { p_limit: 8 }),
      ]);
      setItems(a.data || []);
      setBalance(b);
      setMine(c.data || []);
      setMyCount(c.count || 0);
      setRecent(d.data || []);
      setLoading(false);
    })();
  }, []);

  useEffect(() => {
    if (recent.length < 2) return;
    const t = setInterval(() => setTick((x) => x + 1), 3500);
    return () => clearInterval(t);
  }, [recent.length]);

  const list = useMemo(() => {
    let r = items.filter((i) => i.name.toLowerCase().includes(q.trim().toLowerCase()));
    if (filter === "instock") r = r.filter((i) => !isSoldOut(i));
    if (filter === "auto") r = r.filter((i) => i.kind === "auto");
    if (filter === "preorder") r = r.filter((i) => i.kind === "preorder");
    if (filter === "afford") r = r.filter((i) => !isSoldOut(i) && balance >= i.price);
    if (filter === "soldout") r = r.filter(isSoldOut);
    const so = (i) => (isSoldOut(i) ? 1 : 0);
    if (sort === "price_asc") r = [...r].sort((a, b) => a.price - b.price);
    else if (sort === "price_desc") r = [...r].sort((a, b) => b.price - a.price);
    else if (sort === "sold") r = [...r].sort((a, b) => b.sold_count - a.sold_count);
    else r = [...r].sort((a, b) => so(a) - so(b));
    return r;
  }, [items, q, filter, sort, balance]);

  const last = recent.length ? recent[tick % recent.length] : null;

  return (
    <ShopShell>
      <div>
        <span className="inline-flex rounded-full border border-emerald-300 bg-emerald-50 px-3 py-1 text-xs font-extrabold tracking-widest text-emerald-700 dark:border-emerald-500/40 dark:bg-emerald-500/10 dark:text-emerald-300">
          MARKETPLACE
        </span>
        <h1 className="mt-3 text-[30px] font-black leading-[1.15] tracking-tight text-slate-900 dark:text-white">
          Cửa hàng vật phẩm
        </h1>
        <p className={`mt-2 text-[15px] leading-6 ${MUTED}`}>
          Đổi xu tích luỹ lấy thẻ game, tài khoản và vật phẩm giá trị cao.
        </p>
        <button
          onClick={() => nav("/shop/history")}
          className={`${CARD} mt-4 w-full py-3 text-sm font-bold active:scale-[.99]`}
        >
          Lịch sử mua hàng
        </button>
      </div>

      <div className={`${CARD} p-5`}>
        <p className="text-xs font-extrabold tracking-widest text-emerald-700 dark:text-emerald-300">SỐ DƯ HIỆN TẠI CỦA BẠN</p>
        <div className="mt-2 flex flex-wrap items-end gap-2">
          <span className="text-4xl font-black text-emerald-600">{fmt(balance)}</span>
          <span className="pb-1 text-lg font-bold text-emerald-600">xu</span>
          <span className={`mb-1 rounded-xl border border-slate-200 px-3 py-1 text-xs dark:border-slate-700 ${MUTED}`}>
            ≈ {fmt(balance)}đ
          </span>
        </div>
        <div className="mt-4 space-y-2">
          {[
            [items.length, "Sản phẩm có sẵn"],
            [myCount, "Đơn bạn đã mua"],
            ["1 xu = 1đ", "Tỉ giá quy đổi"],
          ].map(([v, l]) => (
            <div key={l} className={`${SUB} px-4 py-3`}>
              <p className="text-lg font-extrabold">{v}</p>
              <p className={`text-xs ${MUTED}`}>{l}</p>
            </div>
          ))}
        </div>
      </div>

      {last && (
        <div className={`${CARD} flex items-center gap-3 overflow-hidden px-4 py-3`}>
          <span className="shrink-0 rounded-full border border-emerald-300 bg-emerald-50 px-3 py-1 text-xs font-extrabold text-emerald-700 dark:border-emerald-500/40 dark:bg-emerald-500/10 dark:text-emerald-300">
            ● VỪA MUA
          </span>
          <p className={`truncate text-sm ${MUTED}`}>
            <b className="text-slate-900 dark:text-white">{last.masked_name}</b> vừa mua{" "}
            <b className="text-slate-900 dark:text-white">{last.item_name}</b>
          </p>
        </div>
      )}

      <div className={`${CARD} space-y-3 p-4`}>
        <div className="flex items-center gap-2.5 rounded-full border border-slate-300 bg-white px-4 py-2.5 dark:border-slate-600 dark:bg-slate-800">
          <Search size={16} className="shrink-0 text-slate-500" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Tìm theo tên sản phẩm..."
            className="w-full bg-transparent text-[14.5px] text-slate-900 outline-none placeholder:text-slate-500 dark:text-white"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {FILTERS.map((f) => (
            <button key={f.k} onClick={() => setFilter(f.k)} className={CHIP(filter === f.k)}>
              {f.l}{f.k === "all" ? ` (${items.length})` : ""}
            </button>
          ))}
        </div>
        <div className="flex items-center justify-between gap-3">
          <p className={`text-sm ${MUTED}`}>
            Hiển thị <b className="text-emerald-600">{list.length}</b> sản phẩm
          </p>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="max-w-[60%] rounded-full border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-900 dark:border-slate-600 dark:bg-slate-800 dark:text-white"
          >
            {SORTS.map((s) => (
              <option key={s.k} value={s.k}>{s.l}</option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <p className={`py-10 text-center text-sm ${MUTED}`}>Đang tải...</p>
      ) : list.length === 0 ? (
        <p className={`py-10 text-center text-sm ${MUTED}`}>Không có sản phẩm phù hợp.</p>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {list.map((it) => {
            const out = isSoldOut(it);
            const img = imgUrl(it.image_url);
            return (
              <div
                key={it.id}
                onClick={() => nav(`/shop/${it.id}`)}
                className={`${CARD} cursor-pointer overflow-hidden ${out ? "opacity-60" : ""}`}
              >
                <div className="relative aspect-[16/10] bg-slate-100 dark:bg-slate-800">
                  {img && <img src={img} alt="" className="h-full w-full object-cover" loading="lazy" />}
                  {it.bought_by_me > 0 && (
                    <span className="absolute left-2 top-2 rounded-full bg-emerald-500 px-2.5 py-1 text-[11px] font-extrabold text-white">
                      ✓ Đã mua ×{it.bought_by_me}
                    </span>
                  )}
                  <span className={`absolute bottom-2 left-2 rounded-lg px-2.5 py-1 text-[11px] font-extrabold text-white ${it.kind === "auto" ? "bg-blue-600" : "bg-violet-600"}`}>
                    {it.kind === "auto" ? "AUTO DUYỆT" : "ĐẶT TRƯỚC"}
                  </span>
                </div>
                <div className="space-y-2 p-3">
                  <p className="line-clamp-2 min-h-[2.5rem] text-sm font-bold leading-tight">{it.name}</p>
                  <div className={`flex items-center justify-between gap-2 border-t border-slate-100 pt-2 text-xs dark:border-slate-800 ${MUTED}`}>
                    <span>Đã bán {fmt(it.sold_count)}</span>
                    <span className="rounded-lg border border-slate-200 px-2 py-0.5 font-bold dark:border-slate-700">
                      {out ? "Hết hàng" : it.stock_left === null ? "Không giới hạn" : `Còn ${it.stock_left}`}
                    </span>
                  </div>
                  <p className="text-lg font-black text-emerald-600">{fmt(it.price)} xu</p>
                  <button
                    disabled={out}
                    className="w-full rounded-xl bg-emerald-500 py-2.5 text-sm font-extrabold text-white disabled:bg-slate-200 disabled:text-slate-400 dark:disabled:bg-slate-800"
                  >
                    {out ? "Hết hàng" : "Mua ngay ›"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className={`${CARD} p-5`}>
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-extrabold">Lịch sử mua của bạn</h2>
          <button onClick={() => nav("/shop/history")} className="text-sm font-bold text-emerald-600">
            Xem tất cả ›
          </button>
        </div>
        <div className="mt-3 space-y-2">
          {mine.length === 0 && <p className={`text-sm ${MUTED}`}>Bạn chưa mua sản phẩm nào.</p>}
          {mine.map((o) => (
            <div key={o.id} className={`${SUB} flex items-center justify-between gap-3 px-4 py-3`}>
              <div className="min-w-0">
                <p className="truncate font-bold">{o.item_name}</p>
                <p className={`mt-1 flex flex-wrap items-center gap-2 text-xs ${MUTED}`}>
                  {fmtDate(o.created_at)}
                  <span className={`rounded-full border px-2 py-0.5 font-bold ${STATUS[o.status].cls}`}>
                    {STATUS[o.status].label}
                  </span>
                </p>
              </div>
              <div className="shrink-0 text-right">
                <p className="font-extrabold text-emerald-600">{fmt(o.total)} xu</p>
                <p className={`text-xs ${MUTED}`}>≈ {fmt(o.total)}đ</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className={`${CARD} p-5`}>
        <h2 className="text-lg font-extrabold">Giao dịch cộng đồng gần đây</h2>
        <div className="mt-3 space-y-2">
          {recent.length === 0 && <p className={`text-sm ${MUTED}`}>Chưa có giao dịch.</p>}
          {recent.slice(0, 5).map((r, i) => (
            <div key={i} className={`${SUB} flex items-center justify-between gap-3 px-4 py-3`}>
              <div className="min-w-0">
                <p className="truncate font-bold">
                  {r.masked_name} <span className={`font-normal ${MUTED}`}>· {r.item_name}</span>
                </p>
                <p className={`text-xs ${MUTED}`}>{ago(r.created_at)}</p>
              </div>
              <p className="shrink-0 font-extrabold text-emerald-600">{fmt(r.total)} xu</p>
            </div>
          ))}
        </div>
      </div>
    </ShopShell>
  );
}
