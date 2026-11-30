import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Settings,
  ChevronDown,
  Music,
  Volume2,
  User,
  TrendingUp,
  Receipt,
  Wallet,
  LogOut,
  Sun,
  Moon,
  Image as ImageIcon,
} from "lucide-react";

import { supabase } from "../lib/supabaseClient.js";
import { Avatar } from "./home/HomeUI.jsx";
import BgMusicModal from "./BgMusicModal.jsx";
import AppearanceModal, { useAppearanceState, appearanceIsOn } from "./AppearanceModal.jsx";
import { bgMusic, useBgMusic } from "../lib/bgMusic.js";
import { useAppTheme } from "../lib/appTheme.js";

// Điện thoại: bảng thả ra rộng gần hết chiều ngang, dưới thanh đầu trang.
// Máy tính: bảng nhỏ thả xuống ngay dưới nút bấm, canh phải.
const PANEL =
  "fixed inset-x-3 top-[64px] z-50 mx-auto max-w-sm overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 text-slate-800 shadow-xl md:absolute md:inset-x-auto md:right-0 md:top-full md:mx-0 md:mt-2 md:w-80";

function useOutside(ref, onOutside) {
  useEffect(() => {
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) onOutside();
    };
    document.addEventListener("mousedown", handler);
    document.addEventListener("touchstart", handler);
    return () => {
      document.removeEventListener("mousedown", handler);
      document.removeEventListener("touchstart", handler);
    };
  }, [ref, onOutside]);
}

/* =========================================================
 * Nút bánh rƒÉng → bảng Cài đặt (giao diện trắng/đen, nhạc nền, âm lượng)
 * =======================================================*/
export function SettingsMenu({ iconBtn, ic = 22 }) {
  const [open, setOpen] = useState(false);
  const [musicOpen, setMusicOpen] = useState(false);
  const [apOpen, setApOpen] = useState(false);
  const ref = useRef(null);
  const m = useBgMusic();
  const theme = useAppTheme();
  const ap = useAppearanceState();

  useOutside(ref, () => setOpen(false));

  const modeBtn = (active) =>
    `flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-bold transition active:scale-95 ${
      active
        ? "border-emerald-300 bg-emerald-50 text-emerald-700"
        : "border-slate-200 bg-white text-slate-600"
    }`;

  return (
    <>
      <div ref={ref} className="relative">
        <button
          onClick={() => setOpen((v) => !v)}
          aria-label="Settings"
          aria-expanded={open}
          className={iconBtn}
        >
          <Settings size={ic} />
        </button>

        {open && (
          <div className={PANEL}>
            <h3 className="text-base font-extrabold text-slate-900">Cài đặt</h3>

            {/* Giao diện */}
            <div className="mt-3">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Giao diện</p>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <button onClick={() => theme.setMode("light")} className={modeBtn(!theme.dark)}>
                  <Sun size={16} />
                  Trắng
                </button>
                <button onClick={() => theme.setMode("dark")} className={modeBtn(theme.dark)}>
                  <Moon size={16} />
                  Đen
                </button>
              </div>
            </div>

            <button
              onClick={() => {
                setOpen(false);
                setApOpen(true);
              }}
              className="mt-3 flex w-full items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-left transition active:scale-[0.99]"
            >
              <ImageIcon size={18} className="shrink-0 text-emerald-600" />
              <span className="min-w-0 flex-1 truncate text-sm font-semibold text-slate-800">
                Hình nền & hiệu ứng
              </span>
              <span
                className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                  appearanceIsOn(ap)
                    ? "bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200"
                    : "bg-slate-100 text-slate-500"
                }`}
              >
                {appearanceIsOn(ap) ? "Đang bật" : "Tắt"}
              </span>
            </button>

            <button
              onClick={() => {
                setOpen(false);
                setMusicOpen(true);
              }}
              className="mt-3 flex w-full items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-left transition active:scale-[0.99]"
            >
              <Music size={18} className="shrink-0 text-emerald-600" />
              <span className="min-w-0 flex-1 truncate text-sm font-semibold text-slate-800">
                Nhạc nền
              </span>
              <span
                className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                  m.enabled
                    ? "bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200"
                    : "bg-slate-100 text-slate-500"
                }`}
              >
                {m.enabled ? "Đang bật" : "Tắt"}
              </span>
            </button>

            <div className="mt-3 border-t border-slate-100 pt-3">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-400">
                <Volume2 size={14} />
                Âm lượng nhạc
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={m.volume}
                onChange={(e) => bgMusic.setVolume(e.target.value)}
                className="mt-2 w-full accent-emerald-600"
              />
            </div>
          </div>
        )}
      </div>

      <BgMusicModal open={musicOpen} onClose={() => setMusicOpen(false)} />
      <AppearanceModal open={apOpen} onClose={() => setApOpen(false)} />
    </>
  );
}

