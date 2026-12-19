import React, { useRef } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";

/* Hàng thẻ cuộn ngang kiểu app (tiêu đề + nút trái/phải).
 * Dùng ở trang chủ. Thẻ con nên bọc bằng <ShelfItem> hoặc dùng <ShortcutTile>. */

const TONE = {
  accent: "border-accent-500/30 bg-accent-500/10 text-accent-600 dark:border-accent-400/40 dark:bg-accent-400/10 dark:text-accent-400",
  violet: "border-violet-300 bg-violet-50 text-violet-600 dark:border-violet-400/40 dark:bg-violet-400/10 dark:text-violet-300",
  amber: "border-amber-300 bg-amber-50 text-amber-600 dark:border-amber-400/40 dark:bg-amber-400/10 dark:text-amber-300",
  emerald: "border-emerald-300 bg-emerald-50 text-emerald-600 dark:border-emerald-400/40 dark:bg-emerald-400/10 dark:text-emerald-300",
  rose: "border-rose-300 bg-rose-50 text-rose-600 dark:border-rose-400/40 dark:bg-rose-400/10 dark:text-rose-300",
  sky: "border-sky-300 bg-sky-50 text-sky-600 dark:border-sky-400/40 dark:bg-sky-400/10 dark:text-sky-300",
};

export function Shelf({ title, children, className = "" }) {
  const ref = useRef(null);
  const go = (d) => {
    const el = ref.current;
    if (el) el.scrollBy({ left: d * Math.max(260, el.clientWidth * 0.8), behavior: "smooth" });
  };
  return (
    <section className={className}>
      <div className="mb-3 flex items-center justify-between gap-3 px-0.5">
        <h2 className="min-w-0 flex-1 text-[24px] font-semibold leading-tight tracking-tight">{title}</h2>
        <div className="flex shrink-0 gap-2">
          <button
            type="button"
            aria-label="Previous"
            onClick={() => go(-1)}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-200 text-slate-500 transition active:scale-95 dark:bg-[#2a2a2a] dark:text-[#777]"
          >
            <ArrowLeft size={20} />
          </button>
          <button
            type="button"
            aria-label="Next"
            onClick={() => go(1)}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-900 text-white transition active:scale-95 dark:bg-[#1c1c1c]"
          >
            <ArrowRight size={20} />
          </button>
        </div>
      </div>
      <div
        ref={ref}
        className="-mx-3.5 flex snap-x snap-mandatory items-start gap-3 overflow-x-auto scroll-pl-3.5 px-3.5 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {children}
      </div>
    </section>
  );
}

/* Bọc một thẻ có sẵn (StatCard, LineCard...) thành một ô trong hàng cuộn */
export function ShelfItem({ children }) {
  return <div className="w-[86vw] max-w-[380px] shrink-0 snap-start">{children}</div>;
}

/* Ô lối tắt: biểu tượng ở trên, tên + mô tả ở dưới */
export function ShortcutTile({ icon: Icon, title, sub, tone = "accent", onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex h-[168px] w-[200px] shrink-0 snap-start flex-col justify-between rounded-3xl border border-slate-200 bg-white p-4 text-left text-slate-900 shadow-sm transition active:scale-[0.98] dark:border-white/15 dark:bg-[#131313] dark:text-white dark:shadow-none"
    >
      <span className={`flex h-11 w-11 items-center justify-center rounded-2xl border ${TONE[tone]}`}>
        <Icon size={22} />
      </span>
      <span className="block min-w-0">
        <span className="block truncate text-[18px] font-semibold tracking-tight">{title}</span>
        <span className="mt-0.5 block truncate text-[13px] text-slate-500 dark:text-[#9b9b9b]">{sub}</span>
      </span>
    </button>
  );
}
