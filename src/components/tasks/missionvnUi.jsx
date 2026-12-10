import React from "react";

// Thành phần giao diện dùng chung cho khối Offerwall MissionVN (phong cách Supabase: phẳng, viền mảnh, nhãn mono)
const COLORS = [
  "bg-emerald-50 text-emerald-700 border-emerald-200",
  "bg-sky-50 text-sky-700 border-sky-200",
  "bg-violet-50 text-violet-700 border-violet-200",
  "bg-amber-50 text-amber-700 border-amber-200",
  "bg-rose-50 text-rose-700 border-rose-200",
  "bg-cyan-50 text-cyan-700 border-cyan-200",
];

const hash = (s) => {
  let h = 0;
  for (const c of String(s || "")) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h;
};

export function OfferLogo({
  code,
  name,
  muted = false,
  className = "h-10 w-10 rounded-md text-sm",
}) {
  const color = muted
    ? "bg-[#f4f4f4] text-[#9a9a9a] border-[#e6e6e6]"
    : COLORS[hash(code) % COLORS.length];
  const letter = String(name || code || "?").trim().charAt(0).toUpperCase();
  return (
    <div
      className={`flex shrink-0 items-center justify-center border font-semibold ${color} ${className}`}
    >
      {letter}
    </div>
  );
}

export function SectionDivider({ children }) {
  return (
    <div className="flex items-center gap-3 px-0.5 pb-0.5 pt-3">
      <span className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-[#8a8a8a]">
        {children}
      </span>
      <span className="h-px flex-1 bg-[#ededed]" />
    </div>
  );
}
