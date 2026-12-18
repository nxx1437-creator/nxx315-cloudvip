// src/components/avatar3d/Avatar3D.jsx — nhân vật chibi 2D (SVG) dễ thương, nhìn thẳng, tay chân tách rời rõ ràng.
// Giữ nguyên tên file + props (cfg, height, interactive) + export DEFAULT_AVATAR để các trang đang dùng không phải sửa.
// Chuyển động duy nhất: vẫy tay + chớp mắt. Không xoay, không nhún. Không chặn cuộn trang.
// Nền trong suốt → đặt được lên ảnh bìa. Không cần three.js.
import React, { useId } from "react";

export const DEFAULT_AVATAR = {
  skin: "#ffd7b5",
  hair: "#4a3020",
  shirt: "#6c5ce7",
  pants: "#2d3436",
  shoes: "#f5f5f5",
  face: "smile",
  hairStyle: "short",
  hat: "none",
};

const DARK = "#2a2230";
const BLUSH = "#ff8fa3";

// làm tối một màu hex để tạo bóng/viền mềm
function shade(hex, amt = -0.18) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || "");
  if (!m) return hex;
  const n = parseInt(m[1], 16);
  const f = (v) => Math.max(0, Math.min(255, Math.round(v + 255 * amt)));
  const r = f((n >> 16) & 255);
  const g = f((n >> 8) & 255);
  const b = f(n & 255);
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

function Eye({ cx }) {
  return (
    <g>
      <ellipse cx={cx} cy={101} rx={9.5} ry={12.5} fill={DARK} />
      <circle cx={cx + 3.5} cy={96} r={4} fill="#fff" />
      <circle cx={cx - 3} cy={106} r={2} fill="#fff" />
    </g>
  );
}

function Face({ type }) {
  return (
    <g>
      {type === "cool" ? (
        <g fill={DARK}>
          <rect x={60} y={90} width={36} height={24} rx={10} />
          <rect x={104} y={90} width={36} height={24} rx={10} />
          <rect x={94} y={96} width={12} height={4} rx={2} />
          <rect x={66} y={94} width={10} height={4} rx={2} fill="#fff" opacity={0.35} />
          <rect x={110} y={94} width={10} height={4} rx={2} fill="#fff" opacity={0.35} />
        </g>
      ) : (
        <g className="av2d-eyes">
          <Eye cx={78} />
          {type === "wink" ? (
            <path d="M113 103 Q122 94 131 103" fill="none" stroke={DARK} strokeWidth={3.5} strokeLinecap="round" />
          ) : (
            <Eye cx={122} />
          )}
        </g>
      )}

      {/* má hồng */}
      <ellipse cx={61} cy={117} rx={10} ry={6} fill={BLUSH} opacity={0.65} />
      <ellipse cx={139} cy={117} rx={10} ry={6} fill={BLUSH} opacity={0.65} />

      {/* miệng */}
      {type === "happy" ? (
        <g>
          <path d="M90 115 Q100 136 110 115 Z" fill="#b8322a" stroke="#b8322a" strokeWidth={2} strokeLinejoin="round" />
          <path d="M94 126 Q100 121 106 126 Q100 132 94 126 Z" fill={BLUSH} />
        </g>
      ) : (
        <path d="M92 118 Q100 127 108 118" fill="none" stroke={DARK} strokeWidth={3.2} strokeLinecap="round" />
      )}
    </g>
  );
}

// tóc nằm sau đầu/thân
function HairBack({ style, color }) {
  if (style === "long")
    return <rect x={36} y={62} width={128} height={118} rx={44} fill={color} />;
  if (style === "twin")
    return (
      <g fill={color}>
        <ellipse cx={34} cy={112} rx={19} ry={30} />
        <ellipse cx={166} cy={112} rx={19} ry={30} />
      </g>
    );
  return null;
}

// tóc phía trước: mũ tóc + mái
function HairFront({ style, color }) {
  const dark = shade(color, -0.1);
  return (
    <g>
      {style === "spiky" && (
        <path
          d="M44 72 L48 34 L68 54 L82 22 L100 50 L118 22 L132 54 L152 34 L156 72 Z"
          fill={color}
          stroke={dark}
          strokeWidth={2}
          strokeLinejoin="round"
        />
      )}
      <path
        d="M41 96 C38 52 68 36 100 36 C132 36 162 52 159 96 C153 76 144 68 131 68 C124 82 108 78 100 68 C92 78 76 82 69 68 C56 68 47 76 41 96 Z"
        fill={color}
        stroke={dark}
        strokeWidth={2}
        strokeLinejoin="round"
      />
      {/* bóng bóng tóc */}
      <path d="M70 48 Q84 40 98 41" fill="none" stroke="#fff" strokeWidth={4} strokeLinecap="round" opacity={0.25} />
      {style === "twin" && (
        <g fill={BLUSH}>
          <circle cx={42} cy={86} r={7} />
          <circle cx={158} cy={86} r={7} />
        </g>
      )}
    </g>
  );
}

