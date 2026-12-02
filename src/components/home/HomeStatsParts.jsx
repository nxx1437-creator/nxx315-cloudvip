import React, { useState } from "react";
import { Flame, ChevronRight } from "lucide-react";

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
    <div className="flex items-center gap-3.5">
      <span className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-2xl border border-accent-500/30 bg-accent-500/10 text-accent-600 dark:border-accent-400/40 dark:bg-accent-400/10 dark:text-accent-400">
        <Icon size={25} />
      </span>
      <h3 className="min-w-0 flex-1 text-[19px] font-extrabold leading-tight">{title}</h3>
      {badge && (
        <span className="shrink-0 whitespace-nowrap rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[12.5px] font-semibold text-slate-600 dark:border-white/15 dark:bg-black/20 dark:text-slate-300">
          {badge}
        </span>
      )}
    </div>
  );
}

/* items: [{ label, value, unit?, sub? }] — mỗi mục một hàng đầy chiều ngang như ảnh mẫu */
export function StatCard({ icon, title, badge, items }) {
  return (
    <DCard className="cv p-4">
      <Head icon={icon} title={title} badge={badge} />
      <div className="mt-4 space-y-2.5">
        {items.map((it) => (
          <div
            key={it.label}
            className="rounded-2xl border border-slate-200 bg-slate-50 px-3 py-4 text-center dark:border-white/10 dark:bg-black/20"
          >
            <p className="text-[13px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {it.label}
            </p>
            <p className="mt-1.5 text-accent-600 dark:text-accent-400">
              <span className="text-[34px] font-black leading-none tabular-nums">{it.value}</span>
              {it.unit ? (
                <span className="ml-1.5 text-[16px] font-bold text-slate-500 dark:text-slate-400">
                  {it.unit}
                </span>
              ) : null}
            </p>
            {it.sub ? (
              <p className="mt-1 text-[14px] text-slate-500 dark:text-slate-400">{it.sub}</p>
            ) : null}
          </div>
        ))}
      </div>
    </DCard>
  );
}

/* Biểu đồ đường: chạm / rê vào một điểm để xem chi tiết (giống ảnh mẫu) */
export function LineCard({ id, icon, title, badge, data, labelEvery = 1, tipLabel = "", unit = "" }) {
  const [sel, setSel] = useState(null);
  const W = 340;
  const H = 200;
  const L = 28;
  const R = 16;
  const T = 14;
  const B = 28;
  const live = data.filter((p) => !p.future);
  const peak = Math.max(0, ...live.map((p) => p.n));
  const top = Math.max(2, Math.ceil(peak / 2) * 2);
  const x = (i) => L + (W - L - R) * (data.length > 1 ? i / (data.length - 1) : 0.5);
  const y = (v) => T + (H - T - B) * (1 - v / top);
  const bw = (W - L - R) / Math.max(1, data.length - 1);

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

  const cur = sel != null && data[sel] && !data[sel].future ? data[sel] : null;
  const tipLeft = cur ? Math.min(82, Math.max(18, (x(sel) / W) * 100)) : 0;
  const tipTop = cur ? (y(cur.n) / H) * 100 : 0;

  return (
    <DCard className="cv p-4">
      <Head icon={icon} title={title} badge={badge} />
      <div className="relative mt-3" onMouseLeave={() => setSel(null)}>
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="w-full touch-manipulation text-accent-500 dark:text-accent-400"
        >
          <defs>
            <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="currentColor" stopOpacity="0.32" />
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
                x={L - 7}
                y={y(v) + 4}
                fontSize="11"
                textAnchor="end"
                className="fill-slate-500 dark:fill-slate-400"
              >
                {v}
              </text>
            </g>
          ))}
          {area && <path d={area} fill={`url(#${id})`} />}
          {line && (
            <path d={line} fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
          )}
          {pts.map(([px, py], i) => (
            <circle
              key={i}
              cx={px}
              cy={py}
              r={i === sel ? 6 : i === pts.length - 1 ? 4.6 : 3.6}
              fill={i === sel ? "#ffffff" : "currentColor"}
              stroke={i === sel ? "currentColor" : undefined}
              strokeWidth={i === sel ? 2.6 : 1.6}
              className={i === sel ? "" : "stroke-white dark:stroke-[#0d1117]"}
            />
          ))}
          {data.map((p, i) =>
            i % labelEvery === 0 ? (
              <text
                key={i}
                x={x(i)}
                y={H - 7}
                fontSize="11"
                textAnchor="middle"
                className="fill-slate-500 dark:fill-slate-400"
              >
                {p.d}
              </text>
            ) : null
          )}
          {live.map((p, i) => (
            <rect
              key={`hit${i}`}
              x={x(i) - bw / 2}
              y={T}
              width={bw}
              height={H - T - B}
              fill="transparent"
              onPointerDown={() => setSel(i)}
              onMouseEnter={() => setSel(i)}
            />
          ))}
        </svg>

        {cur && (
          <div
            className="pointer-events-none absolute z-10 whitespace-nowrap rounded-xl border border-slate-200 bg-[#ffffff] px-3 py-2 text-slate-900 shadow-lg dark:border-white/15 dark:bg-[#12161d] dark:text-white"
            style={{
              left: `${tipLeft}%`,
              top: `${tipTop}%`,
              transform: "translate(-50%, calc(-100% - 12px))",
            }}
          >
            <p className="text-[13px] font-extrabold">{cur.d}</p>
            <p className="text-[13px] font-semibold text-accent-600 dark:text-accent-400">
              {tipLabel ? `${tipLabel}: ` : ""}
              {cur.n} {unit}
            </p>
          </div>
        )}
      </div>
    </DCard>
  );
}

