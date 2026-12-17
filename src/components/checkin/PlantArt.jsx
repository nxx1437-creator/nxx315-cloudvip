import React from "react";

// Tranh cây qua 6 giai đoạn (0 = Hạt giống ... 5 = Kết trái). SVG tĩnh, không animation.
// Vẽ theo kiểu minh họa sơn mài: mọi mảng đều có chuyển màu sáng-tối, lá có gân, có bóng dưới gốc,
// nhiều lớp đồi + ao nước cho có chiều sâu. Nền luôn sáng ở cả chế độ sáng và tối.

// Lá nhọn có gân, gốc ở (x,y), hướng lá = góc r (độ, ngược chiều kim đồng hồ là số âm), s = cỡ
function Leaf({ x, y, r = 0, s = 1, g = "url(#paLeafA)" }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}>
      <path d="M0 0 C6 -9 20 -10 31 0 C20 10 6 9 0 0Z" fill={g} />
      <path
        d="M2 0 L27 0"
        stroke="#27704a"
        strokeOpacity=".35"
        strokeWidth="1"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M5 -1 C10 -6 16 -7 22 -5"
        stroke="#fff"
        strokeOpacity=".28"
        strokeWidth="1.2"
        strokeLinecap="round"
        fill="none"
      />
    </g>
  );
}

function Fruit({ x, y, s = 1 }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cx="1.5" cy="9" rx="6" ry="1.8" fill="#000" fillOpacity=".12" />
      <circle r="8" fill="url(#paFruit)" />
      <ellipse cx="-2.6" cy="-3" rx="2.6" ry="1.6" fill="#fff" fillOpacity=".6" transform="rotate(-30 -2.6 -3)" />
      <path d="M0 -8 q1 -4 4.5 -5.5" stroke="#3a7a4a" strokeWidth="1.6" fill="none" strokeLinecap="round" />
      <path d="M2 -10 q5 -3 8 0 q-4 3 -8 0Z" fill="url(#paLeafA)" />
    </g>
  );
}

