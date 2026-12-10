import React from "react";

// Thành phần giao diện dùng chung cho khối Offerwall MissionVN (logo chữ cái + đường ngăn có nhãn)
const GRADS = [
  "from-emerald-400 to-teal-500",
  "from-sky-400 to-blue-500",
  "from-violet-400 to-purple-500",
  "from-amber-400 to-orange-500",
  "from-rose-400 to-pink-500",
  "from-cyan-400 to-sky-500",
];

const hash = (s) => {
  let h = 0;
  for (const c of String(s || "")) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h;
};

export function OfferLogo({
  code,
  name,
  className = "h-14 w-14 rounded-2xl text-xl",
}) {
  const grad = GRADS[hash(code) % GRADS.length];
  const letter = String(name || code || "?").trim().charAt(0).toUpperCase();
  return (
    <div
      className={`flex shrink-0 items-center justify-center bg-gradient-to-br font-black text-white shadow-sm ${grad} ${className}`}
    >
      {letter}
    </div>
  );
}

export function SectionDivider({ children }) {
  return (
    <div className="flex items-center gap-3 py-1">
      <span className="h-px flex-1 bg-gradient-to-r from-transparent to-emerald-200" />
      <span className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-slate-400">
        {children}
      </span>
      <span className="h-px flex-1 bg-gradient-to-l from-transparent to-emerald-200" />
    </div>
  );
}
