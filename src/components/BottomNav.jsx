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

// variant: "default" (như cũ) | "krea" (thanh viên thuốc nổi, mục đang chọn hiện thêm chữ)
export default function BottomNav({ variant = "default" }) {
  const { t } = useI18n();
  const { pathname } = useLocation();
  const navigate = useNavigate();

  if (variant === "krea") {
    return (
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
                onClick={() => navigate(path)}
                className={`flex h-[52px] min-w-0 items-center justify-center gap-1.5 rounded-full transition active:scale-95 ${
                  active
                    ? "flex-[1.7] bg-slate-100 text-slate-900 dark:bg-[#2a2a2a] dark:text-white"
                    : "flex-1 text-slate-400 dark:text-[#9b9b9b]"
                }`}
              >
                <Icon size={22} strokeWidth={active ? 2.2 : 1.8} className="shrink-0" />
                {active && <span className="truncate text-[12.5px] font-semibold">{t(labelKey)}</span>}
              </button>
            );
          })}
        </div>
      </nav>
    );
  }

  return (
    <nav
      className="fixed inset-x-0 bottom-3 z-30 px-3"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <div className="mx-auto flex max-w-md items-stretch rounded-[28px] border border-emerald-100 bg-white/95 px-1 py-2 shadow-[0_2px_12px_rgba(15,23,42,0.10)] backdrop-blur md:max-w-2xl">
        {tabs.map(({ path, labelKey, icon: Icon }) => {
          const active = pathname === path || pathname.startsWith(path + "/");
          return (
            <button
              key={path}
              onClick={() => navigate(path)}
              className="group flex flex-1 flex-col items-center gap-1.5 py-1.5 transition active:scale-95"
            >
              <Icon
                size={26}
                strokeWidth={active ? 2.2 : 1.8}
                className={active ? "text-emerald-600" : "text-slate-400 transition group-hover:text-slate-600"}
              />
              <span
                className={`text-[10.5px] font-bold uppercase leading-tight tracking-wide transition ${
                  active ? "text-emerald-600" : "text-slate-400"
                }`}
              >
                {t(labelKey)}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
