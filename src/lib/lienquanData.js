import { applySale } from "./pricing.js";

// Ảnh lấy từ link postimg (Storage dự án cũ đã bị khóa nên không dùng nữa).
// Chưa có ảnh riêng cho từng gói Quân Huy nên tạm dùng logo Liên Quân.
const QUANHUY_IMG =
  "https://i.postimg.cc/vBPbyyyz/edc7c5fd981c44e2dfc533688f28d6c8.jpg";

// amount trong BASE là giá gốc; giá hiển thị đã trừ khuyến mãi (applySale).
// PHẢI khớp create-lienquan-order ở máy chủ (server là nơi quyết định giá thật).
const BASE = [
  { id: "lq-5", amount: 6000, quanhuy: 10, originalPrice: 6000, image: QUANHUY_IMG },
  { id: "lq-10", amount: 11000, quanhuy: 20, originalPrice: 12000, image: QUANHUY_IMG },
  { id: "lq-20", amount: 21000, quanhuy: 40, originalPrice: 24000, image: QUANHUY_IMG },
  { id: "lq-50", amount: 51000, quanhuy: 102, originalPrice: 60000, image: QUANHUY_IMG },
  { id: "lq-100", amount: 100500, quanhuy: 204, originalPrice: 120000, image: QUANHUY_IMG },
  { id: "lq-200", amount: 200500, quanhuy: 408, originalPrice: 240000, image: QUANHUY_IMG },
  { id: "lq-500", amount: 500500, quanhuy: 1020, originalPrice: 600000, image: QUANHUY_IMG },
  { id: "lq-1000", amount: 1000500, quanhuy: 2090, originalPrice: 1200000, image: QUANHUY_IMG },
  { id: "lq-2000", amount: 2000500, quanhuy: 4180, originalPrice: 2400000, image: QUANHUY_IMG },
];

export const PACKAGES = BASE.map((p) => {
  const amount = applySale(p.amount);
  return {
    ...p,
    baseAmount: p.amount,
    amount,
    discount:
      p.originalPrice > amount
        ? Math.round((1 - amount / p.originalPrice) * 100)
        : 0,
  };
});
