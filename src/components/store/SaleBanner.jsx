import React, { useEffect, useRef, useState } from "react";
import { SALE_END_MS, SALE_PCT } from "../../lib/pricing.js";

// Banner khuyến mãi Giáng Sinh đầu trang Cửa hàng (thay con mèo trong lúc có khuyến mãi).
// Mỏng gọn như banner của tripo3d: chữ + đồng hồ bên trái, nút bên phải,
// nền xanh có hoa tuyết và sao vàng mờ phía sau (SVG tĩnh, không animation cho đỡ lag).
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
              className="flex h-[22px] w-[15px] items-center justify-center rounded-[4px] bg-black/45 font-mono text-[13px] font-extrabold leading-none text-amber-100"
            >
              {c}
            </span>
          ))}
      </span>
      <span className="text-[10px] font-semibold leading-none text-amber-100/70">
        {label}
      </span>
    </span>
  );
}

// Hoa tuyết 6 nhánh
function Flake({ x, y, size, o, r = 0 }) {
  return (
    <g
      transform={`translate(${x} ${y}) rotate(${r}) scale(${size / 20})`}
      stroke="#fff"
      strokeOpacity={o}
      strokeWidth="1.4"
      strokeLinecap="round"
      fill="none"
    >
      {[0, 60, 120].map((a) => (
        <g key={a} transform={`rotate(${a})`}>
          <line x1="0" y1="-10" x2="0" y2="10" />
          <polyline points="-3,-7 0,-10 3,-7" />
          <polyline points="-3,7 0,10 3,7" />
        </g>
      ))}
    </g>
  );
}

// Sao 4 cánh màu vàng
function Spark({ x, y, size, o }) {
  const a = size / 2;
  const b = size / 7;
  return (
    <path
      transform={`translate(${x} ${y})`}
      fill="#fde68a"
      fillOpacity={o}
      d={`M0 ${-a} L${b} ${-b} L${a} 0 L${b} ${b} L0 ${a} L${-b} ${b} L${-a} 0 L${-b} ${-b} Z`}
    />
  );
}

function Decor() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 400 100"
      preserveAspectRatio="xMidYMid slice"
      className="pointer-events-none absolute inset-0 h-full w-full"
    >
      <defs>
        <radialGradient id="saleGlow" cx="85%" cy="20%" r="60%">
          <stop offset="0%" stopColor="#fbbf24" stopOpacity=".28" />
          <stop offset="100%" stopColor="#fbbf24" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="400" height="100" fill="url(#saleGlow)" />
      <Flake x={36} y={26} size={22} o={0.3} r={10} />
      <Flake x={150} y={78} size={14} o={0.22} r={30} />
      <Flake x={232} y={20} size={18} o={0.2} r={0} />
      <Flake x={318} y={70} size={30} o={0.18} r={15} />
      <Flake x={382} y={30} size={16} o={0.3} r={40} />
      <Flake x={95} y={60} size={10} o={0.25} r={0} />
      <Spark x={196} y={50} size={9} o={0.7} />
      <Spark x={290} y={22} size={7} o={0.6} />
      <Spark x={60} y={84} size={6} o={0.55} />
      <Spark x={352} y={88} size={8} o={0.65} />
    </svg>
  );
}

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
      className="relative isolate overflow-hidden bg-gradient-to-br from-emerald-950 via-emerald-900 to-green-900 px-4 py-2.5 text-white"
    >
      <Decor />

      <div className="relative z-10 mx-auto flex max-w-5xl items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="truncate text-[18px] font-extrabold italic leading-tight text-amber-100">
            Giáng Sinh – Giảm {SALE_PCT}%
          </h2>
          <p className="truncate text-[11px] font-semibold leading-snug text-white/80">
            Roblox · Free Fire · Liên Quân · đến 13:00 26/12
          </p>
          <div className="mt-1.5 flex flex-nowrap items-end gap-x-1.5">
            <Unit value={d} label="ng" />
            <Unit value={h} label="g" />
            <Unit value={m} label="p" />
            <Unit value={s} label="s" />
          </div>
        </div>

        <button
          type="button"
          onClick={goDeals}
          className="shrink-0 rounded-full bg-gradient-to-b from-amber-200 to-amber-400 px-3.5 py-1.5 text-[12px] font-extrabold text-emerald-950 shadow active:scale-95"
        >
          Xem ngay
        </button>
      </div>
    </section>
  );
}
