// Tự tìm nhạc nền trên YouTube để đề xuất (không cần khóa API): lofi/chill, remix, EDM...
// Gọi đồng thời vài máy chủ tìm kiếm công khai (Piped / Invidious), máy nào trả về trước thì dùng.
// Lỗi / hết giờ -> trả về [] và giao diện tự dùng danh sách cố định trong bgMusicSuggestions.js.
// Kết quả được lưu 6 giờ ở trình duyệt; bấm nút làm mới để tìm lại với từ khóa khác.
// Muốn thêm thể loại: thêm từ khóa vào QUERIES bên dưới.

const QUERIES = [
  // Remix / EDM
  "nhạc remix",
  "nhạc remix vinahouse",
  "nhạc trẻ remix",
  "nonstop remix",
  "remix tiktok hot",
  "edm remix",
  "deep house remix",
  // Lofi / chill
  "lofi hip hop chill beats",
  "nhạc lofi chill",
  "chill music for study",
  "nhạc không lời thư giãn",
  "synthwave chill radio",
  "jazz lofi cafe",
  "nhạc nền làm việc tập trung",
  // Ambient / nhạc game chill (nhẹ nhàng, kiểu game phiêu lưu bãi biển)
  "cozy game ambient music",
  "relaxing game soundtrack ambient",
  "indie game chill soundtrack",
  "chill ambient beach music",
  "ambient chill instrumental",
  "nhạc ambient thư giãn",
];

const PIPED = [
  "https://pipedapi.kavin.rocks",
  "https://pipedapi.adminforge.de",
  "https://api.piped.private.coffee",
];
const INVIDIOUS = ["https://yewtu.be", "https://inv.nadeko.net"];

const CACHE_KEY = "bgm_discover";
const CACHE_MS = 6 * 60 * 60 * 1000;
const ID_RE = /^[\w-]{11}$/;

function readCache() {
  try {
    const c = JSON.parse(localStorage.getItem(CACHE_KEY) || "null");
    if (c && Array.isArray(c.items) && c.items.length && Date.now() - c.t < CACHE_MS) return c.items;
  } catch {
    /* bỏ qua */
  }
  return null;
}

function writeCache(items) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ t: Date.now(), items }));
  } catch {
    /* bỏ qua */
  }
}

async function getJSON(url, ms = 4500) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  try {
    const res = await fetch(url, { signal: ctrl.signal });
    if (!res.ok) throw new Error("http " + res.status);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

// Video thường: dài từ 90 giây trở lên (loại Shorts). Live (độ dài <= 0) vẫn nhận.
function okLength(sec) {
  const n = Number(sec);
  return !Number.isFinite(n) || n <= 0 || n >= 90;
}

function fromPiped(data) {
  const arr = data && Array.isArray(data.items) ? data.items : [];
  const out = [];
  for (const it of arr) {
    const m = String((it && it.url) || "").match(/[?&]v=([\w-]{11})/);
    if (!m || !okLength(it.duration)) continue;
    out.push({ id: m[1], title: it.title || `Video ${m[1]}`, tag: it.uploaderName || "YouTube" });
  }
  return out;
}

function fromInvidious(data) {
  const arr = Array.isArray(data) ? data : [];
  const out = [];
  for (const it of arr) {
    if (!it || !ID_RE.test(it.videoId || "") || !okLength(it.lengthSeconds)) continue;
    out.push({ id: it.videoId, title: it.title || `Video ${it.videoId}`, tag: it.author || "YouTube" });
  }
  return out;
}

function shuffle(a) {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}

// Trả về tối đa 12 bài [{ id, title, tag }]; lỗi thì trả về [].
export async function fetchSuggestions(force = false) {
  if (!force) {
    const cached = readCache();
    if (cached) return cached;
  }
  const q = encodeURIComponent(QUERIES[Math.floor(Math.random() * QUERIES.length)]);
  const need = (p) =>
    p.then((r) => {
      if (!r.length) throw new Error("empty");
      return r;
    });
  try {
    const tasks = [
      ...PIPED.map((b) => need(getJSON(`${b}/search?q=${q}&filter=videos`).then(fromPiped))),
      ...INVIDIOUS.map((b) => need(getJSON(`${b}/api/v1/search?q=${q}&type=video`).then(fromInvidious))),
    ];
    const found = await Promise.any(tasks);
    const seen = new Set();
    const items = shuffle(found)
      .filter((s) => (seen.has(s.id) ? false : (seen.add(s.id), true)))
      .slice(0, 12);
    if (items.length) writeCache(items);
    return items;
  } catch {
    return [];
  }
}
