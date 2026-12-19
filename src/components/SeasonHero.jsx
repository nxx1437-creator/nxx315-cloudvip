import React, { useEffect, useMemo, useState } from "react";

const GREETS = [
  "Giáng sinh vui vẻ! 🎄",
  "Làm nhiệm vụ nhận xu nha! 💰",
  "Chúc bạn một mùa lễ thật vui! ❄️",
  "Nhớ điểm danh mỗi ngày nhé! 🎁",
];

// Dòng chữ trên banner (đổi tại đây)
const TITLE = "Giáng Sinh An Lành";
const SUB = "Làm nhiệm vụ mỗi ngày, nhận xu thật nhiều";

// Bật/tắt dòng tiêu đề "Giáng Sinh An Lành" (false = ẩn, true = hiện lại)
const SHOW_TITLE = true;

// Chữ tiêu đề: mỗi chữ hiện cách nhau bao lâu (giây)
const LETTER_STEP = 0.07;

// Khung chữ của linh vật: hiện bao lâu (ms) và thời gian trượt ra (ms)
const BUBBLE_SHOW_MS = 4000;
const BUBBLE_OUT_MS = 400;

const css = `
.sh{position:relative;margin:-10px -14px 0;aspect-ratio:1/1;overflow:hidden;border-radius:0 0 28px 28px;background:#0b1020}
.sh .bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;user-select:none;pointer-events:none}
.sh .shade{position:absolute;inset:0;pointer-events:none;
  background:linear-gradient(180deg,rgba(8,12,40,.55) 0%,rgba(8,12,40,0) 28%,rgba(8,12,40,0) 100%)}
.sh .title{position:absolute;top:5%;left:0;right:0;text-align:center;z-index:4;pointer-events:none;padding:0 16px}
.sh .title h2{margin:0;font:800 29px/1.1 "Baloo 2","Be Vietnam Pro",sans-serif;color:#ffe9a8;white-space:nowrap;
  text-shadow:0 2px 0 #b3121c,0 4px 14px rgba(0,0,0,.55)}
.sh .title p{margin:5px 0 0;font:600 13px/1.3 "Be Vietnam Pro",sans-serif;color:#fff;
  text-shadow:0 1px 6px rgba(0,0,0,.8);animation:shSub .6s ease-out 1.4s both}
.sh .ch{display:inline-block;white-space:pre;
  animation:shIn .4s ease-out both,shShine 4s ease-in-out infinite}
.sh .spark{position:absolute;background:#fff6cf;pointer-events:none;z-index:4;opacity:0;
  clip-path:polygon(50% 0,60% 40%,100% 50%,60% 60%,50% 100%,40% 60%,0 50%,40% 40%);
  animation:shTwinkle 2.6s ease-in-out infinite}
.sh .glow{position:absolute;border-radius:50%;pointer-events:none;mix-blend-mode:screen;
  background:radial-gradient(circle,rgba(255,205,120,.9) 0%,rgba(255,170,70,.35) 40%,rgba(255,170,70,0) 70%);
  animation:shGlow 2.8s ease-in-out infinite}
.sh .flake{position:absolute;top:-6%;border-radius:50%;background:#fff;opacity:.9;pointer-events:none;z-index:3;animation:shFall linear infinite}
.sh .flake.crystal{background:none;border-radius:0;color:#fff;line-height:1;text-shadow:0 0 6px rgba(190,220,255,.9)}
.sh .pet{position:absolute;left:27%;bottom:7%;width:46%;z-index:1;cursor:pointer;-webkit-tap-highlight-color:transparent}
.sh .body{position:relative;transform-origin:50% 100%;animation:shBob 2.4s ease-in-out infinite;
  filter:drop-shadow(0 8px 10px rgba(0,0,0,.5))}
.sh .pet.jump .body{animation:shJump .6s ease-out 1}
.sh .m{display:block;width:100%;user-select:none;-webkit-user-drag:none}
.sh .extra{position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none}
.sh .lid{opacity:0;animation:shBlink 3.6s linear infinite}
.sh .shadow{position:absolute;left:8%;right:8%;bottom:-3%;height:9%;border-radius:50%;
  background:rgba(0,0,0,.45);filter:blur(5px);animation:shShadow 2.4s ease-in-out infinite}
.sh .bubble{position:absolute;left:50%;bottom:102%;width:max-content;max-width:200px;padding:7px 11px;border-radius:14px;
  background:#fff;color:#1e293b;font:700 12.5px/1.3 "Be Vietnam Pro",sans-serif;text-align:center;z-index:3;
  box-shadow:0 4px 14px rgba(0,0,0,.35);transform:translateX(-50%);animation:shPop .25s ease-out}
.sh .bubble:after{content:"";position:absolute;left:50%;margin-left:-7px;bottom:-6px;border:7px solid transparent;border-top-color:#fff;border-bottom:0}
.sh .hills{position:absolute;left:0;bottom:-1px;width:100%;height:15%;z-index:2;pointer-events:none}
/* Đồi tuyết: giao diện trắng = tuyết trắng; giao diện đen = hòa vào nền đen của trang (không còn mảng trắng chói) */
.sh .snow-a{stop-color:#ffffff}
.sh .snow-b{stop-color:#eaf0fb}
html.dark .sh .snow-a{stop-color:#101a30}
html.dark .sh .snow-b{stop-color:#080c12}
html.dark .sh .hills .rim{stroke:#f3c65a;opacity:.9}
@keyframes shBob{0%,100%{transform:translateY(0)}50%{transform:translateY(-3.5%)}}
@keyframes shBlink{0%,92%,97%,100%{opacity:0}93%,96%{opacity:1}}
@keyframes shShadow{0%,100%{transform:scaleX(1);opacity:.45}50%{transform:scaleX(.88);opacity:.3}}
@keyframes shJump{0%{transform:translateY(0) scale(1.06,.92)}40%{transform:translateY(-20%) scale(.95,1.07)}70%{transform:translateY(0) scale(1.08,.9)}100%{transform:translateY(0) scale(1,1)}}
@keyframes shGlow{0%,100%{opacity:.35;transform:scale(.9)}50%{opacity:1;transform:scale(1.1)}}
@keyframes shFall{0%{top:-6%;transform:translateX(0) rotate(0)}100%{top:106%;transform:translateX(var(--dx)) rotate(360deg)}}
@keyframes shPop{from{opacity:0;transform:translateX(-50%) translateY(6px) scale(.9)}to{opacity:1;transform:translateX(-50%)}}
@keyframes shIn{from{opacity:0;transform:translateX(-6px) scale(1.25)}to{opacity:1;transform:none}}
@keyframes shShine{0%,14%,100%{color:#ffe9a8}7%{color:#fff;text-shadow:0 0 12px #ffc93c,0 2px 0 #b3121c}}
@keyframes shSub{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
@keyframes shTwinkle{0%,100%{opacity:0;transform:scale(.3) rotate(0)}50%{opacity:1;transform:scale(1) rotate(45deg)}}
`;

