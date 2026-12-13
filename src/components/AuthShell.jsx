// src/components/AuthShell.jsx
import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Moon, Sun, ChevronDown, Check } from "lucide-react";
import { useI18n } from "../i18n/index.js";
import { AUTH_CSS } from "./AuthStyle.js";
import { AUTH_CSS_V2 } from "./AuthStyleV2.js";
import { AUTH_IMAGES } from "./authImages.js";
import { AUTH_COPY } from "./authCopy.js";
import { LOGO_STAR } from "./logoStar.js";

const LANGS = [
  ["vi", "🇻🇳", "Tiếng Việt"],
  ["en", "🇬🇧", "English"],
];

// Nội dung khu giới thiệu ở đầu trang đăng ký (bấm "Xem có gì bên trong" thì xổ danh sách ra)
const RG_COPY = {
  vi: {
    sub: "Khám phá những gì NXX315 Studio Rewards mang lại cho bạn.",
    toggle: "Xem có gì bên trong",
    signup: "Đăng ký NXX315 Studio",
    items: [
      ["Nhiệm vụ mỗi ngày", "Làm nhiệm vụ nhanh mỗi ngày để nhận xu."],
      ["Đổi quà game", "Dùng xu đổi Robux, Liên Quân, Free Fire và nhiều game khác."],
      ["Rút về ví hoặc ngân hàng", "Rút xu về ngân hàng, MoMo hoặc ZaloPay."],
      ["Điểm danh và nhiệm vụ tháng", "Nhận thêm xu khi điểm danh và hoàn thành các mốc nhiệm vụ."],
      ["Mời bạn bè", "Chia sẻ mã giới thiệu để cùng nhận xu."],
    ],
  },
  en: {
    sub: "Explore what NXX315 Studio Rewards has to offer.",
    toggle: "See what's included",
    signup: "Sign up for NXX315 Studio",
    items: [
      ["Daily tasks", "Complete quick tasks every day to earn coins."],
      ["Game rewards", "Spend coins on Robux, Lien Quan, Free Fire and more."],
      ["Cash out", "Withdraw coins to your bank, MoMo or ZaloPay."],
      ["Check-ins and monthly missions", "Earn extra coins for checking in and hitting task milestones."],
      ["Invite friends", "Share your referral code and earn coins together."],
    ],
  },
};

const DARK_Q = "(prefers-color-scheme: dark)";
const KEY = "theme_mode"; // cùng khóa với hooks/useTheme.js: "light" | "dark" | "system"

const sysDark = () =>
  typeof window !== "undefined" && !!window.matchMedia && window.matchMedia(DARK_Q).matches;

const readMode = () => {
  try {
    const v = localStorage.getItem(KEY);
    return v === "dark" || v === "light" || v === "system" ? v : "system";
  } catch {
    return "system";
  }
};

// chặn menu giữ lâu / chuột phải trên ảnh
const noMenu = (e) => e.preventDefault();

