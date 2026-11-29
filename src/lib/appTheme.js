import { useCallback, useEffect, useState } from "react";

import { supabase } from "./supabaseClient.js";
import { applySiteAccent } from "./siteAccent.js";

// Chế độ giao diện trắng / đen cho toàn web.
// Dùng chung khóa "theme_mode" và cột profiles.theme_mode với hooks/useTheme.js (trang Hồ sơ),
// nên chọn ở đâu cũng ăn khớp. Chưa chọn gì thì mặc định là TRẮNG như hiện tại.
// (CSS giao diện đen nằm ở src/styles/darkMode.css, được nạp từ src/index.css)
const KEY = "theme_mode"; // "light" | "dark" | "system"
const DARK_Q = "(prefers-color-scheme: dark)";

function readMode() {
  try {
    return localStorage.getItem(KEY) || "light";
  } catch {
    return "light";
  }
}

function isDarkMode(mode) {
  if (mode === "system") {
    return typeof window !== "undefined" && !!window.matchMedia && window.matchMedia(DARK_Q).matches;
  }
  return mode === "dark";
}

function applyMode(mode) {
  document.documentElement.classList.toggle("dark", isDarkMode(mode));
}

export async function setThemeMode(mode) {
  try {
    localStorage.setItem(KEY, mode);
  } catch {
    /* bỏ qua */
  }
  applyMode(mode);

  // lưu vào hồ sơ để đăng nhập máy khác vẫn giữ lựa chọn
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      await supabase.from("profiles").update({ theme_mode: mode }).eq("id", user.id);
    }
  } catch {
    /* bỏ qua */
  }
}

// Áp dụng ngay khi file này được tải (trước khi trang vẽ) để khỏi nháy màu
if (typeof document !== "undefined") {
  applyMode(readMode());
  applySiteAccent(); // màu giao diện (Xanh dương / Tím) đã chọn
}

// Đọc trạng thái từ class trên <html> nên luôn khớp, kể cả khi đổi ở trang Hồ sơ
export function useAppTheme() {
  const [dark, setDark] = useState(() =>
    typeof document !== "undefined" ? document.documentElement.classList.contains("dark") : false
  );

  useEffect(() => {
    const el = document.documentElement;
    const sync = () => setDark(el.classList.contains("dark"));
    sync();
    const mo = new MutationObserver(sync);
    mo.observe(el, { attributes: true, attributeFilter: ["class"] });
    return () => mo.disconnect();
  }, []);

  const toggle = useCallback(() => {
    setThemeMode(document.documentElement.classList.contains("dark") ? "light" : "dark");
  }, []);

  return { dark, toggle, setMode: setThemeMode };
}
