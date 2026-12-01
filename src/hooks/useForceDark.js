import { useEffect } from "react";

// Trang dùng giao diện ĐEN cố định (như ảnh mẫu). Rời trang thì trả về đúng chế độ đã chọn.
export default function useForceDark() {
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
