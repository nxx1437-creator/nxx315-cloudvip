import React, { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Bell, Globe, Menu, Coins } from "lucide-react";

import useSession from "../hooks/useSession.js";
import useProfile from "../hooks/useProfile.js";
import useLevelProgress from "../hooks/useLevelProgress.js";
import { supabase } from "../lib/supabaseClient.js";
import Sidebar from "./Sidebar.jsx";
import OutageNotice from "./OutageNotice.jsx";
import PlantXpToast from "./PlantXpToast.jsx";
import InfoCenter from "./InfoCenter.jsx";
import { SettingsMenu, ProfileMenu } from "./HeaderMenus.jsx";
import { useI18n } from "../i18n/index.js";

// Máy tính (>= 768px): thanh menu bên trái hiện sẵn, bấm nút 3 gạch hoặc X để đóng (nhớ lựa chọn).
// Điện thoại: ẩn sẵn, bấm nút 3 gạch để mở dạng nguồn trượt.
const SIDEBAR_CLOSED_KEY = "sidebar_closed";
const SIDEBAR_WIDTH = 288; // px, trùng w-72 của Sidebar khi gắn cố định

function useIsDesktop() {
  const get = () =>
    typeof window !== "undefined" &&
    !!window.matchMedia &&
    window.matchMedia("(min-width: 768px)").matches;
  const [desktop, setDesktop] = useState(get);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(min-width: 768px)");
    const handler = () => setDesktop(mq.matches);
    handler();
    if (mq.addEventListener) mq.addEventListener("change", handler);
    else mq.addListener(handler);
    return () => {
      if (mq.removeEventListener) mq.removeEventListener("change", handler);
      else mq.removeListener(handler);
    };
  }, []);

  return desktop;
}

// Lớp mờ dần phía sau thanh đầu trang (kiểu Krea): KHÔNG có nền đặc.
// Nội dung cuộn lên dưới các nút sẽ bị làm mờ và nhạt dần theo chiều từ trên xuống,
// hết hẳn ở mép dưới nên không còn đường/dải trắng nào.
// pointer-events-none để bấm xuyên qua được vào nội dung.
const FADE_MASK = "linear-gradient(to bottom, #000 0%, #000 45%, transparent 100%)";
function HeaderFade() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 top-0 h-[calc(100%+22px)] bg-gradient-to-b from-[#f6f8fa]/80 via-[#f6f8fa]/40 to-transparent backdrop-blur-md dark:from-[#0b1120]/80 dark:via-[#0b1120]/40"
      style={{ WebkitMaskImage: FADE_MASK, maskImage: FADE_MASK }}
    />
  );
}

