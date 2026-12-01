import React from "react";
import { Flame } from "lucide-react";

/* Thẻ dùng cùng quy ước với cả web: bg-white + dark:bg-[#0d1117].
 * Khi người dùng bật ảnh nền (AppearanceLayer), các lớp này tự chuyển sang bán trong suốt. */
export function DCard({ className = "", children, ...rest }) {
  return (
    <section
      {...rest}
      className={`rounded-3xl border border-slate-200 bg-white text-slate-900 shadow-sm dark:border-white/10 dark:bg-[#0d1117] dark:text-white dark:shadow-none ${className}`}
    >
      {children}
    </section>
  );
}

function Head({ icon: Icon, title, badge }) {
  return (
    <div className="flex items-center gap-3">
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-accent-500/30 bg-accent-500/10 text-accent-600 dark:border-accent-400/40 dark:bg-accent-400/10 dark:text-accent-400">
        <Icon size={22} />
      </span>
      <h3 className="min-w-0 flex-1 text-[17px] font-extrabold leading-tight">{title}</h3>
      {badge && (
        <span className="shrink-0 whitespace-nowrap rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[12.5px] font-semibold text-slate-600 dark:border-white/15 dark:bg-black/20 dark:text-slate-300">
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
            className="rounded-2xl border border-slate-200 bg-slate-50 px-1 py-3 text-center dark:border-white/10 dark:bg-black/20"
          >
            <p className="text-[10.5px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              {it.label}
            </p>
            <p className="mt-1 text-[24px] font-black leading-none text-accent-600 tabular-nums dark:text-accent-400">
              {it.value}
            </p>
            <p className="mt-1 text-[12px] text-slate-500 dark:text-slate-400">{it.sub}</p>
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
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="mt-3 w-full text-accent-500 dark:text-accent-400"
      >
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="currentColor" stopOpacity="0.3" />
            <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
          </linearGradient>
        </defs>
        {ticks.map((v) => (
          <g key={v}>
            <line
              x1={L}
              x2={W - R}
              y1={y(v)}
              y2={y(v)}
              className="stroke-slate-200 dark:stroke-white/10"
            />
            <text
              x={L - 6}
              y={y(v) + 3}
              fontSize="9"
              textAnchor="end"
              className="fill-slate-500 dark:fill-slate-400"
            >
              {v}
            </text>
          </g>
        ))}
        {area && <path d={area} fill={`url(#${id})`} />}
        {line && (
          <path d={line} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        )}
        {pts.map(([px, py], i) => (
          <circle
            key={i}
            cx={px}
            cy={py}
            r={i === pts.length - 1 ? 4 : 2.6}
            fill="currentColor"
          />
        ))}
        {data.map((p, i) =>
          i % labelEvery === 0 ? (
            <text
              key={i}
              x={x(i)}
              y={H - 6}
              fontSize="9"
              textAnchor="middle"
              className="fill-slate-500 dark:fill-slate-400"
            >
              {p.d}
            </text>
          ) : null
        )}
      </svg>
    </DCard>
  );
}

const RANK = [
  "bg-accent-500 text-white dark:bg-accent-400 dark:text-slate-950",
  "bg-slate-300 text-slate-900",
  "bg-teal-600 text-white",
  "bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300",
  "bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300",
];

export function TopCard({ icon: Icon, title, items, unit, emptyText }) {
  const max = Math.max(1, ...items.map((i) => i.n));
  return (
    <DCard className="cv p-4">
      <div className="flex items-center gap-2.5">
        <Icon size={20} className="text-accent-600 dark:text-accent-400" />
        <h3 className="text-[17px] font-extrabold">{title}</h3>
      </div>
      <div className="mt-3 space-y-2">
        {items.length === 0 && (
          <p className="py-4 text-center text-[14px] text-slate-500 dark:text-slate-400">
            {emptyText}
          </p>
        )}
        {items.map((it, i) => (
          <div
            key={it.name}
            className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-2.5 dark:border-white/10 dark:bg-black/20"
          >
            <span
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[15px] font-black ${RANK[i] || RANK[4]}`}
            >
              {i + 1}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[15px] font-bold">{it.name}</p>
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
                <div
                  className="h-full rounded-full bg-accent-500 dark:bg-accent-400"
                  style={{ width: `${Math.round((it.n / max) * 100)}%` }}
                />
              </div>
            </div>
            <div className="shrink-0 text-right">
              <p className="flex items-center justify-end gap-1 text-[15px] font-extrabold text-accent-600 dark:text-accent-400">
                <Flame size={14} />
                {Number(it.n).toLocaleString("vi-VN")}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">{unit}</p>
            </div>
          </div>
        ))}
      </div>
    </DCard>
  );
}
