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
export default function Sidebar({ open, onClose, coins, docked = false }) {
  const navigate = useNavigate();
  const location = useLocation();

  const [profile, setProfile] = useState(null);
  const [loadingProfile, setLoadingProfile] = useState(true);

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

  useEffect(() => {
    if (!open) return;

    let alive = true;

    const loadProfile = async () => {
      setLoadingProfile(true);
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (!user) {
          if (alive) setLoadingProfile(false);
          return;
        }

        const fallbackUsername = user.email?.split("@")[0] || "user";
        const fallbackDisplayName =
          user.user_metadata?.full_name ||
          user.user_metadata?.name ||
          fallbackUsername;
        const fallbackAvatar =
          user.user_metadata?.avatar_url ||
          user.user_metadata?.picture ||
          null;

        const { data, error } = await supabase
          .from("profiles")
          .select("id, username, display_name, avatar_url, coins")
          .eq("id", user.id)
          .maybeSingle();

        if (error) console.warn("Load profile error:", error);

        if (alive) {
          setProfile({
            id: user.id,
            username: data?.username || fallbackUsername,
            display_name:
              data?.display_name ||
              data?.username ||
              fallbackDisplayName ||
              fallbackUsername,
            avatar_url: data?.avatar_url || fallbackAvatar,
            coins: data?.coins ?? 0,
          });
        }
      } catch (error) {
        console.error("Load profile error:", error);
      } finally {
        if (alive) setLoadingProfile(false);
      }
    };

    loadProfile();
    return () => {
      alive = false;
    };
  }, [open]);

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

  const displayName = profile?.display_name || profile?.username || "Người dùng";
  const username = profile?.username ? `@${profile.username}` : "@user";
  const avatarUrl = profile?.avatar_url;
  const initial = (displayName || "U").charAt(0).toUpperCase();
  const finalCoins = Number(profile?.coins ?? coins ?? 0);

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
      {/* Lớp phủ (chỉ dùng cho khung trượt trên điện thoại) */}
      {!docked && (
        <div
          className={`fixed inset-0 z-40 bg-slate-900/30 backdrop-blur-[2px] transition-opacity duration-300 ${
            open ? "opacity-100" : "pointer-events-none opacity-0"
          }`}
          onClick={onClose}
        />
      )}

      {/* Khung menu bo góc nổi, cách mép màn hình một chút như DuckMoney */}
      <aside
        className={
          docked
            ? "fixed bottom-3 left-3 top-3 z-30 flex w-[268px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_8px_30px_rgba(15,23,42,0.08)]"
            : `fixed bottom-3 left-3 top-3 z-50 flex w-[84%] max-w-[320px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl transition-transform duration-300 ease-out ${
                open ? "translate-x-0" : "-translate-x-[110%]"
              }`
        }
      >
        {/* Logo + nút đóng */}
        <div className="flex items-center justify-between gap-2 border-b border-slate-200 px-5 py-[18px]">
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
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-3 [scrollbar-width:thin]">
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
                    className={`flex w-full items-center gap-3 rounded-xl border px-3 py-3 text-left transition ${
                      isOpen
                        ? "border-slate-200 bg-slate-50"
                        : "border-transparent hover:bg-slate-100"
                    } ${hasActiveChild ? "text-emerald-700" : "text-slate-700"}`}
                  >
                    <Icon
                      size={19}
                      className={`shrink-0 ${hasActiveChild ? "text-emerald-600" : "text-slate-500"}`}
                    />
                    <span className="min-w-0 flex-1 truncate text-[14.5px] font-semibold">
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
                    <div className="mt-1 space-y-0.5 pl-3">
                      {item.children.map((child) => {
                        const ChildIcon = child.icon;
                        const isActive = child.path === activePath;
                        return (
                          <button
                            key={child.path}
                            onClick={() => handleNavigate(child.path)}
                            className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition ${
                              isActive
                                ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-300"
                                : "text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                            }`}
                          >
                            <ChildIcon
                              size={16}
                              className={`shrink-0 ${isActive ? "text-emerald-600" : "text-slate-400"}`}
                            />
                            <span
                              className={`min-w-0 flex-1 truncate text-[14px] ${
                                isActive ? "font-bold" : "font-medium"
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
                className={`flex w-full items-center gap-3 rounded-xl border px-3 py-3 text-left transition ${
                  isActive
                    ? "border-emerald-300 bg-emerald-50 text-emerald-700"
                    : "border-transparent text-slate-700 hover:bg-slate-100"
                }`}
              >
                <Icon
                  size={19}
                  className={`shrink-0 ${isActive ? "text-emerald-600" : "text-slate-500"}`}
                />
                <span
                  className={`min-w-0 flex-1 truncate text-[14.5px] ${
                    isActive ? "font-bold" : "font-semibold"
                  }`}
                >
                  {item.label}
                </span>
                {renderBadge(item)}
              </button>
            );
          })}
        </nav>

        {/* Số dư + tài khoản */}
        <div className="space-y-2 border-t border-slate-200 p-3">
          <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5">
            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Số dư khả dụng
              </p>
              {loadingProfile ? (
                <div className="mt-1 h-5 w-20 animate-pulse rounded bg-slate-200" />
              ) : (
                <p className="truncate text-lg font-extrabold leading-tight text-slate-900">
                  {finalCoins.toLocaleString("vi-VN")}
                  <span className="ml-1 text-xs font-bold text-amber-500">Coin</span>
                </p>
              )}
            </div>
            <button
              onClick={() => handleNavigate("/wallet")}
              className="flex shrink-0 items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold text-white transition hover:bg-emerald-700 active:scale-95"
            >
              <Coins size={14} />
              Nạp
            </button>
          </div>

          <div className="flex items-center gap-2.5 rounded-xl px-1.5 py-1">
            {loadingProfile ? (
              <div className="h-9 w-9 shrink-0 animate-pulse rounded-full bg-slate-200" />
            ) : (
              <>
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt={displayName}
                    className="h-9 w-9 shrink-0 rounded-full object-cover ring-2 ring-emerald-100"
                    onError={(e) => {
                      e.currentTarget.style.display = "none";
                      if (e.currentTarget.nextElementSibling) {
                        e.currentTarget.nextElementSibling.style.display = "flex";
                      }
                    }}
                  />
                ) : null}
                <div
                  className={`h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-sm font-bold text-white ${
                    avatarUrl ? "hidden" : "flex"
                  }`}
                >
                  {initial}
                </div>
              </>
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13.5px] font-bold leading-tight text-slate-900">
                {displayName}
              </p>
              <p className="truncate text-[11.5px] text-slate-400">{username}</p>
            </div>
            <button
              onClick={handleLogout}
              aria-label="Đăng xuất"
              title="Đăng xuất"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-rose-500 transition hover:bg-rose-50"
            >
              <LogOut size={18} />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
