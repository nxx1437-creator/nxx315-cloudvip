import React, { useState } from "react";
import { ChevronRight } from "lucide-react";

import { SALE_END_MS, SALE_PCT } from "../../lib/pricing.js";
import { useCountdown, pad2 } from "./saleCountdown.js";
import SaleModal from "./SaleModal.jsx";

// Banner khuyến mãi Giáng Sinh đầu trang Cửa hàng (thay con mèo trong lúc có khuyến mãi).
// Chỉ 1 dòng tiêu đề + đồng hồ; bấm vào mở bảng chi tiết kèm danh sách gói được giảm (SaleModal).
// Hết hạn (SALE_END_MS) thì tự biến mất; Store.jsx sẽ hiện lại con mèo.

// Vài ánh sao vàng mờ phía sau (SVG tĩnh, không animation cho đỡ lag)
function Sparks() {
  const star = (x, y, r, o) => {
    const b = r / 3.5;
    return (
      <path
        key={`${x}-${y}`}
        transform={`translate(${x} ${y})`}
        fill="#fde68a"
        fillOpacity={o}
        d={`M0 ${-r} L${b} ${-b} L${r} 0 L${b} ${b} L0 ${r} L${-b} ${b} L${-r} 0 L${-b} ${-b} Z`}
      />
    );
  };
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 400 60"
      preserveAspectRatio="xMidYMid slice"
      className="pointer-events-none absolute inset-0 h-full w-full"
    >
      <defs>
        <radialGradient id="saleGlow" cx="80%" cy="0%" r="70%">
          <stop offset="0%" stopColor="#fbbf24" stopOpacity=".25" />
          <stop offset="100%" stopColor="#fbbf24" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="400" height="60" fill="url(#saleGlow)" />
      {star(262, 14, 4.5, 0.6)}
      {star(330, 46, 3.5, 0.5)}
      {star(150, 48, 3, 0.4)}
      {star(376, 12, 3, 0.45)}
    </svg>
  );
}

export default function SaleBanner() {
  const [open, setOpen] = useState(false);
  const { left, d, h, m, s } = useCountdown(SALE_END_MS);
  if (left <= 0) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Xem khuyến mãi Giáng Sinh"
        className="relative isolate block w-full overflow-hidden bg-gradient-to-r from-emerald-950 via-emerald-900 to-green-800 px-4 py-3 text-left text-white"
      >
        <Sparks />
        <div className="relative z-10 mx-auto flex max-w-5xl items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-[18px] font-extrabold italic leading-tight text-amber-100">
              Giáng Sinh – Giảm {SALE_PCT}%
            </p>
            <p className="mt-0.5 font-mono text-[13px] font-semibold tabular-nums text-white/85">
              {d} ngày {pad2(h)}:{pad2(m)}:{pad2(s)}
            </p>
          </div>
          <span className="flex shrink-0 items-center gap-0.5 rounded-full bg-gradient-to-b from-amber-200 to-amber-400 py-1.5 pl-3.5 pr-2.5 text-[12px] font-extrabold text-emerald-950 shadow">
            Xem ngay
            <ChevronRight size={14} />
          </span>
        </div>
      </button>

      {open && <SaleModal onClose={() => setOpen(false)} />}
    </>
  );
}
