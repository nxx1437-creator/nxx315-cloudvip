// Cài đặt giao diện cá nhân (hình nền, hiệu ứng rơi, âm thanh) — lưu trên thiết bị của người dùng.
const KEY = "nxx_appearance_v1";

// Link file nhạc nền (mp3). Để trống thì ẩn dòng "Nhạc nền" trong cài đặt.
export const MUSIC_URL = "";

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

// Thử tải ảnh trước khi lưu để tránh lưu link hỏng.
export function checkImage(url) {
  return new Promise((resolve) => {
    const img = new Image();
    const timer = setTimeout(() => resolve(false), 8000);
    img.onload = () => {
      clearTimeout(timer);
      resolve(true);
    };
    img.onerror = () => {
      clearTimeout(timer);
      resolve(false);
    };
    img.referrerPolicy = "no-referrer";
    img.src = url;
  });
}
