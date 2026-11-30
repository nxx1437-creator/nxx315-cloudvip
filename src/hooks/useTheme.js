import { useEffect, useCallback } from "react";

import { supabase } from "../lib/supabaseClient.js";
import { applySiteAccent, markAccentPicked, isAccentPicked } from "../lib/siteAccent.js";
import "../lib/gameSkin.js"; // bật skin game thủ cho mọi trang trừ trang giới thiệu
import useProfile from "./useProfile.js";

// Mặc định giao diện TỐI (game thủ); người dùng vẫn đổi được sang sáng/theo hệ thống
const DEFAULT_MODE = "dark";

function applyThemeMode(mode) {
  const root = document.documentElement;

  const resolved =
    mode === "system"
      ? window.matchMedia("(prefers-color-scheme: dark)").matches
        ? "dark"
        : "light"
      : mode;

  if (resolved === "dark") {
    root.classList.add("dark");
  } else {
    root.classList.remove("dark");
  }
}

function applyAccentColor(color) {
  document.documentElement.setAttribute("data-accent", color || "green");
}

// Màu đang dùng: chưa chọn gì thì là Xanh lá (đúng với giao diện web hiện tại)
function resolveAccent(profileAccent) {
  if (isAccentPicked()) {
    try {
      return localStorage.getItem("accent_color") || profileAccent || "green";
    } catch {
      return profileAccent || "green";
    }
  }
  return profileAccent === "purple" ? "purple" : "green";
}

export default function useTheme() {
  const { profile, setProfile } = useProfile();

  useEffect(() => {
    const mode =
      profile?.theme_mode || localStorage.getItem("theme_mode") || DEFAULT_MODE;
    const accent = resolveAccent(profile?.accent_color);

    applyThemeMode(mode);
    applyAccentColor(accent);
    applySiteAccent(profile?.accent_color);

    if (mode !== "system") return;

    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    const handleChange = () => applyThemeMode("system");

    mediaQuery.addEventListener("change", handleChange);
    return () => mediaQuery.removeEventListener("change", handleChange);
  }, [profile?.theme_mode, profile?.accent_color]);

  const setThemeMode = useCallback(
    async (mode) => {
      applyThemeMode(mode);
      localStorage.setItem("theme_mode", mode);
      setProfile((prev) => ({ ...prev, theme_mode: mode }));

      if (profile?.id) {
        await supabase
          .from("profiles")
          .update({ theme_mode: mode })
          .eq("id", profile.id);
      }
    },
    [profile?.id, setProfile]
  );

  const setAccentColor = useCallback(
    async (color) => {
      markAccentPicked(color); // ghi nhớ là người dùng đã chủ động chọn → đổi màu cả web
      applyAccentColor(color);
      applySiteAccent(color);
      setProfile((prev) => ({ ...prev, accent_color: color }));

      if (profile?.id) {
        await supabase
          .from("profiles")
          .update({ accent_color: color })
          .eq("id", profile.id);
      }
    },
    [profile?.id, setProfile]
  );

  return {
    themeMode: profile?.theme_mode || DEFAULT_MODE,
    accentColor: resolveAccent(profile?.accent_color),
    setThemeMode,
    setAccentColor,
  };
}
