import React, { useState } from "react";
import { Search } from "lucide-react";
import { RING, STAR, GEM } from "./heroDeco.js";

// Phông chữ hệ thống giống GitHub (không phải tải font, nhẹ và gọn mắt)
const SYS_FONT =
  '-apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';

// Hình trang trí 3D (ảnh đã tách nền). Lỗi ảnh thì hiện hình CSS thay thế.
function Deco({ src, imgClass, children }) {
  const [bad, setBad] = useState(false);
  if (bad) return children;
  return (
    <img
      src={src}
      alt=""
      aria-hidden="true"
      decoding="async"
      onError={() => setBad(true)}
      className={`pointer-events-none absolute h-auto object-contain ${imgClass}`}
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
      className="relative isolate overflow-hidden border-b border-slate-200 bg-gradient-to-br from-violet-100 via-indigo-50 to-sky-200 px-5 pb-7 pt-5 text-center"
    >
      {/* Hình trang trí nhỏ, nằm sát mép như ảnh mẫu: mascot là nhân vật chính */}
      <Deco src={RING} imgClass="-left-3 top-32 w-10 -rotate-12">
        <span className="pointer-events-none absolute -left-5 top-32 h-8 w-8 rounded-full border-[7px] border-violet-300/60" />
      </Deco>
      <Deco src={GEM} imgClass="right-3 top-6 w-8 rotate-6">
        <span className="pointer-events-none absolute right-6 top-8 h-4 w-4 rotate-45 rounded-md bg-gradient-to-br from-violet-400 to-sky-300 opacity-70" />
      </Deco>
      <Deco src={STAR} imgClass="right-5 top-44 w-7">
        <span className="pointer-events-none absolute -right-3 top-44 h-7 w-7 rounded-full bg-sky-300/40" />
      </Deco>

      <img
        src="/store-mascot.png"
        alt=""
        width="220"
        height="220"
        decoding="async"
        onError={(e) => {
          e.currentTarget.style.display = "none";
        }}
        className="mx-auto h-56 w-auto mix-blend-multiply"
      />

      <h1 className="mt-4 text-[26px] font-semibold leading-[1.3] text-[#24292f]">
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
          className="min-w-0 flex-1 bg-transparent px-3.5 py-1.5 text-[14px] text-[#24292f] outline-none placeholder:text-[#6e7781]"
        />
        <button
          type="submit"
          aria-label="Tìm kiếm"
          className="flex w-10 items-center justify-center border-l border-[#d0d7de] text-[#57606a] active:bg-slate-50"
        >
          <Search size={16} />
        </button>
      </form>
    </section>
  );
}
