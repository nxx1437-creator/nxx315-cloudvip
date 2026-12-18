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

// thu nhỏ đầu quanh cổ (100,140) cho cân đối với thân
const HEAD_T = "translate(100 140) scale(0.86) translate(-100 -140)";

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

// mắt vừa phải, long lanh nhẹ
function Eye({ cx }) {
  return (
    <g>
      <ellipse cx={cx} cy={101} rx={7.5} ry={10} fill={DARK} />
      <circle cx={cx + 2.6} cy={97} r={3.1} fill="#fff" />
      <circle cx={cx - 2.4} cy={105} r={1.5} fill="#fff" />
    </g>
  );
}

function Face({ type }) {
  return (
    <g>
      {type === "cool" ? (
        <g fill={DARK}>
          <rect x={62} y={91} width={34} height={22} rx={9} />
          <rect x={104} y={91} width={34} height={22} rx={9} />
          <rect x={94} y={96} width={12} height={4} rx={2} />
          <rect x={67} y={95} width={9} height={4} rx={2} fill="#fff" opacity={0.35} />
          <rect x={109} y={95} width={9} height={4} rx={2} fill="#fff" opacity={0.35} />
        </g>
      ) : (
        <g className="av2d-eyes">
          <Eye cx={79} />
          {type === "wink" ? (
            <path d="M113 103 Q121 95 129 103" fill="none" stroke={DARK} strokeWidth={3.2} strokeLinecap="round" />
          ) : (
            <Eye cx={121} />
          )}
        </g>
      )}

      {/* má hồng */}
      <ellipse cx={65} cy={116} rx={9} ry={5.5} fill={BLUSH} opacity={0.6} />
      <ellipse cx={135} cy={116} rx={9} ry={5.5} fill={BLUSH} opacity={0.6} />

      {/* miệng nhỏ */}
      {type === "happy" ? (
        <g>
          <path d="M92 114 Q100 132 108 114 Z" fill="#b8322a" stroke="#b8322a" strokeWidth={2} strokeLinejoin="round" />
          <path d="M95 123 Q100 119 105 123 Q100 128 95 123 Z" fill={BLUSH} />
        </g>
      ) : (
        <path d="M94 116 Q100 123 106 116" fill="none" stroke={DARK} strokeWidth={3} strokeLinecap="round" />
      )}
    </g>
  );
}

// tóc nằm sau đầu/thân
function HairBack({ style, color }) {
  if (style === "long")
    return <rect x={38} y={62} width={124} height={116} rx={42} fill={color} />;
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
        <path d="M43 78 C43 38 70 26 100 26 C130 26 157 38 157 78 Q100 68 43 78 Z" fill="#e17055" />
        <path d="M44 77 Q100 66 156 77 L156 83 Q100 72 44 83 Z" fill="#c9553a" />
        <path d="M70 40 Q84 31 100 31" fill="none" stroke="#fff" strokeWidth={4} strokeLinecap="round" opacity={0.25} />
        <circle cx={100} cy={27} r={4.5} fill="#c9553a" />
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
  const wearingCap = c.hat === "cap";

  return (
    <div style={{ height, width: "100%", touchAction: "pan-y" }} className={cls}>
      <style>{`
        .${cls} .av2d-wave{transform-origin:128px 158px;animation:av2dWave${uid} 1s ease-in-out infinite}
        .${cls} .av2d-eyes{transform-box:fill-box;transform-origin:center;animation:av2dBlink${uid} 4s infinite}
        @keyframes av2dWave${uid}{0%,100%{transform:rotate(-125deg)}50%{transform:rotate(-148deg)}}
        @keyframes av2dBlink${uid}{0%,92%,100%{transform:scaleY(1)}95%{transform:scaleY(.1)}}
        @media (prefers-reduced-motion:reduce){.${cls} .av2d-wave,.${cls} .av2d-eyes{animation:none}.${cls} .av2d-wave{transform:rotate(-135deg)}}
      `}</style>
      {/* chừa khoảng trống phía trên để không đè lên nút trên ảnh bìa */}
      <svg
        viewBox="0 -34 200 306"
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
        <g transform={HEAD_T}>
          <HairBack style={c.hairStyle} color={c.hair} />
        </g>

        {/* chân: 2 chân tách nhau hẳn */}
        <rect x={76} y={198} width={21} height={50} rx={10.5} fill={c.pants} stroke={pantsLine} strokeWidth={1.5} />
        <rect x={103} y={198} width={21} height={50} rx={10.5} fill={c.pants} stroke={pantsLine} strokeWidth={1.5} />
        <ellipse cx={84} cy={252} rx={17} ry={9} fill={c.shoes} stroke="#cfd3da" strokeWidth={1.5} />
        <ellipse cx={116} cy={252} rx={17} ry={9} fill={c.shoes} stroke="#cfd3da" strokeWidth={1.5} />

        {/* tay trái: gắn vào vai, buông xuôi hơi xoè ra */}
        <g transform="rotate(10 72 158)">
          <rect x={61} y={150} width={22} height={46} rx={11} fill={c.shirt} stroke={shirtLine} strokeWidth={1.5} />
          <circle cx={72} cy={199} r={10} fill={c.skin} stroke={skinLine} strokeWidth={1.5} />
        </g>

        {/* thân */}
        <rect x={66} y={136} width={68} height={72} rx={28} fill={c.shirt} stroke={shirtLine} strokeWidth={1.5} />
        <path d="M78 152 Q84 145 93 145" fill="none" stroke="#fff" strokeWidth={4} strokeLinecap="round" opacity={0.2} />

        {/* tay phải vẫy: xoay quanh vai (nằm trong thân) nên không bị rời */}
        <g className="av2d-wave" style={{ transform: "rotate(-135deg)" }}>
          <rect x={117} y={150} width={22} height={46} rx={11} fill={c.shirt} stroke={shirtLine} strokeWidth={1.5} />
          <circle cx={128} cy={199} r={10} fill={c.skin} stroke={skinLine} strokeWidth={1.5} />
        </g>

        {/* đầu (thu nhỏ cho cân đối) */}
        <g transform={HEAD_T}>
          <ellipse cx={100} cy={92} rx={58} ry={52} fill={c.skin} stroke={skinLine} strokeWidth={1.5} />
          <Face type={c.face} />
          {/* đội mũ lưỡi trai thì không vẽ mái, tránh tóc ló ra dưới mũ */}
          {!wearingCap && <HairFront style={c.hairStyle} color={c.hair} />}
          <Hat type={c.hat} />
        </g>
      </svg>
    </div>
  );
}
