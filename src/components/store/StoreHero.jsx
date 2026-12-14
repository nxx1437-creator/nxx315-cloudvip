import React, { useState } from "react";
import { RING, STAR, GEM } from "./heroDeco.js";

// Đổi số v mỗi lần thay ảnh con mèo để trình duyệt tải ảnh mới thay vì dùng bản cache cũ
const MASCOT_SRC = "/store-mascot.png?v=20261214";

// Vạch màu ngang đáy hero
const STRIPE = [
  "#0a6cff",
  "#16a34a",
  "#0a6cff",
  "#c4a5ff",
  "#ff7ad9",
  "#15803d",
];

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
    <section
      aria-hidden="true"
      className="relative isolate h-44 overflow-hidden bg-gradient-to-br from-violet-100 via-indigo-50 to-sky-200"
    >
      <Deco src={RING} imgClass="-left-3 top-16 w-12 -rotate-12">
        <span className="pointer-events-none absolute -left-4 top-16 h-9 w-9 rounded-full border-[8px] border-violet-300/60" />
      </Deco>
      <Deco src={GEM} imgClass="right-4 top-4 w-10 rotate-6">
        <span className="pointer-events-none absolute right-6 top-5 h-5 w-5 rotate-45 rounded-md bg-gradient-to-br from-violet-400 to-sky-300 opacity-70" />
      </Deco>
      <Deco src={STAR} imgClass="right-5 top-24 w-9">
        <span className="pointer-events-none absolute right-5 top-24 h-8 w-8 rounded-full bg-sky-300/40" />
      </Deco>

      {/* Con mèo ló lên từ mép dưới, nhìn xuống các gói bên dưới */}
      <img
        src={MASCOT_SRC}
        alt=""
        width="220"
        height="220"
        decoding="async"
        onError={(e) => {
          e.currentTarget.style.display = "none";
        }}
        className="absolute bottom-0 left-1/2 block h-44 w-44 -translate-x-1/2 translate-y-4 object-contain"
      />

      {/* Vạch màu che phần dưới của con mèo */}
      <div className="absolute inset-x-0 bottom-0 z-10 flex h-1.5 bg-white">
        {STRIPE.map((c, i) => (
          <span key={i} className="h-full flex-1" style={{ backgroundColor: c }} />
        ))}
      </div>
    </section>
  );
}
