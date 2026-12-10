import React from "react";

// Thành phần giao diện dùng chung cho khối Offerwall MissionVN (logo chữ cái phẳng + đường ngăn có nhãn)
const COLORS = [
  "bg-emerald-500",
  "bg-sky-500",
  "bg-violet-500",
  "bg-amber-500",
  "bg-rose-500",
  "bg-cyan-600",
];

const hash = (s) => {
  let h = 0;
  for (const c of String(s || "")) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h;
};

export function OfferLogo({
  code,
  name,
  className = "h-10 w-10 rounded-xl text-base",
}) {
  const color = COLORS[hash(code) % COLORS.length];
  const letter = String(name || code || "?").trim().charAt(0).toUpperCase();
  return (
    <div
      className={`flex shrink-0 items-center justify-center font-extrabold text-white ${color} ${className}`}
    >
      {letter}
    </div>
  );
}

export function SectionDivider({ children }) {
  return (
    <div className="flex items-center gap-3 pt-1">
      <span className="h-px flex-1 bg-slate-200" />
      <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-400">
        {children}
      </span>
      <span className="h-px flex-1 bg-slate-200" />
    </div>
  );
}
