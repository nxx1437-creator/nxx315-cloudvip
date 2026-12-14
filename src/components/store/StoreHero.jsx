import React from "react";

// Đổi số v mỗi lần thay ảnh con mèo để trình duyệt tải ảnh mới thay vì dùng bản cache cũ
const MASCOT_SRC = "/store-mascot.png?v=20261214";

// Các ô vuông pixel trang trí hai bên con mèo (vị trí tính theo % chiều ngang)
const PIXELS = [
  { c: "#b66dff", l: "17%", t: 54 },
  { c: "#d97706", l: "23%", t: 70 },
  { c: "#15803d", l: "17%", t: 86 },
  { c: "#b66dff", l: "74%", t: 70 },
  { c: "#ff7ad9", l: "82%", t: 52 },
  { c: "#0a6cff", l: "78%", t: 86 },
];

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
      {PIXELS.map((p, i) => (
        <span
          key={i}
          className="pointer-events-none absolute h-3.5 w-3.5"
          style={{ left: p.l, top: p.t, backgroundColor: p.c }}
        />
      ))}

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
