import React, { useEffect, useState } from "react";
import { BadgeCheck, ChevronRight, Flame } from "lucide-react";
import { useI18n } from "../../i18n/index.js";
import { supabase } from "../../lib/supabaseClient.js";
import { SectionTitle } from "./StoreCards.jsx";
import {
  PACKAGES as ROBLOX,
  GAME_INFO,
  DRAFT_KEY,
  PASS_BASE_PRICE,
  AVAILABLE_PACKAGE_IDS,
  formatCoin,
} from "../../lib/robloxData.js";
import { applyDiscount } from "../../lib/pricing.js";
import { PACKAGES as LIENQUAN } from "../../lib/lienquanData.js";
import { PACKAGES as FREEFIRE } from "../../lib/freefireData.js";

const nf = new Intl.NumberFormat("vi-VN");

// Gói đổi qua Game Pass (chỉ để hiển thị, giá thật do máy chủ quyết định)
const PASS = [
  { id: "pass-10", robux: 10 },
  { id: "pass-20", robux: 20 },
].map((p) => ({
  ...p,
  base: PASS_BASE_PRICE[p.id],
  price: applyDiscount(PASS_BASE_PRICE[p.id]),
  soldOut: !AVAILABLE_PACKAGE_IDS.includes(p.id),
  path: `/store/roblox?tab=pass&pkg=${p.id}`,
}));

const CHEAPEST_PASS = Math.min(...PASS.map((p) => p.price));

// Các gói còn lại (Game Pass đã có khu riêng ở trên cùng)
const OTHERS = [
  ...ROBLOX.filter((p) => !p.soldOut).map((p) => ({
    key: p.id,
    game: "Roblox",
    path: `/store/roblox?cat=${p.method === "Card Robux" ? "card" : "vng"}`,
    title: `${p.robux} Robux`,
    sub: `Roblox · ${p.method}`,
    price: p.price,
    image: p.image,
    draftId: p.id,
  })),
  ...LIENQUAN.filter((p) => !p.soldOut).map((p) => ({
    key: p.id,
    game: "Liên Quân Mobile",
    path: "/store/lien-quan",
    title: `${p.quanhuy} Quân Huy`,
    sub: "Liên Quân Mobile",
    price: p.amount,
    image: p.image,
  })),
  ...FREEFIRE.filter((p) => !p.soldOut).map((p) => ({
    key: p.id,
    game: "Free Fire",
    path: "/store/free-fire",
    title: `${p.diamond} Kim Cương`,
    sub: "Free Fire",
    price: p.amount,
    image: p.image,
  })),
];

// Dùng để tính "còn thiếu bao nhiêu Coin" (gồm cả Game Pass)
const ALL_FOR_NEXT = [
  ...PASS.filter((p) => !p.soldOut).map((p) => ({
    price: p.price,
    title: `${p.robux} Robux`,
    game: "Roblox Game Pass",
  })),
  ...OTHERS,
];

// Số đơn đặt theo gói trong 30 ngày qua (không tính đơn bị từ chối/hủy), nhớ 60 giây
let popCache = null;
let popAt = 0;

