import React, { useState } from "react";
import { ChevronRight } from "lucide-react";

import { SALE_END_MS, SALE_PCT } from "../../lib/pricing.js";
import { useCountdown, pad2 } from "./saleCountdown.js";
import SaleModal from "./SaleModal.jsx";

// Banner khuyến mãi Giáng Sinh đầu trang Cửa hàng (thay con mèo trong lúc có khuyến mãi).
// Chỉ 1 dòng tiêu đề + đồng hồ; bấm vào mở bảng chi tiết kèm danh sách gói được giảm (SaleModal).
// Hết hạn (SALE_END_MS) thì tự biến mất; Store.jsx sẽ hiện lại con mèo.

// Hoa văn chấm mờ phía sau, đặt ở lớp riêng (không đè lên màu nền của banner)
const TEXTURE = {
  backgroundImage:
    "radial-gradient(rgba(255,255,255,.16) 1px,transparent 1.5px),radial-gradient(rgba(255,255,255,.1) 1px,transparent 1.5px)",
  backgroundSize: "30px 30px,47px 47px",
  backgroundPosition: "0 0,12px 18px",
};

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
        className="relative isolate block w-full overflow-hidden bg-[#0f3a28] px-4 py-3 text-left text-white"
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-80"
          style={TEXTURE}
        />
        <div className="relative mx-auto flex max-w-5xl items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-[18px] font-black italic leading-tight text-amber-200">
              Giáng Sinh – Giảm {SALE_PCT}%
            </p>
            <p className="mt-0.5 font-mono text-[13px] font-semibold tabular-nums text-white/80">
              {d} ngày {pad2(h)}:{pad2(m)}:{pad2(s)}
            </p>
          </div>
          <span className="flex shrink-0 items-center gap-0.5 rounded-full bg-amber-300 py-1.5 pl-3.5 pr-2.5 text-[12px] font-extrabold text-emerald-950">
            Xem ngay
            <ChevronRight size={14} />
          </span>
        </div>
      </button>

      {open && <SaleModal onClose={() => setOpen(false)} />}
    </>
  );
}
