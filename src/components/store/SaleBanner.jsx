import React, { useEffect, useState } from "react";
import { SALE_END_MS, SALE_PCT } from "../../lib/pricing.js";

// Banner khuyến mãi Giáng Sinh đầu trang Cửa hàng (thay con mèo trong lúc có khuyến mãi).
// Hết hạn (SALE_END_MS) thì tự biến mất; Store.jsx sẽ hiện lại con mèo.

const pad = (n) => String(n).padStart(2, "0");

function useCountdown(endMs) {
  const [left, setLeft] = useState(() => Math.max(0, endMs - Date.now()));
  useEffect(() => {
    const id = setInterval(() => {
      setLeft(Math.max(0, endMs - Date.now()));
    }, 1000);
    return () => clearInterval(id);
  }, [endMs]);
  const s = Math.floor(left / 1000);
  return {
    left,
    d: Math.floor(s / 86400),
    h: Math.floor((s % 86400) / 3600),
    m: Math.floor((s % 3600) / 60),
    s: s % 60,
  };
}

function Digits({ value, label }) {
  const text = pad(value);
  return (
    <div className="flex items-end gap-1">
      <div className="flex gap-0.5">
        {text.split("").map((c, i) => (
          <span
            key={i}
            className="flex h-8 w-6 items-center justify-center rounded-md bg-black/45 font-mono text-[18px] font-extrabold leading-none text-amber-100 shadow-inner"
          >
            {c}
          </span>
        ))}
      </div>
      <span className="pb-0.5 text-[11px] font-semibold text-amber-100/80">
        {label}
      </span>
    </div>
  );
}

export default function SaleBanner() {
  const { left, d, h, m, s } = useCountdown(SALE_END_MS);
  if (left <= 0) return null;

  return (
    <section
      aria-label="Khuyến mãi Giáng Sinh"
      className="relative isolate overflow-hidden bg-gradient-to-br from-emerald-950 via-emerald-900 to-green-800 px-4 pb-5 pt-4 text-white"
    >
      {/* Đốm sáng trang trí nhẹ */}
      <span className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full bg-amber-300/15 blur-2xl" />
      <span className="pointer-events-none absolute -left-10 bottom-0 h-28 w-28 rounded-full bg-emerald-400/15 blur-2xl" />

      <div className="relative mx-auto max-w-5xl">
        <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-amber-200/90">
          Christmas Sale
        </p>
        <h2 className="mt-1 text-[24px] font-extrabold italic leading-tight text-amber-100">
          Giáng Sinh – Giảm {SALE_PCT}%
        </h2>
        <p className="mt-1 text-[13px] font-medium text-white/90">
          Áp dụng cho Roblox, Free Fire và Liên Quân. Giá đã giảm sẵn, thanh
          toán bằng Coin.
        </p>

        <div className="mt-3 flex flex-wrap items-end gap-x-3 gap-y-2">
          <Digits value={d} label="ngày" />
          <Digits value={h} label="giờ" />
          <Digits value={m} label="phút" />
          <Digits value={s} label="giây" />
        </div>

        <p className="mt-2 text-[11px] font-medium text-white/70">
          Kết thúc 13:00 ngày 26/12 (giờ Việt Nam)
        </p>
      </div>
    </section>
  );
}
