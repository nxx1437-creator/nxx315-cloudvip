// src/CloudVIPLanding.jsx — trang chủ kiểu "app": thanh trên, banner, thẻ cuộn ngang, thanh điều hướng nổi
import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "./lib/supabaseClient.js";
import { SITE } from "./lib/siteInfo.js";
import { useI18n } from "./i18n/index.js";
import useTheme from "./hooks/useTheme.js";
import { COPY, CREATOR_URL } from "./lib/landingData.js";
import { FX } from "./lib/landingFxCopy.js";
import { timeAgo, scrollToId } from "./components/LandingBits.jsx";

const STAR_URL = "https://i.postimg.cc/HLL0BmN7/1ef9365fbb1cd959265e9bf9ba8c45fb.png";
/* Video nền ở thẻ đầu trang. */
const HERO_VIDEO_URL = "/hero.mp4";
/* Ảnh cho các thẻ: dán link ảnh (để "" thì dùng nền gradient). */
const NATURE = {
  flowers: "/flowers.jpg",
  meadow: "/meadow.jpg",
  dunes: "/dunes.jpg",
  closing: "https://rwglwovohbyqmbbzdvdj.supabase.co/storage/v1/object/public/game_logos/Hoa-cuc.jpg",
};
const FALLBACK = {
  flowers: "radial-gradient(70% 55% at 30% 75%,#e9a31a,transparent 70%),radial-gradient(60% 60% at 80% 25%,#7a4b00,transparent 70%),#3a2a05",
  meadow: "radial-gradient(80% 60% at 50% 110%,#7cc043,transparent 70%),linear-gradient(#0e2a12,#2f6a1c)",
  dunes: "radial-gradient(90% 55% at 50% 115%,#d47a3a,transparent 70%),linear-gradient(#5b2f12,#a7612e)",
  closing: "radial-gradient(70% 50% at 30% 70%,rgba(255,255,255,.3),transparent 70%),radial-gradient(60% 50% at 75% 80%,#cc7c01,transparent 70%),linear-gradient(#0a1f0d,#2f6a1c)",
};
const bgOf = (key) => (NATURE[key] ? `url(${NATURE[key]}) center/cover, ${FALLBACK[key]}` : FALLBACK[key]);

const GAMES = [
  ["Free Fire", "/store/free-fire"],
  ["Liên Quân", "/store/lien-quan"],
  ["Play Together", "/store/play-together"],
  ["Valorant", "/store/valorant"],
  ["FC Mobile", "/store/fc-mobile"],
  ["Roblox", "/store/roblox"],
];
const GAME_BG = ["flowers", "meadow", "dunes"];

