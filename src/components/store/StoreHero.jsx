import React, { useEffect, useRef } from "react";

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

// Độ quay đầu tối đa khi theo ngón tay / chuột. Tăng số để quay mạnh hơn.
const MAX_YAW = 16; // quay trái/phải (độ)
const MAX_PITCH = 11; // ngẩng/cúi (độ)
const MAX_SHIFT = 8; // dịch ngang (px)
const EASE = 0.14; // 0.05 = chậm mượt, 0.3 = bám nhanh
const IDLE_MS = 2500; // không chạm sau bao lâu thì quay về giữa

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

const poseOf = (x, y) =>
  `translateX(-50%) translateY(12px) perspective(700px) rotateY(${(x * MAX_YAW).toFixed(2)}deg) rotateX(${(-y * MAX_PITCH).toFixed(2)}deg) translate3d(${(x * MAX_SHIFT).toFixed(2)}px, ${(y * 4).toFixed(2)}px, 0)`;

export default function StoreHero() {
  const sectionRef = useRef(null);
  const imgRef = useRef(null);

  useEffect(() => {
    const sec = sectionRef.current;
    const img = imgRef.current;
    if (!sec || !img) return undefined;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      return undefined;
    }

    const target = { x: 0, y: 0 };
    const cur = { x: 0, y: 0 };
    let raf = 0;
    let idle = 0;

    const draw = () => {
      cur.x += (target.x - cur.x) * EASE;
      cur.y += (target.y - cur.y) * EASE;
      img.style.transform = poseOf(cur.x, cur.y);
      const moving =
        Math.abs(target.x - cur.x) > 0.002 || Math.abs(target.y - cur.y) > 0.002;
      raf = moving ? requestAnimationFrame(draw) : 0;
    };
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(draw);
    };

    const aim = (px, py) => {
      const r = sec.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height * 0.55;
      target.x = clamp((px - cx) / (window.innerWidth * 0.5), -1, 1);
      target.y = clamp((py - cy) / (window.innerHeight * 0.5), -1, 1);
      kick();
      clearTimeout(idle);
      idle = setTimeout(() => {
        target.x = 0;
        target.y = 0;
        kick();
      }, IDLE_MS);
    };

    const onPointer = (e) => aim(e.clientX, e.clientY);
    const onTouch = (e) => {
      const t = e.touches && e.touches[0];
      if (t) aim(t.clientX, t.clientY);
    };

    window.addEventListener("pointermove", onPointer, { passive: true });
    window.addEventListener("pointerdown", onPointer, { passive: true });
    window.addEventListener("touchstart", onTouch, { passive: true });
    window.addEventListener("touchmove", onTouch, { passive: true });

    return () => {
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("pointerdown", onPointer);
      window.removeEventListener("touchstart", onTouch);
      window.removeEventListener("touchmove", onTouch);
      clearTimeout(idle);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      aria-hidden="true"
      className="relative isolate h-44 overflow-hidden bg-gradient-to-br from-violet-100 via-indigo-50 to-sky-200"
    >
      {/* Con mèo ló lên từ mép dưới, quay đầu theo ngón tay / chuột */}
      <img
        ref={imgRef}
        src={MASCOT_SRC}
        alt=""
        width="520"
        height="406"
        decoding="async"
        draggable="false"
        onError={(e) => {
          const el = e.currentTarget;
          if (el.dataset.fb) {
            el.style.display = "none";
            return;
          }
          el.dataset.fb = "1";
          el.src = MASCOT_FALLBACK;
        }}
        style={{ transform: poseOf(0, 0), willChange: "transform" }}
        className="absolute bottom-0 left-1/2 block h-auto w-52 select-none"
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
