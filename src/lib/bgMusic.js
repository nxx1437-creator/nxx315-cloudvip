import { useEffect, useState } from "react";
import { SUGGESTED_SONGS } from "./bgMusicSuggestions";

// Nhạc nền YouTube dùng chung cho cả web.
// Trình phát sống ở ngoài React (module này) nên chuyển trang vẫn phát liên tục,
// kể cả khi bạn đang làm nhiệm vụ. Danh sách bài lưu ở localStorage và được đồng bộ theo tài khoản
// (bảng user_prefs trên Supabase, xem lib/userPrefs.js) nên đổi trình duyệt/thiết bị vẫn còn.
//
// - Vào web lần đầu: tự bật nhạc (danh sách mặc định lấy từ bgMusicSuggestions.js). Ai đã tự tắt nhạc thì giữ nguyên tắt.
//   Trình duyệt chặn tiếng khi chưa chạm vào trang → nhạc bắt đầu ở lần chạm đầu tiên.
// - Trình phát YouTube được tải sẵn ngay khi vào web để bấm bật là lên nhạc nhanh.
// - Nhạc to dần khi vào trang / quay lại trang, bé dần khi rời trang (chuyển tab, sang app khác).
//   Chỉnh mức nhỏ nhất và thời gian ở AWAY_GAIN, FADE_OUT_MS, FADE_IN_MS bên dưới.
// - Tải lại trang: phát tiếp ĐÚNG bài đang nghe, từ đoạn đã nghe tới (lưu vị trí mỗi 2 giây), không phát lại từ đầu.
// - Chuyển tab / sang app khác: dùng 1 âm thanh im lặng lặp vô hạn + Media Session để trình duyệt coi trang là
//   "đang phát nhạc" (không bị đóng băng/tắt tiếng), và tự phát lại khi quay về trang.

const LIST_KEY = "bgm_list";
const ENABLED_KEY = "bgm_enabled";
const CURRENT_KEY = "bgm_current";
const VOLUME_KEY = "bgm_volume";
const POS_KEY = "bgm_pos"; // "<id>|<giây>"
const MAX_SONGS = 30;

// Hiệu ứng to/bé dần
const AWAY_GAIN = 0.1; // mức âm lượng còn lại (so với âm lượng đã chọn) khi rời trang: 0 = tắt hẳn, 1 = không bé đi
const FIRST_STEP_GAIN = 0.5; // vừa rời trang là hạ ngay xuống mức này (trình duyệt làm chậm timer ở tab nền nên cần hạ ngay một nấc)
const FADE_OUT_MS = 2000; // thời gian bé dần khi rời trang
const FADE_IN_MS = 1200; // thời gian to dần khi vào / quay lại trang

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

let savedList = readJSON(LIST_KEY, []);
const savedVolume = Number(readStr(VOLUME_KEY, "40"));

// Lần đầu vào web (chưa từng bật/tắt nhạc): bật sẵn nhạc với danh sách mặc định.
const firstVisit = readStr(ENABLED_KEY, null) === null;
if (firstVisit) {
  if (!Array.isArray(savedList) || !savedList.length) {
    savedList = SUGGESTED_SONGS.map((s) => ({
      id: s.id,
      title: s.title,
      thumb: `https://i.ytimg.com/vi/${s.id}/default.jpg`,
    }));
    write(LIST_KEY, savedList);
  }
  write(ENABLED_KEY, "1");
}

let state = {
  list: Array.isArray(savedList) ? savedList.filter((s) => s && s.id) : [],
  enabled: firstVisit ? true : readStr(ENABLED_KEY, "0") === "1",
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

// Hệ số âm lượng 0..1 nhân với âm lượng người dùng chọn (dùng cho hiệu ứng to/bé dần)
let gain = 1;
let fadeTimer = null;
let needFadeIn = false;

function set(patch) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l(state));
}

/* ---------- To / bé dần ---------- */
function applyVolume() {
  try {
    if (player && player.setVolume) player.setVolume(Math.round(state.volume * gain));
  } catch {
    /* bỏ qua */
  }
}

function targetGain() {
  return typeof document !== "undefined" && document.hidden ? AWAY_GAIN : 1;
}