/* =========================================================
 * Avatar + tên → bảng tài khoản (hồ sơ, cấp độ, giao diện, đăng xuất)
 * =======================================================*/
export function ProfileMenu({ displayName, avatarUrl, level, coins, gh = false }) {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [musicOpen, setMusicOpen] = useState(false);
  const [apOpen, setApOpen] = useState(false);
  const ref = useRef(null);
  const m = useBgMusic();
  const theme = useAppTheme();
  const ap = useAppearanceState();

  useOutside(ref, () => setOpen(false));

  const go = (path) => {
    setOpen(false);
    navigate(path);
  };

  const logout = async () => {
    setOpen(false);
    await supabase.auth.signOut();
    navigate("/login");
  };

  const Item = ({ icon: Icon, label, onClick, right }) => (
    <button
      onClick={onClick}
      className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
    >
      <Icon size={18} className="shrink-0 text-slate-400" />
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {right}
    </button>
  );

  return (
    <>
      <div ref={ref} className="relative">
        <button
          onClick={() => setOpen((v) => !v)}
          aria-label="Profile"
          aria-expanded={open}
          className={`flex items-center gap-2 rounded-full ${gh ? "ml-0.5" : "ml-1.5"}`}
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
            className={`hidden transition-transform md:block ${open ? "rotate-180" : ""} ${
              gh ? "text-[#656d76]" : "text-slate-400"
            }`}
          />
        </button>

        {open && (
          <div className={PANEL}>
            {/* Người dùng */}
            <div className="flex items-center gap-3">
              <Avatar src={avatarUrl} name={displayName} size={44} className="ring-2 ring-emerald-200" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[15px] font-extrabold text-slate-900">{displayName}</p>
                {level ? (
                  <span className="mt-0.5 inline-block rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700 ring-1 ring-emerald-200">
                    Cấp {level}
                  </span>
                ) : null}
              </div>
            </div>

            {/* Số dư */}
            <div className="mt-3 flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Số dư
              </span>
              <span className="text-lg font-extrabold text-slate-900">
                {Number(coins ?? 0).toLocaleString("vi-VN")}
                <span className="ml-1 text-xs font-bold text-amber-500">Coin</span>
              </span>
            </div>

            <div className="mt-2 space-y-0.5">
              <Item icon={User} label="Thông tin tài khoản" onClick={() => go("/profile")} />
              <Item icon={TrendingUp} label="Cấp độ" onClick={() => go("/level")} />
              <Item icon={Wallet} label="Ví & Nạp thẻ" onClick={() => go("/wallet")} />
              <Item icon={Receipt} label="Lịch sử đơn hàng" onClick={() => go("/history")} />
              <Item
                icon={theme.dark ? Moon : Sun}
                label="Giao diện"
                onClick={() => theme.toggle()}
                right={
                  <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-0.5 text-[10.5px] font-bold text-slate-600">
                    {theme.dark ? "Đen" : "Trắng"}
                  </span>
                }
              />
              <Item
                icon={ImageIcon}
                label="Hình nền & hiệu ứng"
                onClick={() => {
                  setOpen(false);
                  setApOpen(true);
                }}
                right={
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[10.5px] font-bold ${
                      appearanceIsOn(ap) ? "bg-emerald-50 text-emerald-600" : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    {appearanceIsOn(ap) ? "Đang bật" : "Tắt"}
                  </span>
                }
              />
              <Item
                icon={Music}
                label="Nhạc nền"
                onClick={() => {
                  setOpen(false);
                  setMusicOpen(true);
                }}
                right={
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[10.5px] font-bold ${
                      m.enabled ? "bg-emerald-50 text-emerald-600" : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    {m.enabled ? "Đang bật" : "Tắt"}
                  </span>
                }
              />
            </div>

            <div className="mt-2 border-t border-slate-100 pt-2">
              <button
                onClick={logout}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-bold text-rose-500 transition hover:bg-rose-50"
              >
                <LogOut size={18} />
                Đăng xuất
              </button>
            </div>
          </div>
        )}
      </div>

      <BgMusicModal open={musicOpen} onClose={() => setMusicOpen(false)} />
      <AppearanceModal open={apOpen} onClose={() => setApOpen(false)} />
    </>
  );
}
