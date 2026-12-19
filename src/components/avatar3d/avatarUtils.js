// src/components/avatar3d/avatarUtils.js — hàm nhỏ dùng chung, KHÔNG import three (để trang hồ sơ không phải tải thư viện 3D khi chưa có nhân vật)

// chỉ cho phép file cùng site (/models/...) hoặc https
export function safeModelUrl(u) {
  if (typeof u !== "string") return null;
  const s = u.trim();
  if (s.startsWith("/models/") && !s.includes("..")) return s;
  if (/^https:\/\/[^\s]+$/i.test(s)) return s;
  return null;
}

const TOON_KEYS = ["skin", "hair", "shirt", "pants", "shoes", "face", "hairStyle", "hat", "outfit", "bottom"];

// avatar_config có phải cấu hình nhân vật chibi (tự dựng bằng code) không
export function hasToonConfig(c) {
  return !!c && typeof c === "object" && TOON_KEYS.some((k) => c[k] != null);
}
