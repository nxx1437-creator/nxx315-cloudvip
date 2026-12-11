import React, { useEffect, useState } from "react";
import { supabase } from "../../lib/supabaseClient.js";
import { useI18n } from "../../i18n/index.js";

// Dải chữ chạy "vừa nạp" từ phải sang trái.
// Chỉ dùng transform (GPU) nên không giật khi cuộn.
// Không tắt theo "giảm chuyển động" của máy nữa: nhiều máy Android bật chế độ
// tiết kiệm pin / tắt hiệu ứng làm chữ đứng im.
const CSS = `
@keyframes nx-ticker{from{transform:translate3d(0,0,0)}to{transform:translate3d(-50%,0,0)}}
.nx-ticker{animation:nx-ticker var(--dur,40s) linear infinite;will-change:transform}
.nx-ticker-wrap:hover .nx-ticker{animation-play-state:paused}
`;

const TZ = "Asia/Ho_Chi_Minh";
const dayKey = (d) =>
  new Date(d).toLocaleDateString("en-CA", { timeZone: TZ });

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
        className="h-4 w-4 shrink-0 rounded-full object-cover"
      />
    );
  }
  return (
    <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-slate-200 text-[9px] font-bold text-slate-600">
      {initial}
    </span>
  );
}

function Item({ r, en }) {
  const what = [r.detail, r.label].filter(Boolean).join(" · ");
  return (
    <span className="flex shrink-0 items-center gap-1.5 whitespace-nowrap text-[12px] text-slate-500">
      <MiniAvatar src={r.avatar} name={r.name} />
      <span className="font-semibold text-slate-800">{r.name}</span>
      <span>{en ? "topped up" : "vừa nạp"}</span>
      <span className="font-semibold text-slate-800">{what}</span>
      <span className="text-slate-400">· {ago(r.paid_at, en)}</span>
    </span>
  );
}

// Dùng trong trang của từng game. `filter(row)` chọn những đơn thuộc game đó.
// Chỉ hiện đơn thanh toán TRONG HÔM NAY (giờ Việt Nam); không có đơn nào thì ẩn hẳn dải.
export default function RecentTopups({ filter }) {
  const { lang } = useI18n();
  const en = lang === "en";
  const [all, setAll] = useState(cache || []);

  useEffect(() => {
    if (cache && Date.now() - cacheAt < 60 * 1000) return undefined;
    let alive = true;
    (async () => {
      try {
        const { data, error } = await supabase.rpc("get_payment_proof", {
          p_kind: "all",
          p_limit: 40,
          p_offset: 0,
        });
        if (error || !data?.rows) return;
        // "Vừa nạp" = nạp game / Game Pass, không tính đổi thẻ cào
        const list = data.rows.filter((r) => r.kind !== "card");
        cache = list;
        cacheAt = Date.now();
        if (alive) setAll(list);
      } catch {
        // lỗi mạng: ẩn dải chữ chạy
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  const today = dayKey(Date.now());
  const rows = all
    .filter((r) => r.paid_at && dayKey(r.paid_at) === today)
    .filter((r) => (filter ? filter(r) : true))
    .slice(0, 10);
  if (rows.length === 0) return null;

  // Lặp danh sách cho đủ dài rồi nhân đôi để chạy vòng liền mạch (dịch -50%)
  const base = [];
  while (base.length < 8) base.push(...rows);
  const loop = [...base, ...base];
  const dur = Math.max(30, base.length * 5);

  return (
    <div className="nx-ticker-wrap mt-4 flex items-center overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
      <style>{CSS}</style>
      <span className="z-10 flex shrink-0 items-center gap-1.5 border-r border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[12px] font-semibold text-emerald-700">
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
        {en ? "Live" : "Vừa nạp"}
      </span>
      <div className="min-w-0 flex-1 overflow-hidden">
        <div
          className="nx-ticker flex w-max items-center gap-6 pl-3 pr-6"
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
