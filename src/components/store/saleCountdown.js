import { useEffect, useState } from "react";

// Đồng hồ đếm ngược dùng chung cho banner và bảng khuyến mãi Giáng Sinh.
// Cập nhật mỗi giây; chỉ component đang dùng hook này render lại.
export const pad2 = (n) => String(n).padStart(2, "0");

export function useCountdown(endMs) {
  const [left, setLeft] = useState(() => Math.max(0, endMs - Date.now()));
  useEffect(() => {
    const id = setInterval(() => {
      setLeft(Math.max(0, endMs - Date.now()));
    }, 1000);
    return () => clearInterval(id);
  }, [endMs]);
  const s = Math.floor(left / 1000);
  return {
    left,
    d: Math.floor(s / 86400),
    h: Math.floor((s % 86400) / 3600),
    m: Math.floor((s % 3600) / 60),
    s: s % 60,
  };
}