const EXTRA = {
  vi: {
    brand: "NXX315 Studio",
    mSub: "Dùng ngay trên điện thoại và máy tính, tại nxx315.com.",
    tasks: ["Nhiệm vụ mỗi ngày", "Nhận xu miễn phí hằng ngày hoặc tham gia các sự kiện.", ["Nhiệm vụ hằng ngày", "Nhiệm vụ đối tác", "Sự kiện"], "+ xu"],
    games: ["Nạp game *bằng Coin*", "Dùng Coin nạp thẳng vào các game bạn chơi mỗi ngày."],
    gifts: ["Đổi quà *thật*", "Robux, Quân Huy, Kim Cương và nhiều quà khác. Đơn được kiểm tra trước khi giao.", ["Robux", "Quân Huy", "Kim Cương"]],
    transparent: "Minh bạch", transparentText: "Biết ai vận hành, xu đến từ đâu, hoàn tiền và khiếu nại thế nào.", aboutLink: "Đọc trang Giới thiệu",
    demo: "Minh họa", rows: ["Video #1", "Video #2", "Video #3"], ok: "Đã duyệt",
    promo: "Nhận xu miễn phí mỗi ngày", promoCta: "Nhận ngay",
    quick: "Bắt đầu nhanh", open: "Mở ngay", topup: "Nạp game", gamesT: "Game nạp bằng Coin", ordersT: "Đơn vừa duyệt", redeem: "Đổi quà",
    menu: "Menu", close: "Đóng", navL: ["Trang chủ", "Nhiệm vụ", "Cửa hàng", "Ví", "Thêm"],
  },
  en: {
    brand: "NXX315 Studio",
    mSub: "Use it right on your phone or computer, at nxx315.com.",
    tasks: ["Daily tasks", "Earn free coins every day or join events.", ["Daily task", "Partner task", "Event"], "+ coins"],
    games: ["Top up games *with Coins*", "Use Coins to top up the games you play every day."],
    gifts: ["Real *rewards*", "Robux, game currency and more. Orders are checked before delivery.", ["Robux", "Game currency", "More rewards"]],
    transparent: "Transparent", transparentText: "Know who runs it, where coins come from, and how refunds and complaints work.", aboutLink: "Read the About page",
    demo: "Demo", rows: ["Video #1", "Video #2", "Video #3"], ok: "Approved",
    promo: "Get free coins every day", promoCta: "Claim now",
    quick: "Quick start", open: "Open", topup: "Top up", gamesT: "Games you can top up", ordersT: "Just approved", redeem: "Redeem",
    menu: "Menu", close: "Close", navL: ["Home", "Tasks", "Store", "Wallet", "More"],
  },
};

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600&display=swap');
.kr{--bg:#0b0b0b;--sf:#131313;--ln:rgba(255,255,255,.16);--mut:#9b9b9b;--lilac:#c5b6e4;background:var(--bg);color:#fff;font-family:"Inter",system-ui,Arial,sans-serif;min-height:100vh;overflow-x:hidden;padding-bottom:120px;-webkit-font-smoothing:antialiased}
.kr a{color:inherit;text-decoration:none}
.kr em{font-style:normal}
.kr button{font-family:inherit}
.kr :focus-visible{outline:2px solid var(--lilac);outline-offset:2px}
.kr .wrap{max-width:1280px;margin:0 auto;padding:0 20px}
.kr .cap{font:500 13px/1.3 "Inter",sans-serif;color:var(--mut)}
.kr h1{font:500 clamp(34px,8vw,64px)/1.05 "Inter",sans-serif;letter-spacing:-.03em;margin:0}
.kr h2{font:500 clamp(28px,5vw,40px)/1.2 "Inter",sans-serif;letter-spacing:-.025em;margin:0}
.kr h3{font:500 20px/1.2 "Inter",sans-serif;letter-spacing:-.01em;margin:0}
.kr .body{font:400 16px/1.5 "Inter",sans-serif;color:var(--mut);margin:0}
.kr .dot{display:inline-block;width:6px;height:6px;border-radius:50%;background:#61a133}

/* thanh trên + banner */
.kr .top{position:sticky;top:0;z-index:50;background:var(--bg)}
.kr .bar{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:calc(env(safe-area-inset-top,0px) + 12px) 16px 12px}
.kr .rnd{display:flex;align-items:center;justify-content:center;width:40px;height:40px;border-radius:50%;background:transparent;border:1px solid var(--ln);color:#fff;cursor:pointer;font:500 12px/1 "Inter",sans-serif}
.kr .upg{display:inline-flex;align-items:center;height:40px;padding:0 24px;border-radius:999px;border:2px solid transparent;background:linear-gradient(#1a1a1a,#1a1a1a) padding-box,linear-gradient(135deg,#f08a3c,#3b6fe0) border-box;font:500 15px/1 "Inter",sans-serif;color:#fff}
.kr .promo{display:flex;align-items:stretch;min-height:64px;background:#0e1a4d;border-block:1px solid rgba(255,255,255,.12)}
.kr .promo-t{flex:1;display:flex;align-items:center;padding:0 12px 0 16px;font:500 16px/1.1 "Inter",sans-serif;letter-spacing:-.02em}
.kr .promo-c{display:flex;align-items:center;gap:6px;padding:0 20px;background:var(--lilac);color:#14142b;font:500 14px/1 "Inter",sans-serif}
.kr .promo-x{width:48px;display:flex;align-items:center;justify-content:center;background:none;border:0;color:#fff;cursor:pointer}

/* nút */
.kr .btn{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;height:48px;padding:0 24px;border-radius:999px;background:#fff;color:#000;border:1px solid transparent;font:500 16px/1 "Inter",sans-serif;cursor:pointer;transition:background-color .2s}
.kr .btn:hover{background:#e6e6e6}
.kr .btn2{background:rgba(19,19,19,.8);color:#fff;border-color:var(--ln)}
.kr .btn2:hover{background:#222}
.kr .btn.fit{width:auto;height:44px}
.kr .btnrow{display:flex;flex-direction:column;gap:10px;margin-top:24px}

/* thẻ đầu trang */
.kr .hero{position:relative;overflow:hidden;min-height:560px;margin-top:20px;display:flex;align-items:flex-end;border-radius:24px;border:1px solid var(--ln);background:#101a2c}
.kr .hero video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.kr .shade{position:absolute;inset:0;background:linear-gradient(rgba(5,5,5,.1),rgba(5,5,5,.88))}
.kr .hero-b{position:relative;width:100%;padding:24px}
.kr .tag{display:inline-flex;align-items:center;gap:8px;margin-bottom:16px;padding:6px 14px;border-radius:999px;background:rgba(8,10,12,.55);border:1px solid var(--ln);font:500 13px/1.4 "Inter",sans-serif}
.kr .sub{font:400 16px/1.5 "Inter",sans-serif;color:rgba(255,255,255,.85);margin:16px 0 0;max-width:460px}

/* hàng thẻ cuộn ngang */
.kr .shelf{margin-top:56px}
.kr .shelf-h{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:20px}
.kr .arrows{display:flex;gap:8px;flex-shrink:0}
.kr .ar{display:flex;align-items:center;justify-content:center;width:40px;height:40px;border-radius:50%;border:0;background:#1c1c1c;color:#fff;cursor:pointer}
.kr .ar.off{background:#2a2a2a;color:#777}
.kr .track{display:flex;gap:16px;overflow-x:auto;scroll-snap-type:x mandatory;padding-inline:max(20px,calc((100vw - 1216px)/2));scroll-padding-inline:max(20px,calc((100vw - 1216px)/2));scrollbar-width:none}
.kr .track::-webkit-scrollbar{display:none}
.kr .tile{position:relative;flex:0 0 min(84vw,380px);height:460px;scroll-snap-align:start;overflow:hidden;display:flex;flex-direction:column;justify-content:flex-end;padding:24px;border-radius:24px;border:1px solid var(--ln);background:var(--sf)}
.kr .tile.sm{height:300px}
.kr .tile:before{content:"";position:absolute;inset:0;background:linear-gradient(rgba(0,0,0,0) 25%,rgba(0,0,0,.88))}
.kr .tile>*{position:relative}
.kr .tile h3{font:500 30px/1.1 "Inter",sans-serif;letter-spacing:-.025em;margin:0 0 8px}
.kr .tile p{font:400 16px/1.4 "Inter",sans-serif;color:rgba(255,255,255,.72);margin:0 0 20px}
.kr .badges{display:flex;gap:8px;margin-bottom:auto;padding-bottom:16px}
.kr .badge{display:inline-flex;align-items:center;gap:6px;padding:6px 12px;border-radius:999px;background:#fff;color:#000;font:500 13px/1 "Inter",sans-serif}

/* mục thường */
.kr .sec{margin-top:72px}
.kr .grid3{display:grid;gap:16px;grid-template-columns:1fr;margin-top:24px}
.kr .panel{border-radius:24px;border:1px solid var(--ln);background:var(--sf);padding:24px}
.kr .num{font:500 44px/1.1 "Inter",sans-serif;letter-spacing:-.03em;margin-top:12px}
.kr .lrow{display:flex;align-items:center;gap:16px;padding:16px 0;border-bottom:1px solid var(--ln);font:400 16px/1.3 "Inter",sans-serif}
.kr .row{display:flex;align-items:center;gap:12px;padding:12px 14px;border-radius:12px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.08);font:400 14px/1.2 "Inter",sans-serif}
.kr .row .r{margin-left:auto;font:500 12px/1.2 "Inter",sans-serif;color:var(--mut);white-space:nowrap}
.kr .invite{position:relative;overflow:hidden;border-radius:24px;border:1px solid var(--ln);padding:24px;min-height:380px;display:flex;flex-direction:column;justify-content:flex-end}
.kr .invite:before{content:"";position:absolute;inset:0;background:linear-gradient(rgba(0,0,0,.1),rgba(0,0,0,.85))}
.kr .invite>*{position:relative}
.kr .stats{display:grid;gap:20px;grid-template-columns:1fr 1fr;margin-top:24px}
.kr .stats .big{font:500 32px/1.1 "Inter",sans-serif;letter-spacing:-.03em}
.kr .stats p{font:400 14px/1.4 "Inter",sans-serif;color:rgba(255,255,255,.75);margin:4px 0 0}
.kr .perks{list-style:none;margin:20px 0 0;padding:0;display:grid;gap:10px}
.kr .perks li{display:flex;gap:10px;font:400 16px/1.4 "Inter",sans-serif;color:var(--mut)}
.kr .perks li:before{content:"";flex-shrink:0;width:4px;height:4px;margin-top:10px;border-radius:50%;background:#fff}
.kr .cols{display:grid;gap:32px;grid-template-columns:1fr;margin-top:32px}
.kr .cols p{font:400 16px/1.5 "Inter",sans-serif;color:var(--mut);margin:8px 0 0}
.kr details{border-top:1px solid var(--ln)}
.kr details:last-child{border-bottom:1px solid var(--ln)}
.kr summary{cursor:pointer;list-style:none;display:flex;justify-content:space-between;gap:16px;padding:20px 0;font:500 16px/1.5 "Inter",sans-serif}
.kr summary::-webkit-details-marker{display:none}
.kr summary:after{content:"+";font:400 20px/1 "Inter",sans-serif;color:var(--mut)}
.kr details[open] summary:after{content:"−"}
.kr details p{margin:0;padding:0 0 20px;font:400 16px/1.5 "Inter",sans-serif;color:var(--mut);max-width:620px}
.kr .close{position:relative;overflow:hidden;display:flex;align-items:flex-end;min-height:440px;border-radius:24px;border:1px solid var(--ln)}

/* chân trang */
.kr footer{margin-top:96px;padding-top:40px;border-top:1px solid var(--ln)}
.kr .fgrid{display:grid;gap:40px 24px;grid-template-columns:1fr 1fr}
.kr .fbrand{grid-column:1/-1}
.kr .fh{font:500 14px/1.4 "Inter",sans-serif;margin:0 0 12px}
.kr .fl{list-style:none;margin:0;padding:0}
.kr .fl li{font:400 15px/2 "Inter",sans-serif}
.kr .fl a,.kr .fl button{color:var(--mut);background:none;border:0;padding:0;font:inherit;cursor:pointer;text-align:left}
.kr .fl a:hover,.kr .fl button:hover{color:#fff}
.kr .mark{margin-top:40px;height:clamp(70px,18vw,230px);overflow:hidden;text-align:center;font:600 clamp(120px,32vw,420px)/.9 "Inter",sans-serif;letter-spacing:-.05em;color:rgba(255,255,255,.05);user-select:none}

/* thanh điều hướng nổi + menu */
.kr .dock{position:fixed;left:16px;right:16px;bottom:calc(env(safe-area-inset-bottom,0px) + 12px);z-index:60;max-width:560px;margin:0 auto;display:flex;align-items:center;gap:4px;padding:6px;border-radius:999px;background:rgba(18,18,18,.82);-webkit-backdrop-filter:blur(20px);backdrop-filter:blur(20px);border:1px solid var(--ln)}
.kr .dk{flex:1;height:52px;display:flex;align-items:center;justify-content:center;border-radius:999px;color:var(--mut);background:none;border:0;cursor:pointer}
.kr .dk.on{flex:1.4;background:#2a2a2a;color:#fff}
.kr .scrim{position:fixed;inset:0;z-index:70;background:rgba(0,0,0,.6)}
.kr .drawer{position:fixed;top:0;bottom:0;left:0;z-index:71;width:min(86vw,340px);display:flex;flex-direction:column;gap:4px;overflow-y:auto;padding:calc(env(safe-area-inset-top,0px) + 16px) 16px 24px;background:#101010;border-right:1px solid var(--ln)}
.kr .dl{display:flex;align-items:center;width:100%;padding:14px 12px;border-radius:12px;background:none;border:0;color:#fff;text-align:left;cursor:pointer;font:500 18px/1.2 "Inter",sans-serif}
.kr .dl:hover{background:#1b1b1b}

@media(min-width:768px){
  .kr .wrap{padding:0 32px}
  .kr .hero{min-height:620px}
  .kr .hero-b{padding:48px;max-width:680px}
  .kr .btnrow{flex-direction:row}
  .kr .btn{width:auto}
  .kr .grid3{grid-template-columns:repeat(3,1fr)}
  .kr .tile{flex-basis:380px}
  .kr .cols{grid-template-columns:repeat(4,1fr)}
  .kr .two{display:grid;gap:24px;grid-template-columns:1fr 1fr;align-items:stretch}
  .kr .fgrid{grid-template-columns:1.4fr 1fr 1fr 1fr 1fr}
  .kr .fbrand{grid-column:auto}
  .kr .close{padding:16px}
}
`;

const nf = (n, lang) => Number(n).toLocaleString(lang === "en" ? "en-US" : "vi-VN");
const plain = (s) => String(s ?? "").replace(/\*/g, "");
/* chữ có dấu * ở đầu từ sẽ được bỏ dấu (định dạng của landingFxCopy) */
const story = (s) =>
  String(s ?? "")
    .split(" ")
    .map((w, i) => <span key={i}>{w.replace(/^\*/, "")} </span>);

const ICON = {
  menu: "M4 7h16M4 12h16M4 17h16",
  left: "M19 12H5M11 6l-6 6 6 6",
  right: "M5 12h14M13 6l6 6-6 6",
  x: "M6 6l12 12M18 6L6 18",
  home: "M3 11l9-8 9 8v9a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z",
  tasks: "M9 11l3 3L22 4M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11",
  store: "M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4zM3 6h18M16 10a4 4 0 01-8 0",
  wallet: "M3 7a2 2 0 012-2h14a2 2 0 012 2v10a2 2 0 01-2 2H5a2 2 0 01-2-2zM3 9h18M16 14h2",
  more: "M5 12h.01M12 12h.01M19 12h.01",
};
const Ico = ({ d, size = 22, sw = 1.8 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);

const Logo = ({ size = 28 }) => (
  <img
    src={STAR_URL}
    alt="NXX315 Studio"
    width={size}
    height={size}
    style={{ width: size, height: size, objectFit: "contain", display: "block" }}
  />
);

/* Hàng thẻ cuộn ngang có nút trái/phải */
function Shelf({ id, title, children }) {
  const ref = useRef(null);
  const go = (d) => {
    const el = ref.current;
    if (el) el.scrollBy({ left: d * Math.max(280, el.clientWidth * 0.8), behavior: "smooth" });
  };
  return (
    <section id={id} className="shelf" style={{ scrollMarginTop: 120 }}>
      <div className="wrap shelf-h">
        <h2>{title}</h2>
        <div className="arrows">
          <button type="button" className="ar off" aria-label="←" onClick={() => go(-1)}>
            <Ico d={ICON.left} size={20} />
          </button>
          <button type="button" className="ar" aria-label="→" onClick={() => go(1)}>
            <Ico d={ICON.right} size={20} />
          </button>
        </div>
      </div>
      <div ref={ref} className="track">
        {children}
      </div>
    </section>
  );
}

export default function CloudVIPLanding() {
  useTheme();
  const i18n = useI18n();
  const lang = i18n?.lang === "en" ? "en" : "vi";
  const setLang = i18n?.setLang || i18n?.setLanguage || i18n?.changeLanguage;

  // Guard: nếu COPY/FX không có key lang thì fallback object rỗng
  const c = COPY?.[lang] ?? COPY?.vi ?? {};
  const fx = FX?.[lang] ?? FX?.vi ?? {};
  const x = EXTRA[lang];

  const [board, setBoard] = useState(undefined);
  const [orders, setOrders] = useState(undefined);
  const [promo, setPromo] = useState(true);
  const [menu, setMenu] = useState(false);
  const vid = useRef(null);

  useEffect(() => {
    const v = vid.current;
    if (!v) return;
    v.muted = true;
    const p = v.play();
    if (p && p.catch) p.catch(() => {});
  }, []);

  useEffect(() => {
    let off = false;
    (async () => {
      try {
        const [lb, od] = await Promise.all([
          supabase.rpc("get_landing_leaderboard", { p_limit: 10 }),
          supabase.rpc("get_landing_recent_orders", { p_limit: 8 }),
        ]);
        if (off) return;
        setBoard(lb.error ? null : lb.data || []);
        setOrders(od.error ? null : od.data || []);
      } catch {
        if (!off) {
          setBoard(null);
          setOrders(null);
        }
      }
    })();
    return () => {
      off = true;
    };
  }, []);

  const st = (v) => (v === undefined ? "load" : v === null ? "err" : v.length ? "ok" : "empty");
  const rankTitle = `${c.rTitleA ?? ""} ${c.rTitleB ?? ""}`.trim();
  const top3 = Array.isArray(board) ? board.slice(0, 3) : [];
  const rest = Array.isArray(board) ? board.slice(3) : [];
  const recent = Array.isArray(orders) ? orders.slice(0, 8) : [];

  const goto = (id) => {
    setMenu(false);
    setTimeout(() => scrollToId(id), 60);
  };

  const quick = [
    { img: "meadow", title: x.tasks[0], text: x.tasks[1], to: "/tasks" },
    { img: "flowers", title: plain(x.games[0]), text: x.games[1], to: "/store" },
    { img: "dunes", title: plain(x.gifts[0]), text: x.gifts[1], to: "/shop" },
  ];

  const dock = [
    ["/", ICON.home],
    ["/tasks", ICON.tasks],
    ["/store", ICON.store],
    ["/wallet", ICON.wallet],
  ];

  return (
    <div className="kr">
      <style>{CSS}</style>

      {/* THANH TRÊN + BANNER */}
      <div className="top">
        <header className="bar">
          <button type="button" className="rnd" aria-label={x.menu} onClick={() => setMenu(true)}>
            <Ico d={ICON.menu} />
          </button>
          <Link to="/register" className="upg">
            {c.start}
          </Link>
          {typeof setLang === "function" ? (
            <button
              type="button"
              className="rnd"
              aria-label={c.langBtn}
              onClick={() => setLang(lang === "vi" ? "en" : "vi")}
            >
              {lang === "vi" ? "EN" : "VI"}
            </button>
          ) : (
            <Link to="/login" className="rnd" aria-label={c.login}>
              <Logo size={22} />
            </Link>
          )}
        </header>
        {promo && (
          <div className="promo">
            <span className="promo-t">{x.promo}</span>
            <Link to="/register" className="promo-c">
              {x.promoCta}
              <Ico d={ICON.right} size={16} />
            </Link>
            <button type="button" className="promo-x" aria-label={x.close} onClick={() => setPromo(false)}>
              <Ico d={ICON.x} size={20} />
            </button>
          </div>
        )}
      </div>

      <main>
        {/* 1. THẺ ĐẦU TRANG */}
        <div className="wrap">
          <section className="hero">
            <video
              ref={vid}
              src={HERO_VIDEO_URL}
              autoPlay
              muted
              loop
              playsInline
              preload="auto"
              aria-hidden="true"
            />
            <div className="shade" />
            <div className="hero-b">
              <span className="tag">
                <i className="dot" />
                {c.ticketMeta}
              </span>
              <h1>
                {c.h1a} <em>{c.h1b}</em>, {String(c.h1c ?? "").toLowerCase()}, {c.h1d}
              </h1>
              <p className="sub">{c.heroSub}</p>
              <div className="btnrow">
                <Link to="/register" className="btn">
                  {c.ctaAccount}
                </Link>
                <Link to="/login" className="btn btn2">
                  {c.login}
                </Link>
              </div>
            </div>
          </section>
        </div>

        {/* 2. BẮT ĐẦU NHANH */}
        <Shelf id="onboarding" title={x.quick}>
          {quick.map((q) => (
            <div key={q.to} className="tile" style={{ background: bgOf(q.img) }}>
              <h3>{q.title}</h3>
              <p>{q.text}</p>
              <div>
                <Link to={q.to} className="btn fit">
                  {x.open}
                </Link>
              </div>
            </div>
          ))}
        </Shelf>

        {/* 3. ĐƠN VỪA DUYỆT */}
        <Shelf id="orders" title={x.ordersT}>
          {recent.length > 0 ? (
            recent.map((o, k) => (
              <div
                key={`${o.approved_at}-${k}`}
                className="tile sm"
                style={{ background: "linear-gradient(160deg,#1a2a5a,#0b0b0b 70%)" }}
              >
                <div className="badges">
                  <span className="badge">
                    <i className="dot" />
                    {c.approved}
                  </span>
                </div>
                <h3>{o.item}</h3>
                <p>
                  {o.name} · {timeAgo(o.approved_at, c.ago)}
                </p>
                <div>
                  <Link to="/shop" className="btn fit">
                    {x.redeem}
                  </Link>
                </div>
              </div>
            ))
          ) : (
            <div className="tile sm" style={{ justifyContent: "center" }}>
              <p style={{ margin: 0 }}>
                {st(orders) === "load" ? "…" : st(orders) === "err" ? c.failed : c.oSub ?? c.empty}
              </p>
            </div>
          )}
        </Shelf>

        {/* 4. GAME NẠP BẰNG COIN */}
        <Shelf id="games" title={x.gamesT}>
          {GAMES.map(([g, to], i) => (
            <div
              key={g}
              className="tile sm"
              style={{ background: FALLBACK[GAME_BG[i % GAME_BG.length]] }}
            >
              <h3>{g}</h3>
              <p>Coin</p>
              <div>
                <Link to={to} className="btn fit">
                  {x.topup}
                </Link>
              </div>
            </div>
          ))}
        </Shelf>

        {/* 5. XẾP HẠNG */}
        <section id="rank" className="wrap sec" style={{ scrollMarginTop: 120 }}>
          <p className="cap">{c.rLabel}</p>
          <h2 style={{ marginTop: 8 }}>{rankTitle}</h2>
          <p className="body" style={{ marginTop: 12, maxWidth: 480 }}>
            {c.rSub}
          </p>
          {st(board) === "ok" && (
            <div className="grid3">
              {top3.map((r) => (
                <div key={r.rank} className="panel">
                  <span className="cap">
                    TOP {r.rank} · {c.week}
                  </span>
                  <div className="num">{nf(r.coins, lang)}</div>
                  <p className="body">{c.unit}</p>
                  <p style={{ font: '500 20px/1.3 "Inter",sans-serif', margin: "16px 0 0" }}>{r.name}</p>
                </div>
              ))}
            </div>
          )}
          {rest.length > 0 && (
            <div style={{ marginTop: 24 }}>
              {rest.map((r) => (
                <div key={r.rank} className="lrow">
                  <span className="cap" style={{ width: 32 }}>
                    {String(r.rank).padStart(2, "0")}
                  </span>
                  <span style={{ flex: 1 }}>{r.name}</span>
                  <span style={{ color: "#9b9b9b" }}>
                    {nf(r.coins, lang)} {c.unit}
                  </span>
                </div>
              ))}
            </div>
          )}
          {st(board) === "load" && (
            <p className="body" style={{ marginTop: 32 }}>
              …
            </p>
          )}
          {(st(board) === "empty" || st(board) === "err") && (
            <p className="body" style={{ marginTop: 32 }}>
              {st(board) === "err" ? c.failed : c.empty}
            </p>
          )}
        </section>

        {/* 6. MỜI BẠN + CREATOR */}
        <section className="wrap sec two">
          <div id="invite" className="invite" style={{ background: bgOf("meadow"), scrollMarginTop: 120 }}>
            <h2>{`${c.iTitleA ?? ""} ${c.iTitleB ?? ""}`.trim()}</h2>
            <p className="body" style={{ color: "rgba(255,255,255,.75)", marginTop: 12 }}>
              {c.iBody}
            </p>
            <div className="stats">
              {(c.iCols ?? []).map(([big, d]) => (
                <div key={big}>
                  <div className="big">{big}</div>
                  <p>{d}</p>
                </div>
              ))}
            </div>
          </div>

          <div id="creator" className="panel" style={{ marginTop: 24, scrollMarginTop: 120 }}>
            <p className="cap">{c.cLabel}</p>
            <h2 style={{ marginTop: 8, fontSize: 32 }}>
              {c.cTitleA} {c.cTitleB}
            </h2>
            <p style={{ font: '500 16px/1.4 "Inter",sans-serif', margin: "16px 0 0" }}>{c.cH3}</p>
            <p className="body" style={{ marginTop: 8 }}>
              {c.cBody}
            </p>
            <ul className="perks">
              {(c.cPerks ?? []).map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
            <div style={{ display: "grid", gap: 8, marginTop: 24 }}>
              {x.rows.map((r) => (
                <div key={r} className="row">
                  <span>{r}</span>
                  <span className="r" style={{ color: "#61a133" }}>
                    {x.ok}
                  </span>
                </div>
              ))}
            </div>
            <div style={{ marginTop: 24 }}>
              <a href={CREATOR_URL} className="btn fit">
                {c.cCta}
                <Ico d={ICON.right} size={16} />
              </a>
            </div>
          </div>
        </section>

        {/* 7. CHI TIẾT + HỎI ĐÁP */}
        <section id="details" className="wrap sec" style={{ scrollMarginTop: 120 }}>
          <p className="body" style={{ font: '500 clamp(22px,4vw,32px)/1.3 "Inter",sans-serif', color: "#fff", maxWidth: 760 }}>
            {story(fx.story)}
          </p>
          <h2 style={{ marginTop: 56 }}>
            {c.dTitleA} {c.dTitleB}
          </h2>
          <div className="cols">
            {(c.dItems ?? []).map(([t, d]) => (
              <div key={t}>
                <h3>{t}</h3>
                <p>{d}</p>
              </div>
            ))}
            <div>
              <h3>{x.transparent}</h3>
              <p>{x.transparentText}</p>
              <Link
                to="/about"
                style={{ display: "inline-block", marginTop: 12, textDecoration: "underline", textUnderlineOffset: 4 }}
              >
                {x.aboutLink}
              </Link>
            </div>
          </div>
          <h2 style={{ marginTop: 72, marginBottom: 24 }}>{c.faqTitle}</h2>
          <div>
            {(c.faq ?? []).map(([q, a]) => (
              <details key={q}>
                <summary>{q}</summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </section>

        {/* 8. KẾT */}
        <section className="wrap sec">
          <div className="close" style={{ background: bgOf("closing") }}>
            <div className="shade" />
            <div className="hero-b">
              <h2 style={{ fontSize: "clamp(34px,7vw,56px)" }}>
                {c.closeA} {c.closeB}
              </h2>
              <p className="sub">{c.closeSub}</p>
              <div className="btnrow">
                <Link to="/register" className="btn">
                  {c.ctaAccount}
                </Link>
                <a href={CREATOR_URL} className="btn btn2">
                  {c.ctaCreator}
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer>
        <div className="wrap">
          <div className="fgrid">
            <div className="fbrand">
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <Logo size={36} />
                <span style={{ font: '500 17px/1 "Inter",sans-serif' }}>{x.brand}</span>
              </div>
              <p className="body" style={{ marginTop: 20, maxWidth: 300, fontSize: 15 }}>
                {c.manifesto}
              </p>
            </div>
            <div>
              <h4 className="fh">{c.fCols?.[0]}</h4>
              <ul className="fl">
                {(c.fExplore ?? []).map(([id, l]) => (
                  <li key={id}>
                    <button type="button" onClick={() => scrollToId(id)}>
                      {l}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="fh">{c.fCols?.[1]}</h4>
              <ul className="fl">
                {(c.fAccount ?? []).map(([to, l]) => (
                  <li key={to}>
                    <Link to={to}>{l}</Link>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="fh">{c.fCols?.[2]}</h4>
              <ul className="fl">
                {(c.fLegal ?? []).map(([to, l]) => (
                  <li key={to}>
                    <Link to={to}>{l}</Link>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="fh">{c.fCols?.[3]}</h4>
              <ul className="fl">
                {SITE?.youtube && (
                  <li>
                    <a href={SITE.youtube} target="_blank" rel="noopener noreferrer">
                      YouTube
                    </a>
                  </li>
                )}
                {SITE?.zaloUrl && (
                  <li>
                    <a href={SITE.zaloUrl} target="_blank" rel="noopener noreferrer">
                      Zalo
                    </a>
                  </li>
                )}
                {SITE?.email && (
                  <li>
                    <a href={`mailto:${SITE.email}`} style={{ wordBreak: "break-all" }}>
                      {SITE.email}
                    </a>
                  </li>
                )}
                <li>
                  <a href={CREATOR_URL}>Creator</a>
                </li>
              </ul>
            </div>
          </div>
          <p className="body" style={{ marginTop: 48, fontSize: 13 }}>
            © {new Date().getFullYear()} Nxx315 Studio
          </p>
          <div className="mark" aria-hidden="true">
            NXX315
          </div>
        </div>
      </footer>

      {/* THANH ĐIỀU HƯỚNG NỔI */}
      <nav className="dock" aria-label={x.menu}>
        {dock.map(([to, d], i) => (
          <Link
            key={to}
            to={to}
            className={`dk ${i === 0 ? "on" : ""}`}
            aria-label={x.navL[i]}
            onClick={i === 0 ? () => window.scrollTo({ top: 0, behavior: "smooth" }) : undefined}
          >
            <Ico d={d} />
          </Link>
        ))}
        <button type="button" className="dk" aria-label={x.navL[4]} onClick={() => setMenu(true)}>
          <Ico d={ICON.more} sw={3} />
        </button>
      </nav>

      {/* MENU TRƯỢT TỪ TRÁI */}
      {menu && (
        <>
          <div className="scrim" onClick={() => setMenu(false)} />
          <aside className="drawer" aria-label={x.menu}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <Logo size={32} />
              <button type="button" className="rnd" aria-label={x.close} onClick={() => setMenu(false)}>
                <Ico d={ICON.x} size={20} />
              </button>
            </div>
            {(c.nav ?? []).map(([id, l]) => (
              <button key={id} type="button" className="dl" onClick={() => goto(id)}>
                {l}
              </button>
            ))}
            <Link to="/login" className="dl">
              {c.login}
            </Link>
            <Link to="/register" className="btn" style={{ marginTop: 12 }}>
              {c.start}
            </Link>
          </aside>
        </>
      )}
    </div>
  );
}
