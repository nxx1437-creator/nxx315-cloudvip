// src/lib/noticePages.js — danh sách trang cho "Thông báo theo trang" (admin chọn trang, popup tự khớp theo đường dẫn)
// key = đường dẫn của trang (vd "/tasks"); "all" = hiện ở mọi trang. Thêm trang mới: thêm 1 dòng vào NOTICE_PAGES.
export const NOTICE_PAGES = [
  { key: "all", label: "Tất cả các trang" },
  { key: "/dashboard", label: "Trang chủ" },
  { key: "/tasks", label: "Nhiệm vụ" },
  { key: "/tasks/history", label: "Lịch sử nhiệm vụ" },
  { key: "/checkin", label: "Điểm danh" },
  { key: "/milestones", label: "Mốc thưởng" },
  { key: "/leaderboard", label: "Bảng xếp hạng" },
  { key: "/store", label: "Cửa hàng" },
  { key: "/store/roblox", label: "Cửa hàng — Roblox" },
  { key: "/store/lien-quan", label: "Cửa hàng — Liên Quân" },
  { key: "/store/free-fire", label: "Cửa hàng — Free Fire" },
  { key: "/store/play-together", label: "Cửa hàng — Play Together" },
  { key: "/store/fc-mobile", label: "Cửa hàng — FC Mobile" },
  { key: "/store/valorant", label: "Cửa hàng — Valorant" },
  { key: "/cards", label: "Đổi thẻ cào" },
  { key: "/wallet", label: "Ví" },
  { key: "/withdraw", label: "Rút tiền" },
  { key: "/withdraw/history", label: "Lịch sử rút tiền" },
  { key: "/history", label: "Lịch sử đơn hàng" },
  { key: "/invite", label: "Mời bạn bè" },
  { key: "/level", label: "Cấp độ" },
  { key: "/profile", label: "Hồ sơ của tôi" },
  { key: "/u", label: "Hồ sơ người khác" },
  { key: "/minigames", label: "Mini game" },
  { key: "/feed", label: "Bảng tin cộng đồng" },
  { key: "/videos", label: "Video" },
  { key: "/shop", label: "Shop vật phẩm" },
  { key: "/shop-earn", label: "Shop Earn" },
  { key: "/creator", label: "Creator" },
  { key: "/notifications", label: "Thông báo" },
  { key: "/guide", label: "Hướng dẫn" },
  { key: "/help", label: "Trung tâm trợ giúp" },
];

export const pageLabel = (key) => NOTICE_PAGES.find((p) => p.key === key)?.label || key;

// đường dẫn hiện tại -> key trang (trang có tham số gộp về 1 key)
export function pageKeyOf(pathname = "") {
  const p = pathname.replace(/\/+$/, "") || "/";
  if (p.startsWith("/u/")) return "/u";
  if (p.startsWith("/guide/")) return "/guide";
  if (p === "/creator" || p.startsWith("/creator/")) return "/creator";
  return p;
}

// trang KHÔNG bao giờ hiện popup (đăng nhập, admin, đang nhận thưởng nhiệm vụ, thanh toán...) — kể cả thông báo "Tất cả các trang"
const HIDDEN = [
  "/admin", "/login", "/register", "/auth", "/task/callback", "/onboarding", "/banned",
  "/verify-email", "/forgot-password", "/account-review", "/thanh-toan-thanh-cong", "/nap-thanh-cong",
];
export const isNoticeHidden = (pathname = "") =>
  pathname === "/" || HIDDEN.some((h) => pathname === h || pathname.startsWith(`${h}/`));
