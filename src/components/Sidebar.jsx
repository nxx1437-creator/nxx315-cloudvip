import React, { useEffect, useState } from "react";
import {
  Home,
  ListChecks,
  Store,
  Sparkles,
  Gift,
  CreditCard,
  History,
  Heart,
  User,
  LifeBuoy,
  X,
  LogOut,
  Coins,
  FileWarning,
  HelpCircle,
  Search,
  ChevronDown,
} from "lucide-react";
import { useNavigate, useLocation } from "react-router-dom";

import { supabase } from "../lib/supabaseClient.js";

const SECTIONS = [
  {
    title: "Tổng quan",
    items: [
      { path: "/dashboard", label: "Trang chính", icon: Home },
      { path: "/profile", label: "Hồ sơ", icon: User },
    ],
  },
  {
    title: "Kiếm coin",
    items: [
      { path: "/tasks", label: "Nhiệm vụ", icon: ListChecks },
      { path: "/minigames", label: "Mini Games", icon: Sparkles, badge: "NEW", badgeType: "new" },
      { path: "/invite", label: "Mời bạn", icon: Gift, badge: "+200", badgeType: "coin" },
    ],
  },
  {
    title: "Mua sắm",
    items: [
      { path: "/store", label: "Cửa hàng", icon: Store, badge: "HOT", badgeType: "hot" },
      { path: "/wallet", label: "Ví & Nạp thẻ", icon: CreditCard },
      { path: "/history", label: "Lịch sử đơn hàng", icon: History },
    ],
  },
  {
    title: "Khác",
    items: [
      { path: "/community", label: "Cộng đồng", icon: Heart },
      { path: "/support", label: "Hỗ trợ", icon: LifeBuoy },
      { path: "/help", label: "Trung tâm trợ giúp", icon: HelpCircle },
      { path: "/terms", label: "Điều khoản", icon: FileWarning },
    ],
  },
];

const BADGE_STYLES = {
  hot: "bg-rose-50 text-rose-600 ring-1 ring-rose-200",
  new: "bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200",
  coin: "bg-amber-50 text-amber-600 ring-1 ring-amber-200",
};

// docked = true (máy tính): thanh menu gắn cố định bên trái, không có lớp phủ và không tự đóng khi chuyển trang.
// docked = false (điện thoại): nguồn trượt có lớp phủ, tự đóng khi chọn mục.
export default function Sidebar({ open, onClose, coins, docked = false }) {
  const navigate = useNavigate();
  const location = useLocation();

  const [profile, setProfile] = useState(null);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [query, setQuery] = useState("");
  const [openSections, setOpenSections] = useState(
    () => new Set(SECTIONS.map((s) => s.title))
  );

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

  const toggleSection = (title) => {
    setOpenSections((prev) => {
      const next = new Set(prev);
      if (next.has(title)) next.delete(title);
      else next.add(title);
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

  const q = query.trim().toLowerCase();
  const filteredSections = SECTIONS.map((s) => ({
    ...s,
    items: q ? s.items.filter((i) => i.label.toLowerCase().includes(q)) : s.items,
  })).filter((s) => s.items.length > 0);

  // Máy tính đang đóng thanh menu → không vẽ gì
  if (docked && !open) return null;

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
        <div className="flex items-center gap-3 border-b border-slate-100 px-4 py-3.5">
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

        {/* Số dư + nạp coin */}
        <div className="mx-3 mt-3 flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5">
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Số dư khả dụng
            </p>
            {loadingProfile ? (
              <div className="mt-1 h-6 w-24 animate-pulse rounded bg-slate-200" />
            ) : (
              <p className="truncate text-xl font-extrabold leading-tight text-slate-900">
                {finalCoins.toLocaleString("vi-VN")}
                <span className="ml-1 text-xs font-bold text-amber-500">Coin</span>
              </p>
            )}
          </div>
          <button
            onClick={() => {
              navigate("/wallet");
              closeAfterNav();
            }}
            className="flex shrink-0 items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold text-white transition hover:bg-emerald-700 active:scale-95"
          >
            <Coins size={14} />
            Nạp
          </button>
        </div>

        {/* Tìm kiếm */}
        <div className="px-3 pt-3">
          <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-slate-400 transition focus-within:border-emerald-400 focus-within:ring-2 focus-within:ring-emerald-100">
            <Search size={15} className="shrink-0" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm kiếm..."
              className="w-full min-w-0 bg-transparent text-sm text-slate-700 outline-none placeholder:text-slate-400"
            />
          </div>
        </div>

        {/* Menu — chia nhóm thu gọn được */}
        <nav className="flex-1 overflow-y-auto px-3 pb-3 pt-2 [scrollbar-width:thin]">
          {filteredSections.map((section) => {
            const isOpen = q ? true : openSections.has(section.title);
            return (
              <div key={section.title} className="mb-1">
                <button
                  onClick={() => toggleSection(section.title)}
                  className="flex w-full items-center justify-between px-2 py-2 text-left"
                >
                  <span className="text-[10.5px] font-bold uppercase tracking-widest text-slate-400">
                    {section.title}
                  </span>
                  <ChevronDown
                    size={14}
                    className={`text-slate-300 transition-transform ${
                      isOpen ? "" : "-rotate-90"
                    }`}
                  />
                </button>

                {isOpen && (
                  <div className="space-y-0.5">
                    {section.items.map((item) => {
                      const Icon = item.icon;
                      const isActive =
                        item.path &&
                        (location.pathname === item.path ||
                          location.pathname.startsWith(item.path + "/"));

                      return (
                        <button
                          key={item.label}
                          onClick={() => handleNavigate(item.path)}
                          className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition ${
                            isActive
                              ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                              : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                          }`}
                        >
                          <Icon
                            size={18}
                            strokeWidth={isActive ? 2.3 : 1.9}
                            className={`shrink-0 ${
                              isActive ? "text-emerald-600" : "text-slate-400"
                            }`}
                          />
                          <span
                            className={`min-w-0 flex-1 truncate text-sm ${
                              isActive ? "font-bold" : "font-medium"
                            }`}
                          >
                            {item.label}
                          </span>
                          {item.badge && (
                            <span
                              className={`shrink-0 rounded-md px-1.5 py-0.5 text-[9.5px] font-extrabold ${
                                BADGE_STYLES[item.badgeType] || BADGE_STYLES.coin
                              }`}
                            >
                              {item.badge}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* Đăng xuất */}
        <div className="border-t border-slate-100 p-3">
          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-bold text-rose-500 transition hover:bg-rose-50"
          >
            <LogOut size={18} />
            Đăng xuất
          </button>
        </div>
      </aside>
    </>
  );
}
