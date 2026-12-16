import React, { useEffect, useMemo, useState } from "react";

const GREETS = [
  "Giáng sinh vui vẻ! 🎄",
  "Làm nhiệm vụ nhận xu nha! 💰",
  "Chúc bạn một mùa lễ thật vui! ❄️",
  "Nhớ điểm danh mỗi ngày nhé! 🎁",
];

const css = `
.sh{position:relative;width:100%;aspect-ratio:1/1;overflow:hidden;border-radius:20px;background:#0b1020}
.sh .bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;user-select:none;pointer-events:none}
.sh .glow{position:absolute;border-radius:50%;pointer-events:none;mix-blend-mode:screen;
  background:radial-gradient(circle,rgba(255,200,110,.85) 0%,rgba(255,170,70,.35) 40%,rgba(255,170,70,0) 70%);
  animation:shGlow 2.8s ease-in-out infinite}
.sh .flake{position:absolute;top:-6%;border-radius:50%;background:#fff;opacity:.9;pointer-events:none;animation:shFall linear infinite}
.sh .pet{position:absolute;left:30%;bottom:1%;width:36%;cursor:pointer;-webkit-tap-highlight-color:transparent}
.sh .pet img{display:block;width:100%;user-select:none;-webkit-user-drag:none;transform-origin:50% 100%;
  filter:drop-shadow(0 6px 8px rgba(0,0,0,.45));animation:shIdle 2.2s ease-in-out infinite}
.sh .pet.jump img{animation:shJump .6s ease-out 1}
.sh .shadow{position:absolute;left:12%;right:12%;bottom:-2%;height:8%;border-radius:50%;
  background:rgba(0,0,0,.4);filter:blur(5px);animation:shShadow 2.2s ease-in-out infinite}
.sh .bubble{position:absolute;left:58%;bottom:78%;min-width:120px;max-width:200px;padding:7px 11px;border-radius:14px;
  background:#fff;color:#1e293b;font:700 12.5px/1.3 "Be Vietnam Pro",sans-serif;text-align:center;
  box-shadow:0 4px 14px rgba(0,0,0,.3);animation:shPop .25s ease-out}
.sh .bubble:after{content:"";position:absolute;left:18px;bottom:-6px;border:7px solid transparent;border-top-color:#fff;border-bottom:0}
@keyframes shIdle{0%,100%{transform:translateY(0) scale(1,1) rotate(-1.2deg)}50%{transform:translateY(-3%) scale(.98,1.03) rotate(1.2deg)}}
@keyframes shJump{0%{transform:translateY(0) scale(1.06,.92)}40%{transform:translateY(-22%) scale(.95,1.07)}70%{transform:translateY(0) scale(1.08,.9)}100%{transform:translateY(0) scale(1,1)}}
@keyframes shShadow{0%,100%{transform:scaleX(1);opacity:.4}50%{transform:scaleX(.86);opacity:.28}}
@keyframes shGlow{0%,100%{opacity:.35;transform:scale(.9)}50%{opacity:1;transform:scale(1.1)}}
@keyframes shFall{0%{top:-6%;transform:translateX(0)}100%{top:106%;transform:translateX(var(--dx))}}
@keyframes shPop{from{opacity:0;transform:translateY(6px) scale(.9)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){.sh *{animation:none!important}}
`;

// Điểm sáng đặt theo % của ảnh nền (đèn lồng, đèn đường, dây đèn, cây thông)
const GLOWS = [
  { l: 92, t: 17, s: 11, d: 0 },
  { l: 55, t: 43, s: 8, d: 0.6 },
  { l: 34, t: 40, s: 7, d: 1.1 },
  { l: 7, t: 55, s: 9, d: 0.3 },
  { l: 22, t: 77, s: 10, d: 1.4 },
  { l: 82, t: 55, s: 9, d: 0.9 },
];

const IMG_BG = "/hero/bg.webp";
const IMG_PET = "/hero/mascot.webp";

export default function SeasonHero() {
  // Chỉ hiện khi đã có ảnh nền trong public/hero (chưa có thì ẩn, không ảnh hưởng trang chủ)
  const [ready, setReady] = useState(false);
  const [petOk, setPetOk] = useState(true);
  const [jump, setJump] = useState(false);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    const img = new Image();
    img.onload = () => setReady(true);
    img.onerror = () => setReady(false);
    img.src = IMG_BG;
  }, []);

  useEffect(() => {
    if (!msg) return;
    const id = setTimeout(() => setMsg(""), 2600);
    return () => clearTimeout(id);
  }, [msg]);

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
  };

  if (!ready) return null;

  return (
    <div className="sh">
      <style>{css}</style>
      <img className="bg" src={IMG_BG} alt="" />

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

      {petOk && (
        <div
          className={`pet${jump ? " jump" : ""}`}
          onClick={tap}
          onAnimationEnd={() => setJump(false)}
          role="button"
          aria-label="Linh vật"
        >
          {msg && <div className="bubble">{msg}</div>}
          <div className="shadow" />
          <img src={IMG_PET} alt="" onError={() => setPetOk(false)} draggable={false} />
        </div>
      )}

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
