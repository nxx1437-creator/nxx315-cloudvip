import { supabase } from "./supabaseClient.js";

export const fmt = (n) => Number(n || 0).toLocaleString("vi-VN");

export const imgUrl = (v) =>
  !v
    ? null
    : /^https?:/.test(v)
    ? v
    : supabase.storage.from("game_logos").getPublicUrl(v).data.publicUrl;

export const ago = (d) => {
  const s = (Date.now() - new Date(d).getTime()) / 1000;
  if (s < 60) return "Vừa xong";
  if (s < 3600) return `${Math.floor(s / 60)} phút trước`;
  if (s < 86400) return `${Math.floor(s / 3600)} giờ trước`;
  return `${Math.floor(s / 86400)} ngày trước`;
};

export const fmtDate = (d) => {
  const x = new Date(d);
  const p = (n) => String(n).padStart(2, "0");
  return `${p(x.getDate())}/${p(x.getMonth() + 1)}/${x.getFullYear()} ${p(x.getHours())}:${p(x.getMinutes())}`;
};

export const STATUS = {
  success: { label: "Thành công", cls: "border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-500/40 dark:bg-emerald-500/10 dark:text-emerald-300" },
  processing: { label: "Đang xử lý", cls: "border-sky-300 bg-sky-50 text-sky-700 dark:border-sky-500/40 dark:bg-sky-500/10 dark:text-sky-300" },
  pending: { label: "Chờ duyệt", cls: "border-amber-300 bg-amber-50 text-amber-700 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-300" },
  cancelled: { label: "Đã huỷ", cls: "border-rose-300 bg-rose-50 text-rose-700 dark:border-rose-500/40 dark:bg-rose-500/10 dark:text-rose-300" },
};

const ERR = {
  insufficient_coins: "Bạn không đủ xu để mua sản phẩm này.",
  out_of_stock: "Sản phẩm đã hết hàng.",
  item_not_found: "Sản phẩm không tồn tại hoặc đã ngừng bán.",
  qty_too_high: "Số lượng vượt quá giới hạn mỗi lần mua.",
  invalid_qty: "Số lượng không hợp lệ.",
  not_authenticated: "Bạn cần đăng nhập để mua hàng.",
};
export const shopError = (e) => ERR[(e?.message || "").trim()] || "Có lỗi xảy ra, thử lại nhé.";

export async function fetchBalance() {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return 0;
  const { data } = await supabase.from("profiles").select("coins").eq("id", user.id).single();
  return data?.coins ?? 0;
}

export const isSoldOut = (it) => it.stock_left !== null && it.stock_left <= 0;