export default function AuthShell({ mode, title, subtitle, footer, children }) {
  const i18n = useI18n();
  const lang = i18n.lang === "en" ? "en" : "vi";
  const setLang = i18n.setLang || i18n.setLanguage || i18n.changeLanguage;
  const c = AUTH_COPY[lang];

  const [open, setOpen] = useState(false);
  const [inc, setInc] = useState(false); // mở/đóng danh sách "Xem có gì bên trong"
  const menuRef = useRef(null);

  // lựa chọn đã lưu: đọc ngay lúc tạo trang nên không bị nháy sáng rồi mới tối
  const [modeTheme, setMode] = useState(readMode);

  // chế độ của thiết bị, cập nhật trực tiếp khi thiết bị đổi
  const [sys, setSys] = useState(sysDark);
  useEffect(() => {
    if (!window.matchMedia) return;
    const m = window.matchMedia(DARK_Q);
    const fn = () => setSys(m.matches);
    fn();
    if (m.addEventListener) m.addEventListener("change", fn);
    else if (m.addListener) m.addListener(fn);
    return () => {
      if (m.removeEventListener) m.removeEventListener("change", fn);
      else if (m.removeListener) m.removeListener(fn);
    };
  }, []);

  // light/dark là lựa chọn rõ ràng, system hoặc chưa chọn thì theo thiết bị
  const dark = modeTheme === "dark" ? true : modeTheme === "light" ? false : sys;

  // áp dụng ngay trước khi vẽ: class "dark" trên <html> (như useTheme) + báo cho nút Google
  useLayoutEffect(() => {
    const el = document.documentElement;
    el.classList.toggle("dark", dark);
    el.dataset.auTheme = dark ? "dark" : "light";
    return () => {
      delete el.dataset.auTheme;
    };
  }, [dark]);

  // bấm ra ngoài thì đóng menu ngôn ngữ
  useEffect(() => {
    if (!open) return;
    const off = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("pointerdown", off);
    return () => document.removeEventListener("pointerdown", off);
  }, [open]);

  const toggleTheme = () => {
    const next = dark ? "light" : "dark";
    setMode(next);
    try {
      localStorage.setItem(KEY, next);
    } catch {
      /* trình duyệt chặn lưu: vẫn đổi được trong lần này */
    }
  };

  const cur = LANGS.find((l) => l[0] === lang) || LANGS[0];
  const theme = dark ? "dark" : "light";

  // nút đổi giao diện sáng/tối + chọn ngôn ngữ
  const topBar = (
    <>
      <button
        type="button"
        className="au-tbtn theme"
        onClick={toggleTheme}
        aria-label={c.themeAria}
      >
        {dark ? <Sun size={20} /> : <Moon size={20} />}
      </button>

      <div className="au-lang" ref={menuRef}>
        <button
          type="button"
          className="au-tbtn"
          onClick={() => setOpen((v) => !v)}
          aria-haspopup="listbox"
          aria-expanded={open}
        >
          <span className="au-flag">{cur[1]}</span>
          <ChevronDown size={16} />
        </button>
        {open && (
          <div className="au-menu" role="listbox">
            {LANGS.map(([code, flag, name]) => (
              <button
                key={code}
                type="button"
                role="option"
                aria-selected={code === lang}
                className={"au-mi" + (code === lang ? " on" : "")}
                onClick={() => {
                  if (typeof setLang === "function") setLang(code);
                  setOpen(false);
                }}
              >
                <span className="au-flag">{flag}</span>
                {name}
              </button>
            ))}
          </div>
        )}
      </div>
    </>
  );

  // logo thương hiệu NXX315 STUDIO (không có dấu chấm, có khoảng cách nhỏ giữa hai phần)
  const logo = (extra = "") => (
    <Link to="/" className={"au-logo " + extra} aria-label="NXX315 Studio">
      <img className="au-star" src={LOGO_STAR} alt="" aria-hidden="true" />
      <span>
        <span style={{ color: "var(--accfg)" }}>NXX315</span>
        <em
          style={{
            fontFamily: "inherit",
            fontStyle: "normal",
            fontWeight: 800,
            letterSpacing: "inherit",
            color: "inherit",
            marginLeft: "0.28em",
          }}
        >
          STUDIO
        </em>
      </span>
    </Link>
  );

  const css = <style>{AUTH_CSS + AUTH_CSS_V2}</style>;

  /* ========== ĐĂNG KÝ: kiểu GitHub ("Xem có gì bên trong") + card xanh trắng ========== */
  if (mode === "register") {
    const { mascot } = AUTH_IMAGES;
    const r = RG_COPY[lang];
    return (
      <div className="au au-gh" data-theme={theme}>
        {css}

        <div className="au-top au-top-abs au-rg-top">
          {logo("au-rg-logo")}
          <div className="au-rg-tools">{topBar}</div>
        </div>

        <header className={"au-rg-hero" + (inc ? " open" : "")} onContextMenu={noMenu}>
          <span className="au-rg-ring r1" aria-hidden="true" />
          <span className="au-rg-ring r2" aria-hidden="true" />
          <div className="au-rg-in">
            {footer ? <div className="au-rg-login">{footer}</div> : null}
            <h1 className="au-rg-h1">{title}</h1>
            <p className="au-rg-sub">{r.sub}</p>

            <button
              type="button"
              className={"au-rg-tog" + (inc ? " on" : "")}
              aria-expanded={inc}
              onClick={() => setInc((v) => !v)}
            >
              {r.toggle}
              <ChevronDown size={18} />
            </button>

            <div className={"au-rg-incw" + (inc ? " on" : "")}>
              <ul className="au-rg-inc">
                {r.items.map(([t, d]) => (
                  <li key={t}>
                    <Check size={18} aria-hidden="true" />
                    <div>
                      <b>{t}</b>
                      <p>{d}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </header>

        <main className="au-rg-stage">
          {mascot ? (
            <div className="au-rg-mascot" onContextMenu={noMenu}>
              <img className="au-img" src={mascot} alt="" draggable={false} />
            </div>
          ) : null}

          <section className="au-rg-card">
            <h2 className="au-rg-h2">{r.signup}</h2>
            {subtitle ? <p className="au-rg-hsub">{subtitle}</p> : null}
            <div className="au-body">{children}</div>
          </section>
        </main>
      </div>
    );
  }

  /* ========== ĐĂNG NHẬP: kiểu Supabase ========== */
  if (mode === "login") {
    const sub =
      subtitle || (lang === "en" ? "Sign in to your account" : "Đăng nhập vào tài khoản của bạn");
    return (
      <div className="au au-sb" data-theme={theme}>
        {css}
        <div className="au-top au-top-abs">{topBar}</div>

        <main className="au-sb-main">
          {logo("au-sb-logo")}
          <h1 className="au-sb-h1">{title}</h1>
          <p className="au-sb-sub">{sub}</p>
          <div className="au-body">{children}</div>
          {footer ? <div className="au-sb-foot">{footer}</div> : null}
        </main>
      </div>
    );
  }

  /* ========== Các trang khác (quên mật khẩu, v.v.): giữ nguyên ========== */
  return (
    <div className="au" data-theme={theme}>
      {css}
      <div className="au-bg" aria-hidden="true" />

      <main className="au-main">
        <div className="au-top">{topBar}</div>

        <div className="au-brand">
          {logo()}
          <p className="au-tag">{c.tagline}</p>
        </div>

        <div className="au-card">
          <h1 className="au-h1">{title}</h1>
          {subtitle ? <p className="au-sub">{subtitle}</p> : null}
          <div className="au-body">{children}</div>
          {footer ? <div className="au-foot">{footer}</div> : null}
        </div>
      </main>
    </div>
  );
}
