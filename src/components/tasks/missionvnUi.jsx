import React from "react";

// Thành phần giao diện dùng chung cho khối Offerwall MissionVN
// Phong cách Supabase Dashboard (nền sáng): thẻ bo lớn, viền mảnh, tiêu đề mono viết hoa, chip kiểu code, huy hiệu viền.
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

// Thẻ có dòng tiêu đề mono viết hoa ở trên, các dòng bên dưới ngăn bằng đường kẻ mảnh
export function SectionCard({ title, right, children }) {
  return (
    <section className="overflow-hidden rounded-xl border border-[#e6e6e6] bg-white">
      <div className="flex items-center justify-between gap-2 border-b border-[#ededed] bg-[#fcfcfc] px-4 py-3.5">
        <h3 className="font-mono text-[13px] font-medium uppercase tracking-[0.1em] text-[#404040]">
          {title}
        </h3>
        {right}
      </div>
      <div className="divide-y divide-[#ededed]">{children}</div>
    </section>
  );
}

// Chip kiểu code (như SUPABASE_URL)
export function CodeChip({ children, muted = false }) {
  return (
    <span
      className={`inline-block max-w-full truncate rounded-md border px-2 py-1 font-mono text-[13px] leading-none ${
        muted
          ? "border-[#ededed] bg-[#fafafa] text-[#8a8a8a]"
          : "border-[#e0e0e0] bg-[#fafafa] text-[#171717]"
      }`}
    >
      {children}
    </span>
  );
}

// Huy hiệu viền bo tròn (như DEPRECATED)
export function Badge({ children, tone = "amber" }) {
  const tones = {
    amber: "border-amber-300/80 bg-amber-50 text-amber-700",
    green: "border-[#3ecf8e]/50 bg-[#effcf6] text-[#0d7a4c]",
    gray: "border-[#e0e0e0] bg-[#f7f7f7] text-[#707070]",
  };
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 font-mono text-[11px] font-medium uppercase tracking-wide ${tones[tone]}`}
    >
      {children}
    </span>
  );
}

// Nút chính xanh lá (như nút Save)
export const PRIMARY_BTN =
  "inline-flex items-center justify-center gap-1.5 rounded-md bg-[#0d7a4c] px-3.5 py-1.5 text-[13px] font-medium text-white transition hover:bg-[#0b6a42] active:bg-[#095a38] disabled:opacity-60";
