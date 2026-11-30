import React, { useEffect, useMemo, useState } from "react";
import {
  Home,
  Coins,
  Store,
  Wallet,
  Trophy,
  TrendingUp,
  Video,
  Heart,
  User,
  BookOpen,
  LifeBuoy,
  ListChecks,
  Sparkles,
  Gift,
  History,
  ShoppingBag,
  Palette,
  Receipt,
  MessageCircle,
  HelpCircle,
  FileText,
  X,
  LogOut,
  ChevronDown,
} from "lucide-react";
import { useNavigate, useLocation } from "react-router-dom";

import { supabase } from "../lib/supabaseClient.js";

// Menu kiểu DuckMoney: mục đơn bấm là đi luôn, mục có mũi tên sổ ra các kênh con (có icon riêng).
const MENU = [
  { label: "Trang chính", icon: Home, path: "/dashboard" },
  {
    label: "Kiếm coin",
    icon: Coins,
    children: [
      { label: "Nhiệm vụ", icon: ListChecks, path: "/tasks" },
      { label: "Mini Games", icon: Sparkles, path: "/minigames", badge: "NEW", badgeType: "new" },
      { label: "Mời bạn bè", icon: Gift, path: "/invite", badge: "+200", badgeType: "coin" },
      { label: "Lịch sử nhiệm vụ", icon: History, path: "/link-history" },
    ],
  },
  {
    label: "Cửa hàng",
    icon: Store,
    children: [
      { label: "Cửa hàng vật phẩm", icon: Gift, path: "/shop", badge: "NEW", badgeType: "new" },
      { label: "Mua hàng", icon: ShoppingBag, path: "/store", badge: "HOT", badgeType: "hot" },
      { label: "Khung & hiệu ứng", icon: Palette, path: "/cosmetics" },
      { label: "Lịch sử đơn hàng", icon: Receipt, path: "/history" },
    ],
  },
  { label: "Ví & Nạp thẻ", icon: Wallet, path: "/wallet" },
  { label: "Xếp hạng", icon: Trophy, path: "/leaderboard" },
  { label: "Cấp độ", icon: TrendingUp, path: "/level" },
  { label: "Creator", icon: Video, path: "/creator" },
  { label: "Cộng đồng", icon: Heart, path: "/community" },
  { label: "Hồ sơ", icon: User, path: "/profile" },
  { label: "Hướng dẫn", icon: BookOpen, path: "/guide" },
  {
    label: "Hỗ trợ",
    icon: LifeBuoy,
    children: [
      { label: "Liên hệ hỗ trợ", icon: MessageCircle, path: "/support" },
      { label: "Trung tâm trợ giúp", icon: HelpCircle, path: "/help" },
      { label: "Điều khoản", icon: FileText, path: "/terms" },
    ],
  },
];

const BADGE_STYLES = {
  hot: "bg-rose-500 text-white",
  new: "bg-emerald-500 text-white",
  coin: "bg-amber-400 text-white",
};

// Mọi đường dẫn lá trong menu → dùng để chọn mục đang mở (khớp dài nhất thắng).
const ALL_LEAVES = MENU.flatMap((m) => (m.children ? m.children : [m]));

function pickActivePath(pathname) {
  let best = null;
  for (const leaf of ALL_LEAVES) {
    if (!leaf.path) continue;
    const hit = pathname === leaf.path || pathname.startsWith(leaf.path + "/");
    if (hit && (!best || leaf.path.length > best.length)) best = leaf.path;
  }
  return best;
}

function groupOfPath(path) {
  if (!path) return null;
  const g = MENU.find((m) => m.children && m.children.some((c) => c.path === path));
  return g ? g.label : null;
}

