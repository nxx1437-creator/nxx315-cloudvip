import { useEffect, useState } from "react";

// Nhạc nền YouTube dùng chung cho cả web.
// Trình phát sống ở ngoài React (module này) nên chuyển trang vẫn phát liên tục,
// kể cả khi bạn đang làm nhiệm vụ. Danh sách bài lưu ở localStorage và được đồng bộ theo tài khoản
// (bảng user_prefs trên Supabase, xem lib/userPrefs.js) nên đổi trình duyệt/thiết bị vẫn còn.

const LIST_KEY = "bgm_list";
const ENABLED_KEY = "bgm_enabled";
const CURRENT_KEY = "bgm_current";
const VOLUME_KEY = "bgm_volume";
const MAX_SONGS = 30;

function readStr(key, fallback) {
  try {
    const v = localStorage.getItem(key);
    return v === null ? fallback : v;
  } catch {
    return fallback;
  }
}

function readJSON(key, fallback) {
  try {
    const v = localStorage.getItem(key);
    return v ? JSON.parse(v) : fallback;
  } catch {
    return fallback;
  }
}

function write(key, value) {
  try {
    localStorage.setItem(key, typeof value === "string" ? value : JSON.stringify(value));
  } catch {
    /* bỏ qua */
  }
}

const savedList = readJSON(LIST_KEY, []);
const savedVolume = Number(readStr(VOLUME_KEY, "40"));

let state = {
  list: Array.isArray(savedList) ? savedList.filter((s) => s && s.id) : [],
  enabled: readStr(ENABLED_KEY, "0") === "1",
  currentId: readStr(CURRENT_KEY, "") || null,
  playing: false,
  volume: Number.isFinite(savedVolume) ? Math.min(100, Math.max(0, savedVolume)) : 40,
  error: "",
};

const listeners = new Set();
let player = null;
let apiPromise = null;
let playerPromise = null;
let inited = false;
let armed = false;
let errorStreak = 0;
let lastResume = 0;

function set(patch) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l(state));
}

/* ---------- Đọc link / ID YouTube ---------- */
export function parseYouTubeId(input) {
  const s = String(input || "").trim();
  if (!s) return null;
  if (/^[\w-]{11}$/.test(s)) return s;
  try {
    const u = new URL(s.startsWith("http") ? s : "https://" + s);
    const host = u.hostname.replace(/^www\./, "").replace(/^m\./, "");
    if (host === "youtu.be") {
      const id = u.pathname.slice(1).split("/")[0];
      return /^[\w-]{11}$/.test(id) ? id : null;
    }
    if (host.endsWith("youtube.com")) {
      const v = u.searchParams.get("v");
      if (v && /^[\w-]{11}$/.test(v)) return v;
      const m = u.pathname.match(/^\/(?:shorts|embed|live|v)\/([\w-]{11})/);
      if (m) return m[1];
    }
  } catch {
    /* bỏ qua */
  }
  return null;
}

/* ---------- YouTube IFrame API ---------- */
function loadApi() {
  if (apiPromise) return apiPromise;
  apiPromise = new Promise((resolve, reject) => {
    if (window.YT && window.YT.Player) {
      resolve(window.YT);
      return;
    }
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (typeof prev === "function") prev();
      resolve(window.YT);
    };
    const s = document.createElement("script");
    s.src = "https://www.youtube.com/iframe_api";
    s.async = true;
    s.onerror = () => {
      apiPromise = null;
      reject(new Error("yt-api"));
    };
    document.head.appendChild(s);
  });
  return apiPromise;
}

