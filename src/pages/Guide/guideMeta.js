// ==================================================
// META CHO TRUNG TÂM HƯỚNG DẪN (nhóm, ghim, tìm kiếm)
// Dữ liệu bài viết vẫn nằm ở guideData.js
// ==================================================
import { GUIDE_MENU, GUIDE_CONTENT } from "./guideData.js";

export const UPDATED_AT = "29/11/2026";
export const AUTHOR = "Ban Quản Trị NXX315";

// Dán link mời Discord vào đây để hiện nút "Tham gia Discord" (để trống = ẩn)
export const DISCORD_URL = "";

// Nhóm (hiện thành các chip lọc). items = id trong GUIDE_MENU
export const GUIDE_GROUPS = [
  { id: "bat-dau", label: "Bắt đầu", items: ["bat-dau", "tai-khoan"] },
  {
    id: "kiem-xu",
    label: "Kiếm xu",
    items: ["kiem-coin", "lam-nhiem-vu", "cap-do", "moi-ban", "minigame"],
  },
  { id: "doi-rut", label: "Đổi thưởng & Rút tiền", items: ["doi-thuong", "rut-tien"] },
  {
    id: "cong-dong",
    label: "Cộng đồng & Bảo mật",
    items: ["xep-hang-cong-dong", "bao-mat"],
  },
  { id: "ho-tro", label: "Hỗ trợ", items: ["faq", "lien-he"] },
];

// Bài ghim (hiện ở mục NỔI BẬT / GHIM)
export const PINNED_IDS = ["bat-dau", "lam-nhiem-vu", "doi-thuong", "rut-tien"];

// Bỏ dấu tiếng Việt để tìm kiếm dễ hơn
export function normalize(s) {
  return (s || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d");
}

export function getArticles() {
  return GUIDE_MENU.filter((m) => GUIDE_CONTENT[m.id]).map((m) => {
    const c = GUIDE_CONTENT[m.id];
    const group =
      GUIDE_GROUPS.find((g) => g.items.includes(m.id)) || GUIDE_GROUPS[0];
    const text = c.sections.map((s) => `${s.heading} ${s.body}`).join(" ");
    return {
      id: m.id,
      color: m.color,
      icon: m.icon,
      label: m.label,
      title: c.title,
      description: c.description,
      sections: c.sections.length,
      minutes: Math.max(1, Math.round(text.split(/\s+/).length / 180)),
      group,
      pinned: PINNED_IDS.includes(m.id),
      search: normalize(`${m.label} ${c.title} ${c.description} ${text}`),
    };
  });
}