// Tính theo thời gian thực (không đếm bước) nên tab nền bị trình duyệt làm chậm timer vẫn đúng.
function fadeTo(target, ms) {
  if (fadeTimer) {
    clearInterval(fadeTimer);
    fadeTimer = null;
  }
  const from = gain;
  if (Math.abs(target - from) < 0.01) {
    gain = target;
    applyVolume();
    return;
  }
  const t0 = Date.now();
  fadeTimer = setInterval(() => {
    const k = Math.min(1, (Date.now() - t0) / ms);
    gain = from + (target - from) * k;
    applyVolume();
    if (k >= 1) {
      clearInterval(fadeTimer);
      fadeTimer = null;
    }
  }, 100);
}

/* ---------- Lưu / đọc vị trí đang nghe ---------- */
function readPos() {
  const [id, t] = readStr(POS_KEY, "").split("|");
  return { id: id || null, t: Number(t) || 0 };
}

function savePos() {
  try {
    if (player && player.getCurrentTime && state.enabled && state.currentId) {
      const t = player.getCurrentTime();
      if (t > 0) write(POS_KEY, `${state.currentId}|${Math.floor(t)}`);
    }
  } catch {
    /* bỏ qua */
  }
}

/* ---------- Âm thanh im lặng + Media Session (giữ trang "đang phát nhạc") ---------- */
let keep = null;
let keepUrl = "";

function silentUrl() {
  if (keepUrl) return keepUrl;
  const n = 8000; // 1 giây, 8 kHz, 8-bit mono, toàn im lặng
  const buf = new ArrayBuffer(44 + n);
  const v = new DataView(buf);
  const w = (o, s) => {
    for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i));
  };
  w(0, "RIFF");
  v.setUint32(4, 36 + n, true);
  w(8, "WAVE");
  w(12, "fmt ");
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, 1, true);
  v.setUint32(24, 8000, true);
  v.setUint32(28, 8000, true);
  v.setUint16(32, 1, true);
  v.setUint16(34, 8, true);
  w(36, "data");
  v.setUint32(40, n, true);
  for (let i = 0; i < n; i++) v.setUint8(44 + i, 128);
  keepUrl = URL.createObjectURL(new Blob([buf], { type: "audio/wav" }));
  return keepUrl;
}

function setupSession() {
  if (typeof navigator === "undefined" || !("mediaSession" in navigator)) return;
  try {
    const cur = state.list.find((s) => s.id === state.currentId);
    if (typeof MediaMetadata !== "undefined") {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: (cur && cur.title) || "Nhạc nền",
        artist: "Nxx315 Studio",
        artwork: cur && cur.thumb ? [{ src: cur.thumb, sizes: "120x90", type: "image/jpeg" }] : [],
      });
    }
    navigator.mediaSession.playbackState = "playing";
    navigator.mediaSession.setActionHandler("play", () => resume());
    navigator.mediaSession.setActionHandler("pause", () => stop());
    navigator.mediaSession.setActionHandler("nexttrack", () => playNext());
  } catch {
    /* bỏ qua */
  }
}

function startKeep() {
  try {
    if (!keep) {
      keep = new Audio(silentUrl());
      keep.loop = true;
    }
    const p = keep.play();
    if (p && p.catch) p.catch(() => {});
    setupSession();
  } catch {
    /* bỏ qua */
  }
}