function Canopy({ k = 1 }) {
  return (
    <g transform={`translate(150 100) scale(${k}) translate(-150 -100)`}>
      {/* tán lá nhiều lớp: lớp sau tối, lớp trước sáng */}
      <circle cx="114" cy="118" r="30" fill="url(#paCanD)" />
      <circle cx="188" cy="116" r="30" fill="url(#paCanD)" />
      <circle cx="150" cy="96" r="42" fill="url(#paCanM)" />
      <circle cx="120" cy="102" r="27" fill="url(#paCanM)" />
      <circle cx="180" cy="104" r="26" fill="url(#paCanM)" />
      <circle cx="150" cy="118" r="26" fill="url(#paCanD)" fillOpacity=".8" />
      {/* mảng sáng phía trên bên trái (ánh nắng) */}
      <ellipse cx="134" cy="76" rx="20" ry="11" fill="#fff" fillOpacity=".2" transform="rotate(-20 134 76)" />
      <ellipse cx="106" cy="100" rx="11" ry="6" fill="#fff" fillOpacity=".16" transform="rotate(-30 106 100)" />
      {/* lá lòi ra ở mép tán cho đỡ "tròn trịa" */}
      <Leaf x={92} y={122} r={-150} s={0.9} g="url(#paLeafB)" />
      <Leaf x={206} y={122} r={-30} s={0.9} g="url(#paLeafB)" />
      <Leaf x={112} y={78} r={-120} s={0.85} />
      <Leaf x={188} y={76} r={-60} s={0.85} />
      <Leaf x={150} y={56} r={-90} s={0.8} g="url(#paLeafA)" />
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
        <linearGradient id="paSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff6e0" />
          <stop offset="0.55" stopColor="#f1f6e6" />
          <stop offset="1" stopColor="#e3f1e8" />
        </linearGradient>
        <radialGradient id="paSun" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ffe9a8" stopOpacity="1" />
          <stop offset="0.5" stopColor="#ffe9a8" stopOpacity=".45" />
          <stop offset="1" stopColor="#ffe9a8" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="paWater" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#cfeae6" />
          <stop offset="1" stopColor="#a9d6d1" />
        </linearGradient>
        <linearGradient id="paSand" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ecd9b0" />
          <stop offset="1" stopColor="#d3b98a" />
        </linearGradient>
        <linearGradient id="paSoil" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#9a6b45" />
          <stop offset="1" stopColor="#6f4b30" />
        </linearGradient>
        <linearGradient id="paSeed" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#c89463" />
          <stop offset="1" stopColor="#7b4d2b" />
        </linearGradient>
        <linearGradient id="paStem" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#7fcf97" />
          <stop offset="1" stopColor="#3f9a62" />
        </linearGradient>
        <linearGradient id="paTrunk" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#b98456" />
          <stop offset="0.55" stopColor="#8a5a36" />
          <stop offset="1" stopColor="#69401f" />
        </linearGradient>
        <linearGradient id="paLeafA" x1="0" y1="0" x2="1" y2="0.4">
          <stop offset="0" stopColor="#a6e3b4" />
          <stop offset="1" stopColor="#43a068" />
        </linearGradient>
        <linearGradient id="paLeafB" x1="0" y1="0" x2="1" y2="0.4">
          <stop offset="0" stopColor="#7fcf97" />
          <stop offset="1" stopColor="#2f7f52" />
        </linearGradient>
        <radialGradient id="paCanM" cx="0.35" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#a6e3b4" />
          <stop offset="0.6" stopColor="#58b074" />
          <stop offset="1" stopColor="#3a8f5c" />
        </radialGradient>
        <radialGradient id="paCanD" cx="0.35" cy="0.3" r="0.9">
          <stop offset="0" stopColor="#6dbb86" />
          <stop offset="1" stopColor="#276e49" />
        </radialGradient>
        <radialGradient id="paFruit" cx="0.35" cy="0.3" r="0.85">
          <stop offset="0" stopColor="#ff9b80" />
          <stop offset="0.6" stopColor="#e4553a" />
          <stop offset="1" stopColor="#bb3320" />
        </radialGradient>
        <filter id="paBlur" x="-30%" y="-60%" width="160%" height="220%">
          <feGaussianBlur stdDeviation="3" />
        </filter>
      </defs>

      {/* Bầu trời + mặt trời */}
      <rect width="300" height="220" fill="url(#paSky)" />
      <circle cx="240" cy="44" r="58" fill="url(#paSun)" />
      <circle cx="240" cy="44" r="13" fill="#ffe08a" fillOpacity=".9" />

      {/* Chim nhỏ */}
      <path d="M44 62 q8 -8 17 0 q8 -8 17 0" stroke="#8fc9c3" strokeWidth="2" fill="none" strokeLinecap="round" />
      <path d="M204 96 q6 -6 13 0 q6 -6 13 0" stroke="#8fc9c3" strokeWidth="1.8" fill="none" strokeLinecap="round" />

      {/* Đồi xa + gần */}
      <path d="M0 150 Q60 122 128 144 T300 132 L300 220 L0 220Z" fill="#dcefe0" />
      <path d="M0 168 Q80 146 160 164 T300 156 L300 220 L0 220Z" fill="#cbe6d2" />

      {/* Ao nước + bãi cát giống ảnh mẫu */}
      <ellipse cx="150" cy="186" rx="122" ry="22" fill="url(#paWater)" />
      <path d="M58 188 Q150 178 242 188" stroke="#fff" strokeOpacity=".55" strokeWidth="1.6" fill="none" strokeLinecap="round" />
      <path d="M80 196 Q112 192 146 196" stroke="#fff" strokeOpacity=".4" strokeWidth="1.4" fill="none" strokeLinecap="round" />
      <path d="M176 194 Q206 190 232 195" stroke="#fff" strokeOpacity=".35" strokeWidth="1.4" fill="none" strokeLinecap="round" />
      <ellipse cx="150" cy="180" rx="72" ry="12" fill="url(#paSand)" />
      <ellipse cx="150" cy="177" rx="54" ry="7" fill="#f3e4c2" fillOpacity=".7" />

      {/* Bóng dưới gốc cây */}
      <ellipse
        cx="150"
        cy="178"
        rx={stage >= 3 ? 40 : 26}
        ry="6"
        fill="#3b2a1a"
        fillOpacity=".28"
        filter="url(#paBlur)"
      />

      {/* Hat giong: nam tren bai cat, co anh sang nho */}
      {stage === 0 && (
        <g>
          <g transform="rotate(-26 150 172)">
            <ellipse cx="150" cy="173" rx="17" ry="10" fill="url(#paSeed)" />
            <path d="M136 171 Q150 163 164 171" stroke="#5a371c" strokeOpacity=".7" strokeWidth="1.8" fill="none" strokeLinecap="round" />
            <ellipse cx="144" cy="169" rx="6" ry="2.4" fill="#fff" fillOpacity=".35" />
          </g>
          <path d="M172 150 l2 6 l6 2 l-6 2 l-2 6 l-2 -6 l-6 -2 l6 -2Z" fill="#ffe08a" fillOpacity=".85" />
          <path d="M118 156 l1.2 3.6 l3.6 1.2 l-3.6 1.2 l-1.2 3.6 l-1.2 -3.6 l-3.6 -1.2 l3.6 -1.2Z" fill="#ffe08a" fillOpacity=".7" />
        </g>
      )}

      {/* Cac giai doan co dat: dap dat nau */}
      {stage >= 1 && (
        <g>
          <ellipse cx="150" cy="176" rx="26" ry="7" fill="url(#paSoil)" />
          <ellipse cx="142" cy="174" rx="9" ry="2" fill="#fff" fillOpacity=".12" />
        </g>
      )}

      {stage === 1 && (
        <g>
          <path d="M150 175 C150 164 148 154 151 143" stroke="url(#paStem)" strokeWidth="4" strokeLinecap="round" fill="none" />
          <Leaf x={150} y={146} r={-158} s={0.62} g="url(#paLeafB)" />
          <Leaf x={151} y={143} r={-22} s={0.72} />
        </g>
      )}

      {stage === 2 && (
        <g>
          <path d="M150 176 C147 152 153 130 150 98" stroke="url(#paStem)" strokeWidth="5.5" strokeLinecap="round" fill="none" />
          <Leaf x={148} y={152} r={-158} s={0.8} g="url(#paLeafB)" />
          <Leaf x={150} y={146} r={-22} s={0.85} />
          <Leaf x={150} y={130} r={-150} s={0.88} />
          <Leaf x={152} y={124} r={-30} s={0.92} g="url(#paLeafB)" />
          <Leaf x={150} y={110} r={-140} s={0.9} />
          <Leaf x={150} y={106} r={-40} s={0.95} />
          <Leaf x={150} y={98} r={-90} s={0.8} g="url(#paLeafB)" />
        </g>
      )}

      {stage === 3 && (
        <g>
          <path d="M150 178 C146 150 153 122 150 92" stroke="url(#paTrunk)" strokeWidth="9" strokeLinecap="round" fill="none" />
          <path d="M149 134 C138 128 127 118 118 102" stroke="url(#paTrunk)" strokeWidth="5.5" strokeLinecap="round" fill="none" />
          <path d="M151 118 C165 112 177 102 186 86" stroke="url(#paTrunk)" strokeWidth="5" strokeLinecap="round" fill="none" />
          {/* lá ở đầu cành trái */}
          <Leaf x={118} y={102} r={-170} s={0.85} g="url(#paLeafB)" />
          <Leaf x={118} y={102} r={-125} s={0.95} />
          <Leaf x={118} y={102} r={-85} s={0.8} g="url(#paLeafB)" />
          <Leaf x={128} y={118} r={-165} s={0.7} />
          {/* lá ở đầu cành phải */}
          <Leaf x={186} y={86} r={-10} s={0.85} g="url(#paLeafB)" />
          <Leaf x={186} y={86} r={-55} s={0.95} />
          <Leaf x={186} y={86} r={-95} s={0.8} g="url(#paLeafB)" />
          <Leaf x={176} y={104} r={-15} s={0.7} />
          {/* ngọn */}
          <Leaf x={150} y={92} r={-120} s={0.85} />
          <Leaf x={150} y={92} r={-60} s={0.85} g="url(#paLeafB)" />
          <Leaf x={150} y={92} r={-90} s={0.9} />
        </g>
      )}

      {stage === 4 && (
        <g>
          <path d="M150 180 C147 156 153 132 150 108" stroke="url(#paTrunk)" strokeWidth="12" strokeLinecap="round" fill="none" />
          <path d="M146 160 q4 -6 3 -14 M154 150 q-3 -6 -2 -12" stroke="#5a3519" strokeOpacity=".35" strokeWidth="1.4" fill="none" strokeLinecap="round" />
          <Canopy />
        </g>
      )}

      {stage === 5 && (
        <g>
          <path d="M150 180 C147 156 153 132 150 108" stroke="url(#paTrunk)" strokeWidth="13" strokeLinecap="round" fill="none" />
          <path d="M146 160 q4 -6 3 -14 M154 150 q-3 -6 -2 -12" stroke="#5a3519" strokeOpacity=".35" strokeWidth="1.4" fill="none" strokeLinecap="round" />
          <Canopy k={1.1} />
          <Fruit x={124} y={98} />
          <Fruit x={172} y={78} s={1.05} />
          <Fruit x={196} y={112} />
          <Fruit x={108} y={124} s={0.95} />
          <Fruit x={152} y={118} s={1.05} />
          <Fruit x={140} y={72} s={0.9} />
        </g>
      )}
    </svg>
  );
}
