import { registerSW } from "virtual:pwa-register";

let updateFn = null;
let ready = false;
const listeners = new Set();

const HARD_KEY = "hard_refresh_at";
const HARD_GAP_MS = 2 * 60 * 1000;

// Xóa service worker + cache rồi tải lại -> chắc chắn lấy bản mới từ mạng.
// Chặn lặp: tối đa 1 lần / 2 phút. Không chạy khi mất mạng (để khỏi mất cache offline).
export async function hardRefresh() {
  if (typeof navigator !== "undefined" && navigator.onLine === false) return false;
  try {
    const last = +sessionStorage.getItem(HARD_KEY) || 0;
    if (Date.now() - last < HARD_GAP_MS) return false;
    sessionStorage.setItem(HARD_KEY, String(Date.now()));
  } catch {}
  try {
    const regs = (await navigator.serviceWorker?.getRegistrations?.()) || [];
    await Promise.all(regs.map((r) => r.unregister()));
    if (window.caches) {
      const keys = await caches.keys();
      await Promise.all(keys.map((k) => caches.delete(k)));
    }
  } catch {}
  window.location.reload();
  return true;
}

const CHUNK_ERR =
  /dynamically imported module|Importing a module script failed|Loading chunk|Failed to fetch dynamically/i;

export function initUpdater() {
  updateFn = registerSW({
    immediate: true,
    onNeedRefresh() {
      ready = true;
      listeners.forEach((f) => f());
    },
    onRegisteredSW(_, reg) {
      // Hỏi SW mới mỗi 60s → tải ngầm bản mới
      if (reg) setInterval(() => reg.update().catch(() => {}), 60000);
    },
    onRegisterError: (e) => console.error(e),
  });

  // File JS cũ đã bị xoá sau khi deploy -> trang bị kẹt loading. Tự lấy bản mới.
  window.addEventListener("vite:preloadError", (e) => {
    e.preventDefault();
    hardRefresh();
  });
  window.addEventListener("unhandledrejection", (e) => {
    const msg = String(e?.reason?.message || e?.reason || "");
    if (CHUNK_ERR.test(msg)) hardRefresh();
  });
}
export const isUpdateReady = () => ready;
export const onUpdateReady = (f) => (listeners.add(f), () => listeners.delete(f));
export const applyUpdate = () => (updateFn ? updateFn(true) : hardRefresh());