function stopKeep() {
  try {
    if (keep) keep.pause();
    if (typeof navigator !== "undefined" && "mediaSession" in navigator) {
      navigator.mediaSession.playbackState = "none";
    }
  } catch {
    /* bỏ qua */
  }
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
                applyVolume();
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

// Nhạc bị hệ thống/trình duyệt tạm dừng (ví dụ giành âm thanh, chuyển tab) trong khi người dùng vẫn đang bật nhạc
// → tự phát lại. Khi trang đang hiện (người dùng vừa quay lại) thì phát lại NGAY, không chờ;
// khi trang đang ẩn thì giới hạn 1 lần/4 giây để không bị lặp.
function maybeResume() {
  if (!state.enabled) return;
  const visible = typeof document !== "undefined" && !document.hidden;
  const now = Date.now();
  if (!visible && now - lastResume < 4000) return;
  lastResume = now;
  setTimeout(
    () => {
      try {
        if (state.enabled && player && player.getPlayerState && player.getPlayerState() === 2) {
          player.playVideo();
        }
      } catch {
        /* bỏ qua */
      }
    },
    visible ? 0 : 400
  );
}

function onStateChange(e) {
  const s = e && e.data;
  if (s === 1) {
    errorStreak = 0;
    if (!state.playing) set({ playing: true, error: "" });
    startKeep();
    // Bài vừa bắt đầu phát (vào web, đổi bài, hoặc sau lần chạm đầu tiên) → to dần
    if (needFadeIn) {
      needFadeIn = false;
      fadeTo(targetGain(), FADE_IN_MS);
    }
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

async function playId(id, start = 0) {
  if (!id) return;
  set({ currentId: id, error: "" });
  write(CURRENT_KEY, id);
  write(POS_KEY, `${id}|${start}`);
  startKeep();
  try {
    const p = await ensurePlayer();
    if (fadeTimer) {
      clearInterval(fadeTimer);
      fadeTimer = null;
    }
    gain = 0; // bắt đầu từ im lặng rồi to dần khi bài thật sự phát
    needFadeIn = true;
    applyVolume();
    p.loadVideoById({ videoId: id, startSeconds: start });
  } catch {
    set({ error: "Không tải được trình phát YouTube. Kiểm tra mạng rồi thử lại." });
  }
}

function playNext() {
  const id = pickRandom(state.currentId);
  if (id) playId(id);
  else stop();
}

// Phát tiếp bài đang nghe dở từ đúng đoạn đã lưu; chưa có bài thì chọn ngẫu nhiên.
function resume() {
  const cur =
    state.currentId && state.list.some((s) => s.id === state.currentId) ? state.currentId : null;
  if (!cur) {
    playRandom();
    return;
  }
  const pos = readPos();
  const start = pos.id === cur ? Math.max(0, pos.t - 1) : 0;
  set({ enabled: true });
  write(ENABLED_KEY, "1");
  playId(cur, start);
}

// Trình duyệt chặn tự phát tiếng khi chưa chạm vào trang → phát ngay ở lần chạm đầu tiên.
function armGesture() {
  if (armed || typeof document === "undefined") return;
  armed = true;
  const h = () => {
    armed = false;
    document.removeEventListener("pointerdown", h, true);
    document.removeEventListener("keydown", h, true);
    if (state.enabled) {
      startKeep();
      if (!state.playing) {
        try {
          if (player && state.currentId && player.playVideo) player.playVideo();
          else resume();
        } catch {
          /* bỏ qua */
        }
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
  stopKeep();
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
  applyVolume();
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
    resume();
  }
}

// Nếu đang bật nhạc mà trình phát không ở trạng thái đang phát/đang tải thì ép phát lại.
function kick() {
  try {
    if (state.enabled && player && player.getPlayerState) {
      const s = player.getPlayerState();
      if (s !== 1 && s !== 3) player.playVideo();
    }
  } catch {
    /* bỏ qua */
  }
}

// Quay lại trang / mở lại app: phát tiếp ngay (giữ nguyên vị trí) và to dần.
// Trạng thái trình phát có thể báo trễ sau khi tab bị ẩn nên thử lại thêm 2 lần.
function wake() {
  savePos();
  if (!state.enabled || document.hidden) return;
  startKeep();
  lastResume = 0;
  if (!needFadeIn) fadeTo(1, FADE_IN_MS);
  kick();
  setTimeout(kick, 500);
  setTimeout(kick, 1500);
}

function init() {
  if (inited || typeof window === "undefined") return;
  inited = true;

  // Tải sẵn trình phát YouTube ngay khi vào web để bấm bật nhạc là lên liền (không phải chờ tải).
  if (state.list.length) ensurePlayer().catch(() => {});

  setInterval(savePos, 2000);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      savePos();
      if (state.enabled) {
        // Rời trang → bé dần. Hạ ngay một nấc rồi bé dần tiếp (tab nền bị làm chậm timer nên không thể chỉ trông vào bé dần).
        if (!needFadeIn && gain > FIRST_STEP_GAIN) {
          gain = FIRST_STEP_GAIN;
          applyVolume();
        }
        fadeTo(AWAY_GAIN, FADE_OUT_MS);
      }
    } else {
      wake(); // quay lại → to dần
    }
  });
  window.addEventListener("pagehide", savePos);
  window.addEventListener("pageshow", wake);
  window.addEventListener("focus", wake);

  if (state.enabled && state.list.length) {
    armGesture();
    resume();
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
