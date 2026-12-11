import React, { useEffect, useState } from "react";
import { supabase } from "../../lib/supabaseClient.js";
import { useI18n } from "../../i18n/index.js";

// Dải chữ chạy "vừa nạp" từ phải sang trái.
// Chỉ dùng transform (GPU) để không gây giật khi cuộn; nhớ dữ liệu 60 giây.
const CSS = `
@keyframes store-marquee{from{transform:translate3d(0,0,0)}to{transform:translate3d(-50%,0,0)}}
.store-marquee-track{animation:store-marquee var(--dur,40s) linear infinite;will-change:transform}
@media (prefers-reduced-motion:reduce){.store-marquee-track{animation:none}}
`;

let cache = null;
let cacheAt = 0;

function ago(iso, en) {
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  const m = Math.floor(s / 60);
  const h = Math.floor(m / 60);
  const d = Math.floor(h / 24);
  if (s < 60) return en ? "just now" : "vừa xong";
  if (m < 60) return en ? `${m} min ago` : `${m} phút trước`;
  if (h < 24) return en ? `${h} h ago` : `${h} giờ trước`;
  return en ? `${d} d ago` : `${d} ngày trước`;
}

function MiniAvatar({ src, name }) {
  const [bad, setBad] = useState(false);
  const initial =
    (name || "?").replace(/\*/g, "").charAt(0).toUpperCase() || "?";
  if (src && !bad) {
    return (
      <img
        src={src}
        alt=""
        loading="lazy"
        decoding="async"
        onError={() => setBad(true)}
        className="h-5 w-5 shrink-0 rounded-full object-cover"
      />
    );
  }
  return (
    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-slate-100 text-[10px] font-extrabold text-slate-500">
      {initial}
    </span>
  );
}

function Item({ r, en }) {
  const what = [r.detail, r.label].filter(Boolean).join(" · ");
  return (
    <span className="flex shrink-0 items-center gap-1.5 whitespace-nowrap text-[12px] text-slate-500">
      <MiniAvatar src={r.avatar} name={r.name} />
      <b className="font-bold text-slate-900">{r.name}</b>
      <span>{en ? "just topped up" : "vừa nạp"}</span>
      <b className="font-bold text-emerald-600">{what}</b>
      <span className="text-slate-400">· {ago(r.paid_at, en)}</span>
    </span>
  );
}

export default function RecentTopups() {
  const { lang } = useI18n();
  const en = lang === "en";
  const [rows, setRows] = useState(cache || []);

  useEffect(() => {
    if (cache && Date.now() - cacheAt < 60 * 1000) return undefined;
    let alive = true;
    (async () => {
      try {
        const { data, error } = await supabase.rpc("get_payment_proof", {
          p_kind: "all",
          p_limit: 20,
          p_offset: 0,
        });
        if (error || !data?.rows) return;
        // "Vừa nạp" = nạp game / Game Pass, không tính đổi thẻ cào
        const list = data.rows.filter((r) => r.kind !== "card").slice(0, 10);
        cache = list;
        cacheAt = Date.now();
        if (alive) setRows(list);
      } catch {
        // lỗi mạng: ẩn dải chữ chạy
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  if (rows.length === 0) return null;

  // Nhân đôi danh sách để chạy vòng lặp liền mạch (dịch -50%)
  const loop = [...rows, ...rows];
  const dur = Math.max(24, rows.length * 7);

  return (
    <div className="flex items-center overflow-hidden rounded-full border border-slate-200">
      <style>{CSS}</style>
      <span className="z-10 flex shrink-0 items-center gap-1.5 bg-white py-2 pl-3 pr-2.5 text-[11px] font-extrabold uppercase tracking-wide text-slate-900">
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
        {en ? "Just now" : "Vừa nạp"}
      </span>
      <div className="min-w-0 flex-1 overflow-hidden">
        <div
          className="store-marquee-track flex w-max items-center gap-8 pr-8"
          style={{ "--dur": `${dur}s` }}
        >
          {loop.map((r, i) => (
            <Item key={`${r.code}-${i}`} r={r} en={en} />
          ))}
        </div>
      </div>
    </div>
  );
}
