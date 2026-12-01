import React from "react";
import { Flame } from "lucide-react";

// Màu nền / viền / chữ của thẻ lấy từ src/styles/homeTheme.css (trắng hoặc đen theo cài đặt)
export function DCard({ className = "", children, ...rest }) {
  return (
    <section {...rest} className={`dcard rounded-3xl border ${className}`}>
      {children}
    </section>
  );
}

function Head({ icon: Icon, title, badge, tone = "sky" }) {
  const iconTone =
    tone === "amber"
      ? "border-amber-400/40 bg-amber-400/10 text-amber-300"
      : "border-sky-400/40 bg-sky-400/10 text-sky-300";
  return (
    <div className="flex items-center gap-3">
      <span
        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${iconTone}`}
      >
        <Icon size={22} />
      </span>
      <h3 className="min-w-0 flex-1 text-[17px] font-extrabold leading-tight">{title}</h3>
      {badge && (
        <span className="shrink-0 whitespace-nowrap rounded-lg border border-white/15 bg-black/20 px-2.5 py-1 text-[12.5px] font-semibold text-slate-300">
          {badge}
        </span>
      )}
    </div>
  );
}

export function StatCard({ icon, title, badge, items }) {
  return (
    <DCard className="cv p-4">
      <Head icon={icon} title={title} badge={badge} />
      <div className="mt-3 grid grid-cols-3 gap-2">
        {items.map((it) => (
          <div
            key={it.label}
            className="rounded-2xl border border-white/10 bg-black/20 px-1 py-3 text-center"
          >
            <p className="text-[10.5px] font-bold uppercase tracking-wide text-slate-400">
              {it.label}
            </p>
            <p className="mt-1 text-[24px] font-black leading-none text-sky-300 tabular-nums">
              {it.value}
            </p>
            <p className="mt-1 text-[12px] text-slate-400">{it.sub}</p>
          </div>
        ))}
      </div>
    </DCard>
  );
}

export function LineCard({ id, icon, title, badge, data, labelEvery = 1 }) {
  const W = 320;
  const H = 150;
  const L = 26;
  const R = 18;
  const T = 10;
  const B = 24;
  const live = data.filter((p) => !p.future);
  const peak = Math.max(0, ...live.map((p) => p.n));
  const top = Math.max(2, Math.ceil(peak / 2) * 2);
  const x = (i) => L + ((W - L - R) * (data.length > 1 ? i / (data.length - 1) : 0.5));
  const y = (v) => T + (H - T - B) * (1 - v / top);

  const pts = live.map((p, i) => [x(i), y(p.n)]);
  let line = pts.length ? `M${pts[0][0]},${pts[0][1]}` : "";
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1];
    const [x1, y1] = pts[i];
    const mx = (x0 + x1) / 2;
    line += ` C${mx},${y0} ${mx},${y1} ${x1},${y1}`;
  }
  const area = pts.length
    ? `${line} L${pts[pts.length - 1][0]},${y(0)} L${pts[0][0]},${y(0)} Z`
    : "";
  const ticks = [0, top / 2, top];

  return (
    <DCard className="cv p-4">
      <Head icon={icon} title={title} badge={badge} />
      <svg viewBox={`0 0 ${W} ${H}`} className="mt-3 w-full">
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
          </linearGradient>
        </defs>
        {ticks.map((v) => (
          <g key={v}>
            <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} className="dh-grid" />
            <text x={L - 6} y={y(v) + 3} fontSize="9" fill="#94a3b8" textAnchor="end">
              {v}
            </text>
          </g>
        ))}
        {area && <path d={area} fill={`url(#${id})`} />}
        {line && (
          <path d={line} fill="none" stroke="#38bdf8" strokeWidth="2.5" strokeLinecap="round" />
        )}
        {pts.map(([px, py], i) => (
          <circle key={i} cx={px} cy={py} r={i === pts.length - 1 ? 4 : 2.6} fill="#38bdf8" />
        ))}
        {data.map((p, i) =>
          i % labelEvery === 0 ? (
            <text key={i} x={x(i)} y={H - 6} fontSize="9" fill="#94a3b8" textAnchor="middle">
              {p.d}
            </text>
          ) : null
        )}
      </svg>
    </DCard>
  );
}

// Vàng - bạc - đồng cho top 3, các hạng sau để trung tính
const RANK = [
  "bg-amber-400 text-slate-950",
  "bg-slate-300 text-slate-950",
  "bg-orange-400 text-slate-950",
  "bg-white/10 text-slate-300",
  "bg-white/10 text-slate-300",
];

export function TopCard({ icon: Icon, title, items, unit, emptyText }) {
  const max = Math.max(1, ...items.map((i) => i.n));
  return (
    <DCard className="cv p-4">
      <div className="flex items-center gap-2.5">
        <Icon size={20} className="text-amber-300" />
        <h3 className="text-[17px] font-extrabold">{title}</h3>
      </div>
      <div className="mt-3 space-y-2">
        {items.length === 0 && (
          <p className="py-4 text-center text-[14px] text-slate-400">{emptyText}</p>
        )}
        {items.map((it, i) => (
          <div
            key={it.name}
            className="flex items-center gap-3 rounded-2xl border border-white/10 bg-black/20 p-2.5"
          >
            <span
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[15px] font-black ${RANK[i] || RANK[4]}`}
            >
              {i + 1}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[15px] font-bold">{it.name}</p>
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-amber-300 to-orange-400"
                  style={{ width: `${Math.round((it.n / max) * 100)}%` }}
                />
              </div>
            </div>
            <div className="shrink-0 text-right">
              <p className="flex items-center justify-end gap-1 text-[15px] font-extrabold text-amber-300">
                <Flame size={14} />
                {Number(it.n).toLocaleString("vi-VN")}
              </p>
              <p className="text-[11px] text-slate-400">{unit}</p>
            </div>
          </div>
        ))}
      </div>
    </DCard>
  );
}
