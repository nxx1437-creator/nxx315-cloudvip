import React from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Home, ListChecks, Gift, Wallet, User } from "lucide-react";
import { useI18n } from "../i18n/index.js";

const tabs = [
  { path: "/dashboard", labelKey: "nav.home", icon: Home },
  { path: "/tasks", labelKey: "nav.tasks", icon: ListChecks },
  { path: "/store", labelKey: "nav.store", icon: Gift },
  { path: "/wallet", labelKey: "nav.wallet", icon: Wallet },
  { path: "/profile", labelKey: "nav.profile", icon: User },
];

// Lớp mờ dần phía sau thanh dưới (giống HeaderFade ở thanh đầu trang): nội dung cuộn xuống dưới
// thanh sẽ nhạt và mờ dần về mép dưới, nên không còn viền thẻ / chữ lòi ra quanh viên thuốc.
// pointer-events-none để bấm xuyên qua được vào nội dung.
const FADE_MASK = "linear-gradient(to top, #000 0%, #000 40%, transparent 100%)";

/* Thanh điều hướng dưới: viên thuốc nổi, chỉ có biểu tượng (không chữ).
 * Mục đang chọn nằm trong một viên rộng hơn. Dùng chung cho mọi trang.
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
          height: "calc(7rem + env(safe-area-inset-bottom))",
          WebkitMaskImage: FADE_MASK,
          maskImage: FADE_MASK,
        }}
      />
      <nav
        className="fixed inset-x-0 bottom-3 z-30 px-3"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        <div className="mx-auto flex max-w-md items-center gap-1 rounded-full border border-slate-200 bg-white/90 p-1.5 shadow-[0_2px_12px_rgba(15,23,42,0.10)] backdrop-blur-xl dark:border-white/15 dark:bg-[#121212]/85 dark:shadow-none md:max-w-lg">
          {tabs.map(({ path, labelKey, icon: Icon }) => {
            const active = pathname === path || pathname.startsWith(path + "/");
            return (
              <button
                key={path}
                type="button"
                aria-label={t(labelKey)}
                aria-current={active ? "page" : undefined}
                onClick={() => navigate(path)}
                className={`flex h-[52px] min-w-0 items-center justify-center rounded-full transition active:scale-95 ${
                  active
                    ? "flex-[1.6] bg-slate-100 text-slate-900 dark:bg-[#2a2a2a] dark:text-white"
                    : "flex-1 text-slate-400 dark:text-[#9b9b9b]"
                }`}
              >
                <Icon size={24} strokeWidth={active ? 2.2 : 1.8} />
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
