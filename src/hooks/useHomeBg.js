import { useEffect, useState } from "react";
import { getAppearance, subscribe, isSafeImageUrl } from "../lib/appearance.js";

// Hình nền trang chủ / điểm danh: lấy từ cài đặt giao diện cá nhân (src/lib/appearance.js).
// Trả về { bg } với bg = { url, opacity } khi có hình nền hợp lệ, ngược lại bg = null.
// opacity (0-100) là độ đậm của thẻ phủ lên hình nền để chữ vẫn dễ đọc.
const CARD_OPACITY = 85;

function pick() {
  const url = isSafeImageUrl(getAppearance().bg_url);
  return url ? { url, opacity: CARD_OPACITY } : null;
}

export default function useHomeBg() {
  const [bg, setBg] = useState(pick);

  useEffect(() => {
    setBg(pick());
    return subscribe(() => setBg(pick()));
  }, []);

  return { bg };
}