function usePopular() {
  const [pop, setPop] = useState(popCache || {});

  useEffect(() => {
    if (popCache && Date.now() - popAt < 60 * 1000) return undefined;
    let alive = true;
    (async () => {
      try {
        const { data, error } = await supabase.rpc("get_popular_packages", {
          p_days: 30,
          p_limit: 12,
        });
        if (error || !Array.isArray(data)) return;
        const map = {};
        for (const r of data) map[r.package_id] = Number(r.orders) || 0;
        popCache = map;
        popAt = Date.now();
        if (alive) setPop(map);
      } catch {
        // lỗi mạng: bỏ qua, không hiện mục "được đặt nhiều"
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  return pop;
}

// Logo Roblox, lỗi ảnh thì hiện ô đen có biểu tượng thay thế
function RobloxLogo({ className = "h-11 w-11" }) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <span
        className={`flex shrink-0 items-center justify-center rounded-xl bg-slate-900 ${className}`}
      >
        <span className="h-1/2 w-1/2 rotate-12 rounded-[3px] border-[3px] border-white" />
      </span>
    );
  }
  return (
    <img
      src={GAME_INFO.icon}
      alt="Roblox"
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
      className={`shrink-0 rounded-xl object-cover ${className}`}
    />
  );
}

// Thẻ Game Pass: nền trắng, viền mảnh, logo bên trái, nhãn bên phải (kiểu GitHub Marketplace)
function PassCard({ p, balance, orders, en, onPick }) {
  const known = balance != null;
  const enough = known && balance >= p.price;

  return (
    <button
      type="button"
      disabled={p.soldOut}
      onClick={() => onPick(p)}
      className="flex w-full items-start gap-3 rounded-xl border border-slate-200 bg-white p-3.5 text-left transition active:scale-[0.99] active:bg-slate-50 disabled:opacity-60"
    >
      <RobloxLogo className="h-14 w-14" />

      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <p className="flex min-w-0 items-center gap-1 text-[16px] font-bold text-slate-900">
            <span className="truncate">{p.robux} Robux</span>
            <BadgeCheck size={16} className="shrink-0 text-blue-600" />
          </p>
          {p.soldOut ? (
            <span className="shrink-0 rounded-full border border-slate-300 px-2.5 py-0.5 text-xs font-medium text-slate-500">
              {en ? "Sold out" : "Hết hàng"}
            </span>
          ) : p.price === CHEAPEST_PASS ? (
            <span className="flex shrink-0 items-center gap-1 rounded-full border border-orange-300 px-2.5 py-0.5 text-xs font-medium text-orange-600">
              <Flame size={11} />
              {en ? "Best price" : "Rẻ nhất"}
            </span>
          ) : (
            <span className="shrink-0 rounded-full border border-slate-300 px-2.5 py-0.5 text-xs font-medium text-slate-500">
              Game Pass
            </span>
          )}
        </div>

        <p className="mt-1 text-[13px] leading-5 text-slate-500">
          Roblox Game Pass
        </p>

        <div className="mt-1.5 flex flex-wrap items-baseline gap-x-2">
          <span className="text-[15px] font-bold text-slate-900">
            {formatCoin(p.price)}
          </span>
          {p.price < p.base && (
            <span className="text-xs text-slate-400 line-through">
              {nf.format(p.base)}
            </span>
          )}
        </div>

        {orders > 0 && (
          <p className="mt-1 text-xs font-medium text-amber-600">
            {en
              ? `${orders} orders in 30 days`
              : `${orders} đơn trong 30 ngày`}
          </p>
        )}

        {known && !p.soldOut && (
          <p
            className={`mt-0.5 text-xs font-medium ${
              enough ? "text-emerald-600" : "text-slate-500"
            }`}
          >
            {enough
              ? en
                ? "Enough Coin · redeem now"
                : "Đủ Coin · đổi ngay"
              : en
              ? `Need ${formatCoin(p.price - balance)} more`
              : `Còn thiếu ${formatCoin(p.price - balance)}`}
          </p>
        )}
      </div>
    </button>
  );
}

function PackageRow({ it, badge, onPick }) {
  return (
    <button
      type="button"
      onClick={() => onPick(it)}
      className="flex w-full items-center justify-between rounded-2xl border border-slate-200 bg-white px-3 py-2.5 text-left transition active:scale-[0.99]"
    >
      <div className="flex min-w-0 items-center gap-3">
        <img
          src={it.image}
          alt=""
          className="h-10 w-10 shrink-0 rounded-xl object-cover"
          loading="lazy"
          decoding="async"
        />
        <div className="min-w-0">
          <p className="truncate text-sm font-bold text-slate-900">{it.title}</p>
          <p className="mt-0.5 flex items-center gap-1.5 truncate text-[11px] text-slate-400">
            {it.sub}
            {badge && (
              <span className="flex shrink-0 items-center gap-0.5 font-bold text-amber-600">
                <Flame size={10} />
                {badge}
              </span>
            )}
          </p>
        </div>
      </div>
      <div className="ml-3 flex shrink-0 items-center gap-1.5">
        <span className="rounded-full bg-slate-100 px-2.5 py-1 font-mono text-[11px] font-extrabold text-slate-700">
          {formatCoin(it.price)}
        </span>
        <ChevronRight size={16} className="text-slate-300" />
      </div>
    </button>
  );
}

export default function ForYouPackages({ coins, navigate }) {
  const { lang } = useI18n();
  const en = lang === "en";
  const [showAll, setShowAll] = useState(false);
  const pop = usePopular();

  const known = coins != null;
  const balance = known ? Number(coins) || 0 : 0;

  // Gói được đặt nhiều nhất (không tính Game Pass vì đã có khu riêng)
  const popular = OTHERS.filter((it) => (pop[it.key] || 0) > 0)
    .sort((a, b) => pop[b.key] - pop[a.key])
    .slice(0, 4);
  const popKeys = new Set(popular.map((it) => it.key));
  const rest = OTHERS.filter((it) => !popKeys.has(it.key));

  // Gói lớn nhất đổi được cho mỗi game (hiện mặc định)
  const best = {};
  if (known) {
    for (const it of rest) {
      if (it.price <= balance && (!best[it.game] || it.price > best[it.game].price)) {
        best[it.game] = it;
      }
    }
  }
  const bestPerGame = Object.values(best).sort((a, b) => b.price - a.price);
  const allAffordable = known
    ? rest.filter((i) => i.price <= balance).sort((a, b) => b.price - a.price)
    : [];
  const extra = allAffordable.length - bestPerGame.length;
  const list = showAll ? allAffordable : bestPerGame;

  // Gói rẻ nhất còn thiếu Coin
  const next = known
    ? ALL_FOR_NEXT.filter((i) => i.price > balance).sort(
        (a, b) => a.price - b.price
      )[0]
    : null;

  const pick = (it) => {
    if (it.draftId) {
      try {
        const old = JSON.parse(sessionStorage.getItem(DRAFT_KEY) || "{}");
        sessionStorage.setItem(
          DRAFT_KEY,
          JSON.stringify({ ...old, packageId: it.draftId })
        );
      } catch {}
    }
    navigate(it.path);
  };

  return (
    <section>
      <SectionTitle
        accent={en ? "Suggested" : "Gói"}
        rest={en ? "packages" : "đề xuất"}
        right={
          known ? (
            <span className="pb-0.5 font-mono text-[11px] font-bold text-slate-500">
              {formatCoin(balance)}
            </span>
          ) : null
        }
      />

      {/* Game Pass: đẩy lên đầu, logo Roblox */}
      <p className="-mt-1 mb-2.5 text-xs text-slate-500">
        {en
          ? "Roblox Game Pass · Robux arrives in about 120 hours"
          : "Roblox Game Pass · Robux về tài khoản sau khoảng 120 giờ"}
      </p>
      <div className="space-y-3">
        {PASS.map((p) => (
          <PassCard
            key={p.id}
            p={p}
            balance={known ? balance : null}
            orders={pop[p.id] || 0}
            en={en}
            onPick={pick}
          />
        ))}
      </div>

      {/* Gói được đặt nhiều */}
      {popular.length > 0 && (
        <div className="mt-4 space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
            {en ? "Most ordered (30 days)" : "Được đặt nhiều (30 ngày)"}
          </p>
          {popular.map((it) => (
            <PackageRow
              key={`pop-${it.game}-${it.key}`}
              it={it}
              badge={en ? `${pop[it.key]} orders` : `${pop[it.key]} đơn`}
              onPick={pick}
            />
          ))}
        </div>
      )}

      {/* Các gói khác */}
      {list.length > 0 && (
        <div className="mt-4 space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
            {en ? "More you can redeem" : "Gói khác bạn đổi được"}
          </p>
          {list.map((it) => (
            <PackageRow key={`${it.game}-${it.key}`} it={it} onPick={pick} />
          ))}

          {extra > 0 && (
            <button
              type="button"
              onClick={() => setShowAll((v) => !v)}
              className="w-full rounded-2xl bg-slate-100 py-2.5 text-sm font-semibold text-slate-600 transition active:scale-[0.99]"
            >
              {showAll
                ? en
                  ? "Show less"
                  : "Thu gọn"
                : en
                ? `Show ${extra} more packages`
                : `Xem thêm ${extra} gói khác`}
            </button>
          )}
        </div>
      )}

      {next && (
        <div className="mt-3 rounded-2xl border border-slate-200 bg-white px-4 py-3">
          <p className="text-sm text-slate-700">
            {en ? "Need " : "Còn thiếu "}
            <span className="font-bold text-slate-900">
              {formatCoin(next.price - balance)}
            </span>
            {en ? " more to redeem " : " nữa để đổi "}
            <span className="font-bold text-slate-900">{next.title}</span>
            <span className="text-slate-400"> ({next.game})</span>
          </p>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all"
              style={{
                width: `${Math.min(
                  100,
                  Math.floor((balance / next.price) * 100)
                )}%`,
              }}
            />
          </div>
        </div>
      )}
    </section>
  );
}
