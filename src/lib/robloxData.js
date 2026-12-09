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
  "plus-custom",
];

// Giá GỐC gói Game Pass cố định (Coin, chưa giảm theo ngày).
// Giá thật do máy chủ (create-roblox-order) quyết định, phải sửa cùng giá ở đó.
export const PASS_BASE_PRICE = {
  "pass-10": 2500,
  "pass-20": 3500,
};

// Robux Plus: người dùng tự nhập số Robux (= giá game pass), KHÔNG giảm giá theo ngày.
// PHẢI giống PLUS_* trong create-roblox-order (Supabase).
export const PLUS_ID = "plus-custom";
export const PLUS_MIN = 50;
export const PLUS_MAX = 100000;
export const PLUS_COIN_PER_ROBUX = 175;
export const PLUS_NET_RATE = 0.7; // Roblox thu thuế 30%

// 3 mục ở trang nạp Roblox
// pass = 2 gói Game Pass cố định, plus = tự nhập số Robux, card = VNG + Card Robux
export const ROBLOX_CATEGORIES = [
  {
    id: "pass",
    title: "Roblox (Robux 120h)",
    desc: "Gói Game Pass cố định 10 và 20 Robux, Robux về tài khoản sau khoảng 120 giờ.",
  },
  {
    id: "plus",
    title: "Roblox (Robux Plus)",
    desc: "Tự nhập số Robux muốn nhận (tối thiểu 50), tạo game pass đúng giá rồi dán ID.",
  },
  {
    id: "card",
    methods: ["VNG", "Card Robux"],
    title: "Roblox chính hãng",
    desc: "Nạp theo gói VNG hoặc Card Robux chính hãng (nhận mã qua Zalo hoặc Email).",
  },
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