function Hat({ type }) {
  if (type === "cap")
    return (
      <g>
        <path d="M43 74 C43 38 70 26 100 26 C130 26 157 38 157 74 Z" fill="#e17055" />
        <path d="M58 72 Q100 90 160 72 L160 80 Q100 98 58 80 Z" fill="#c9553a" />
        <circle cx={100} cy={28} r={5} fill="#c9553a" />
      </g>
    );
  if (type === "crown")
    return (
      <g>
        <path d="M66 44 L68 14 L84 30 L100 8 L116 30 L132 14 L134 44 Z" fill="#fdcb6e" stroke="#e1a93b" strokeWidth={2} strokeLinejoin="round" />
        <rect x={66} y={40} width={68} height={10} rx={5} fill="#fdcb6e" stroke="#e1a93b" strokeWidth={2} />
        <circle cx={100} cy={45} r={4} fill="#e84393" />
      </g>
    );
  if (type === "cat")
    return (
      <g>
        <path d="M48 62 L54 20 L88 44 Z" fill="#2d3436" strokeLinejoin="round" />
        <path d="M152 62 L146 20 L112 44 Z" fill="#2d3436" strokeLinejoin="round" />
        <path d="M58 52 L60 32 L78 44 Z" fill={BLUSH} />
        <path d="M142 52 L140 32 L122 44 Z" fill={BLUSH} />
      </g>
    );
  if (type === "headphones")
    return (
      <g>
        <path d="M42 96 C42 28 158 28 158 96" fill="none" stroke="#2d3436" strokeWidth={7} strokeLinecap="round" />
        <rect x={30} y={80} width={22} height={38} rx={11} fill="#6c5ce7" />
        <rect x={148} y={80} width={22} height={38} rx={11} fill="#6c5ce7" />
      </g>
    );
  return null;
}

export default function Avatar3D({ cfg, height = 360 }) {
  const c = { ...DEFAULT_AVATAR, ...(cfg || {}) };
  const uid = useId().replace(/:/g, "");
  const cls = `av2d-${uid}`;
  const skinLine = shade(c.skin, -0.12);
  const shirtLine = shade(c.shirt, -0.15);
  const pantsLine = shade(c.pants, 0.08);

  return (
    <div style={{ height, width: "100%", touchAction: "pan-y" }} className={cls}>
      <style>{`
        .${cls} .av2d-wave{transform-origin:146px 156px;animation:av2dWave${uid} 1s ease-in-out infinite}
        .${cls} .av2d-eyes{transform-box:fill-box;transform-origin:center;animation:av2dBlink${uid} 4s infinite}
        @keyframes av2dWave${uid}{0%,100%{transform:rotate(-132deg)}50%{transform:rotate(-152deg)}}
        @keyframes av2dBlink${uid}{0%,92%,100%{transform:scaleY(1)}95%{transform:scaleY(.1)}}
        @media (prefers-reduced-motion:reduce){.${cls} .av2d-wave,.${cls} .av2d-eyes{animation:none}.${cls} .av2d-wave{transform:rotate(-140deg)}}
      `}</style>
      <svg
        viewBox="0 0 200 272"
        width="100%"
        height="100%"
        preserveAspectRatio="xMidYMax meet"
        style={{ display: "block", overflow: "visible", touchAction: "pan-y" }}
        role="img"
        aria-label="Nhân vật"
      >
        {/* bóng dưới chân */}
        <ellipse cx={100} cy={262} rx={58} ry={8} fill="#000" opacity={0.2} />

        {/* tóc dài / bím sau đầu */}
        <HairBack style={c.hairStyle} color={c.hair} />

        {/* chân: 2 chân tách nhau hẳn */}
        <rect x={76} y={196} width={21} height={52} rx={10.5} fill={c.pants} stroke={pantsLine} strokeWidth={1.5} />
        <rect x={103} y={196} width={21} height={52} rx={10.5} fill={c.pants} stroke={pantsLine} strokeWidth={1.5} />
        <ellipse cx={84} cy={252} rx={17} ry={9} fill={c.shoes} stroke="#cfd3da" strokeWidth={1.5} />
        <ellipse cx={116} cy={252} rx={17} ry={9} fill={c.shoes} stroke="#cfd3da" strokeWidth={1.5} />

        {/* tay trái buông, cách thân một khoảng */}
        <g>
          <rect x={42} y={150} width={22} height={42} rx={11} fill={c.shirt} stroke={shirtLine} strokeWidth={1.5} />
          <circle cx={53} cy={196} r={10} fill={c.skin} stroke={skinLine} strokeWidth={1.5} />
        </g>

        {/* thân */}
        <rect x={70} y={138} width={60} height={68} rx={26} fill={c.shirt} stroke={shirtLine} strokeWidth={1.5} />
        <path d="M80 152 Q86 146 94 146" fill="none" stroke="#fff" strokeWidth={4} strokeLinecap="round" opacity={0.2} />

        {/* tay phải vẫy */}
        <g className="av2d-wave" style={{ transform: "rotate(-140deg)" }}>
          <rect x={135} y={150} width={22} height={42} rx={11} fill={c.shirt} stroke={shirtLine} strokeWidth={1.5} />
          <circle cx={146} cy={196} r={10} fill={c.skin} stroke={skinLine} strokeWidth={1.5} />
        </g>

        {/* đầu */}
        <ellipse cx={100} cy={92} rx={58} ry={52} fill={c.skin} stroke={skinLine} strokeWidth={1.5} />
        <Face type={c.face} />
        <HairFront style={c.hairStyle} color={c.hair} />
        <Hat type={c.hat} />
      </svg>
    </div>
  );
}
