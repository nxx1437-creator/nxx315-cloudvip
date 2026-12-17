import React, { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { X } from "lucide-react";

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
// Theo chế độ sáng/tối của web (Tailwind darkMode: class, html.dark); thẻ xanh giữ nguyên ở cả hai chế độ.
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

// Đồng hồ dạng thẻ lật nhỏ gọn: 2 ô số + nhãn (ng/g/p/s) ngay cạnh, vừa khít chiều ngang thẻ
function Unit({ value, label }) {
  return (
    <span className="flex items-end gap-1">
      <span className="flex gap-[3px]">
        {pad2(value)
          .split("")
          .map((c, i) => (
            <span
              key={i}
              className="relative flex h-9 w-6 items-center justify-center rounded-md bg-black/45 font-mono text-[20px] font-extrabold leading-none text-amber-100 before:absolute before:inset-x-0 before:top-1/2 before:h-px before:bg-black/60"
            >
              {c}
            </span>
          ))}
      </span>
      <span className="pb-0.5 text-[12px] font-semibold leading-none text-amber-100/70">
        {label}
      </span>
    </span>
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
      className="fixed inset-0 z-[100] bg-black/50 dark:bg-black/70"
      role="dialog"
      aria-modal="true"
      aria-label="Khuyến mãi Giáng Sinh"
      onClick={onClose}
    >
      {/* top-[14vh]: bảng thấp xuống, chừa khoảng trống phía trên (không sát đỉnh màn hình) */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="absolute inset-x-0 bottom-0 top-[14vh] overflow-y-auto overscroll-contain rounded-t-[28px] bg-white px-4 pb-10 pt-3 text-slate-900 dark:bg-[#0b0d0c] dark:text-white"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng"
          className="ml-auto flex h-9 w-9 items-center justify-center rounded-full text-slate-500 active:scale-95 dark:text-white/70"
        >
          <X size={22} />
        </button>

        {/* Thẻ khuyến mãi: nền xanh có hoa văn mờ như banner (giữ xanh ở cả sáng và tối) */}
        <div className="relative overflow-hidden rounded-2xl border border-emerald-300/20 bg-[#0f3a28] px-4 py-5 text-center text-white">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-70"
            style={{
              backgroundImage:
                "radial-gradient(rgba(255,255,255,.16) 1px,transparent 1.5px),radial-gradient(rgba(255,255,255,.1) 1px,transparent 1.5px)",
              backgroundSize: "30px 30px,47px 47px",
              backgroundPosition: "0 0,12px 18px",
            }}
          />
          <div className="relative">
            <h2 className="text-[28px] font-black italic leading-tight text-amber-200">
              Giáng Sinh Sale
            </h2>
            <p className="mt-1 text-[15px] font-semibold text-white">
              Giảm {SALE_PCT}% Roblox, Free Fire, Liên Quân
            </p>

            <div className="mt-4 flex items-end justify-center gap-2.5">
              <Unit value={d} label="ng" />
              <Unit value={h} label="g" />
              <Unit value={m} label="p" />
              <Unit value={s} label="s" />
            </div>

            <p className="mt-3 text-[12px] text-white/60">
              Kết thúc 13:00 ngày 26/12 (giờ Việt Nam)
            </p>
          </div>
        </div>

        {/* Các gói được giảm */}
        <h3 className="mt-6 text-[18px] font-bold">Gói đang giảm giá</h3>

        {GROUPS.map((g) => (
          <section key={g.title} className="mt-4">
            <p className="mb-2 text-[13px] font-semibold text-slate-500 dark:text-white/55">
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
                    className="flex w-full items-center gap-3 rounded-2xl border border-slate-100 bg-slate-50 px-3 py-2.5 text-left transition active:scale-[0.99] active:bg-slate-100 dark:border-transparent dark:bg-white/[0.06] dark:active:bg-white/10"
                  >
                    <img
                      src={it.image}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      className="h-11 w-11 shrink-0 rounded-xl object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[15px] font-semibold">
                        {it.title}
                      </p>
                      <p className="truncate text-[12px] text-slate-500 dark:text-white/45">
                        {it.sub}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-[14px] font-bold text-emerald-700 dark:text-amber-200">
                        {coin(it.price)}
                      </p>
                      {off > 0 && (
                        <p className="flex items-center justify-end gap-1.5 text-[11px]">
                          <span className="text-slate-400 line-through dark:text-white/40">
                            {nf.format(it.base)}
                          </span>
                          <span className="rounded bg-emerald-100 px-1 py-px font-bold text-emerald-800 dark:bg-amber-300 dark:text-emerald-950">
                            -{off}%
                          </span>
                        </p>
                      )}
                    </div>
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
