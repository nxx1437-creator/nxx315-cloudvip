// Giá gốc (Coin). Giá hiển thị = giá gốc trừ % giảm của HÔM NAY (giờ Việt Nam).
// - Thứ 7 và Chủ nhật: giảm WEEKEND_PCT.
// - Ngày thường: "vòng quay" ra 1 mức trong WHEEL, cố định cả ngày cho mọi người.
// - Khuyến mãi Giáng Sinh: tới SALE_END_MS giảm ít nhất SALE_PCT% (Roblox, Free Fire).
//   Liên Quân không có giảm theo ngày nên dùng applySale (chỉ giảm SALE_PCT%).
// Máy chủ (create-roblox-order, create-freefire-order, create-lienquan-order)
// dùng đúng công thức này và là nơi quyết định giá thật.
const VN_OFFSET_MS = 7 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

export const WEEKEND_PCT = 10;
export const WHEEL = [1, 2, 3, 5, 7];

// Khuyến mãi Giáng Sinh: hết hạn 13:00 ngày 26/12/2026 (giờ Việt Nam)
export const SALE_PCT = 10;
export const SALE_END_MS = Date.parse("2026-12-26T13:00:00+07:00");
export const saleActive = (now = Date.now()) => now < SALE_END_MS;

export function discountPercentFor(date = new Date()) {
  const vn = date.getTime() + VN_OFFSET_MS;
  const dow = new Date(vn).getUTCDay(); // 0 = CN, 6 = T7
  let pct;
  if (dow === 0 || dow === 6) {
    pct = WEEKEND_PCT;
  } else {
    const day = Math.floor(vn / DAY_MS);
    pct = WHEEL[(Math.imul(day, 2654435761) >>> 0) % WHEEL.length];
  }
  return saleActive(date.getTime()) ? Math.max(pct, SALE_PCT) : pct;
}

export const applyDiscount = (base, pct = discountPercentFor()) =>
  Math.round((base * (100 - pct)) / 100);

// Chỉ giảm theo đợt khuyến mãi (không theo ngày): dùng cho Liên Quân
export const applySale = (base) =>
  saleActive() ? Math.round((base * (100 - SALE_PCT)) / 100) : base;
