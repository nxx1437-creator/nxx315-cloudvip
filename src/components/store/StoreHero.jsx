import React, { useState } from "react";
import { RING, STAR, GEM } from "./heroDeco.js";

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

export default function StoreHero() {
  return (
    <section className="relative isolate overflow-hidden bg-gradient-to-br from-violet-100 via-indigo-50 to-sky-200 px-4 py-5">
      <Deco src={RING} imgClass="-left-3 bottom-3 w-10 -rotate-12">
        <span className="pointer-events-none absolute -left-4 bottom-3 h-8 w-8 rounded-full border-[7px] border-violet-300/60" />
      </Deco>
      <Deco src={GEM} imgClass="right-3 top-3 w-8 rotate-6">
        <span className="pointer-events-none absolute right-5 top-4 h-4 w-4 rotate-45 rounded-md bg-gradient-to-br from-violet-400 to-sky-300 opacity-70" />
      </Deco>
      <Deco src={STAR} imgClass="right-4 bottom-3 w-7">
        <span className="pointer-events-none absolute -right-3 bottom-3 h-7 w-7 rounded-full bg-sky-300/40" />
      </Deco>

      <div className="flex items-center gap-3">
        {/* Con mèo bên trái, nghiêng nhẹ về phía phần giới thiệu */}
        <img
          src="/store-mascot.png"
          alt=""
          width="150"
          height="150"
          decoding="async"
          onError={(e) => {
            e.currentTarget.style.display = "none";
          }}
          style={{ transform: "rotate(6deg)" }}
          className="h-36 w-36 shrink-0 object-contain mix-blend-multiply"
        />

        {/* Phần giới thiệu */}
        <div className="min-w-0 pr-6">
          <h1 className="text-[20px] font-bold leading-tight text-slate-900">
            Cửa hàng Nxx315
          </h1>
          <p className="mt-1.5 text-[13.5px] leading-5 text-slate-600">
            Có Coin là đổi được Robux, Kim Cương Free Fire, Quân Huy Liên Quân, Thỏi Vàng Play Together. Nhập ID, bấm đổi, chờ nhận.
          </p>
        </div>
      </div>
    </section>
  );
}
