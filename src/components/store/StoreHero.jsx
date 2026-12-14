import React from "react";
import { Search } from "lucide-react";

const CSS = `@keyframes storeFloat{0%,100%{transform:translateY(0)}50%{transform:translateY(-8px)}}`;

export default function StoreHero({ value, onChange }) {
  return (
    <section className="relative isolate overflow-hidden border-b border-slate-200 bg-gradient-to-br from-violet-100 via-indigo-50 to-sky-200 px-5 pb-7 pt-6 text-center">
      <style>{CSS}</style>

      {/* hình trang trí */}
      <span className="pointer-events-none absolute -left-5 top-14 h-12 w-12 rounded-full border-[10px] border-violet-300/60" />
      <span className="pointer-events-none absolute right-6 top-8 h-5 w-5 rotate-45 rounded-md bg-gradient-to-br from-violet-400 to-sky-300 opacity-70" />
      <span className="pointer-events-none absolute -right-4 top-28 h-10 w-10 rounded-full bg-sky-300/40" />

      <img
        src="/store-mascot.png"
        alt=""
        width="160"
        height="160"
        decoding="async"
        onError={(e) => {
          e.currentTarget.style.display = "none";
        }}
        className="mx-auto h-40 w-auto mix-blend-multiply"
        style={{ animation: "storeFloat 3s ease-in-out infinite" }}
      />

      <h1 className="mt-3 text-[26px] font-extrabold leading-tight text-slate-900">
        Nạp game nhanh,
        <br />
        giá tốt mỗi ngày.
      </h1>
      <p className="mx-auto mt-2 max-w-xs text-[14px] leading-5 text-slate-500">
        Đổi Coin lấy Robux, Kim Cương, Quân Huy... chỉ vài bước.
      </p>

      <div className="mx-auto mt-5 flex max-w-md overflow-hidden rounded-xl border border-slate-300 bg-white">
        <input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Tìm game, gói nạp..."
          className="min-w-0 flex-1 bg-transparent px-4 py-3 text-[15px] text-slate-900 outline-none placeholder:text-slate-400"
        />
        <span className="flex w-12 items-center justify-center border-l border-slate-200 text-slate-500">
          <Search size={18} />
        </span>
      </div>
    </section>
  );
}
