import React, { useState, useEffect, lazy, Suspense } from "react";
import { Menu, X, Zap } from "lucide-react";

import { NavList } from "../components/admin/AdminNav";
import usePendingCounts from "../components/admin/usePendingCounts";

// ---- Lazy load các tab để giảm bundle size ban đầu ----
const AdminHome = lazy(() => import("../pages/AdminHome"));
const AdminOrdersTab = lazy(() => import("../pages/AdminOrdersTab"));
const AdminGameOrdersTab = lazy(() => import("../pages/AdminGameOrdersTab"));
const AdminCardOrdersTab = lazy(() => import("../pages/AdminCardOrdersTab"));
const WithdrawalsTab = lazy(() => import("../pages/WithdrawalsTab"));
const AdminSupportTab = lazy(() => import("../pages/AdminSupportTab"));
const PostsTab = lazy(() =>
  import("../pages/AdminContentTabs").then((m) => ({ default: m.PostsTab }))
);
const RobloxOrdersTab = lazy(() => import("../pages/RobloxOrdersTab"));
const LienQuanOrdersTab = lazy(() => import("../pages/LienQuanOrdersTab"));
const PlayTogetherOrdersTab = lazy(() => import("../pages/PlayTogetherOrdersTab"));
const FreeFireOrdersTab = lazy(() => import("../pages/FreeFireOrdersTab"));
const UsersTab = lazy(() =>
  import("../pages/AdminUsersTab").then((m) => ({ default: m.UsersTab }))
);
const BroadcastForm = lazy(() => import("../components/admin/BroadcastForm"));
const PageNoticesTab = lazy(() => import("../components/admin/PageNoticesTab"));
const StorageCleanupTab = lazy(() => import("../components/admin/StorageCleanupTab"));

// Các tab con còn dùng màu sáng cũ (bg-white, text-[#242424]...). Ghi đè trong vùng .sb-admin để chúng hợp nền tối.
const DARK_OVERRIDES = String.raw`
.sb-admin{color:#ededed}
.sb-admin .bg-white{background-color:#1f1f1f!important}
.sb-admin .bg-\[\#f4f4f4\],.sb-admin .bg-\[\#f9fafb\],.sb-admin .bg-\[\#fafafa\]{background-color:#262626!important}
.sb-admin .hover\:bg-\[\#f4f4f4\]:hover{background-color:#2a2a2a!important}
.sb-admin .text-\[\#242424\],.sb-admin .text-black,.sb-admin .text-\[\#111\]{color:#ededed!important}
.sb-admin .text-\[\#6b7280\],.sb-admin .text-\[\#898989\]{color:#a0a0a0!important}
.sb-admin .border-\[\#e5e7eb\]{border-color:#2e2e2e!important}
.sb-admin .bg-\[\#e5e7eb\]{background-color:#2e2e2e!important}
.sb-admin .bg-\[\#101010\]{background-color:#006239!important;color:#fff!important}
.sb-admin .hover\:bg-\[\#242424\]:hover{background-color:#00714a!important}
.sb-admin .bg-\[\#eff6fe\]{background-color:#3ecf8e1a!important}
.sb-admin .text-\[\#0099ff\]{color:#3ecf8e!important}
.sb-admin input,.sb-admin textarea,.sb-admin select{background-color:#262626;color:#ededed;border-color:#363636}
.sb-admin input::placeholder,.sb-admin textarea::placeholder{color:#898989}
`;

// ---- Fallback khi đang load tab ----
function TabLoading() {
  return (
    <div className="flex min-h-[40vh] items-center justify-center">
      <div className="h-7 w-7 animate-spin rounded-full border-2 border-[#2e2e2e] border-t-[#3ecf8e]" />
    </div>
  );
}

// ---- Helper đọc/ghi tab từ URL ----
const VALID_TABS = [
  "home", "orders", "game-orders", "card-orders", "withdrawals",
  "support", "posts", "roblox-orders", "lienquan-orders",
  "playtogether-orders", "freefire-orders", "users", "notify", "page-notices",
  "storage-cleanup",
];

function readTabFromUrl() {
  if (typeof window === "undefined") return "home";
  const params = new URLSearchParams(window.location.search);
  const tab = params.get("tab");
  return tab && VALID_TABS.includes(tab) ? tab : "home";
}

function writeTabToUrl(tab) {
  if (typeof window === "undefined") return;
  const url = new URL(window.location.href);
  if (tab === "home") url.searchParams.delete("tab");
  else url.searchParams.set("tab", tab);
  window.history.replaceState({}, "", url.toString());
}

