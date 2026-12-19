import React from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Home, ListChecks, Gift, Wallet, User } from "lucide-react";
import { useI18n } from "../i18n/index.js";

// fill: icon đang chọn được tô đặc nhẹ (kiểu Krea). ListChecks là nét hở nên tô sẽ bị méo → chỉ làm đậm nét.
const tabs = [
  { path: "/dashboard", labelKey: "nav.home", icon: Home, fill: true },
  { path: "/tasks", labelKey: "nav.tasks", icon: ListChecks, fill: false },
  { path: "/store", labelKey: "nav.store", icon: Gift, fill: true },
  { path: "/wallet", labelKey: "nav.wallet", icon: Wallet, fill: true },
  { path: "/profile", labelKey: "nav.profile", icon: User, fill: true },
];

// Lớp mờ dần phía sau thanh dưới (giống HeaderFade ở thanh đầu trang): nội dung cuộn xuống dưới
// thanh sẽ nhạt và mờ dần về mép dưới, nên không còn viền thẻ / chữ lòi ra quanh viên thuốc.
// pointer-events-none để bấm xuyên qua được vào nội dung.
const FADE_MASK = "linear-gradient(to top, #000 0%, #000 40%, transparent 100%)";

/* Thanh điều hướng dưới: viên thuốc kính MỎNG nổi, chỉ có biểu tượng (không chữ), kiểu Krea.
 * - Viên thuốc: cao ~56px (lề 4px + nút 48px), nền kính mờ, viền mảnh, vệt sáng mép trên, bóng đổ mềm.
 * - Mục đang chọn: viên rộng hơn, có độ sáng riêng; icon tô đặc nhẹ + nét đậm hơn.
 * - Mục còn lại: icon nét mảnh, màu xám dịu.
 * Dùng chung cho mọi trang.
 * (Prop `variant` còn giữ lại để các nơi đang truyền vào không bị lỗi, nhưng không còn tác dụng.) */
export default function BottomNav() {
  const { t } = useI18n();
  const { pathname } = useLocation();
  const navigate = useNavigate();

  return (
    <>
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 bottom-0 z-20 bg-gradient-to-t from-[#f6f8fa]/85 via-[#f6f8fa]/45 to-transparent backdrop-blur-md dark:from-[#0b1120]/85 dark:via-[#0b1120]/45"
        style={{
          height: "calc(6.5rem + env(safe-area-inset-bottom))",
          WebkitMaskImage: FADE_MASK,
          maskImage: FADE_MASK,
        }}
      />
      <nav
        className="fixed inset-x-0 bottom-3 z-30 px-3"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        <div
          className="mx-auto flex max-w-md items-center gap-0.5 rounded-full border border-slate-200/90 bg-white/80 p-1 shadow-[0_8px_26px_rgba(15,23,42,0.12),inset_0_1px_0_rgba(255,255,255,0.95)] backdrop-blur-2xl dark:border-white/[0.14] dark:bg-[#141414]/80 dark:bg-[linear-gradient(180deg,rgba(255,255,255,0.08),rgba(255,255,255,0.015))] dark:shadow-[0_8px_26px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.14)] md:max-w-lg"
        >
          {tabs.map(({ path, labelKey, icon: Icon, fill }) => {
            const active = pathname === path || pathname.startsWith(path + "/");
            return (
              <button
                key={path}
                type="button"
                aria-label={t(labelKey)}
                aria-current={active ? "page" : undefined}
                onClick={() => navigate(path)}
                className={`flex h-12 min-w-0 items-center justify-center rounded-full transition-all duration-200 active:scale-95 ${
                  active
                    ? "flex-[1.6] bg-[#eceff5] text-[#1e2340] shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] dark:bg-[#262628] dark:bg-[linear-gradient(180deg,rgba(255,255,255,0.15),rgba(255,255,255,0.05))] dark:text-white dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]"
                    : "flex-1 text-slate-400 dark:text-[#8e8e93]"
                }`}
              >
                <Icon
                  size={23}
                  strokeWidth={active ? 2.2 : 1.7}
                  fill={active && fill ? "currentColor" : "none"}
                  fillOpacity={active && fill ? 0.2 : undefined}
                />
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
