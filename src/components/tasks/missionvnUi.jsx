import React from "react";

// Thành phần giao diện dùng chung cho khối Offerwall MissionVN
// Phong cách Supabase nhưng mềm hơn cho mắt: font thường (không dùng mono vì chữ có dấu bị xấu),
// màu chữ xám ấm thay vì đen, viền nhạt, bo lớn, bóng rất nhẹ.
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
  className = "h-10 w-10 rounded-xl text-sm",
}) {
  const color = muted
    ? "bg-[#f4f6f5] text-[#9aa5a1] border-[#e5ece8]"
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

// Thẻ có dòng tiêu đề nhỏ viết hoa ở trên, các dòng bên dưới ngăn bằng đường kẻ mảnh
export function SectionCard({ title, right, children }) {
  return (
    <section className="overflow-hidden rounded-2xl border border-[#e3ebe7] bg-white/90 shadow-[0_1px_2px_rgba(16,40,30,0.04)]">
      <div className="flex items-center justify-between gap-2 border-b border-[#eef3f0] px-4 py-3">
        <h3 className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[#6b7673]">
          {title}
        </h3>
        {right}
      </div>
      <div className="divide-y divide-[#eef3f0]">{children}</div>
    </section>
  );
}

// Chip tên nhiệm vụ (nền xám nhạt, bo mềm)
export function CodeChip({ children, muted = false }) {
  return (
    <span
      className={`inline-block max-w-full truncate rounded-lg border px-2.5 py-1 text-[14px] font-medium leading-none ${
        muted
          ? "border-[#eef1ef] bg-[#f7f9f8] text-[#9aa5a1]"
          : "border-[#e3ebe7] bg-[#f6f9f8] text-[#2b3432]"
      }`}
    >
      {children}
    </span>
  );
}

// Huy hiệu viền bo tròn (như DEPRECATED)
export function Badge({ children, tone = "amber" }) {
  const tones = {
    amber: "border-amber-200 bg-amber-50 text-amber-700",
    green: "border-emerald-200 bg-emerald-50 text-emerald-700",
    gray: "border-[#e3ebe7] bg-[#f6f9f8] text-[#6b7673]",
  };
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${tones[tone]}`}
    >
      {children}
    </span>
  );
}

// Nút chính xanh lá (mềm hơn, không đậm gắt)
export const PRIMARY_BTN =
  "inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#13a06a] px-4 py-2 text-[13px] font-semibold text-white transition hover:bg-[#0f8f5e] active:bg-[#0c7d52] disabled:opacity-60";