// Điểm sáng theo % của ảnh nền (đèn đường, dây đèn, cây thông, cửa sổ tiệm)
const GLOWS = [
  { l: 91, t: 20, s: 13, d: 0 }, // đèn đường lớn bên phải
  { l: 30, t: 41, s: 10, d: 0.7 }, // đèn đường bên trái
  { l: 73, t: 40, s: 8, d: 1.2 }, // đèn đường phải xa
  { l: 8, t: 56, s: 22, d: 0.4 }, // cây thông bên trái
  { l: 50, t: 29, s: 11, d: 1.0 }, // dây đèn giữa
  { l: 50, t: 52, s: 12, d: 1.5 }, // đèn cuối phố
  { l: 87, t: 66, s: 18, d: 0.2 }, // cửa kính tiệm bên phải
];

// Ngôi sao lấp lánh: vị trí theo %, cỡ (px), độ trễ (giây)
const SPARKS = [
  { l: 9, t: 6, s: 14, d: 0 },
  { l: 88, t: 9, s: 11, d: 0.9 },
  { l: 22, t: 21, s: 9, d: 1.7 },
  { l: 78, t: 24, s: 15, d: 0.4 },
  { l: 63, t: 4, s: 8, d: 2.1 },
  { l: 36, t: 3, s: 10, d: 1.3 },
  { l: 14, t: 44, s: 10, d: 0.6 },
  { l: 82, t: 50, s: 9, d: 1.9 },
];

