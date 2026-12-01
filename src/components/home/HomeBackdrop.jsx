import React, { useEffect } from "react";

const CSS = `
  .duck-home .dcard, .duck-home .bg-white:not(.fixed):not(.shadow-xl):not(.shadow-2xl) { background-color: rgb(12 18 25 / var(--card-a, 1)) !important; border-color: rgb(255 255 255 / 0.1) !important; }
  .duck-home .cv { content-visibility: auto; contain-intrinsic-size: auto 220px; }
`;

/* Luôn dùng giao diện tối khi trang đang mở; rời trang thì trả về đúng chế độ đã chọn */
export function useForceDark() {
  useEffect(() => {
    const el = document.documentElement;
    const force = () => {
      if (!el.classList.contains("dark")) el.classList.add("dark");
    };
    force();
    const mo = new MutationObserver(force);
    mo.observe(el, { attributes: true, attributeFilter: ["class"] });
    return () => {
      mo.disconnect();
      let mode = "light";
      try {
        mode = localStorage.getItem("theme_mode") || "light";
      } catch {}
      const dark =
        mode === "dark" ||
        (mode === "system" &&
          window.matchMedia &&
          window.matchMedia("(prefers-color-scheme: dark)").matches);
      el.classList.toggle("dark", dark);
    };
  }, []);
}

/* Lớp ảnh nền + CSS thẻ bán trong suốt. Root của trang phải có class "duck-home isolate" */
export default function HomeBackdrop({ bg }) {
  return (
    <>
      <style>{CSS}</style>
      {bg && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 -z-10"
          style={{
            backgroundImage: `linear-gradient(rgba(0,0,0,.28),rgba(0,0,0,.28)),url("${bg.url}")`,
            backgroundSize: "cover",
            backgroundPosition: "center",
            transform: "translateZ(0)",
          }}
        />
      )}
    </>
  );
}
