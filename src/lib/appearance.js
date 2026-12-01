// Cài đặt giao diện cá nhân (hình nền, hiệu ứng rơi, âm thanh) — lưu trên thiết bị của người dùng.
const KEY = "nxx_appearance_v1";

const DEFAULTS = {
  bg_url: "",
  click_sound: true,
  music: false,
  fx: { sakura: false, leaf: false, maple: false, snow: false },
};

function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || "null");
    return { ...DEFAULTS, ...(raw || {}), fx: { ...DEFAULTS.fx, ...((raw && raw.fx) || {}) } };
  } catch {
    return JSON.parse(JSON.stringify(DEFAULTS));
  }
}

let state = load();
const listeners = new Set();

export function getAppearance() {
  return state;
}

export function setAppearance(patch) {
  state = { ...state, ...patch, fx: { ...state.fx, ...((patch && patch.fx) || {}) } };
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {}
  listeners.forEach((fn) => fn(state));
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

// Chỉ nhận link https hợp lệ. Trả về link đã chuẩn hóa, hoặc "" nếu không hợp lệ.
export function isSafeImageUrl(input) {
  try {
    if (!input || input.length > 2000) return "";
    const u = new URL(input);
    return u.protocol === "https:" ? u.href : "";
  } catch {
    return "";
  }
}

// Thử tải ảnh (cách tải giống hệt lúc hiển thị nền, không ép bỏ referrer).
export function checkImage(url) {
  return new Promise((resolve) => {
    const img = new Image();
    const timer = setTimeout(() => resolve(false), 12000);
    img.onload = () => {
      clearTimeout(timer);
      resolve(true);
    };
    img.onerror = () => {
      clearTimeout(timer);
      resolve(false);
    };
    img.src = url;
  });
}
