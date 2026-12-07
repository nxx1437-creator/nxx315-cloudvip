import { applyDiscount } from "./pricing.js";

export const SUPABASE_STORAGE =
  "https://rwglwovohbyqmbbzdvdj.supabase.co/storage/v1/object/public/game_logos";

export const FREEFIRE_BANNER =
  "https://i.postimg.cc/zXRFmTRm/360ea6e8f89e333c28b933bdd375865d.jpg";

export const FREEFIRE_LOGO =
  "https://i.postimg.cc/V6fjJqCt/35bb5af231507e04fa472687d360b560.jpg";

const IMG =
  "https://i.postimg.cc/pLCZkRFm/7b56688f6af685a41d10ec608aa7507b.jpg";

// Giá GỐC (chưa giảm theo ngày)
const BASE_PACKAGES = [
  { id: "ff-25", amount: 5000, diamond: 25, image: IMG },
  { id: "ff-51", amount: 10000, diamond: 51, image: IMG },
  { id: "ff-113", amount: 20000, diamond: 113, image: IMG },
  { id: "ff-283", amount: 50000, diamond: 283, image: IMG },
  { id: "ff-566", amount: 100000, diamond: 566, image: IMG },
  { id: "ff-1132", amount: 200000, diamond: 1132, image: IMG },
  { id: "ff-2830", amount: 500000, diamond: 2830, image: IMG },
  { id: "ff-5750", amount: 1000000, diamond: 5750, image: IMG },
  { id: "ff-11500", amount: 2000000, diamond: 11500, image: IMG },
];

// Gói có id nằm trong danh sách này thì còn hàng, còn lại hiển thị "Hết hàng"
export const AVAILABLE_PACKAGE_IDS = [
  "ff-25",
  "ff-51",
  "ff-113",
  "ff-283",
  "ff-566",
  "ff-1132",
  "ff-2830",
  "ff-5750",
  "ff-11500",
];

// `amount` = giá hiển thị đã trừ giảm giá hôm nay (giá thật do create-freefire-order quyết định)
export const PACKAGES = BASE_PACKAGES.map((p) => ({
  ...p,
  baseAmount: p.amount,
  amount: applyDiscount(p.amount),
  soldOut: !AVAILABLE_PACKAGE_IDS.includes(p.id),
}));

export const formatPrice = (value) =>
  new Intl.NumberFormat("vi-VN").format(Number(value || 0)) + "đ";