// "?v=2" để trình duyệt/service worker bỏ qua bản ảnh cũ đã lưu (đổi số này khi thay ảnh mới)
const V = "?v=2";
const IMG_BG = `/hero/bg.webp${V}`;
const IMG_PET = `/hero/mascot.webp${V}`;

const WAVE =
  "M0 38 C35 16 80 14 120 30 C165 48 205 18 255 22 C305 26 345 46 400 20 L400 70 L0 70 Z";

// Mí mắt (chớp mắt) và hộp quà vẽ đè lên ảnh linh vật. Toạ độ theo ảnh mascot.webp 564x650,
// nếu đổi ảnh linh vật thì phải căn lại.
const EYES = [
  { x: 160, r: 64 },
  { x: 355, r: 61 },
];

function PetExtras() {
  return (
    <svg className="extra" viewBox="0 0 564 650" aria-hidden="true">
      <defs>
        <linearGradient id="shLid" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#e9defa" />
          <stop offset="1" stopColor="#d3bdf4" />
        </linearGradient>
        <linearGradient id="shBox" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f4525a" />
          <stop offset="1" stopColor="#b3121c" />
        </linearGradient>
      </defs>

      {EYES.map((e) => (
        <g key={e.x} className="lid">
          <ellipse cx={e.x} cy="303" rx={e.r} ry="62" fill="url(#shLid)" />
          <path
            d={`M${e.x - 44} 312 Q${e.x} 346 ${e.x + 44} 312`}
            fill="none"
            stroke="#5b3a86"
            strokeWidth="9"
            strokeLinecap="round"
          />
        </g>
      ))}

      {/* Hộp quà đặt trên tay */}
      <g transform="translate(0 8) rotate(-6 75 440)">
        <rect x="24" y="420" width="104" height="70" rx="9" fill="url(#shBox)" />
        <rect x="18" y="404" width="116" height="26" rx="7" fill="url(#shBox)" />
        <path d="M66 404h20v86H66z" fill="#ffd34d" />
        <path
          d="M76 402C50 362 22 390 48 402ZM76 402C102 362 130 390 104 402Z"
          fill="#ffd34d"
          stroke="#e8a91f"
          strokeWidth="4"
          strokeLinejoin="round"
        />
        <circle cx="76" cy="400" r="10" fill="#ffc52b" />
      </g>
    </svg>
  );
}

