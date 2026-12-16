import React, { useEffect, useMemo, useState } from "react";

// Đổi theme: "christmas" | "tet"
const THEME = "christmas";

const SKY = {
  christmas: "linear-gradient(180deg,#7da0e6 0%,#f3c9b0 55%,#ffd9a0 75%,#fff6e6 100%)",
  tet: "linear-gradient(180deg,#b3121c 0%,#e8452f 55%,#ffb347 100%)",
};

const css = `
.sh{position:relative;width:100%;aspect-ratio:1/0.9;overflow:hidden;border-radius:20px}
.sh img{position:absolute;display:block;user-select:none;pointer-events:none}
.sh .santa{left:16%;top:30%;width:46%;transform-origin:50% 90%;animation:shFloat 4s ease-in-out infinite}
.sh .elf{left:19%;top:50%;width:14%;transform-origin:50% 100%;animation:shBounce 1.6s ease-in-out infinite}
.sh .sack{left:5%;top:53%;width:17%}
.sh .mail{left:73%;top:27%;width:19%}
.sh .snowman{left:66%;top:53%;width:15%;transform-origin:50% 100%;animation:shSway 3s ease-in-out infinite}
.sh .hills{left:0;bottom:0;width:100%}
.sh .env{width:9%;opacity:0}
.sh .env1{left:62%;top:36%;animation:shFly 5s ease-in infinite}
.sh .env2{left:62%;top:36%;animation:shFly 5s ease-in 2.5s infinite}
.sh .flake{position:absolute;top:-6%;border-radius:50%;background:#fff;opacity:.85;animation:shFall linear infinite}
@keyframes shFloat{0%,100%{transform:translateY(0) rotate(-1deg)}50%{transform:translateY(-2.5%) rotate(1deg)}}
@keyframes shBounce{0%,100%{transform:translateY(0) scaleY(1)}50%{transform:translateY(-6%) scaleY(1.03)}}
@keyframes shSway{0%,100%{transform:rotate(-3deg)}50%{transform:rotate(3deg)}}
@keyframes shFly{0%{opacity:0;transform:translate(0,0) rotate(0)}15%{opacity:1}100%{opacity:0;transform:translate(-160%,-140%) rotate(-25deg)}}
@keyframes shFall{0%{top:-6%;transform:translateX(0)}100%{top:106%;transform:translateX(var(--dx))}}
@media (prefers-reduced-motion:reduce){.sh *{animation:none!important}}
`;

const p = (n) => `/hero/${n}.webp`;

export default function SeasonHero() {
  // Chỉ hiện khi ảnh santa đã có trong public/hero (chưa có thì ẩn, không lỗi trang chủ)
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const img = new Image();
    img.onload = () => setReady(true);
    img.onerror = () => setReady(false);
    img.src = p("santa");
  }, []);

  const flakes = useMemo(
    () =>
      Array.from({ length: 28 }, (_, i) => ({
        id: i,
        left: Math.random() * 100,
        size: 3 + Math.random() * 5,
        dur: 6 + Math.random() * 8,
        delay: -Math.random() * 10,
        dx: (Math.random() - 0.5) * 60,
      })),
    []
  );

  if (!ready) return null;

  return (
    <div className="sh" style={{ background: SKY[THEME] }}>
      <style>{css}</style>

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

      <img className="mail" src={p("mailbox")} alt="" loading="lazy" />
      <img className="env env1" src={p("envelope")} alt="" />
      <img className="env env2" src={p("envelope")} alt="" />
      <img className="sack" src={p("sack")} alt="" loading="lazy" />
      <img className="santa" src={p("santa")} alt="" />
      <img className="elf" src={p("elf")} alt="" />
      <img className="snowman" src={p("snowman")} alt="" loading="lazy" />
      <img className="hills" src={p("hills")} alt="" />
    </div>
  );
}
