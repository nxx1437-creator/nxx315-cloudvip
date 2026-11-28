// Giá gốc (Coin). Giá hiển thị = giá gốc trừ % giảm của HÔM NAY (giờ Việt Nam).
// - Thứ 7 và Chủ nhật: giảm WEEKEND_PCT.
// - Ngày thường: "vòng quay" ra 1 mức trong WHEEL, cố định cả ngày cho mọi người.
// Máy chủ (create-roblox-order) dùng đúng công thức này và là nơi quyết định giá thật.
const VN_OFFSET_MS = 7 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

export const WEEKEND_PCT = 10;
export const WHEEL = [1, 2, 3, 5, 7];

export function discountPercentFor(date = new Date()) {
  const vn = date.getTime() + VN_OFFSET_MS;
  const dow = new Date(vn).getUTCDay(); // 0 = CN, 6 = T7
  if (dow === 0 || dow === 6) return WEEKEND_PCT;
  const day = Math.floor(vn / DAY_MS);
  return WHEEL[(Math.imul(day, 2654435761) >>> 0) % WHEEL.length];
}

export const applyDiscount = (base, pct = discountPercentFor()) =>
  Math.round((base * (100 - pct)) / 100);