export default function SeasonHero() {
  // Chỉ hiện khi đã có ảnh nền trong public/hero (chưa có thì ẩn, không ảnh hưởng trang chủ)
  const [ready, setReady] = useState(false);
  const [petOk, setPetOk] = useState(true);
  const [jump, setJump] = useState(false);
  const [msg, setMsg] = useState("");
  const [leaving, setLeaving] = useState(false); // khung chữ đang trượt ra
  const [tick, setTick] = useState(0); // mỗi lần bấm tăng 1 để hẹn giờ lại từ đầu

  useEffect(() => {
    const img = new Image();
    img.onload = () => setReady(true);
    img.onerror = () => setReady(false);
    img.src = IMG_BG;
  }, []);

  // Khung chữ: trượt vào, hiện 4 giây, rồi trượt ra và biến mất
  useEffect(() => {
    if (!msg) return;
    setLeaving(false);
    const t1 = setTimeout(() => setLeaving(true), BUBBLE_SHOW_MS - BUBBLE_OUT_MS);
    const t2 = setTimeout(() => setMsg(""), BUBBLE_SHOW_MS);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [msg, tick]);

  const flakes = useMemo(
    () =>
      Array.from({ length: 30 }, (_, i) => ({
        id: i,
        crystal: i % 3 === 0, // 1/3 là bông tuyết 6 cánh
        left: Math.random() * 100,
        size: 2 + Math.random() * 4,
        dur: 7 + Math.random() * 9,
        delay: -Math.random() * 12,
        dx: (Math.random() - 0.5) * 70,
      })),
    []
  );

  const tap = () => {
    setJump(false);
    requestAnimationFrame(() => setJump(true));
    setMsg(GREETS[Math.floor(Math.random() * GREETS.length)]);
    setTick((n) => n + 1);
  };

  if (!ready) return null;

  return (
    <div className="sh">
      <style>{css}</style>
      <img className="bg" src={IMG_BG} alt="" />
      <div className="shade" />

      {GLOWS.map((g, i) => (
        <span
          key={i}
          className="glow"
          style={{
            left: `${g.l}%`,
            top: `${g.t}%`,
            width: `${g.s}%`,
            height: `${g.s}%`,
            marginLeft: `-${g.s / 2}%`,
            marginTop: `-${g.s / 2}%`,
            animationDelay: `${g.d}s`,
          }}
        />
      ))}

      <div className="title">
        {SHOW_TITLE && (
          <h2 aria-label={TITLE}>
            {Array.from(TITLE).map((c, i) => (
              <span
                key={i}
                className="ch"
                aria-hidden="true"
                // trễ 1: chữ hiện dần; trễ 2: vệt sáng lướt qua sau khi hiện đủ chữ
                style={{ animationDelay: `${i * LETTER_STEP}s, ${1.8 + i * LETTER_STEP}s` }}
              >
                {c}
              </span>
            ))}
          </h2>
        )}
        <p>{SUB}</p>
      </div>

      {SPARKS.map((s, i) => (
        <span
          key={i}
          className="spark"
          style={{
            left: `${s.l}%`,
            top: `${s.t}%`,
            width: s.s,
            height: s.s,
            animationDelay: `${s.d}s`,
          }}
        />
      ))}

      {petOk && (
        <div
          className={`pet${jump ? " jump" : ""}`}
          onClick={tap}
          role="button"
          aria-label="Linh vật"
        >
          {msg && (
            <div key={tick} className={`bubble${leaving ? " out" : ""}`}>
              {msg}
            </div>
          )}
          <div className="shadow" />
          <div className="body" onAnimationEnd={(e) => e.target === e.currentTarget && setJump(false)}>
            <img className="m" src={IMG_PET} alt="" onError={() => setPetOk(false)} draggable={false} />
            <PetExtras />
          </div>
        </div>
      )}

      {/* Đồi tuyết viền vàng phía trước, nối liền xuống nội dung bên dưới (màu đổi theo giao diện trắng/đen) */}
      <svg className="hills" viewBox="0 0 400 70" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="shSnow" x1="0" y1="0" x2="0" y2="1">
            <stop className="snow-a" offset="0" />
            <stop className="snow-b" offset="1" />
          </linearGradient>
        </defs>
        <path d={WAVE} fill="url(#shSnow)" />
        <path
          className="rim"
          d="M0 38 C35 16 80 14 120 30 C165 48 205 18 255 22 C305 26 345 46 400 20"
          fill="none"
          stroke="#ffd36b"
          strokeWidth="1.6"
          opacity=".85"
        />
      </svg>

      {flakes.map((f) => (
        <span
          key={f.id}
          className={`flake${f.crystal ? " crystal" : ""}`}
          style={{
            left: `${f.left}%`,
            width: f.crystal ? "auto" : f.size,
            height: f.crystal ? "auto" : f.size,
            fontSize: f.crystal ? 8 + f.size * 2 : undefined,
            animationDuration: `${f.dur}s`,
            animationDelay: `${f.delay}s`,
            "--dx": `${f.dx}px`,
          }}
        >
          {f.crystal ? "❄\uFE0E" : null}
        </span>
      ))}
    </div>
  );
}
