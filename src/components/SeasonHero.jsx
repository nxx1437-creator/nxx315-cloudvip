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

// Khung chữ của linh vật: hiện bao lâu (ms) và thời gian trượt ra (ms)
const BUBBLE_SHOW_MS = 4000;
const BUBBLE_OUT_MS = 400;

const css = `
.sh{position:relative;margin:-10px -14px 0;aspect-ratio:1/1;overflow:hidden;border-radius:0 0 28px 28px;background:#0b1020}
.sh .bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;user-select:none;pointer-events:none}
.sh .shade{position:absolute;inset:0;pointer-events:none;
  background:linear-gradient(180deg,rgba(8,12,40,.55) 0%,rgba(8,12,40,0) 28%,rgba(8,12,40,0) 100%)}
.sh .title{position:absolute;top:5%;left:0;right:0;text-align:center;z-index:4;pointer-events:none;padding:0 16px}
.sh .title h2{margin:0;font:800 29px/1.1 "Baloo 2","Be Vietnam Pro",sans-serif;color:#ffe9a8;
  text-shadow:0 2px 0 #b3121c,0 4px 14px rgba(0,0,0,.55)}
.sh .title p{margin:5px 0 0;font:600 13px/1.3 "Be Vietnam Pro",sans-serif;color:#fff;
  text-shadow:0 1px 6px rgba(0,0,0,.8)}
.sh .glow{position:absolute;border-radius:50%;pointer-events:none;mix-blend-mode:screen;
  background:radial-gradient(circle,rgba(255,205,120,.9) 0%,rgba(255,170,70,.35) 40%,rgba(255,170,70,0) 70%);
  animation:shGlow 2.8s ease-in-out infinite}
.sh .flake{position:absolute;top:-6%;border-radius:50%;background:#fff;opacity:.9;pointer-events:none;z-index:3;animation:shFall linear infinite}
.sh .pet{position:absolute;left:27%;bottom:7%;width:46%;z-index:1;cursor:pointer;-webkit-tap-highlight-color:transparent}
.sh .body{position:relative;transform-origin:50% 100%;animation:shIdle 2.4s ease-in-out infinite;
  filter:drop-shadow(0 8px 10px rgba(0,0,0,.5))}
.sh .pet.jump .body{animation:shJump .6s ease-out 1}
.sh .m{display:block;width:100%;user-select:none;-webkit-user-drag:none}
.sh .m1{animation:shPoseA 4s ease-in-out infinite}
.sh .m2{position:absolute;inset:0;opacity:0;animation:shPoseB 4s ease-in-out infinite}
.sh .shadow{position:absolute;left:8%;right:8%;bottom:-3%;height:9%;border-radius:50%;
  background:rgba(0,0,0,.45);filter:blur(5px);animation:shShadow 2.4s ease-in-out infinite}
.sh .bubble{position:absolute;left:50%;bottom:102%;width:max-content;max-width:200px;padding:7px 11px;border-radius:14px;
  background:#fff;color:#1e293b;font:700 12.5px/1.3 "Be Vietnam Pro",sans-serif;text-align:center;z-index:3;
  box-shadow:0 4px 14px rgba(0,0,0,.35);transform:translateX(-50%);animation:shPop .25s ease-out}
.sh .bubble:after{content:"";position:absolute;left:50%;margin-left:-7px;bottom:-6px;border:7px solid transparent;border-top-color:#fff;border-bottom:0}
.sh .hills{position:absolute;left:0;bottom:-1px;width:100%;height:15%;z-index:2;pointer-events:none}
@keyframes shIdle{0%,100%{transform:translateY(0) scale(1,1) rotate(-1deg)}50%{transform:translateY(-2.5%) scale(.985,1.025) rotate(1deg)}}
@keyframes shJump{0%{transform:translateY(0) scale(1.06,.92)}40%{transform:translateY(-20%) scale(.95,1.07)}70%{transform:translateY(0) scale(1.08,.9)}100%{transform:translateY(0) scale(1,1)}}
@keyframes shPoseA{0%,38%{opacity:1}50%,88%{opacity:0}100%{opacity:1}}
@keyframes shPoseB{0%,38%{opacity:0}50%,88%{opacity:1}100%{opacity:0}}
@keyframes shShadow{0%,100%{transform:scaleX(1);opacity:.45}50%{transform:scaleX(.88);opacity:.3}}
@keyframes shGlow{0%,100%{opacity:.35;transform:scale(.9)}50%{opacity:1;transform:scale(1.1)}}
@keyframes shFall{0%{top:-6%;transform:translateX(0)}100%{top:106%;transform:translateX(var(--dx))}}
@keyframes shPop{from{opacity:0;transform:translateX(-50%) translateY(6px) scale(.9)}to{opacity:1;transform:translateX(-50%)}}
@media (prefers-reduced-motion:reduce){.sh *{animation:none!important}.sh .m2{display:none}}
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

// "?v=2" để trình duyệt/service worker bỏ qua bản ảnh cũ đã lưu (đổi số này khi thay ảnh mới)
const V = "?v=2";
const IMG_BG = `/hero/bg.webp${V}`;
const IMG_PET = `/hero/mascot.webp${V}`;
const IMG_PET2 = `/hero/mascot2.webp${V}`;

const WAVE =
  "M0 38 C35 16 80 14 120 30 C165 48 205 18 255 22 C305 26 345 46 400 20 L400 70 L0 70 Z";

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
        <h2>{TITLE}</h2>
        <p>{SUB}</p>
      </div>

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
            <img className="m m1" src={IMG_PET} alt="" onError={() => setPetOk(false)} draggable={false} />
            <img className="m m2" src={IMG_PET2} alt="" draggable={false} />
          </div>
        </div>
      )}

      {/* Đồi tuyết trắng viền vàng phía trước, nối liền xuống nội dung bên dưới */}
      <svg className="hills" viewBox="0 0 400 70" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="shSnow" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ffffff" />
            <stop offset="1" stopColor="#eaf0fb" />
          </linearGradient>
        </defs>
        <path d={WAVE} fill="url(#shSnow)" />
        <path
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
          className="flake"
          style={{
            left: `${f.left}%`,
            width: f.size,
            height: f.size,
            animationDuration: `${f.dur}s`,
            animationDelay: `${f.delay}s`,
            "--dx": `${f.dx}px`,
          }}
        />
      ))}
    </div>
  );
}
