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
  X,
  LogOut,
  ChevronDown,
} from "lucide-react";
import { useNavigate, useLocation } from "react-router-dom";

import { supabase } from "../lib/supabaseClient.js";

// Menu phẳng như DuckMoney: mục đơn bấm là đi luôn, mục có mũi tên sổ ra các mục con.
const MENU = [
  { label: "Trang chính", icon: Home, path: "/dashboard" },
  {
    label: "Kiếm coin",
    icon: Coins,
    children: [
      { label: "Nhiệm vụ", path: "/tasks" },
      { label: "Mini Games", path: "/minigames", badge: "NEW", badgeType: "new" },
      { label: "Mời bạn bè", path: "/invite", badge: "+200", badgeType: "coin" },
      { label: "Lịch sử nhiệm vụ", path: "/link-history" },
    ],
  },
  {
    label: "Cửa hàng",
    icon: Store,
    children: [
      { label: "Mua hàng", path: "/store", badge: "HOT", badgeType: "hot" },
      { label: "Khung & hiệu ứng", path: "/cosmetics" },
      { label: "Lịch sử đơn hàng", path: "/history" },
    ],
  },
  {
    label: "Ví",
    icon: Wallet,
    children: [
      { label: "Ví & Nạp thẻ", path: "/wallet" },
      { label: "Rút tiền", path: "/withdraw" },
      { label: "Lịch sử rút tiền", path: "/withdraw/history" },
    ],
  },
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
      { label: "Liên hệ hỗ trợ", path: "/support" },
      { label: "Trung tâm trợ giúp", path: "/help" },
      { label: "Điều khoản", path: "/terms" },
    ],
  },
];

const BADGE_STYLES = {
  hot: "bg-rose-50 text-rose-600 ring-1 ring-rose-200",
  new: "bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200",
  coin: "bg-amber-50 text-amber-600 ring-1 ring-amber-200",
};

// Mọi đường dẫn lá trong menu → dùng để chọn mục đang mở (khớp dài nhất thắng,
// ví dụ /withdraw/history chỉ sáng "Lịch sử rút tiền", không sáng "Rút tiền").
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

// docked = true (máy tính): thanh menu gắn cố định bên trái, không có lớp phủ và không tự đóng khi chuyển trang.
// docked = false (điện thoại): nguồn trượt có lớp phủ, tự đóng khi chọn mục.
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

  // Chỉ khóa cuộn trang khi nguồn trượt trên điện thoại đang mở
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

  // Sau khi chọn mục: nguồn trượt đóng lại, thanh gắn cố định giữ nguyên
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
        className={`shrink-0 rounded-md px-1.5 py-0.5 text-[9.5px] font-extrabold ${
          BADGE_STYLES[item.badgeType] || BADGE_STYLES.coin
        }`}
      >
        {item.badge}
      </span>
    ) : null;

  return (
    <>
      {/* Overlay (chỉ dùng cho nguồn trượt trên điện thoại) */}
      {!docked && (
        <div
          className={`fixed inset-0 z-40 bg-slate-900/30 backdrop-blur-[2px] transition-opacity duration-300 ${
            open ? "opacity-100" : "pointer-events-none opacity-0"
          }`}
          onClick={onClose}
        />
      )}

      <aside
        className={
          docked
            ? "fixed left-0 top-0 z-30 flex h-full w-72 flex-col border-r border-slate-200 bg-white"
            : `fixed left-0 top-0 z-50 flex h-full w-[86%] max-w-[320px] flex-col bg-white shadow-2xl transition-transform duration-300 ease-out ${
                open ? "translate-x-0" : "-translate-x-full"
              }`
        }
      >
        {/* Người dùng + nút đóng */}
        <div className="flex items-center gap-3 border-b border-slate-200 px-4 py-4">
          <div className="shrink-0">
            {loadingProfile ? (
              <div className="h-10 w-10 animate-pulse rounded-full bg-slate-200" />
            ) : (
              <>
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt={displayName}
                    className="h-10 w-10 rounded-full object-cover ring-2 ring-emerald-100"
                    onError={(e) => {
                      e.currentTarget.style.display = "none";
                      if (e.currentTarget.nextElementSibling) {
                        e.currentTarget.nextElementSibling.style.display = "flex";
                      }
                    }}
                  />
                ) : null}
                <div
                  className={`h-10 w-10 items-center justify-center rounded-full bg-emerald-500 text-base font-bold text-white ${
                    avatarUrl ? "hidden" : "flex"
                  }`}
                >
                  {initial}
                </div>
              </>
            )}
          </div>

          <div className="min-w-0 flex-1">
            {loadingProfile ? (
              <>
                <div className="h-3.5 w-24 animate-pulse rounded bg-slate-200" />
                <div className="mt-1.5 h-3 w-16 animate-pulse rounded bg-slate-200" />
              </>
            ) : (
              <>
                <p className="truncate text-sm font-bold leading-tight text-slate-900">
                  {displayName}
                </p>
                <p className="truncate text-xs text-slate-400">{username}</p>
              </>
            )}
          </div>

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
                    className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition hover:bg-slate-100 ${
                      hasActiveChild ? "text-emerald-700" : "text-slate-600"
                    }`}
                  >
                    <Icon
                      size={19}
                      className={`shrink-0 ${hasActiveChild ? "text-emerald-600" : "text-slate-400"}`}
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
                    <div className="ml-[21px] mt-0.5 space-y-0.5 border-l border-slate-200 pl-3">
                      {item.children.map((child) => {
                        const isActive = child.path === activePath;
                        return (
                          <button
                            key={child.path}
                            onClick={() => handleNavigate(child.path)}
                            className={`flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left transition ${
                              isActive
                                ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-300"
                                : "text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                            }`}
                          >
                            <span
                              className={`min-w-0 flex-1 truncate text-[13.5px] ${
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
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition ${
                  isActive
                    ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-300"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <Icon
                  size={19}
                  className={`shrink-0 ${isActive ? "text-emerald-600" : "text-slate-400"}`}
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

        {/* Số dư + nạp + đăng xuất */}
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

          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-bold text-rose-500 transition hover:bg-rose-50"
          >
            <LogOut size={18} />
            Đăng xuất
          </button>
        </div>
      </aside>
    </>
  );
}
