import React from "react";
import { CheckCircle2, ChevronRight } from "lucide-react";

import { PillButton } from "./pay/DimensionKit.jsx";
import { useI18n } from "../i18n/index.js";
import { PACKAGES, formatCoin } from "../lib/robloxData.js";

const fmt = (n) => new Intl.NumberFormat("vi-VN").format(n);

// Chọn gói trong một mục (VNG + Card Robux) + thẻ tóm tắt đơn
export default function RobloxPackageList({
  methods,
  title,
  selected,
  onSelect,
  onNext,
  coins,
}) {
  const { t } = useI18n();
  const list = PACKAGES.filter((p) => methods.includes(p.method));
  const ok = selected && !selected.soldOut && methods.includes(selected.method);
  const saved = ok ? selected.originalPrice - selected.price : 0;

  return (
    <div className="space-y-4">
      <div className="px-1">
        <h2 className="text-[22px] font-semibold leading-tight tracking-[-0.035em] text-gray-900">
          {title}
        </h2>
        <p className="mt-0.5 text-[13px] text-gray-500">{t("rb.pickSub")}</p>
      </div>

      <div className="flex items-center justify-between rounded-full border border-gray-200 bg-gray-50 px-5 py-3">
        <span className="text-[13px] text-gray-600">{t("rb.yourCoins")}</span>
        <span className="text-[15px] font-semibold text-gray-900">
          {fmt(coins)} {t("dash.coin")}
        </span>
      </div>

      <div className="space-y-2">
        {list.map((pkg) => {
          const on = ok && selected.id === pkg.id;
          const soldOut = !!pkg.soldOut;
          const enough = coins >= pkg.price;
          return (
            <button
              key={pkg.id}
              type="button"
              disabled={soldOut}
              onClick={() => !soldOut && onSelect(pkg)}
              className={`flex w-full items-center gap-3.5 rounded-[20px] border p-3 text-left transition ${
                soldOut
                  ? "cursor-not-allowed border-gray-200 bg-gray-50"
                  : on
                  ? "border-gray-900 bg-white shadow-md ring-1 ring-gray-900"
                  : "border-gray-200 bg-white hover:border-gray-300 hover:bg-gray-50"
              }`}
            >
              <img
                src={pkg.image}
                alt=""
                className={`h-16 w-16 shrink-0 rounded-[14px] border border-gray-100 bg-gray-100 object-cover ${
                  soldOut ? "opacity-40 grayscale" : ""
                }`}
              />
              <div className={`min-w-0 flex-1 ${soldOut ? "opacity-50" : ""}`}>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-[16px] font-semibold tracking-[-0.02em] text-gray-900">
                    {t("rb.robux", { n: fmt(pkg.robux) })}
                  </p>
                  <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[11px] text-gray-600">
                    {pkg.method}
                  </span>
                </div>
                <div className="mt-1 flex flex-wrap items-baseline gap-2">
                  <span className="text-[16px] font-semibold text-gray-900">
                    {formatCoin(pkg.price)}
                  </span>
                  <span className="text-[12px] text-gray-400 line-through">
                    {formatCoin(pkg.originalPrice)}
                  </span>
                  {!soldOut && (
                    <span className="rounded-full bg-gray-900 px-2 py-0.5 text-[11px] text-white">
                      -{pkg.discount}%
                    </span>
                  )}
                </div>
                {!soldOut && (
                  <p
                    className={`mt-1 text-[12px] ${
                      enough ? "text-gray-700" : "text-gray-400"
                    }`}
                  >
                    {enough
                      ? `✓ ${t("rb.coinOk")}`
                      : t("rb.coinShort", { n: fmt(pkg.price - coins) })}
                  </p>
                )}
              </div>
              {soldOut ? (
                <span className="shrink-0 rounded-full bg-gray-900 px-2.5 py-1 text-[11px] font-medium text-white">
                  Hết hàng
                </span>
              ) : (
                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition ${
                    on ? "border-gray-900 bg-gray-900" : "border-gray-300 bg-white"
                  }`}
                >
                  {on && (
                    <CheckCircle2 size={12} className="text-white" strokeWidth={3} />
                  )}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Thẻ tóm tắt đơn */}
      <div className="overflow-hidden rounded-[24px] border border-gray-200 bg-white">
        <div className="flex items-center justify-between gap-3 border-b border-gray-200 bg-gray-50 px-5 py-4">
          <span className="min-w-0 truncate text-[16px] font-semibold text-gray-900">
            {title}
          </span>
          {ok && (
            <span className="shrink-0 rounded-full border border-gray-300 bg-white px-2.5 py-0.5 text-[11px] uppercase tracking-wide text-gray-600">
              {selected.method}
            </span>
          )}
        </div>
        {ok ? (
          <div className="space-y-3 px-5 py-4 text-[14px]">
            <div className="flex items-center justify-between gap-3">
              <span className="text-gray-600">Gói</span>
              <span className="whitespace-nowrap font-semibold text-gray-900">
                {t("rb.robux", { n: fmt(selected.robux) })}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-gray-600">Giá gốc</span>
              <span className="whitespace-nowrap text-gray-400 line-through">
                {formatCoin(selected.originalPrice)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-gray-600">Giảm giá</span>
              <span className="whitespace-nowrap text-gray-900">
                -{formatCoin(saved)}
              </span>
            </div>
          </div>
        ) : (
          <p className="px-5 py-5 text-center text-[13px] text-gray-500">
            {t("rb.pickFirst")}
          </p>
        )}
        <div className="border-t border-gray-200 bg-gray-50 px-5 py-4">
          <div className="flex items-baseline justify-between gap-3">
            <p className="text-[16px] font-semibold text-gray-900">Tổng thanh toán</p>
            <p className="whitespace-nowrap text-[22px] font-semibold tracking-[-0.03em] text-gray-900">
              {ok ? formatCoin(selected.price) : "—"}
            </p>
          </div>
          <p className="mt-0.5 text-[12px] text-gray-500">Thanh toán bằng Coin trong ví</p>
        </div>
        <div className="p-4">
          <PillButton onClick={onNext} disabled={!ok} className="h-14">
            {t("rb.next")} <ChevronRight size={17} />
          </PillButton>
        </div>
      </div>
    </div>
  );
}
