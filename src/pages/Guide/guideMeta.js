// ==================================================
// META CHO TRUNG TÂM HƯỚNG DẪN (nhóm, tìm kiếm, màu)
// Bài viết nằm ở guideData.js
// ==================================================
import { GUIDE_ARTICLES } from "./guideData.js";

export const UPDATED_AT = "29/11/2026";
export const AUTHOR = "Ban Quản Trị NXX315";

// Dán link mời Discord để hiện nút "Tham Gia Discord" (trống = ẩn)
export const DISCORD_URL = "";

// Ảnh nền toàn trang như DuckMoney (link ảnh, ví dụ trong bucket game_logos). Trống = nền gradient.
export const GUIDE_BG_URL = "";

const PALETTE = ["#FFD90F", "#38bdf8", "#34d399", "#f472b6", "#a78bfa", "#fb923c"];

// Bỏ dấu tiếng Việt để tìm kiếm dễ hơn
export function normalize(s) {
  return (s || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d");
}

export function getArticles() {
  const cats = [...new Set(GUIDE_ARTICLES.map((a) => a.category || "Khác"))];

  return GUIDE_ARTICLES.map((a) => {
    const category = a.category || "Khác";
    const sections = a.sections || [];
    const text = sections.map((s) => `${s.heading || ""} ${s.body || ""}`).join(" ");
    return {
      id: a.id,
      title: a.title || "",
      description: a.description || "",
      category,
      cover: a.cover || "",
      pinned: !!a.pinned,
      date: a.date || UPDATED_AT,
      color: a.color || PALETTE[cats.indexOf(category) % PALETTE.length],
      sections,
      minutes: Math.max(1, Math.round(text.split(/\s+/).length / 180)),
      search: normalize(`${a.title} ${a.description} ${category} ${text}`),
    };
  });
}

export function getCategories(articles) {
  const m = new Map();
  articles.forEach((a) => m.set(a.category, (m.get(a.category) || 0) + 1));
  return [...m].map(([label, count]) => ({ label, count }));
}
