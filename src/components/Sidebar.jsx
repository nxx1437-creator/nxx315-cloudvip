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
import { useAppTheme } from "../lib/appTheme.js";

// Menu kiểu DuckMoney: mục đơn bấm là đi luôn, mục có mũi tên sổ ra các kênh con (có icon riêng).
// tone = màu ô vuông bo góc đựng icon (chỉ dùng cho khung trượt trên điện thoại, kiểu Krea).
// Dùng màu dạng [#hex] cho ô trắng để darkMode.css không đổi nó thành màu tối.
const MENU = [
  { label: "Trang chính", icon: Home, path: "/dashboard", tone: "bg-[#ffffff] text-[#0f172a]" },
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

// Điện thoại (kiểu Krea): phần dưới đường kẻ là các dòng chữ trơn, không icon
const MOBILE_TEXT_ROWS = [
  { label: "Hướng dẫn", path: "/guide" },
  { label: "Trung tâm trợ giúp", path: "/help" },
  { label: "Liên hệ hỗ trợ", path: "/support" },
  { label: "Điều khoản", path: "/terms" },
];

const BADGE_STYLES = {
  hot: "bg-rose-500 text-white",
  new: "bg-emerald-500 text-white",
  coin: "bg-amber-400 text-white",
};

// Bảng màu khung menu điện thoại theo chế độ đen / trắng của web (class "dark" trên <html>).
// Toàn bộ dùng màu dạng [#hex] để darkMode.css không đổi lung tung.
const MOBILE_THEME = {
  dark: {
    bg: "#141414",
    frame: "bg-[#141414] text-white",
    accent: "text-emerald-400",
    rowActive: "bg-[#262626]",
    rowPress: "active:bg-[#222]",
    childActive: "bg-[#262626] text-white",
    childIdle: "text-white/60 active:bg-[#222]",
    childIconActive: "text-emerald-400",
    childIconIdle: "text-white/40",
    muted: "text-white/40",
    sub: "text-white/50",
    treeLine: "border-white/10",
    divider: "border-white/10",
    closeBtn: "border-white/20 text-white",
    cardBorder: "border-white/15",
    avatarRing: "border-white/40 bg-[#141414]",
    avatarInner: "bg-[#262626]",
    pillInner: "bg-[#141b3a] text-white",
    logout: "text-rose-400",
  },
  light: {
    bg: "#ffffff",
    frame: "bg-[#ffffff] text-[#0f172a]",
    accent: "text-emerald-600",
    rowActive: "bg-[#eceff4]",
    rowPress: "active:bg-[#f1f3f7]",
    childActive: "bg-[#eceff4] text-[#0f172a]",
    childIdle: "text-[#475569] active:bg-[#f1f3f7]",
    childIconActive: "text-emerald-600",
    childIconIdle: "text-[#94a3b8]",
    muted: "text-[#94a3b8]",
    sub: "text-[#64748b]",
    treeLine: "border-[#0f172a]/10",
    divider: "border-[#0f172a]/10",
    closeBtn: "border-[#0f172a]/20 text-[#0f172a]",
    cardBorder: "border-[#0f172a]/15",
    avatarRing: "border-[#0f172a]/30 bg-[#ffffff]",
    avatarInner: "bg-[#eceff4]",
    pillInner: "bg-[#ffffff] text-[#0f172a]",
    logout: "text-rose-600",
  },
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

// Độ bo của 2 góc trái phần trang lộ ra bên phải khung (px). Càng lớn đường cong càng rõ.
const EDGE_R = 44;

// docked = true (máy tính): khung menu bo góc gắn cố định bên trái, màu sáng, không có lớp phủ, không tự đóng khi chuyển trang.
// docked = false (điện thoại): khung menu phẳng, full chiều cao, đúng kiểu Krea — chữ nhỏ gọn, ô icon nhỏ,
// mục đang xem nổi nền, đường kẻ chia nhóm, dòng chữ trơn bên dưới, thẻ tài khoản tròn dưới đáy.
// Màu khung theo chế độ đen / trắng của web.
// Mép phải của khung là một đường cong: giữa thẳng, hai đầu trên/dưới cong vào như thẻ trang bo góc của Krea.
export default function Sidebar({ open, onClose, docked = false }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { dark } = useAppTheme();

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

  /* ========================= ĐIỆN THOẠI: khung phẳng kiểu Krea, theo chế độ đen/trắng ========================= */
  if (!docked) {
    const T = dark ? MOBILE_THEME.dark : MOBILE_THEME.light;
    const initial = (email || "N").trim().charAt(0).toUpperCase();
    const iconItems = MENU.filter((m) => m.label !== "Hướng dẫn" && m.label !== "Hỗ trợ");

    // Ô icon "Trang chính" là ô trắng; ở giao diện trắng đổi thành ô tối để còn nhìn thấy
    const toneOf = (item) =>
      item.path === "/dashboard" && !dark ? "bg-[#0f172a] text-[#ffffff]" : item.tone;

    // Nhãn viên thuốc: viền chuyển màu cam → xanh (như "New", "70% off" của Krea)
    const renderPill = (item) =>
      item.badge ? (
        <span className="shrink-0 rounded-full bg-gradient-to-r from-amber-500 to-blue-500 p-[1.5px]">
          <span
            className={`block rounded-full px-2 py-[3px] text-[12px] font-semibold leading-none ${T.pillInner}`}
          >
            {item.badge}
          </span>
        </span>
      ) : null;

    const BG = T.bg;

    return (
      <>
        {/* Lớp phủ nhẹ, phần trang bên phải khung lộ ra (phủ cả thanh đầu trang) */}
        <div
          className={`fixed inset-0 z-[60] bg-black/40 transition-opacity duration-200 ${
            open ? "opacity-100" : "pointer-events-none opacity-0"
          }`}
          onClick={onClose}
        />

        {/* Khung phẳng, rộng ~82% màn hình.
            Khi đóng phải trượt xa thêm EDGE_R px: 2 miếng chêm bo góc nằm ngoài mép phải khung (right: -EDGE_R),
            nếu chỉ trượt đúng -100% thì chúng vẫn lòi ra mép trái màn hình thành mảng đen. */}
        <aside
          className={`fixed inset-y-0 left-0 z-[70] flex transform-gpu flex-col transition-transform duration-200 ease-out will-change-transform ${T.frame}`}
          style={{
            width: "min(82vw, 360px)",
            paddingTop: "env(safe-area-inset-top)",
            transform: open ? "translateX(0)" : `translateX(calc(-100% - ${EDGE_R}px))`,
          }}
        >
          {/* Hai miếng chêm ở mép phải: bo cong 2 góc trái của phần trang bên phải (đường cong như Krea) */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-0"
            style={{
              right: -EDGE_R,
              width: EDGE_R,
              height: EDGE_R,
              background: `radial-gradient(circle at 100% 100%, transparent ${EDGE_R - 0.5}px, ${BG} ${EDGE_R}px)`,
            }}
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0"
            style={{
              right: -EDGE_R,
              width: EDGE_R,
              height: EDGE_R,
              background: `radial-gradient(circle at 100% 0%, transparent ${EDGE_R - 0.5}px, ${BG} ${EDGE_R}px)`,
            }}
          />

          {/* Logo + nút tròn (chỗ nút tìm kiếm của Krea) */}
          <div className="flex items-center justify-between gap-2 px-5 pb-3 pt-4">
            <button
              onClick={() => handleNavigate("/dashboard")}
              className="min-w-0 truncate text-left text-[22px] font-semibold leading-none tracking-tight"
            >
              Nxx315 <span className={T.accent}>Studio</span>
            </button>
            <button
              onClick={onClose}
              aria-label="Close"
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border transition active:scale-95 ${T.closeBtn}`}
            >
              <X size={18} />
            </button>
          </div>

          {/* Danh sách chính */}
          <nav className="min-h-0 flex-1 overflow-y-auto px-2 pt-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <div className="space-y-0.5">
              {iconItems.map((item) => {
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
                        className={`flex w-full items-center gap-3 rounded-[18px] px-2.5 py-2 text-left transition-colors ${T.rowPress} ${
                          hasActiveChild ? T.rowActive : ""
                        }`}
                      >
                        <span
                          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-[7px] ${toneOf(item)}`}
                        >
                          <Icon size={14} />
                        </span>
                        <span className="min-w-0 flex-1 truncate text-[15px] font-medium">
                          {item.label}
                        </span>
                        <ChevronDown
                          size={15}
                          className={`shrink-0 transition-transform ${T.muted} ${
                            isOpen ? "rotate-180" : ""
                          }`}
                        />
                      </button>

                      {isOpen && (
                        <div className={`ml-[22px] mt-0.5 space-y-0.5 border-l pl-3 ${T.treeLine}`}>
                          {item.children.map((child) => {
                            const ChildIcon = child.icon;
                            const isActive = child.path === activePath;
                            return (
                              <button
                                key={child.path}
                                onClick={() => handleNavigate(child.path)}
                                className={`flex w-full items-center gap-3 rounded-[14px] px-3 py-2 text-left transition-colors ${
                                  isActive ? T.childActive : T.childIdle
                                }`}
                              >
                                <ChildIcon
                                  size={15}
                                  className={`shrink-0 ${isActive ? T.childIconActive : T.childIconIdle}`}
                                />
                                <span
                                  className={`min-w-0 flex-1 truncate text-[14px] ${
                                    isActive ? "font-semibold" : "font-normal"
                                  }`}
                                >
                                  {child.label}
                                </span>
                                {renderPill(child)}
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
                    className={`flex w-full items-center gap-3 rounded-[18px] px-2.5 py-2 text-left transition-colors ${
                      isActive ? T.rowActive : T.rowPress
                    }`}
                  >
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-[7px] ${toneOf(item)}`}
                    >
                      <Icon size={14} />
                    </span>
                    <span className="min-w-0 flex-1 truncate text-[15px] font-medium">
                      {item.label}
                    </span>
                    {renderPill(item)}
                  </button>
                );
              })}
            </div>

            {/* Đường kẻ + các dòng chữ trơn (như Pricing / Enterprise / Offers) */}
            <div className={`mx-2 mt-2 border-t ${T.divider}`} />
            <div className="pb-2">
              {MOBILE_TEXT_ROWS.map((row) => {
                const isActive = row.path === activePath;
                return (
                  <button
                    key={row.path}
                    onClick={() => handleNavigate(row.path)}
                    className={`flex w-full items-center justify-between rounded-[18px] px-3.5 py-3 text-left text-[16px] font-medium transition-colors ${T.rowPress} ${
                      isActive ? T.rowActive : ""
                    }`}
                  >
                    {row.label}
                  </button>
                );
              })}
              <button
                onClick={handleLogout}
                className={`flex w-full items-center justify-between rounded-[18px] px-3.5 py-3 text-left text-[16px] font-medium transition-colors ${T.rowPress} ${T.logout}`}
              >
                Đăng xuất
                <LogOut size={16} />
              </button>
            </div>
          </nav>

          {/* Đáy: thẻ tài khoản tròn, vòng đôi quanh avatar */}
          <div
            className="shrink-0 px-4 pt-2"
            style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 16px)" }}
          >
            <button
              onClick={() => handleNavigate("/profile")}
              className={`flex w-full items-center gap-3 rounded-full border-2 py-2 pl-2.5 pr-4 text-left transition active:scale-[0.98] ${T.cardBorder}`}
            >
              <span
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 p-[3px] ${T.avatarRing}`}
              >
                <span
                  className={`flex h-full w-full items-center justify-center rounded-full text-[16px] font-semibold ${T.avatarInner}`}
                >
                  {initial}
                </span>
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[16px] font-semibold leading-tight">
                  {email || "Tài khoản"}
                </span>
                <span className={`block text-[14px] leading-tight ${T.sub}`}>Xem hồ sơ</span>
              </span>
              <ChevronRight size={16} className={`shrink-0 ${T.muted}`} />
            </button>
          </div>
        </aside>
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
