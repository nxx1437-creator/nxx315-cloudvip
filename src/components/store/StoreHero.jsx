import React, { useEffect, useRef, useState } from "react";

// Ảnh con mèo tách 2 lớp: nền (không có tròng đen) + tròng đen, để mắt đảo theo ngón tay.
// Đổi số v khi thay ảnh để tránh cache cũ.
const BASE_SRC = "/store-mascot-base.webp?v=20261214b";
const PUPIL_SRC = "/store-mascot-pupils.webp?v=20261214b";
// Ảnh nguyên con (mắt đứng yên) dùng tạm khi 2 file trên chưa có
const LEGACY_SRC = "/store-mascot.webp?v=20261214";
const LEGACY_FALLBACK = "/store-mascot.png?v=20261214";

// Vạch màu ngang đáy hero
const STRIPE = [
  "#0a6cff",
  "#16a34a",
  "#0a6cff",
  "#c4a5ff",
  "#ff7ad9",
  "#15803d",
];

// Đầu quay nhẹ theo ngón tay
const MAX_YAW = 8; // độ
const MAX_PITCH = 6; // độ
const MAX_SHIFT = 4; // px
// Tròng đen dịch tối đa (tính theo % kích thước ảnh, trong giới hạn lòng trắng mắt)
const PUP = { left: 1.7, right: 0.9, up: 1.2, down: 1.4 };
const EASE_HEAD = 0.12; // 0.05 = chậm mượt, 0.3 = bám nhanh
const EASE_EYES = 0.3;
const IDLE_MS = 2500; // không chạm sau bao lâu thì quay về giữa

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

const headPose = (x, y) =>
  `translateX(-50%) translateY(12px) perspective(700px) rotateY(${(x * MAX_YAW).toFixed(2)}deg) rotateX(${(-y * MAX_PITCH).toFixed(2)}deg) translate3d(${(x * MAX_SHIFT).toFixed(2)}px, ${(y * 2).toFixed(2)}px, 0)`;

const pupilPose = (x, y) => {
  const dx = x < 0 ? x * PUP.left : x * PUP.right;
  const dy = y < 0 ? y * PUP.up : y * PUP.down;
  return `translate(${dx.toFixed(3)}%, ${dy.toFixed(3)}%)`;
};

export default function StoreHero() {
  const sectionRef = useRef(null);
  const headRef = useRef(null);
  const pupilRef = useRef(null);
  const [layered, setLayered] = useState(false);

  // Chỉ dùng bản 2 lớp khi cả 2 file đã tải được
  useEffect(() => {
    let alive = true;
    let ok = 0;
    [BASE_SRC, PUPIL_SRC].forEach((src) => {
      const im = new Image();
      im.onload = () => {
        ok += 1;
        if (alive && ok === 2) setLayered(true);
      };
      im.src = src;
    });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    const sec = sectionRef.current;
    const head = headRef.current;
    if (!sec || !head) return undefined;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      return undefined;
    }

    const target = { x: 0, y: 0 };
    const hd = { x: 0, y: 0 };
    const ey = { x: 0, y: 0 };
    let raf = 0;
    let idle = 0;

    const draw = () => {
      hd.x += (target.x - hd.x) * EASE_HEAD;
      hd.y += (target.y - hd.y) * EASE_HEAD;
      ey.x += (target.x - ey.x) * EASE_EYES;
      ey.y += (target.y - ey.y) * EASE_EYES;
      head.style.transform = headPose(hd.x, hd.y);
      if (pupilRef.current) {
        pupilRef.current.style.transform = pupilPose(ey.x, ey.y);
      }
      const moving =
        Math.abs(target.x - hd.x) > 0.002 ||
        Math.abs(target.y - hd.y) > 0.002 ||
        Math.abs(target.x - ey.x) > 0.002 ||
        Math.abs(target.y - ey.y) > 0.002;
      raf = moving ? requestAnimationFrame(draw) : 0;
    };
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(draw);
    };

    const aim = (px, py) => {
      const r = sec.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height * 0.55;
      target.x = clamp((px - cx) / (window.innerWidth * 0.45), -1, 1);
      target.y = clamp((py - cy) / (window.innerHeight * 0.45), -1, 1);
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
      {/* Con mèo ló lên từ mép dưới: đầu quay nhẹ, mắt đảo theo ngón tay / chuột */}
      <div
        ref={headRef}
        style={{ transform: headPose(0, 0), willChange: "transform" }}
        className="absolute bottom-0 left-1/2 w-52 select-none"
      >
        {layered ? (
          <>
            <img
              src={BASE_SRC}
              alt=""
              width="520"
              height="406"
              decoding="async"
              draggable="false"
              className="block h-auto w-full"
            />
            <img
              ref={pupilRef}
              src={PUPIL_SRC}
              alt=""
              width="520"
              height="406"
              decoding="async"
              draggable="false"
              style={{ transform: pupilPose(0, 0), willChange: "transform" }}
              className="absolute inset-0 h-full w-full"
            />
          </>
        ) : (
          <img
            src={LEGACY_SRC}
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
              el.src = LEGACY_FALLBACK;
            }}
            className="block h-auto w-full"
          />
        )}
      </div>

      {/* Vạch màu che phần dưới của con mèo */}
      <div className="absolute inset-x-0 bottom-0 z-10 flex h-1.5 bg-white">
        {STRIPE.map((c, i) => (
          <span key={i} className="h-full flex-1" style={{ backgroundColor: c }} />
        ))}
      </div>
    </section>
  );
}