const MEDAL = [
  "bg-gradient-to-br from-amber-400 to-orange-500 text-white",
  "bg-gradient-to-br from-slate-300 to-slate-400 text-slate-900",
  "bg-gradient-to-br from-orange-600 to-amber-700 text-white",
  "bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300",
  "bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300",
];

export function TopCard({ icon: Icon, title, items, unit, emptyText, onMore, moreLabel }) {
  const max = Math.max(1, ...items.map((i) => i.n));
  return (
    <DCard className="cv p-4">
      <div className="flex items-center gap-2.5">
        <Icon size={22} className="shrink-0 text-accent-600 dark:text-accent-400" />
        <h3 className="min-w-0 flex-1 truncate text-[18px] font-extrabold">{title}</h3>
        {onMore && (
          <button
            type="button"
            onClick={onMore}
            className="flex shrink-0 items-center gap-0.5 text-[14px] font-bold text-accent-600 dark:text-accent-400"
          >
            {moreLabel}
            <ChevronRight size={16} />
          </button>
        )}
      </div>
      <div className="mt-3 space-y-2.5">
        {items.length === 0 && (
          <p className="py-4 text-center text-[14px] text-slate-500 dark:text-slate-400">
            {emptyText}
          </p>
        )}
        {items.map((it, i) => (
          <div
            key={it.name}
            className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-3 dark:border-white/10 dark:bg-black/20"
          >
            <span
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[15px] font-black ${MEDAL[i] || MEDAL[4]}`}
            >
              {i + 1}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[16px] font-bold">{it.name}</p>
              <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
                <div
                  className="h-full rounded-full bg-accent-500 dark:bg-accent-400"
                  style={{ width: `${Math.max(4, Math.round((it.n / max) * 100))}%` }}
                />
              </div>
            </div>
            <div className="shrink-0 text-right">
              <p className="flex items-center justify-end gap-1 text-[16px] font-extrabold text-accent-600 dark:text-accent-400">
                <Flame size={14} />
                {Number(it.n).toLocaleString("vi-VN")}
              </p>
              <p className="text-[12px] text-slate-500 dark:text-slate-400">{unit}</p>
            </div>
          </div>
        ))}
      </div>
    </DCard>
  );
}
