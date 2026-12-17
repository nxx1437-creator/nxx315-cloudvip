import React from "react";

// Tranh cây qua 6 giai đoạn (0 = Hạt giống ... 5 = Kết trái). SVG tĩnh, không animation.
// Nền kem + mặt trời mờ + đất, giữ tông sáng ở cả chế độ sáng và tối để cây luôn dễ nhìn.

const LEAF_A = "#5fb27a";
const LEAF_B = "#7cc994";
const LEAF_C = "#4a9e68";
const STEM = "#4f9d69";
const TRUNK = "#8a5a36";

function Leaf({ x, y, r = 0, w = 14, h = 6.5, fill = LEAF_A }) {
  return (
    <ellipse
      cx={x}
      cy={y}
      rx={w}
      ry={h}
      fill={fill}
      transform={`rotate(${r} ${x} ${y})`}
    />
  );
}

function Fruit({ x, y }) {
  return (
    <g>
      <circle cx={x} cy={y} r="7.5" fill="#e4583e" />
      <circle cx={x - 2.5} cy={y - 2.5} r="2" fill="#fff" fillOpacity=".55" />
      <path
        d={`M${x} ${y - 7.5} q1 -4 4 -5`}
        stroke="#3f7d4f"
        strokeWidth="1.6"
        fill="none"
        strokeLinecap="round"
      />
    </g>
  );
}

function Canopy({ big = false }) {
  const k = big ? 1.12 : 1;
  return (
    <g transform={`translate(150 96) scale(${k}) translate(-150 -96)`}>
      <circle cx="118" cy="112" r="30" fill={LEAF_C} />
      <circle cx="184" cy="110" r="30" fill={LEAF_C} />
      <circle cx="150" cy="88" r="40" fill={LEAF_A} />
      <circle cx="128" cy="96" r="24" fill={LEAF_B} fillOpacity=".7" />
      <circle cx="172" cy="98" r="22" fill={LEAF_B} fillOpacity=".55" />
    </g>
  );
}

export default function PlantArt({ stage = 0, label = "" }) {
  return (
    <svg
      viewBox="0 0 300 220"
      className="block h-full w-full"
      role="img"
      aria-label={label}
    >
      <defs>
        <linearGradient id="plantSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff8e8" />
          <stop offset="1" stopColor="#e8f4ec" />
        </linearGradient>
        <radialGradient id="plantSun" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#fde7a8" stopOpacity=".95" />
          <stop offset="1" stopColor="#fde7a8" stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect width="300" height="220" fill="url(#plantSky)" />
      <circle cx="238" cy="46" r="48" fill="url(#plantSun)" />

      {/* Chim/mây nhỏ cho giống ảnh mẫu */}
      <path
        d="M44 64 q10 -9 22 0"
        stroke="#9fd3cf"
        strokeWidth="2"
        fill="none"
        strokeLinecap="round"
      />
      <path
        d="M236 92 q9 -8 19 0"
        stroke="#9fd3cf"
        strokeWidth="2"
        fill="none"
        strokeLinecap="round"
      />

      {/* Mặt đất */}
      <ellipse cx="150" cy="188" rx="112" ry="20" fill="#d5e8da" />
      <ellipse cx="150" cy="182" rx="80" ry="13" fill="#c8a678" />
      <ellipse cx="150" cy="178" rx="62" ry="8" fill="#d8b98d" />

      {stage === 0 && (
        <g transform="rotate(-28 150 172)">
          <ellipse cx="150" cy="172" rx="16" ry="9.5" fill="#9b6b43" />
          <path
            d="M137 170 Q150 163 163 170"
            stroke="#6f4727"
            strokeWidth="2"
            fill="none"
            strokeLinecap="round"
          />
        </g>
      )}

      {stage === 1 && (
        <g>
          <path d="M150 176 L150 148" stroke={STEM} strokeWidth="4" strokeLinecap="round" />
          <Leaf x={138} y={147} r={-32} w={11} h={5.5} fill={LEAF_B} />
          <Leaf x={163} y={143} r={30} w={12} h={6} fill={LEAF_A} />
        </g>
      )}

      {stage === 2 && (
        <g>
          <path d="M150 176 L150 104" stroke={STEM} strokeWidth="6" strokeLinecap="round" />
          <Leaf x={132} y={150} r={-30} w={16} h={7} fill={LEAF_B} />
          <Leaf x={169} y={140} r={30} w={17} h={7} fill={LEAF_A} />
          <Leaf x={133} y={124} r={-32} w={15} h={6.5} fill={LEAF_A} />
          <Leaf x={168} y={114} r={32} w={15} h={6.5} fill={LEAF_B} />
          <Leaf x={150} y={100} r={-90} w={13} h={6} fill={LEAF_C} />
        </g>
      )}

      {stage === 3 && (
        <g>
          <path d="M150 178 L150 98" stroke={TRUNK} strokeWidth="9" strokeLinecap="round" />
          <path d="M150 134 Q132 126 116 106" stroke={TRUNK} strokeWidth="6" fill="none" strokeLinecap="round" />
          <path d="M150 120 Q170 112 186 92" stroke={TRUNK} strokeWidth="6" fill="none" strokeLinecap="round" />
          <Leaf x={112} y={102} r={-40} w={15} h={7} fill={LEAF_A} />
          <Leaf x={126} y={116} r={-20} w={12} h={5.5} fill={LEAF_B} />
          <Leaf x={190} y={88} r={40} w={15} h={7} fill={LEAF_B} />
          <Leaf x={176} y={104} r={20} w={12} h={5.5} fill={LEAF_A} />
          <Leaf x={150} y={92} r={-90} w={14} h={6.5} fill={LEAF_C} />
        </g>
      )}

      {stage === 4 && (
        <g>
          <path d="M150 180 L150 112" stroke={TRUNK} strokeWidth="11" strokeLinecap="round" />
          <Canopy />
        </g>
      )}

      {stage === 5 && (
        <g>
          <path d="M150 180 L150 112" stroke={TRUNK} strokeWidth="12" strokeLinecap="round" />
          <Canopy big />
          <Fruit x={126} y={98} />
          <Fruit x={172} y={80} />
          <Fruit x={192} y={112} />
          <Fruit x={112} y={122} />
          <Fruit x={152} y={114} />
        </g>
      )}
    </svg>
  );
}
