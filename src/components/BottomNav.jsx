import React from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Home, ListChecks, Gift, Wallet, User } from "lucide-react";
import { useI18n } from "../i18n/index.js";

// Icon nhà tô đặc có khoét cửa (giống Krea): vẽ riêng vì lucide chỉ có bản nét, tô đặc sẽ mất cửa.
function HomeSolid({ size = 24 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      fillRule="evenodd"
      clipRule="evenodd"
      aria-hidden="true"
    >
      <path d="M12 2.6 3.3 9.4a1.5 1.5 0 0 0-.6 1.2V19a2.5 2.5 0 0 0 2.5 2.5h13.6a2.5 2.5 0 0 0 2.5-2.5v-8.4a1.5 1.5 0 0 0-.6-1.2L12 2.6Z M10.2 14.2h3.6a.9.9 0 0 1 .9.9v2.9a.9.9 0 0 1-.9.9h-3.6a.9.9 0 0 1-.9-.9v-2.9a.9.9 0 0 1 .9-.9Z" />
    </svg>
  );
}

// solid: icon tô đặc riêng khi đang chọn. fill: tô nhẹ (duotone). ListChecks là nét hở nên tô sẽ bị méo → chỉ làm đậm nét.
const tabs = [
  { path: "/dashboard", labelKey: "nav.home", icon: Home, solid: HomeSolid },
  { path: "/tasks", labelKey: "nav.tasks", icon: ListChecks, fill: false },
  { path: "/store", labelKey: "nav.store", icon: Gift, fill: true },
  { path: "/wallet", labelKey: "nav.wallet", icon: Wallet, fill: true },
  { path: "/profile", labelKey: "nav.profile", icon: User, fill: true },
];

// Lớp mờ nhẹ phía sau thanh dưới: nội dung cuộn xuống dưới thanh nhạt dần về mép dưới để không
// lòi viền thẻ / chữ quanh viên thuốc. Cố ý làm RẤT NHẸ (blur 2px, thấp, ít phủ màu) vì làm mờ
// mạnh khiến mắt nhìn xuống thấy như bị cận, khó chịu.
// pointer-events-none để bấm xuyên qua được vào nội dung.
const FADE_MASK = "linear-gradient(to top, #000 0%, #000 30%, transparent 100%)";

/* Thanh điều hướng dưới: viên thuốc kính nổi, chỉ có biểu tượng (không chữ), kiểu Krea.
 * - Viên thuốc: cao ~64px (lề 6px + nút 52px).
 *   Nền kính mờ, viền mảnh, vệt sáng mép trên, bóng đổ mềm. Chế độ trắng nền gần đặc (95%).
 * - Mục đang chọn: viên rộng hơn, có chiều sâu (chuyển màu + vệt sáng + bóng nhẹ); icon tô đặc.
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
        className="pointer-events-none fixed inset-x-0 bottom-0 z-20 bg-gradient-to-t from-[#f6f8fa]/70 via-[#f6f8fa]/30 to-transparent backdrop-blur-[2px] dark:from-[#0b1120]/70 dark:via-[#0b1120]/30"
        style={{
          height: "calc(5.5rem + env(safe-area-inset-bottom))",
          WebkitMaskImage: FADE_MASK,
          maskImage: FADE_MASK,
        }}
      />
      <nav
        className="fixed inset-x-0 bottom-3 z-30 px-3"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        <div
          className="mx-auto flex max-w-md items-center gap-1 rounded-full border border-slate-200/90 bg-white/95 p-1.5 shadow-[0_8px_28px_rgba(15,23,42,0.12),inset_0_1px_0_rgba(255,255,255,0.95)] backdrop-blur-2xl dark:border-white/[0.14] dark:bg-[#141414]/80 dark:bg-[linear-gradient(180deg,rgba(255,255,255,0.08),rgba(255,255,255,0.015))] dark:shadow-[0_8px_28px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.14)] md:max-w-lg"
        >
          {tabs.map(({ path, labelKey, icon: Icon, fill, solid: Solid }) => {
            const active = pathname === path || pathname.startsWith(path + "/");
            return (
              <button
                key={path}
                type="button"
                aria-label={t(labelKey)}
                aria-current={active ? "page" : undefined}
                onClick={() => navigate(path)}
                className={`flex h-[52px] min-w-0 items-center justify-center rounded-full transition-all duration-200 active:scale-95 ${
                  active
                    ? "flex-[1.6] bg-[linear-gradient(180deg,#f4f6fc,#e1e6f3)] text-[#1b2140] shadow-[0_1px_3px_rgba(30,35,64,0.16),inset_0_1px_0_#ffffff] ring-1 ring-slate-300/50 dark:bg-[#262628] dark:bg-[linear-gradient(180deg,rgba(255,255,255,0.15),rgba(255,255,255,0.05))] dark:text-white dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.14)] dark:ring-0"
                    : "flex-1 text-slate-400 dark:text-[#8e8e93]"
                }`}
              >
                {active && Solid ? (
                  <Solid size={24} />
                ) : (
                  <Icon
                    size={24}
                    strokeWidth={active ? 2.2 : 1.7}
                    fill={active && fill ? "currentColor" : "none"}
                    fillOpacity={active && fill ? 0.25 : undefined}
                  />
                )}
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
