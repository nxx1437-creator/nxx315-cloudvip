import { applyDiscount } from "./pricing.js";

const STORAGE = "https://rwglwovohbyqmbbzdvdj.supabase.co/storage/v1/object/public/game_logos";

export const ROBLOX_BANNER_URL = `${STORAGE}/Roblox-banner.png`;
export const ROBLOX_BANNER_FALLBACK = `${STORAGE}/roblox-banner.png`;
export const ROBLOX_GUIDE_URL = `${STORAGE}/roblox-guide.png`;

export const GAME_INFO = {
  name: "Roblox",
  server: "Server 1",
  icon: `${STORAGE}/roblox.png`,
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
    image: `${STORAGE}/roblox-400.png`,
    method: "Card Robux",
  },
  {
    id: "vng-40",
    robux: 40,
    price: 14500,
    originalPrice: 20000,
    image: `${STORAGE}/roblox-40.png`,
    method: "VNG",
  },
  {
    id: "vng-80",
    robux: 80,
    price: 28500,
    originalPrice: 40000,
    image: `${STORAGE}/roblox-80.png`,
    method: "VNG",
  },
  {
    id: "vng-500",
    robux: 500,
    price: 140500,
    originalPrice: 175000,
    image: `${STORAGE}/roblox-500.png`,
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
