import React from "react";
import { Search } from "lucide-react";

export default function StoreHero({ value, onChange }) {
  return (
    <section className="relative isolate overflow-hidden border-b border-slate-200 bg-gradient-to-br from-violet-100 via-indigo-50 to-sky-200 px-4 pb-5 pt-5">
      <span className="pointer-events-none absolute -right-5 -top-5 h-20 w-20 rounded-full border-[10px] border-violet-300/50" />

      <div className="flex items-center gap-3">
        <img
          src="/store-mascot.png"
          alt=""
          width="96"
          height="96"
          decoding="async"
          onError={(e) => {
            e.currentTarget.style.display = "none";
          }}
          className="h-24 w-24 shrink-0 object-contain mix-blend-multiply"
        />
        <div className="min-w-0">
          <h1 className="text-[22px] font-extrabold leading-tight text-slate-900">
            Cửa hàng
          </h1>
          <p className="mt-1 text-[13.5px] leading-5 text-slate-600">
            Dùng Coin đổi Robux, Kim Cương, Quân Huy.
          </p>
        </div>
      </div>

      <div className="mt-4 flex overflow-hidden rounded-xl border border-slate-300 bg-white">
        <input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Tìm game..."
          className="min-w-0 flex-1 bg-transparent px-4 py-3 text-[15px] text-slate-900 outline-none placeholder:text-slate-400"
        />
        <span className="flex w-12 items-center justify-center border-l border-slate-200 text-slate-500">
          <Search size={18} />
        </span>
      </div>
    </section>
  );
}