// docked = true (máy tính): khung menu bo góc gắn cố định bên trái, không có lớp phủ, không tự đóng khi chuyển trang.
// docked = false (điện thoại): khung menu trượt ra có lớp phủ, tự đóng khi chọn mục.
// Không còn tự tải hồ sơ / số dư: menu chỉ vẽ danh sách nên mở ra là có ngay, không giật.
export default function Sidebar({ open, onClose, docked = false }) {
  const navigate = useNavigate();
  const location = useLocation();

  const activePath = useMemo(() => pickActivePath(location.pathname), [location.pathname]);

  const [openGroups, setOpenGroups] = useState(() => {
    const g = groupOfPath(pickActivePath(location.pathname));
    return new Set(g ? [g] : []);
  });

  // Chuyển trang → tự sổ nhóm chứa trang đang xem
  useEffect(() => {
    const g = groupOfPath(activePath);
    if (!g) return;
    setOpenGroups((prev) => {
      if (prev.has(g)) return prev;
      const next = new Set(prev);
      next.add(g);
      return next;
    });
  }, [activePath]);

  // Chỉ khóa cuộn trang khi khung trượt trên điện thoại đang mở
  useEffect(() => {
    if (open && !docked) document.body.style.overflow = "hidden";
    else document.body.style.overflow = "auto";
    return () => {
      document.body.style.overflow = "auto";
    };
  }, [open, docked]);

  const toggleGroup = (label) => {
    setOpenGroups((prev) => {
      const next = new Set(prev);
      if (next.has(label)) next.delete(label);
      else next.add(label);
      return next;
    });
  };

  const closeAfterNav = () => {
    if (!docked) onClose();
  };

  const handleNavigate = (path) => {
    if (path) navigate(path);
    closeAfterNav();
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate("/login");
    closeAfterNav();
  };

  // Máy tính đang đóng thanh menu → không vẽ gì
  if (docked && !open) return null;

  const renderBadge = (item) =>
    item.badge ? (
      <span
        className={`shrink-0 rounded-md px-1.5 py-0.5 text-[9.5px] font-extrabold uppercase ${
          BADGE_STYLES[item.badgeType] || BADGE_STYLES.coin
        }`}
      >
        {item.badge}
      </span>
    ) : null;

  return (
    <>
      {/* Lớp phủ (chỉ dùng cho khung trượt trên điện thoại) — không làm mờ nền để khỏi giật */}
      {!docked && (
        <div
          className={`fixed inset-0 z-40 bg-slate-900/30 transition-opacity duration-200 ${
            open ? "opacity-100" : "pointer-events-none opacity-0"
          }`}
          onClick={onClose}
        />
      )}

      {/* Khung menu bo góc nổi, cách mép màn hình một chút như DuckMoney */}
      <aside
        className={
          docked
            ? "fixed bottom-3 left-3 top-3 z-30 flex w-[268px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white"
            : `fixed bottom-3 left-3 top-3 z-50 flex w-[84%] max-w-[320px] transform-gpu flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl transition-transform duration-200 ease-out will-change-transform ${
                open ? "translate-x-0" : "-translate-x-[110%]"
              }`
        }
      >
        {/* Logo + nút đóng */}
        <div className="flex items-center justify-between gap-2 border-b border-slate-200 px-5 py-4">
          <button
            onClick={() => handleNavigate("/dashboard")}
            className="min-w-0 truncate text-left text-[21px] font-extrabold leading-none tracking-tight text-slate-900"
          >
            Nxx315 <span className="text-emerald-600">Studio</span>
          </button>
          <button
            onClick={onClose}
            aria-label="Close"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            <X size={18} />
          </button>
        </div>

        {/* Menu */}
        <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-2.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {MENU.map((item) => {
            const Icon = item.icon;

            // Mục có con → bấm để sổ ra / thu vào
            if (item.children) {
              const isOpen = openGroups.has(item.label);
              const hasActiveChild = item.children.some((c) => c.path === activePath);
              return (
                <div key={item.label}>
                  <button
                    onClick={() => toggleGroup(item.label)}
                    aria-expanded={isOpen}
                    className={`flex w-full items-center gap-3.5 rounded-xl border px-3 py-2.5 text-left transition-colors ${
                      isOpen
                        ? "border-slate-200 bg-slate-50"
                        : "border-transparent hover:bg-slate-50"
                    } ${hasActiveChild ? "text-emerald-700" : "text-slate-600"}`}
                  >
                    <Icon
                      size={18}
                      className={`shrink-0 ${hasActiveChild ? "text-emerald-600" : "text-slate-500"}`}
                    />
                    <span className="min-w-0 flex-1 truncate text-[15px] font-medium">
                      {item.label}
                    </span>
                    <ChevronDown
                      size={15}
                      className={`shrink-0 text-slate-400 transition-transform ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>

                  {isOpen && (
                    <div className="mt-0.5 space-y-0.5 pl-3">
                      {item.children.map((child) => {
                        const ChildIcon = child.icon;
                        const isActive = child.path === activePath;
                        return (
                          <button
                            key={child.path}
                            onClick={() => handleNavigate(child.path)}
                            className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left transition-colors ${
                              isActive
                                ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-300"
                                : "text-slate-500 hover:bg-slate-50 hover:text-slate-900"
                            }`}
                          >
                            <ChildIcon
                              size={15}
                              className={`shrink-0 ${isActive ? "text-emerald-600" : "text-slate-400"}`}
                            />
                            <span
                              className={`min-w-0 flex-1 truncate text-[14px] ${
                                isActive ? "font-semibold" : "font-normal"
                              }`}
                            >
                              {child.label}
                            </span>
                            {renderBadge(child)}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            }

            // Mục đơn
            const isActive = item.path === activePath;
            return (
              <button
                key={item.label}
                onClick={() => handleNavigate(item.path)}
                className={`flex w-full items-center gap-3.5 rounded-xl border px-3 py-2.5 text-left transition-colors ${
                  isActive
                    ? "border-emerald-300 bg-emerald-50 text-emerald-700"
                    : "border-transparent text-slate-600 hover:bg-slate-50"
                }`}
              >
                <Icon
                  size={18}
                  className={`shrink-0 ${isActive ? "text-emerald-600" : "text-slate-500"}`}
                />
                <span
                  className={`min-w-0 flex-1 truncate text-[15px] ${
                    isActive ? "font-semibold" : "font-medium"
                  }`}
                >
                  {item.label}
                </span>
                {renderBadge(item)}
              </button>
            );
          })}
        </nav>

        {/* Cuối khung: nút Hỗ trợ (to, như nút Discord Support) + đăng xuất */}
        <div className="flex items-center gap-2 border-t border-slate-200 p-3">
          <button
            onClick={() => handleNavigate("/support")}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white transition active:scale-[0.98]"
          >
            <LifeBuoy size={17} />
            Hỗ trợ
          </button>
          <button
            onClick={handleLogout}
            aria-label="Đăng xuất"
            title="Đăng xuất"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-rose-200 bg-rose-50 text-rose-500 transition active:scale-95"
          >
            <LogOut size={18} />
          </button>
        </div>
      </aside>
    </>
  );
}
