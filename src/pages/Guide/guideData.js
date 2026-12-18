// ==================================================
// DỮ LIỆU BÀI HƯỚNG DẪN — thêm bài mới chỉ cần thêm 1 khối vào GUIDE_ARTICLES
//
// {
//   id: "ten-bai-viet",                 // đường dẫn: /guide/ten-bai-viet (không dấu, không cách)
//   title: "Tiêu đề bài",
//   description: "Tóm tắt ngắn 1-2 câu",
//   category: "Kiếm xu",                 // tên nhóm = chip lọc (cùng tên thì cùng nhóm)
//   cover: "https://.../anh-bia.png",   // ảnh bìa (để trống = nền màu)
//   pinned: true,                       // true = hiện ở mục NỔI BẬT
//   date: "29/11/2026",                 // ngày cập nhật (không điền = UPDATED_AT)
//   sections: [
//     {
//       heading: "Bước 1",                // có thể bỏ trống
//       body: `Dòng văn bình thường
// 1. Mục đánh số
// - Mục gạch đầu dòng
// **Đậm**, [liên kết](/tasks)
// ![mô tả ảnh](https://.../anh.png)
// video: https://.../video.mp4`,
//     },
//   ],
// },
//
// Ảnh và video mỗi cái nằm trên 1 dòng riêng. Video nhận link .mp4 hoặc link YouTube.
// ==================================================

// Link video hướng dẫn tạo Gamepass (.mp4 trên Supabase Storage hoặc link YouTube).
// Để trống = bài hiện "video đang cập nhật".
// Video nằm ở Storage dự án Supabase cũ (file nặng ~22 MB, tốn egress nếu nhiều người xem).
const GAMEPASS_VIDEO =
  "https://rwglwovohbyqmbbzdvdj.supabase.co/storage/v1/object/public/game_logos/huong-dan-tao-gamepass.mp4";

export const GUIDE_ARTICLES = [
  {
    id: "huong-dan-tao-gamepass",
    title: "Hướng dẫn tạo Gamepass để rút Robux",
    description: "Xem video bên dưới để biết cách tạo Gamepass và rút Robux.",
    category: "Robux",
    cover: "https://i.postimg.cc/pVqkhdMZ/5a03197c13860729206536d3fb4ca7dc.jpg",
    pinned: true,
    date: "29/11/2026",
    sections: [
      {
        heading: "Video hướng dẫn",
        body: GAMEPASS_VIDEO
          ? "video: " + GAMEPASS_VIDEO
          : "Video hướng dẫn đang được cập nhật, bạn quay lại sau nhé.",
      },
    ],
  },
];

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
