import React, { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Bell, Globe, Menu, Settings, ChevronDown } from "lucide-react";

import useSession from "../hooks/useSession.js";
import useProfile from "../hooks/useProfile.js";
import useLevelProgress from "../hooks/useLevelProgress.js";
import { supabase } from "../lib/supabaseClient.js";
import Sidebar from "./Sidebar.jsx";
import { Avatar } from "./home/HomeUI.jsx";
import { useI18n } from "../i18n/index.js";

// Máy tính (>= 768px): thanh menu bên trái hiện sẵn, bấm nút 3 gạch hoặc X để đóng (nhớ lựa chọn).
// Điện thoại: ẩn sẵn, bấm nút 3 gạch để mở dạng nguồn trượt.
const SIDEBAR_CLOSED_KEY = "sidebar_closed";
const SIDEBAR_WIDTH = 288; // px, chừa chỗ cho khung menu bo góc (268px + lề)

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

// variant: "default" (thanh trắng bo góc nổi) | "gh" (kiểu GitHub, dùng cho trang hồ sơ)
export default function TopHeader({ variant = "default" }) {
  const gh = variant === "gh";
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
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const notifRef = useRef(null);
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

  // Load notifications + Realtime
  useEffect(() => {
    if (!session?.user?.id) return;

    const loadNotifs = async () => {
      const { data } = await supabase
        .from("notifications")
        .select("*")
        .eq("user_id", session.user.id)
        .order("created_at", { ascending: false })
        .limit(10);

      setNotifications(data || []);
      setUnreadCount((data || []).filter((n) => !n.is_read).length);
    };

    loadNotifs();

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
        (payload) => {
          setNotifications((prev) => [payload.new, ...prev].slice(0, 10));
          setUnreadCount((c) => c + 1);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [session?.user?.id]);

  // Đóng dropdown khi click ngoài
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("touchstart", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
    };
  }, []);

  const handleMarkAllAsRead = async () => {
    if (!session?.user?.id) return;
    await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("user_id", session.user.id)
      .eq("is_read", false);

    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    setUnreadCount(0);
  };

  const handleClickNotif = async (notif) => {
    if (!notif.is_read) {
      await supabase
        .from("notifications")
        .update({ is_read: true })
        .eq("id", notif.id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === notif.id ? { ...n, is_read: true } : n))
      );
      setUnreadCount((c) => Math.max(0, c - 1));
    }
    if (notif.action_url) navigate(notif.action_url);
    setNotifOpen(false);
  };

  const formatTime = (dateStr) => {
    const diff = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
    if (diff < 60) return t("dash2.agoNow");
    if (diff < 3600) return t("dash2.agoMin", { n: Math.floor(diff / 60) });
    if (diff < 86400) return t("dash2.agoHour", { n: Math.floor(diff / 3600) });
    if (diff < 604800) return t("dash2.agoDay", { n: Math.floor(diff / 86400) });
    return new Date(dateStr).toLocaleDateString(lang === "en" ? "en-US" : "vi-VN");
  };

  const iconBtn = gh
    ? "flex h-9 w-9 items-center justify-center rounded-md border border-[#d0d7de] bg-white text-[#1f2328] transition active:scale-95 dark:border-[#30363d] dark:bg-[#21262d] dark:text-[#e6edf3]"
    : "flex h-10 w-10 items-center justify-center rounded-full text-slate-700 transition hover:bg-slate-100";
  const ic = gh ? 18 : 22;

  return (
    <>
      {/* Thanh đầu trang: khung bo góc nổi, nền đặc (không làm mờ nền nên cuộn không giật) */}
      <header className="sticky top-0 z-30 px-3 pt-3">
        <div
          className={`mx-auto flex max-w-md items-center justify-between gap-2 px-3 md:max-w-5xl ${
            gh
              ? "rounded-xl border border-[#d0d7de] bg-[#f6f8fa] py-2.5 dark:border-[#30363d] dark:bg-[#161b22]"
              : "rounded-2xl border border-slate-200 bg-white py-2 shadow-sm"
          }`}
        >
          <div className="flex min-w-0 items-center gap-1">
            {/* Nút 3 gạch: mở/đóng thanh menu bên trái */}
            <button
              onClick={toggleSidebar}
              aria-label="Menu"
              aria-expanded={sidebarOpen}
              className={`shrink-0 ${iconBtn}`}
            >
              <Menu size={ic} />
            </button>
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
            {/* Cài đặt (chỉ hiện trên máy tính) */}
            <button
              onClick={() => navigate("/profile")}
              aria-label="Settings"
              className={`hidden md:flex ${iconBtn}`}
            >
              <Settings size={ic} />
            </button>

            {/* Chuông */}
            <div ref={notifRef} className="relative">
              <button
                onClick={() => setNotifOpen((prev) => !prev)}
                aria-label="Notifications"
                className={`relative ${iconBtn}`}
              >
                <Bell size={ic} />
                {unreadCount > 0 &&
                  (gh ? (
                    <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[#0969da]" />
                  ) : (
                    <span className="absolute right-0.5 top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-bold text-white">
                      {unreadCount > 99 ? "99+" : unreadCount}
                    </span>
                  ))}
              </button>

              {notifOpen && (
                <div className="fixed left-3 right-3 top-[76px] z-50 mx-auto max-w-sm overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
                  <div className="flex items-center justify-between border-b border-emerald-100 bg-emerald-50 px-4 py-3">
                    <div className="flex items-center gap-2">
                      <Bell size={15} className="text-emerald-700" />
                      <h3 className="font-mono text-[12px] font-bold uppercase tracking-[0.15em] text-slate-900">
                        {t("hd.notif")}
                      </h3>
                    </div>
                    {unreadCount > 0 && (
                      <button
                        onClick={handleMarkAllAsRead}
                        className="text-[11px] font-semibold text-emerald-700 hover:text-emerald-800"
                      >
                        {t("hd.markAll")}
                      </button>
                    )}
                  </div>

                  <div className="max-h-[360px] overflow-y-auto">
                    {notifications.length === 0 ? (
                      <div className="p-8 text-center">
                        <Bell size={26} className="mx-auto mb-2 text-slate-300" />
                        <p className="text-xs font-semibold text-slate-500">
                          {t("hd.notifEmpty")}
                        </p>
                      </div>
                    ) : (
                      notifications.map((n) => (
                        <button
                          key={n.id}
                          onClick={() => handleClickNotif(n)}
                          className={`flex w-full items-start justify-between gap-3 border-b border-slate-100 px-4 py-3.5 text-left transition last:border-0 ${
                            !n.is_read
                              ? "bg-emerald-50/50 hover:bg-emerald-50"
                              : "bg-white hover:bg-slate-50"
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <p
                              className={`text-[13px] leading-5 ${
                                !n.is_read
                                  ? "font-bold text-slate-900"
                                  : "font-semibold text-slate-700"
                              }`}
                            >
                              {n.title}
                            </p>
                            {n.body && (
                              <p className="mt-0.5 text-[11.5px] leading-5 text-slate-500">
                                {n.body}
                              </p>
                            )}
                          </div>
                          <span className="shrink-0 pt-0.5 font-mono text-[10px] text-slate-400">
                            {formatTime(n.created_at)}
                          </span>
                        </button>
                      ))
                    )}
                  </div>

                  <button
                    onClick={() => {
                      setNotifOpen(false);
                      navigate("/notifications");
                    }}
                    className="flex w-full items-center justify-center border-t border-slate-100 bg-white px-4 py-3 text-[12.5px] font-bold text-emerald-700 transition hover:bg-emerald-50"
                  >
                    {t("hd.viewAll")}
                  </button>
                </div>
              )}
            </div>

            <button
              onClick={() => setLang(lang === "vi" ? "en" : "vi")}
              aria-label="Language"
              className={iconBtn}
            >
              <Globe size={ic} />
            </button>

            {/* Avatar + tên người dùng (tên chỉ hiện trên máy tính) → sang trang hồ sơ */}
            <button
              onClick={() => navigate("/profile")}
              aria-label="Profile"
              className={`flex items-center gap-2 rounded-full ${
                gh ? "ml-0.5" : "ml-1.5"
              }`}
            >
              <Avatar
                src={avatarUrl}
                name={displayName}
                size={gh ? 36 : 40}
                className={gh ? "ring-1 ring-[#d0d7de] dark:ring-[#30363d]" : "ring-2 ring-emerald-200"}
              />
              <span
                className={`hidden max-w-[140px] truncate text-sm font-bold md:block ${
                  gh ? "text-[#1f2328] dark:text-[#e6edf3]" : "text-slate-800"
                }`}
              >
                {displayName}
              </span>
              <ChevronDown
                size={14}
                className={`hidden md:block ${
                  gh ? "text-[#656d76]" : "text-slate-400"
                }`}
              />
            </button>
          </div>
        </div>
      </header>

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