function ensurePlayer() {
  if (playerPromise) return playerPromise;
  playerPromise = loadApi()
    .then(
      (YT) =>
        new Promise((resolve) => {
          let host = document.getElementById("bgm-host");
          if (!host) {
            host = document.createElement("div");
            host.id = "bgm-host";
            host.style.cssText =
              "position:fixed;left:-9999px;top:0;width:200px;height:200px;opacity:0;pointer-events:none;";
            document.body.appendChild(host);
          }
          const el = document.createElement("div");
          host.appendChild(el);
          player = new YT.Player(el, {
            width: "200",
            height: "200",
            playerVars: {
              autoplay: 0,
              controls: 0,
              disablekb: 1,
              playsinline: 1,
              rel: 0,
              origin: window.location.origin,
            },
            events: {
              onReady: () => {
                try {
                  player.setVolume(state.volume);
                } catch {
                  /* bỏ qua */
                }
                resolve(player);
              },
              onStateChange: onStateChange,
              onError: onError,
            },
          });
        })
    )
    .catch((e) => {
      playerPromise = null;
      throw e;
    });
  return playerPromise;
}

// Nhạc bị hệ thống/trình duyệt tạm dừng (ví dụ giành âm thanh) trong khi người dùng vẫn đang bật nhạc
// → tự phát lại (giới hạn 1 lần/4 giây để không bị lặp).
function maybeResume() {
  if (!state.enabled) return;
  const now = Date.now();
  if (now - lastResume < 4000) return;
  lastResume = now;
  setTimeout(() => {
    try {
      if (
        state.enabled &&
        player &&
        player.getPlayerState &&
        player.getPlayerState() === 2 &&
        !document.hidden
      ) {
        player.playVideo();
      }
    } catch {
      /* bỏ qua */
    }
  }, 400);
}

function onStateChange(e) {
  const s = e && e.data;
  if (s === 1) {
    errorStreak = 0;
    if (!state.playing) set({ playing: true, error: "" });
  } else if (s === 0) {
    set({ playing: false });
    if (state.enabled) playNext();
  } else if (s === 2) {
    if (state.playing) set({ playing: false });
    maybeResume();
  } else if (s === 5 || s === -1) {
    if (state.playing) set({ playing: false });
  }
}

function onError() {
  errorStreak += 1;
  set({ playing: false, error: "Có bài không phát được (bị chặn nhúng hoặc đã xoá), đã chuyển bài." });
  if (state.enabled && errorStreak < Math.max(2, state.list.length)) playNext();
  else stop();
}

function pickRandom(excludeId) {
  const pool = state.list.filter((s) => s.id !== excludeId);
  const src = pool.length ? pool : state.list;
  if (!src.length) return null;
  return src[Math.floor(Math.random() * src.length)].id;
}

async function playId(id) {
  if (!id) return;
  set({ currentId: id, error: "" });
  write(CURRENT_KEY, id);
  try {
    const p = await ensurePlayer();
    p.setVolume(state.volume);
    p.loadVideoById(id);
  } catch {
    set({ error: "Không tải được trình phát YouTube. Kiểm tra mạng rồi thử lại." });
  }
}

function playNext() {
  const id = pickRandom(state.currentId);
  if (id) playId(id);
  else stop();
}

// Trình duyệt chặn tự phát tiếng khi chưa chạm vào trang → phát ngay ở lần chạm đầu tiên.
function armGesture() {
  if (armed || typeof document === "undefined") return;
  armed = true;
  const h = () => {
    armed = false;
    document.removeEventListener("pointerdown", h, true);
    document.removeEventListener("keydown", h, true);
    if (state.enabled && !state.playing) {
      try {
        if (player && state.currentId && player.playVideo) player.playVideo();
        else playRandom();
      } catch {
        /* bỏ qua */
      }
    }
  };
  document.addEventListener("pointerdown", h, true);
  document.addEventListener("keydown", h, true);
}

/* ---------- Hàm dùng cho giao diện ---------- */
function playRandom() {
  const id = pickRandom(null);
  if (!id) {
    set({ error: "Chưa có bài nào trong danh sách." });
    return;
  }
  set({ enabled: true });
  write(ENABLED_KEY, "1");
  playId(id);
}

