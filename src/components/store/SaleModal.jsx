import React, { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronRight, X } from "lucide-react";

import { SALE_END_MS, SALE_PCT, applyDiscount } from "../../lib/pricing.js";
import {
  PACKAGES as ROBLOX,
  GAME_INFO,
  PASS_BASE_PRICE,
  AVAILABLE_PACKAGE_IDS,
  DRAFT_KEY,
} from "../../lib/robloxData.js";
import { PACKAGES as FREEFIRE } from "../../lib/freefireData.js";
import { PACKAGES as LIENQUAN } from "../../lib/lienquanData.js";
import { useCountdown, pad2 } from "./saleCountdown.js";

// Bảng khuyến mãi Giáng Sinh (bấm vào banner ở đầu trang Cửa hàng):
// thẻ đồng hồ đếm ngược + danh sách các gói đang được giảm giá.
// Giá chỉ để HIỂN THỊ; giá thật do máy chủ (create-*-order) quyết định.

const nf = new Intl.NumberFormat("vi-VN");
const coin = (v) => `${nf.format(v)} Coin`;

const pctOff = (base, price) =>
  Math.max(0, Math.round((1 - price / base) * 100));

// Gói Game Pass Roblox
const PASS = [
  { id: "pass-10", robux: 10 },
  { id: "pass-20", robux: 20 },
]
  .filter((p) => AVAILABLE_PACKAGE_IDS.includes(p.id))
  .map((p) => {
    const base = PASS_BASE_PRICE[p.id];
    const price = applyDiscount(base);
    return {
      key: p.id,
      title: `${p.robux} Robux`,
      sub: "Roblox Game Pass",
      image: GAME_INFO.icon,
      base,
      price,
      path: `/store/roblox?tab=pass&pkg=${p.id}`,
      draftId: null,
    };
  });

const GROUPS = [
  { title: "Roblox Game Pass", items: PASS },
  {
    title: "Roblox (VNG · Card)",
    items: ROBLOX.filter((p) => !p.soldOut).map((p) => ({
      key: p.id,
      title: `${p.robux} Robux`,
      sub: `Roblox · ${p.method}`,
      image: p.image,
      base: p.basePrice,
      price: p.price,
      path: `/store/roblox?cat=${p.method === "Card Robux" ? "card" : "vng"}`,
      draftId: p.id,
    })),
  },
  {
    title: "Free Fire",
    items: FREEFIRE.filter((p) => !p.soldOut).map((p) => ({
      key: p.id,
      title: `${p.diamond} Kim Cương`,
      sub: "Free Fire",
      image: p.image,
      base: p.baseAmount,
      price: p.amount,
      path: "/store/free-fire",
      draftId: null,
    })),
  },
  {
    title: "Liên Quân Mobile",
    items: LIENQUAN.filter((p) => !p.soldOut).map((p) => ({
      key: p.id,
      title: `${nf.format(p.quanhuy)} Quân Huy`,
      sub: "Liên Quân Mobile",
      image: p.image,
      base: p.baseAmount,
      price: p.amount,
      path: "/store/lien-quan",
      draftId: null,
    })),
  },
].filter((g) => g.items.length > 0);

function Box({ value, label }) {
  return (
    <div className="flex flex-col items-center gap-1">
      <div className="flex gap-1">
        {pad2(value)
          .split("")
          .map((c, i) => (
            <span
              key={i}
              className="flex h-12 w-9 items-center justify-center rounded-lg bg-gradient-to-b from-black/70 to-black/40 font-mono text-[28px] font-extrabold leading-none text-amber-100 shadow-inner"
            >
              {c}
            </span>
          ))}
      </div>
      <span className="text-[11px] font-semibold text-amber-100/70">{label}</span>
    </div>
  );
}

export default function SaleModal({ onClose }) {
  const navigate = useNavigate();
  const { left, d, h, m, s } = useCountdown(SALE_END_MS);

  // Khóa cuộn trang phía sau + đóng bằng phím Esc
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  // Hết giờ thì tự đóng
  useEffect(() => {
    if (left <= 0) onClose();
  }, [left, onClose]);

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
    onClose();
    navigate(it.path);
  };

  return (
    <div
      className="fixed inset-0 z-[100] bg-black/70"
      role="dialog"
      aria-modal="true"
      aria-label="Khuyến mãi Giáng Sinh"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="absolute inset-x-0 bottom-0 top-3 overflow-y-auto overscroll-contain rounded-t-[28px] bg-[#0a0d0b] px-4 pb-10 pt-4 text-white"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng"
          className="ml-auto flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white/80 active:scale-95"
        >
          <X size={20} />
        </button>

        {/* Thẻ khuyến mãi */}
        <div className="mt-2 rounded-2xl border border-emerald-400/25 bg-gradient-to-b from-emerald-800/60 to-emerald-950 px-4 py-5 text-center">
          <p className="text-[12px] font-bold uppercase tracking-[0.2em] text-amber-200/80">
            Christmas Sale
          </p>
          <h2 className="mt-1 text-[30px] font-extrabold italic leading-tight text-amber-100">
            Giáng Sinh
            <br />
            Giảm {SALE_PCT}%
          </h2>
          <p className="mt-2 text-[14px] font-medium text-white/90">
            Áp dụng cho Roblox, Free Fire và Liên Quân
          </p>

          <div className="mt-4 flex items-start justify-center gap-3">
            <Box value={d} label="ngày" />
            <Box value={h} label="giờ" />
            <Box value={m} label="phút" />
            <Box value={s} label="giây" />
          </div>

          <p className="mt-3 text-[11px] font-medium uppercase tracking-wide text-white/60">
            Kết thúc 13:00 ngày 26/12 (giờ Việt Nam)
          </p>
        </div>

        {/* Các gói được giảm */}
        <h3 className="mt-6 text-[20px] font-extrabold">Gói đang giảm giá</h3>
        <p className="mt-0.5 text-[12px] text-white/55">
          Giá đã giảm sẵn, thanh toán bằng Coin.
        </p>

        {GROUPS.map((g) => (
          <section key={g.title} className="mt-5">
            <p className="mb-2 text-[12px] font-bold uppercase tracking-wider text-amber-200/70">
              {g.title}
            </p>
            <div className="space-y-2">
              {g.items.map((it) => {
                const off = pctOff(it.base, it.price);
                return (
                  <button
                    key={it.key}
                    type="button"
                    onClick={() => pick(it)}
                    className="flex w-full items-center gap-3 rounded-2xl bg-white/[0.06] px-3 py-2.5 text-left transition active:scale-[0.99] active:bg-white/10"
                  >
                    <img
                      src={it.image}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      className="h-11 w-11 shrink-0 rounded-xl object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[15px] font-bold">{it.title}</p>
                      <p className="truncate text-[11px] text-white/50">{it.sub}</p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-[14px] font-extrabold text-amber-100">
                        {coin(it.price)}
                      </p>
                      {off > 0 && (
                        <p className="flex items-center justify-end gap-1.5 text-[11px]">
                          <span className="text-white/40 line-through">
                            {nf.format(it.base)}
                          </span>
                          <span className="rounded bg-amber-300 px-1 py-px font-bold text-emerald-950">
                            -{off}%
                          </span>
                        </p>
                      )}
                    </div>
                    <ChevronRight size={16} className="shrink-0 text-white/30" />
                  </button>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
