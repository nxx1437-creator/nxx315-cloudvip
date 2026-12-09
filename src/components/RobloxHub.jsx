import React from "react";
import { ChevronRight } from "lucide-react";

import {
  AVAILABLE_PACKAGE_IDS,
  PACKAGES,
  PASS_BASE_PRICE,
  PLUS_COIN_PER_ROBUX,
  PLUS_MIN,
  PLUS_ID,
  ROBLOX_BANNER_URL,
  ROBLOX_CATEGORIES,
  formatCoin,
} from "../lib/robloxData.js";
import { applyDiscount } from "../lib/pricing.js";

// Giá thấp nhất còn hàng của một mục (null = hết hàng)
function minPrice(cat) {
  if (cat.id === "pass") {
    const prices = Object.keys(PASS_BASE_PRICE)
      .filter((id) => AVAILABLE_PACKAGE_IDS.includes(id))
      .map((id) => applyDiscount(PASS_BASE_PRICE[id]));
    return prices.length ? Math.min(...prices) : null;
  }
  if (cat.id === "plus") {
    return AVAILABLE_PACKAGE_IDS.includes(PLUS_ID)
      ? PLUS_MIN * PLUS_COIN_PER_ROBUX
      : null;
  }
  const prices = PACKAGES.filter(
    (p) => cat.methods.includes(p.method) && !p.soldOut
  ).map((p) => p.price);
  return prices.length ? Math.min(...prices) : null;
}

// Màn hình đầu của trang nạp Roblox: ảnh + 3 mục để chọn
export default function RobloxHub({ onPick }) {
  return (
    <div className="space-y-4">
      <img
        src={ROBLOX_BANNER_URL}
        alt="Roblox"
        className="h-44 w-full rounded-[24px] border border-gray-200 object-cover"
      />

      {ROBLOX_CATEGORIES.map((cat) => {
        const from = minPrice(cat);
        const soldOut = from == null;
        return (
          <div
            key={cat.id}
            className="rounded-[28px] border border-gray-200 bg-white p-5 shadow-sm"
          >
            <div className="flex items-start justify-between gap-3">
              <h2 className="font-mono text-[22px] font-semibold leading-tight tracking-[-0.03em] text-gray-900">
                {cat.title}
              </h2>
              {soldOut && (
                <span className="shrink-0 rounded-full bg-gray-900 px-2.5 py-1 text-[11px] font-medium text-white">
                  Hết hàng
                </span>
              )}
            </div>
            <p className="mt-2 text-[14px] leading-6 text-gray-500">{cat.desc}</p>

            <p className="mt-5 text-[13px] text-gray-500">Từ</p>
            <p className="font-mono text-[30px] font-semibold leading-tight tracking-[-0.03em] text-gray-900">
              {soldOut ? "—" : formatCoin(from)}
            </p>

            <button
              type="button"
              disabled={soldOut}
              onClick={() => onPick(cat.id)}
              className="mt-4 flex h-12 w-full items-center justify-center gap-1.5 rounded-[14px] bg-gray-900 text-[15px] text-white transition hover:bg-gray-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Chọn mục này <ChevronRight size={17} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
