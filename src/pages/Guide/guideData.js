// ==================================================
// DỮ LIỆU BÀI HƯỚNG DẪN — thêm bài mới chỉ cần thêm 1 khối vào GUIDE_ARTICLES
//
// {
//   id: "ten-bai-viet",                 // đường dẫn: /guide/ten-bai-viet (không dấu, không cách)
//   title: "Tiêu đề bài",
//   description: "Tóm tắt ngắn 1-2 câu",
//   category: "Kiếm xu",                 // tên nhóm = chip lọc (cùng tên thì cùng nhóm)
//   cover: "https://.../anh-bia.png",   // ảnh bìa (để trống = nền màu)
//   pinned: true,                       // true = hiện ở mục NỔI BẬT / GHIM
//   date: "29/11/2026",                 // ngày cập nhật (không điền = UPDATED_AT)
//   sections: [
//     {
//       heading: "Bước 1",                // có thể bỏ trống
//       body: `Dòng văn bình thường
// 1. Mục đánh số
// - Mục gạch đầu dòng
// **Đậm**, [liên kết](/tasks)
// ![mô tả ảnh](https://.../anh.png)`,   // ảnh minh họa: ![chú thích](link) trên 1 dòng riêng
//     },
//   ],
// },
// ==================================================

export const GUIDE_ARTICLES = [];

/* ---- Giữ tên export cũ để các file khác import không bị lỗi build ---- */
export const GUIDE_MENU = GUIDE_ARTICLES.map((a) => ({
  id: a.id,
  label: a.title,
  icon: a.cover || "",
  color: a.color || "#FFD90F",
}));

export const GUIDE_CONTENT = Object.fromEntries(
  GUIDE_ARTICLES.map((a) => [
    a.id,
    { title: a.title, description: a.description, sections: a.sections || [] },
  ])
);
