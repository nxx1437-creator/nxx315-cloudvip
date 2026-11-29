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

// Dán link video hướng dẫn tạo Gamepass vào đây (.mp4 trên Supabase Storage hoặc link YouTube).
// Để trống = bài hiện "video đang cập nhật".
const GAMEPASS_VIDEO = "";

export const GUIDE_ARTICLES = [
  {
    id: "huong-dan-tao-gamepass",
    title: "Hướng dẫn tạo Gamepass để rút Robux",
    description:
      "Cách tạo Gamepass trên Roblox và lấy link để rút Robux, chỉ mất khoảng 2 phút.",
    category: "Robux",
    cover: "",
    pinned: true,
    date: "29/11/2026",
    sections: [
      {
        heading: "Video hướng dẫn",
        body: GAMEPASS_VIDEO
          ? "Xem video dưới đây rồi làm theo từng bước.\nvideo: " + GAMEPASS_VIDEO
          : "Video hướng dẫn đang được cập nhật. Bạn có thể làm theo các bước chữ bên dưới.",
      },
      {
        heading: "Vào trang Creator của Roblox",
        body: `1. Mở [create.roblox.com](https://create.roblox.com) bằng trình duyệt, đăng nhập đúng tài khoản Roblox của bạn.
2. Vào mục **Creations** (Sáng tạo) để xem danh sách trải nghiệm (Experience).
3. Chưa có trải nghiệm nào thì tạo một cái mới, đặt tên gì cũng được.`,
      },
      {
        heading: "Tạo Gamepass",
        body: `1. Bấm vào trải nghiệm của bạn, tìm mục **Monetization** (Kiếm tiền) rồi chọn **Passes**.
2. Bấm **Create a Pass** (Tạo Pass).
3. Tải lên một ảnh bất kỳ, đặt tên cho Gamepass, mô tả ngắn rồi bấm **Create Pass**.`,
      },
      {
        heading: "Bật bán và đặt giá",
        body: `1. Mở Gamepass vừa tạo, vào phần **Sales** (Bán hàng).
2. Bật **Item for Sale** (Bán vật phẩm).
3. Nhập **giá Robux** theo đúng số web yêu cầu ở trang rút Robux. Roblox sẽ giữ một phần phí nên số bạn nhận được sẽ thấp hơn giá đặt.
4. Bấm **Save Changes** để lưu lại.`,
      },
      {
        heading: "Lấy link Gamepass và gửi lên web",
        body: `1. Mở trang của Gamepass, sao chép **đường link** trên thanh địa chỉ trình duyệt. Link có dạng roblox.com/game-pass/...
2. Quay lại web, vào trang rút Robux và dán link vào ô yêu cầu.
3. Giữ Gamepass ở trạng thái **đang bán** cho tới khi đơn được xử lý xong.

Bạn gặp lỗi ở bước nào thì nhắn [Chat AI hỗ trợ](/support) để được giúp nhé.`,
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
