import React, { useState } from "react";
import { Search } from "lucide-react";

// Phông chữ hệ thống giống GitHub (không phải tải font, nhẹ và gọn mắt)
const SYS_FONT =
  '-apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';

// Hình trang trí: có ảnh 3D trong /public thì hiện ảnh, chưa có thì hiện hình CSS thay thế.
function Deco({ src, imgClass, children }) {
  const [bad, setBad] = useState(false);
  if (bad) return children;
  return (
    <img
      src={src}
      alt=""
      aria-hidden="true"
      loading="lazy"
      decoding="async"
      onError={() => setBad(true)}
      className={`pointer-events-none absolute object-contain mix-blend-multiply ${imgClass}`}
    />
  );
}

export default function StoreHero({ value, onChange }) {
  const submit = (e) => {
    e.preventDefault();
    if (document.activeElement) document.activeElement.blur();
  };

  return (
    <section
      style={{ fontFamily: SYS_FONT }}
      className="relative isolate overflow-hidden border-b border-slate-200 bg-gradient-to-br from-violet-100 via-indigo-50 to-sky-200 px-5 pb-7 pt-6 text-center"
    >
      {/* Vòng tròn (bên trái) */}
      <Deco src="/store-ring.png" imgClass="-left-3 top-16 h-14 w-14">
        <span className="pointer-events-none absolute -left-5 top-16 h-12 w-12 rounded-full border-[10px] border-violet-300/60" />
      </Deco>
      {/* Kim cương (góc trên phải) */}
      <Deco src="/store-gem.png" imgClass="right-4 top-6 h-12 w-12">
        <span className="pointer-events-none absolute right-6 top-8 h-5 w-5 rotate-45 rounded-md bg-gradient-to-br from-violet-400 to-sky-300 opacity-70" />
      </Deco>
      {/* Ngôi sao (bên phải) */}
      <Deco src="/store-star.png" imgClass="-right-1 top-28 h-14 w-14">
        <span className="pointer-events-none absolute -right-4 top-28 h-10 w-10 rounded-full bg-sky-300/40" />
      </Deco>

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
      />

      <h1 className="mt-5 text-[26px] font-semibold leading-[1.3] text-[#24292f]">
        Cửa hàng Nxx315
      </h1>
      <p className="mx-auto mt-2 max-w-xs text-[16px] font-normal leading-6 text-[#57606a]">
        Dùng Coin đổi Robux, Kim Cương, Quân Huy.
      </p>

      <form
        onSubmit={submit}
        className="mx-auto mt-5 flex max-w-md overflow-hidden rounded-md border border-[#d0d7de] bg-white"
      >
        <input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Tìm kiếm game, Robux, Kim Cương..."
          enterKeyHint="search"
          style={{ fontFamily: SYS_FONT }}
          className="min-w-0 flex-1 bg-transparent px-4 py-3 text-[15px] text-[#24292f] outline-none placeholder:text-[#6e7781]"
        />
        <button
          type="submit"
          aria-label="Tìm kiếm"
          className="flex w-12 items-center justify-center border-l border-[#d0d7de] text-[#57606a] active:bg-slate-50"
        >
          <Search size={18} />
        </button>
      </form>
    </section>
  );
}
