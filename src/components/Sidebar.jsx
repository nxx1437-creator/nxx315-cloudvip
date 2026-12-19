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
  ChevronRight,
} from "lucide-react";
import { useNavigate, useLocation } from "react-router-dom";

import { supabase } from "../lib/supabaseClient.js";

// Menu kiểu DuckMoney: mục đơn bấm là đi luôn, mục có mũi tên sổ ra các kênh con (có icon riêng).
// tone = màu ô vuông bo góc đđựng icon (chỉ dùng cho khung trượt tối trên điện thoại, kiểu Krea).
const MENU = [
  { label: "Trang chính", icon: Home, path: "/dashboard", tone: "bg-white text-slate-900" },
  {
    label: "Kiếm coin",
    icon: Coins,
    tone: "bg-amber-500 text-white",
    children: [
      { label: "Nhiệm vụ", icon: ListChecks, path: "/tasks" },
      { label: "Mời bạn bè", icon: Gift, path: "/invite", badge: "+200", badgeType: "coin" },
      { label: "Lịch sử nhiệm vụ", icon: History, path: "/link-history" },
    ],
  },
  { label: "Cửa hàng", icon: ShoppingBag, path: "/shop", badge: "NEW", badgeType: "new", tone: "bg-pink-500 text-white" },
  {
    label: "Nạp game",
    icon: Store,
    tone: "bg-sky-500 text-white",
    children: [
      { label: "Mua hàng", icon: ShoppingBag, path: "/store", badge: "HOT", badgeType: "hot" },
      { label: "Khung & hiệu ứng", icon: Palette, path: "/cosmetics" },
      { label: "Lịch sử đơn hàng", icon: Receipt, path: "/history" },
    ],
  },
  { label: "Ví & Nạp thẻ", icon: Wallet, path: "/wallet", tone: "bg-emerald-500 text-white" },
  { label: "Xếp hạng", icon: Trophy, path: "/leaderboard", tone: "bg-orange-500 text-white" },
  { label: "Cấp độ", icon: TrendingUp, path: "/level", tone: "bg-violet-500 text-white" },
  { label: "Creator", icon: Video, path: "/creator", tone: "bg-rose-500 text-white" },
  { label: "Cộng đồng", icon: Heart, path: "/community", tone: "bg-fuchsia-500 text-white" },
  { label: "Hồ sơ", icon: User, path: "/profile", tone: "bg-indigo-500 text-white" },
  { label: "Hướng dẫn", icon: BookOpen, path: "/guide", tone: "bg-teal-500 text-white" },
  {
    label: "Hỗ trợ",
    icon: LifeBuoy,
    tone: "bg-blue-500 text-white",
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

// docked = true (máy tính): khung menu bo góc gắn cố định bên trái, màu sáng, không có lớp phủ, không tự đóng khi chuyển trang.
// docked = false (điện thoại): khung menu TỐI trượt ra full chiều cao như Krea — ô icon màu, mục đang xem nổi nền,
// thẻ tài khoản dưới đáy, nút X tròn nằm cạnh khung, phần trang bên phải lộ ra mờ.
export default function Sidebar({ open, onClose, docked = false }) {
  const navigate = useNavigate();
  const location = useLocation();

  const activePath = useMemo(() => pickActivePath(location.pathname), [location.pathname]);

  const [openGroups, setOpenGroups] = useState(() => {
    const g = groupOfPath(pickActivePath(location.pathname));
    return new Set(g ? [g] : []);
  });

  const [email, setEmail] = useState("");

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

  // Thẻ tài khoản (điện thoại): chỉ đọc phiên đăng nhập có sẵn trong máy để lấy email, không gọi mạng
  useEffect(() => {
    if (docked || !open || email) return;
    let alive = true;
    (async () => {
      try {
        const { data } = await supabase.auth.getSession();
        const mail = data?.session?.user?.email || "";
        if (alive && mail) setEmail(mail);
      } catch {
        /* bỏ qua: thẻ sẽ hiện "Tài khoản" */
      }
    })();
    return () => {
      alive = false;
    };
  }, [docked, open, email]);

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

  /* ========================= ĐIỆN THOẠI: khung tối kiểu Krea ========================= */
  if (!docked) {
    const initial = (email || "N").trim().charAt(0).toUpperCase();

    return (
      <>
        {/* Lớp phủ tối, phần trang bên phải khung lộ ra mờ */}
        <div
          className={`fixed inset-0 z-40 bg-black/60 transition-opacity duration-200 ${
            open ? "opacity-100" : "pointer-events-none opacity-0"
          }`}
          onClick={onClose}
        />

        {/* Khung + nút X trượt cùng nhau */}
        <div
          className={`pointer-events-none fixed inset-y-0 left-0 z-50 flex transform-gpu transition-transform duration-200 ease-out will-change-transform ${
            open ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <aside
            className="pointer-events-auto flex h-full flex-col rounded-r-[28px] bg-[#141414] text-white shadow-2xl"
            style={{ width: "min(84vw, 340px)", paddingTop: "env(safe-area-inset-top)" }}
          >
            {/* Logo */}
            <div className="flex items-center justify-between gap-2 px-5 pb-3 pt-5">
              <button
                onClick={() => handleNavigate("/dashboard")}
                className="min-w-0 truncate text-left text-[26px] font-bold leading-none tracking-tight"
              >
                Nxx315 <span className="text-emerald-400">Studio</span>
              </button>
            </div>

            {/* Menu */}
            <nav className="flex-1 space-y-0.5 overflow-y-auto px-2.5 py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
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
                        className={`flex w-full items-center gap-4 rounded-2xl px-3 py-2.5 text-left transition-colors active:bg-[#222] ${
                          isOpen || hasActiveChild ? "bg-[#1c1c1c]" : ""
                        }`}
                      >
                        <span
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] ${item.tone}`}
                        >
                          <Icon size={19} />
                        </span>
                        <span className="min-w-0 flex-1 truncate text-[18px] font-medium">
                          {item.label}
                        </span>
                        <ChevronDown
                          size={16}
                          className={`shrink-0 text-white/40 transition-transform ${
                            isOpen ? "rotate-180" : ""
                          }`}
                        />
                      </button>

                      {isOpen && (
                        <div className="ml-[29px] mt-0.5 space-y-0.5 border-l border-white/10 pl-3">
                          {item.children.map((child) => {
                            const ChildIcon = child.icon;
                            const isActive = child.path === activePath;
                            return (
                              <button
                                key={child.path}
                                onClick={() => handleNavigate(child.path)}
                                className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors ${
                                  isActive
                                    ? "bg-[#262626] text-white"
                                    : "text-white/60 active:bg-[#222]"
                                }`}
                              >
                                <ChildIcon
                                  size={17}
                                  className={`shrink-0 ${isActive ? "text-emerald-400" : "text-white/40"}`}
                                />
                                <span
                                  className={`min-w-0 flex-1 truncate text-[16px] ${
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
                    className={`flex w-full items-center gap-4 rounded-2xl px-3 py-2.5 text-left transition-colors ${
                      isActive ? "bg-[#262626]" : "active:bg-[#222]"
                    }`}
                  >
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] ${item.tone}`}
                    >
                      <Icon size={19} />
                    </span>
                    <span className="min-w-0 flex-1 truncate text-[18px] font-medium">
                      {item.label}
                    </span>
                    {renderBadge(item)}
                  </button>
                );
              })}
            </nav>

            {/* Đáy: thẻ tài khoản + đăng xuất */}
            <div
              className="border-t border-white/10 px-3 pt-3"
              style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 14px)" }}
            >
              <button
                onClick={() => handleNavigate("/profile")}
                className="flex w-full items-center gap-3 rounded-full border border-white/15 px-3 py-2.5 text-left transition active:scale-[0.98]"
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#262626] text-[17px] font-semibold ring-2 ring-white/30">
                  {initial}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[16px] font-semibold">
                    {email || "Tài khoản"}
                  </span>
                  <span className="block text-[13px] text-white/50">Xem hồ sơ</span>
                </span>
                <ChevronRight size={16} className="shrink-0 text-white/40" />
              </button>
              <button
                onClick={handleLogout}
                className="mt-1.5 flex w-full items-center justify-center gap-2 rounded-full py-2.5 text-[14px] font-medium text-rose-400 transition active:scale-[0.98]"
              >
                <LogOut size={16} />
                Đăng xuất
              </button>
            </div>
          </aside>

          {/* Nút X tròn nằm ngoài khung, bên phải */}
          <button
            onClick={onClose}
            aria-label="Close"
            className="pointer-events-auto ml-3 flex h-11 w-11 shrink-0 items-center justify-center self-start rounded-full border border-white/20 bg-black/50 text-white transition active:scale-95"
            style={{ marginTop: "calc(env(safe-area-inset-top) + 16px)" }}
          >
            <X size={20} />
          </button>
        </div>
      </>
    );
  }

  /* ========================= MÁY TÍNH: khung sáng gắn cố định ========================= */
  return (
    <aside className="fixed bottom-3 left-3 top-3 z-30 flex w-[268px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white">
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

      {/* Cuối khung: nút Hỗ trợ + đăng xuất */}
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
  );
}