function play(id) {
  set({ enabled: true });
  write(ENABLED_KEY, "1");
  playId(id);
}

function stop() {
  set({ enabled: false, playing: false });
  write(ENABLED_KEY, "0");
  try {
    if (player && player.stopVideo) player.stopVideo();
  } catch {
    /* bỏ qua */
  }
}

function setEnabled(on) {
  if (on) playRandom();
  else stop();
}

function setVolume(v) {
  const vol = Math.min(100, Math.max(0, Number(v) || 0));
  set({ volume: vol });
  write(VOLUME_KEY, String(vol));
  try {
    if (player && player.setVolume) player.setVolume(vol);
  } catch {
    /* bỏ qua */
  }
}

async function fetchMeta(id) {
  const fallback = { title: `Video ${id}`, thumb: `https://i.ytimg.com/vi/${id}/default.jpg` };
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 4000);
    const url =
      "https://www.youtube.com/oembed?format=json&url=" +
      encodeURIComponent(`https://www.youtube.com/watch?v=${id}`);
    const res = await fetch(url, { signal: ctrl.signal });
    clearTimeout(timer);
    if (!res.ok) return fallback;
    const data = await res.json();
    return {
      title: data.title || fallback.title,
      thumb: data.thumbnail_url || fallback.thumb,
    };
  } catch {
    return fallback;
  }
}

async function add(input) {
  const id = parseYouTubeId(input);
  if (!id) return { ok: false, msg: "Link hoặc ID YouTube không hợp lệ." };
  if (state.list.some((s) => s.id === id)) return { ok: false, msg: "Bài này đã có trong danh sách." };
  if (state.list.length >= MAX_SONGS) return { ok: false, msg: `Danh sách tối đa ${MAX_SONGS} bài.` };

  const meta = await fetchMeta(id);
  const list = [...state.list, { id, title: meta.title, thumb: meta.thumb }];
  write(LIST_KEY, list);
  set({ list });

  // Chưa có nhạc đang phát → phát luôn bài vừa thêm
  if (!state.playing) {
    set({ enabled: true });
    write(ENABLED_KEY, "1");
    playId(id);
  }
  return { ok: true, msg: "Đã thêm bài vào danh sách." };
}

function remove(id) {
  const list = state.list.filter((s) => s.id !== id);
  write(LIST_KEY, list);
  const wasCurrent = state.currentId === id;
  set({ list });
  if (wasCurrent) {
    if (list.length && state.enabled) playNext();
    else {
      stop();
      set({ currentId: null });
      write(CURRENT_KEY, "");
    }
  }
}

function clearAll() {
  write(LIST_KEY, []);
  stop();
  set({ list: [], currentId: null });
  write(CURRENT_KEY, "");
}

// Thay cả danh sách (dùng khi đồng bộ từ tài khoản). enable: tự bật nhạc nếu tài khoản đang bật.
function replaceList(list, opts = {}) {
  const clean = (Array.isArray(list) ? list : [])
    .filter((s) => s && s.id)
    .slice(0, MAX_SONGS);
  write(LIST_KEY, clean);
  set({ list: clean });
  if (opts.enable && clean.length && !state.enabled) {
    armGesture();
    playRandom();
  }
}

function init() {
  if (inited || typeof window === "undefined") return;
  inited = true;
  if (state.enabled && state.list.length) {
    armGesture();
    playRandom();
  } else if (state.enabled) {
    set({ enabled: false });
    write(ENABLED_KEY, "0");
  }
}

export const bgMusic = {
  getState: () => state,
  subscribe: (fn) => {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
  init,
  add,
  remove,
  clearAll,
  replaceList,
  play,
  playRandom,
  stop,
  setEnabled,
  setVolume,
};

export function useBgMusic() {
  const [s, setS] = useState(state);
  useEffect(() => {
    init();
    setS(state);
    listeners.add(setS);
    return () => {
      listeners.delete(setS);
    };
  }, []);
  return s;
}