// variant: "default" (thanh xanh mint như cũ) | "gh" (kiểu GitHub, dùng cho trang hồ sơ)
//          | "krea" (kiểu app: nút tròn, viên thuốc số xu ở giữa; dùng cho trang chủ)
export default function TopHeader({ variant = "default" }) {
  const gh = variant === "gh";
  // Mọi trang (trừ kiểu "gh") dùng thanh giống trang chủ: nút tròn + viên thuốc số xu ở giữa
  const kr = variant !== "gh";
  const { t, lang, setLang } = useI18n();
  const navigate = useNavigate();
  const { session } = useSession();
  const { profile } = useProfile();
  const { data: lv } = useLevelProgress(session?.user?.id);

  const desktop = useIsDesktop();
  const [drawerOpen, setDrawerOpen] = useState(false); // điện thoại
  const [dockOpen, setDockOpen] = useState(() => {
    try {
      return localStorage.getItem(SIDEBAR_CLOSED_KEY) !== "1";
    } catch {
      return true;
    }
  }); // máy tính
  const sidebarOpen = desktop ? dockOpen : drawerOpen;

  const [notifOpen, setNotifOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  // mỗi thanh đầu trang một mã riêng → 2 thanh cùng mở không đụng kênh realtime của nhau
  const instanceId = useRef(Math.random().toString(36).slice(2, 10));

  const displayName =
    profile?.username ||
    session?.user?.user_metadata?.username ||
    session?.user?.email?.split("@")[0] ||
    t("dash.fallbackName");
  const initial = displayName.charAt(0).toUpperCase();
  const avatarUrl =
    profile?.avatar_url ||
    session?.user?.user_metadata?.avatar_url ||
    session?.user?.user_metadata?.picture ||
    "";

  const setDock = (v) => {
    setDockOpen(v);
    try {
      localStorage.setItem(SIDEBAR_CLOSED_KEY, v ? "0" : "1");
    } catch {
      /* bỏ qua */
    }
  };

  const toggleSidebar = () => {
    if (desktop) setDock(!dockOpen);
    else setDrawerOpen((v) => !v);
  };

  const closeSidebar = () => {
    if (desktop) setDock(false);
    else setDrawerOpen(false);
  };

  // Thanh menu gắn cố định ở bên trái (máy tính) → đẩy nội dung trang sang phải
  useEffect(() => {
    const docked = desktop && dockOpen;
    document.body.style.transition = "padding-left 0.2s ease";
    document.body.style.paddingLeft = docked ? `${SIDEBAR_WIDTH}px` : "";
    return () => {
      document.body.style.paddingLeft = "";
    };
  }, [desktop, dockOpen]);

  // Đếm thông báo chưa đọc + Realtime (danh sách chi tiết do InfoCenter tự tải khi mở)
  useEffect(() => {
    if (!session?.user?.id) return;

    const loadUnread = async () => {
      const { count } = await supabase
        .from("notifications")
        .select("id", { count: "exact", head: true })
        .eq("user_id", session.user.id)
        .eq("is_read", false);
      setUnreadCount(count || 0);
    };

    loadUnread();

    const channel = supabase
      .channel(`notifications-${session.user.id}-${instanceId.current}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${session.user.id}`,
        },
        () => {
          setUnreadCount((c) => c + 1);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [session?.user?.id]);

  // Nút tròn kiểu kính mờ (nền trong suốt + làm mờ phía sau) để đọc rõ khi nội dung cuộn qua phía dưới
  const iconBtn = kr
    ? "flex h-10 w-10 items-center justify-center rounded-full border border-slate-200/90 bg-white/55 text-slate-700 backdrop-blur-md transition active:scale-95 dark:border-white/15 dark:bg-white/5 dark:text-white"
    : gh
    ? "flex h-9 w-9 items-center justify-center rounded-md border border-[#d0d7de] bg-white text-[#1f2328] transition active:scale-95 dark:border-[#30363d] dark:bg-[#21262d] dark:text-[#e6edf3]"
    : "flex h-10 w-10 items-center justify-center rounded-full text-slate-700 transition hover:bg-white";
  const ic = gh ? 18 : kr ? 20 : 22;

  const menuBtn = (
    <button
      onClick={toggleSidebar}
      aria-label="Menu"
      aria-expanded={sidebarOpen}
      className={`shrink-0 ${iconBtn}`}
    >
      <Menu size={ic} />
    </button>
  );

  const bellBtn = (
    <button
      onClick={() => setNotifOpen(true)}
      aria-label="Notifications"
      className={`relative ${iconBtn}`}
    >
      <Bell size={ic} />
      {unreadCount > 0 &&
        (gh ? (
          <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[#0969da]" />
        ) : (
          <span className="absolute right-0 top-0 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-bold text-white">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        ))}
    </button>
  );

  const langBtn = (
    <button
      onClick={() => setLang(lang === "vi" ? "en" : "vi")}
      aria-label="Language"
      className={iconBtn}
    >
      <Globe size={ic} />
    </button>
  );

  const profileMenu = (
    <ProfileMenu
      displayName={displayName}
      avatarUrl={avatarUrl}
      level={lv?.level ?? profile?.level}
      coins={profile?.coins}
      gh={gh}
    />
  );

  return (
    <>
      <header
        className={
          kr
            ? // Kiểu Krea: không có nền, chỉ có lớp mờ dần phía sau (HeaderFade)
              "sticky top-0 z-30"
            : gh
            ? "sticky top-0 z-30 border-b border-[#d0d7de] bg-[#f6f8fa]/95 backdrop-blur dark:border-[#30363d] dark:bg-[#161b22]/95"
            : "sticky top-0 z-30 bg-[#eefaf7]/90 backdrop-blur"
        }
      >
        {kr && <HeaderFade />}
        {kr ? (
          <div className="relative mx-auto flex max-w-md items-center justify-between gap-2 px-4 py-3 md:max-w-5xl">
            {menuBtn}

            {/* Viên thuốc số xu hiện tại ở giữa, viền chuyển màu; bấm để mở ví */}
            <button
              onClick={() => navigate("/wallet")}
              aria-label={lang === "en" ? "Coin balance" : "Số dư xu"}
              className="min-w-0 shrink rounded-full bg-gradient-to-r from-amber-500 to-blue-500 p-[1.5px] transition active:scale-95"
            >
              <span className="flex h-10 items-center gap-2 rounded-full bg-[#f8fafc] px-3.5 dark:bg-[#141414]">
                <Coins size={18} className="shrink-0 text-amber-500" />
                <span className="truncate text-[17px] font-semibold tabular-nums leading-none text-slate-900 dark:text-white">
                  {Number(profile?.coins || 0).toLocaleString(lang === "en" ? "en-US" : "vi-VN")}
                </span>
              </span>
            </button>

            <div className="flex shrink-0 items-center gap-1.5">
              {bellBtn}
              {langBtn}
              {profileMenu}
            </div>
          </div>
        ) : (
          <div
            className={`mx-auto flex max-w-md items-center justify-between gap-2 px-4 md:max-w-5xl ${
              gh ? "py-3.5" : "py-3"
            }`}
          >
            <div className="flex min-w-0 items-center gap-1">
              {/* Nút 3 gạch: mở/đóng thanh menu bên trái */}
              {menuBtn}
              <button
                onClick={() => navigate("/dashboard")}
                className={
                  gh
                    ? "shrink-0 text-[18px] font-bold leading-none tracking-tight text-[#1f2328] dark:text-[#e6edf3]"
                    : "shrink-0 text-[20px] font-extrabold leading-none tracking-tight text-slate-900 sm:text-[22px]"
                }
              >
                Nxx315 <span className="text-emerald-600">Studio</span>
              </button>
            </div>

            <div className={`flex shrink-0 items-center ${gh ? "gap-1.5" : "gap-0.5"}`}>
              {/* Cài đặt: nhạc nền, âm lượng (màn hình quá hẹp thì để trong menu avatar) */}
              <div className="hidden min-[400px]:block">
                <SettingsMenu iconBtn={iconBtn} ic={ic} />
              </div>

              {/* Chuông: mở Trung tâm thông tin */}
              {bellBtn}
              {langBtn}

              {/* Avatar + tên: bấm để mở bảng tài khoản */}
              {profileMenu}
            </div>
          </div>
        )}
      </header>

      {/* Trung tâm thông tin (Giới thiệu / Thông báo) */}
      <InfoCenter
        open={notifOpen}
        onClose={() => setNotifOpen(false)}
        userId={session?.user?.id}
        onUnreadChange={setUnreadCount}
      />

      {/* Thông báo hệ thống: nằm ngay dưới thanh đầu trang */}
      <OutageNotice />

      {/* Thẻ nổi "Cây nhận +20 XP" khi hoàn thành nhiệm vụ */}
      <PlantXpToast />

      <Sidebar
        open={sidebarOpen}
        docked={desktop}
        onClose={closeSidebar}
        displayName={displayName}
        initial={initial}
        avatarUrl={avatarUrl}
        coins={profile?.coins}
        level={lv?.level ?? profile?.level}
      />
    </>
  );
}
