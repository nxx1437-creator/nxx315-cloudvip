import { applyDiscount } from "./pricing.js";

// Ảnh lấy từ link postimg (Storage dự án cũ đã bị khóa nên không dùng nữa).
// Chưa có ảnh riêng cho từng gói Robux nên tạm dùng logo Roblox.
const ROBLOX_LOGO =
  "https://i.postimg.cc/43kCRd9f/3fd94f4396a61a3b603a085e17bd2262.jpg";
const ROBLOX_COVER =
  "https://i.postimg.cc/V6KHvLdS/e4835de8902d76964fc74570f034eaa4.jpg";

export const ROBLOX_BANNER_URL = ROBLOX_COVER;
export const ROBLOX_BANNER_FALLBACK = ROBLOX_COVER;
// Chưa có ảnh hướng dẫn mới (ảnh cũ nằm ở Storage đã khóa)
export const ROBLOX_GUIDE_URL =
  "https://rwglwovohbyqmbbzdvdj.supabase.co/storage/v1/object/public/game_logos/roblox-guide.png";

export const GAME_INFO = {
  name: "Roblox",
  server: "Server 1",
  icon: ROBLOX_LOGO,
};

// Gói có id nằm trong danh sách này thì còn hàng, còn lại hiển thị "Hết hàng"
// (áp dụng cho cả gói nạp thường và gói Game Pass)
export const AVAILABLE_PACKAGE_IDS = [
  "card-400",
  "vng-40",
  "vng-80",
  "vng-500",
  "pass-10",
  "pass-20",
];

// Giá GỐC (chưa giảm theo ngày)
const BASE_PACKAGES = [
  {
    id: "card-400",
    robux: 400,
    price: 170000,
    originalPrice: 200000,
    image: ROBLOX_LOGO,
    method: "Card Robux",
  },
  {
    id: "vng-40",
    robux: 40,
    price: 14500,
    originalPrice: 20000,
    image: ROBLOX_LOGO,
    method: "VNG",
  },
  {
    id: "vng-80",
    robux: 80,
    price: 28500,
    originalPrice: 40000,
    image: ROBLOX_LOGO,
    method: "VNG",
  },
  {
    id: "vng-500",
    robux: 500,
    price: 140500,
    originalPrice: 175000,
    image: ROBLOX_LOGO,
    method: "VNG",
  },
];

// Giá chỉ để HIỂN THỊ (đã trừ giảm giá hôm nay). Giá thật do máy chủ (create-roblox-order) quyết định.
export const PACKAGES = BASE_PACKAGES.map((p) => {
  const price = applyDiscount(p.price);
  return {
    ...p,
    basePrice: p.price,
    price,
    discount: Math.max(0, Math.round((1 - price / p.originalPrice) * 100)),
    soldOut: !AVAILABLE_PACKAGE_IDS.includes(p.id),
  };
});

export const formatPrice = (value) =>
  new Intl.NumberFormat("vi-VN").format(value) + "đ";

// Hiển thị giá theo Coin (tránh nhầm với tiền đồng)
export const formatCoin = (value) =>
  new Intl.NumberFormat("vi-VN").format(value) + " Coin";

export const DRAFT_KEY = "nxx315_roblox_draft";
export const LAST_USERNAME_KEY = "nxx315_roblox_username";
