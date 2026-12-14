import React, { useState } from "react";
import { RING, STAR, GEM } from "./heroDeco.js";

// Font Inter: sạch, hiện đại, hỗ trợ đầy đủ dấu tiếng Việt
const FONT_URL =
  "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap&subset=vietnamese";
const FONT = "'Inter',system-ui,-apple-system,'Segoe UI',sans-serif";

// Đổi số v mỗi lần thay ảnh con mèo để trình duyệt tải ảnh mới thay vì dùng bản cache cũ
const MASCOT_SRC = "/store-mascot.png?v=20261214";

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
      style={{ fontFamily: FONT }}
      className="relative isolate overflow-hidden bg-gradient-to-br from-violet-100 via-indigo-50 to-sky-200 px-5 pb-8 pt-6 text-center"
    >
      <link rel="stylesheet" href={FONT_URL} />

      <Deco src={RING} imgClass="-left-3 top-24 w-10 -rotate-12">
        <span className="pointer-events-none absolute -left-4 top-24 h-8 w-8 rounded-full border-[7px] border-violet-300/60" />
      </Deco>
      <Deco src={GEM} imgClass="right-3 top-3 w-9 rotate-6">
        <span className="pointer-events-none absolute right-5 top-4 h-4 w-4 rotate-45 rounded-md bg-gradient-to-br from-violet-400 to-sky-300 opacity-70" />
      </Deco>
      <Deco src={STAR} imgClass="right-6 top-40 w-8">
        <span className="pointer-events-none absolute -right-3 top-40 h-7 w-7 rounded-full bg-sky-300/40" />
      </Deco>

      {/* Con mèo ở giữa phía trên */}
      <img
        src={MASCOT_SRC}
        alt=""
        width="220"
        height="220"
        decoding="async"
        onError={(e) => {
          e.currentTarget.style.display = "none";
        }}
        className="mx-auto mb-4 block h-44 w-44 object-contain"
      />

      {/* Tiêu đề + mô tả căn giữa */}
      <h1
        style={{ fontFamily: FONT, fontWeight: 700, letterSpacing: "-0.03em" }}
        className="text-[28px] leading-tight text-slate-900"
      >
        Cửa hàng Nxx315
      </h1>
      <p
        style={{ fontFamily: FONT, fontWeight: 400, letterSpacing: "-0.005em" }}
        className="mx-auto mt-3 max-w-sm text-[15px] leading-[1.65] text-slate-600"
      >
        Có Coin là đổi được Robux, Kim Cương Free Fire, Quân Huy Liên Quân, Thỏi Vàng Play Together. Nhập ID, bấm đổi, chờ nhận.
      </p>
    </section>
  );
}
