import React, { useEffect, useRef, useState } from "react";
import { SALE_END_MS, SALE_PCT } from "../../lib/pricing.js";

// Banner khuyến mãi Giáng Sinh đầu trang Cửa hàng (thay con mèo trong lúc có khuyến mãi).
// Gọn như banner của tripo3d: tiêu đề + nút, đồng hồ đếm ngược nằm 1 hàng.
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

function Unit({ value, label }) {
  return (
    <span className="flex items-end gap-0.5">
      <span className="flex gap-px">
        {pad(value)
          .split("")
          .map((c, i) => (
            <span
              key={i}
              className="flex h-7 w-5 items-center justify-center rounded bg-black/40 font-mono text-[15px] font-extrabold leading-none text-amber-100"
            >
              {c}
            </span>
          ))}
      </span>
      <span className="pb-0.5 text-[10px] font-semibold text-amber-100/70">
        {label}
      </span>
    </span>
  );
}

// Chấm tuyết nhẹ (không animation cho đỡ lag)
const SNOW = {
  backgroundImage:
    "radial-gradient(rgba(255,255,255,.28) 1px,transparent 1.5px),radial-gradient(rgba(255,255,255,.18) 1px,transparent 1.5px)",
  backgroundSize: "34px 34px,57px 57px",
  backgroundPosition: "0 0,13px 21px",
};

export default function SaleBanner() {
  const { left, d, h, m, s } = useCountdown(SALE_END_MS);
  const ref = useRef(null);
  if (left <= 0) return null;

  const goDeals = () => {
    ref.current?.nextElementSibling?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <section
      ref={ref}
      aria-label="Khuyến mãi Giáng Sinh"
      style={SNOW}
      className="bg-gradient-to-r from-emerald-950 via-emerald-900 to-green-800 px-4 py-3 text-white"
    >
      <div className="mx-auto max-w-5xl">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="truncate text-[20px] font-extrabold italic leading-tight text-amber-100">
              Giáng Sinh – Giảm {SALE_PCT}%
            </h2>
            <p className="mt-0.5 truncate text-[12px] font-semibold text-white/85">
              Roblox · Free Fire · Liên Quân
            </p>
          </div>
          <button
            type="button"
            onClick={goDeals}
            className="shrink-0 rounded-full bg-gradient-to-b from-amber-200 to-amber-400 px-4 py-2 text-[13px] font-extrabold text-emerald-950 shadow active:scale-95"
          >
            Xem ngay
          </button>
        </div>

        <div className="mt-2 flex flex-nowrap items-end gap-x-2">
          <Unit value={d} label="ng" />
          <Unit value={h} label="g" />
          <Unit value={m} label="p" />
          <Unit value={s} label="s" />
          <span className="ml-auto pb-0.5 text-[10px] font-medium text-white/60">
            Đến 13:00 26/12
          </span>
        </div>
      </div>
    </section>
  );
}
