import React from "react";

// Ảnh con mèo nhìn thẳng (WebP trong suốt, ~27 KB). Đổi số v khi thay ảnh để tránh cache cũ.
const MASCOT_SRC = "/store-mascot.webp?v=20261214";
// Nếu chưa có file .webp thì tạm dùng ảnh cũ
const MASCOT_FALLBACK = "/store-mascot.png?v=20261214";

// Vạch màu ngang đáy hero
const STRIPE = [
  "#0a6cff",
  "#16a34a",
  "#0a6cff",
  "#c4a5ff",
  "#ff7ad9",
  "#15803d",
];

export default function StoreHero() {
  return (
    <section
      aria-hidden="true"
      className="relative isolate h-44 overflow-hidden bg-gradient-to-br from-violet-100 via-indigo-50 to-sky-200"
    >
      {/* Con mèo ló lên từ mép dưới, nhìn thẳng xuống các gói bên dưới */}
      <img
        src={MASCOT_SRC}
        alt=""
        width="520"
        height="406"
        decoding="async"
        onError={(e) => {
          const el = e.currentTarget;
          if (el.dataset.fb) {
            el.style.display = "none";
            return;
          }
          el.dataset.fb = "1";
          el.src = MASCOT_FALLBACK;
        }}
        className="absolute bottom-0 left-1/2 block h-auto w-52 -translate-x-1/2 translate-y-3"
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