export default function Admin() {
  const [activeTab, setActiveTab] = useState(readTabFromUrl);
  const [menuOpen, setMenuOpen] = useState(false);
  const [counts = {}, refreshCounts] = usePendingCounts();

  // Badge tổng: KHÔNG tính posts (posts không phải việc "cần xử lý gấp")
  const badges = {
    orders: counts.redeem || 0,
    "game-orders": counts.game || 0,
    "card-orders": counts.cards || 0,
    withdrawals: counts.withdrawals || 0,
    support: counts.tickets || 0,
    posts: counts.posts || 0,
  };
  const totalPending =
    badges.orders +
    badges["game-orders"] +
    badges["card-orders"] +
    badges.withdrawals +
    badges.support;

  // Scroll top sau khi tab đã render
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [activeTab]);

  // Khóa scroll body khi drawer mở (fix iOS)
  useEffect(() => {
    if (!menuOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [menuOpen]);

  // Đóng drawer bằng phím Esc
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  // Sync URL khi tab đổi (hỗ trợ back/forward giữa các tab)
  useEffect(() => {
    writeTabToUrl(activeTab);
  }, [activeTab]);

  // Hỗ trợ back/forward của trình duyệt
  useEffect(() => {
    const onPop = () => setActiveTab(readTabFromUrl());
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const go = (tabId) => {
    if (!VALID_TABS.includes(tabId)) tabId = "home";
    setActiveTab(tabId);
    setMenuOpen(false);
  };

  const nav = (
    <NavList activeTab={activeTab} onSelect={go} badges={badges} />
  );

  // Map tab -> element (chỉ render tab đang active, dùng lazy bên trong)
  const TABS = {
    home: <AdminHome counts={counts} onGo={go} onRefresh={refreshCounts} />,
    orders: <AdminOrdersTab onChanged={refreshCounts} />,
    "game-orders": <AdminGameOrdersTab onChanged={refreshCounts} />,
    "card-orders": <AdminCardOrdersTab onChanged={refreshCounts} />,
    withdrawals: <WithdrawalsTab />,
    support: <AdminSupportTab onChanged={refreshCounts} />,
    posts: <PostsTab />,
    "roblox-orders": <RobloxOrdersTab />,
    "lienquan-orders": <LienQuanOrdersTab />,
    "playtogether-orders": <PlayTogetherOrdersTab />,
    "freefire-orders": <FreeFireOrdersTab />,
    users: <UsersTab />,
    notify: <BroadcastForm />,
    "page-notices": <PageNoticesTab />,
    "storage-cleanup": <StorageCleanupTab />,
  };

  const currentTab = TABS[activeTab] ?? TABS.home;

  return (
    <div className="sb-admin min-h-screen bg-[#1c1c1c]">
      <style>{DARK_OVERRIDES}</style>

      {/* Thanh trên cùng kiểu Supabase: logo tia sét xanh + breadcrumb */}
      <header className="sticky top-0 z-40 border-b border-[#2e2e2e] bg-[#1c1c1c]">
        <div className="flex h-12 items-center justify-between px-4">
          <button onClick={() => go("home")} className="flex items-center gap-2.5">
            <Zap size={20} className="text-[#3ecf8e]" fill="#3ecf8e" />
            <span className="text-[13px] text-[#ededed]">
              nxx315<span className="mx-2 text-[#4d4d4d]">/</span>
              <span className="font-medium">Admin</span>
            </span>
          </button>

          <button
            onClick={() => setMenuOpen(true)}
            aria-label="Mở menu"
            className="relative flex h-8 w-8 items-center justify-center rounded-md border border-[#363636] bg-[#262626] text-[#ededed] lg:hidden"
          >
            <Menu size={16} />
            {totalPending > 0 && (
              <span className="absolute -right-1.5 -top-1.5 rounded-full bg-[#3ecf8e] px-1.5 py-0.5 text-[10px] font-semibold leading-none text-[#0b1f15]">
                {totalPending}
              </span>
            )}
          </button>
        </div>
      </header>

      {menuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true">
          <div className="absolute inset-0 bg-black/70" onClick={() => setMenuOpen(false)} />
          <div className="absolute right-0 top-0 flex h-full w-[82%] max-w-xs flex-col border-l border-[#2e2e2e] bg-[#171717]">
            <div className="flex h-12 items-center justify-between border-b border-[#2e2e2e] px-4">
              <span className="text-[13px] font-medium text-[#ededed]">Menu</span>
              <button
                onClick={() => setMenuOpen(false)}
                aria-label="Đóng menu"
                className="flex h-8 w-8 items-center justify-center rounded-md text-[#a0a0a0] hover:bg-[#262626]"
              >
                <X size={17} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-3">{nav}</div>
          </div>
        </div>
      )}

      <div className="flex">
        <aside className="sticky top-12 hidden h-[calc(100vh-48px)] w-60 shrink-0 overflow-y-auto border-r border-[#2e2e2e] bg-[#171717] p-3 lg:block">
          {nav}
        </aside>

        <main className="min-w-0 flex-1 px-4 py-6 lg:px-10">
          <div className="mx-auto max-w-5xl">
            <Suspense fallback={<TabLoading />}>{currentTab}</Suspense>
          </div>
        </main>
      </div>
    </div>
  );
}
