import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Loader2, Trophy } from "lucide-react";
import { supabase } from "../../lib/supabaseClient.js";

const FONT_CSS =
  "@import url('https://fonts.googleapis.com/css2?family=Barlow+Condensed:ital,wght@0,600;0,700;1,700&family=Inter:wght@400;500;600;700&display=swap');";

const COND = "font-['Barlow_Condensed',Impact,sans-serif]";
const LIME = "#d1fe17";

// Màu nền + màu số hạng cho top 3 (giống thẻ cuộc thi: nền tối, ánh sáng loang)
const TIERS = {
  1: {
    art: "radial-gradient(ellipse at 50% 42%, #4a3a1e 0%, #14100a 45%, #000 78%)",
    num: "from-[#fff3c4] to-[#b8862b]",
  },
  2: {
    art: "radial-gradient(ellipse at 50% 42%, #3a3a3e 0%, #101012 45%, #000 78%)",
    num: "from-white to-[#8d8d92]",
  },
  3: {
    art: "radial-gradient(ellipse at 50% 42%, #4a2c18 0%, #140c07 45%, #000 78%)",
    num: "from-[#ffd9b3] to-[#a0602a]",
  },
};

const pts = (n) => Number(n || 0).toLocaleString("vi-VN");

function Laurel({ flip }) {
  return (
    <svg
      viewBox="0 0 20 28"
      width="20"
      height="28"
      fill="none"
      stroke="#9c9ca2"
      strokeWidth="1.6"
      strokeLinecap="round"
      style={flip ? { transform: "scaleX(-1)" } : undefined}
    >
      <path d="M12 26C5 22 3 14 6 3M7 20c-3 0-4-2-4-4 2 0 4 1 4 4zM5 13c-3-1-3-4-2-5 3 0 3 3 2 5zM8 7c-2-1-2-3-1-5 3 1 3 3 1 5z" />
    </svg>
  );
}

function Pill({ children, lime }) {
  return (
    <span
      className={`flex items-center gap-1.5 rounded-full border px-3.5 py-[7px] text-[13px] font-medium backdrop-blur ${
        lime
          ? "border-[#6f8a0a] bg-[#506400]/35 text-[#d1fe17]"
          : "border-[#2a2a2e] bg-black/45 text-white"
      }`}
    >
      {children}
    </span>
  );
}

function TopCard({ it }) {
  const t = TIERS[it.rank] || TIERS[3];
  return (
    <article
      className={`relative flex aspect-[9/15.2] w-[86%] max-w-[360px] shrink-0 snap-center flex-col items-center justify-end overflow-hidden rounded-[26px] border pb-[22px] shadow-[inset_0_0_40px_rgba(255,255,255,0.03)] ${
        it.is_me ? "border-[#3f4a06]" : "border-[#1d1d22]"
      }`}
      style={{ background: t.art }}
    >
      <div className="absolute inset-x-0 top-3.5 z-10 flex justify-center gap-1.5">
        {it.rank === 1 ? (
          <Pill lime>
            <i className="h-1.5 w-1.5 rounded-full bg-[#d1fe17]" />
            Hạng 1
          </Pill>
        ) : (
          <Pill>
            <Trophy size={13} className="text-slate-300" />
            Hạng {it.rank}
          </Pill>
        )}
        {it.is_me && <Pill lime>Bạn</Pill>}
      </div>

      <div className={`absolute inset-x-0 top-[44%] -translate-y-1/2 text-center ${COND}`}>
        <span
          className={`inline-block bg-gradient-to-b bg-clip-text pr-3 text-[150px] font-bold italic uppercase leading-[0.85] text-transparent ${t.num}`}
        >
          #{it.rank}
        </span>
      </div>

      <div className="relative z-10 flex items-center gap-2 text-[25px] font-semibold text-[#e9e9ec]">
        <Laurel />
        <span>
          {pts(it.points)} <span className="text-base font-medium text-[#b9b9bf]">điểm</span>
        </span>
        <Laurel flip />
      </div>
      <p className="relative z-10 mt-2 max-w-[80%] truncate text-[15px] font-semibold text-[#f1f1f3]">
        {it.name}
      </p>
      <p className="relative z-10 mt-1 text-xs text-[#8a8a8f]">{it.approved} video được duyệt</p>
    </article>
  );
}

function RankTile({ rank, me }) {
  return (
    <div
      className={`flex aspect-[3/2] w-[44%] shrink-0 items-center justify-center rounded-[14px] border ${
        me ? "border-[#6f8a0a]" : "border-[#2a2a2e]"
      }`}
      style={{
        background: me
          ? "radial-gradient(ellipse at 50% 40%, #3a4a06, #0a0d00 80%)"
          : "radial-gradient(ellipse at 50% 40%, #26262b, #070709 80%)",
      }}
    >
      <span
        className={`bg-gradient-to-b bg-clip-text text-5xl font-bold italic leading-none text-transparent ${COND} ${
          me ? "from-[#f1ffb0] to-[#d1fe17]" : "from-white to-[#8c8c92]"
        }`}
      >
        #{rank}
      </span>
    </div>
  );
}

export default function CreatorRanking() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);

  useEffect(() => {
    supabase
      .rpc("get_creator_leaderboard")
      .then(({ data: d }) => setData(d?.ok ? d : { items: [], me: null }));
  }, []);

  if (!data) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 size={24} className="animate-spin" style={{ color: LIME }} />
      </div>
    );
  }

  const top = data.items.slice(0, 3);
  const rest = data.items.slice(3);

  return (
    <div className="font-['Inter','Be_Vietnam_Pro',sans-serif] text-white">
      <style>{FONT_CSS}</style>

      {top.length > 0 ? (
        <section className="-mx-4 flex snap-x snap-mandatory gap-3.5 overflow-x-auto px-4 pb-2 pt-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {top.map((it) => (
            <TopCard key={it.rank} it={it} />
          ))}
        </section>
      ) : (
        <div className="py-16 text-center">
          <Trophy size={28} className="mx-auto text-slate-600" />
          <p className="mt-2 text-sm text-[#8a8a8f]">Chưa có ai trên bảng xếp hạng tháng này.</p>
        </div>
      )}

      <h2
        className={`bg-gradient-to-b from-white to-[#8c8c92] bg-clip-text pt-9 text-[21px] font-bold uppercase tracking-[0.06em] text-transparent ${COND}`}
      >
        Bảng xếp hạng
      </h2>
      <p className="mb-5 mt-1 text-sm text-[#8a8a8f]">Xếp theo số video được duyệt trong tháng.</p>

      {/* Hạng của bạn — giống dòng "Join challenge" */}
      <div className="border-y border-[#2c2c2f] py-3">
        <div className="flex items-center gap-[18px]">
          <RankTile rank={data.me ? data.me.rank : "–"} me />
          <div className="min-w-0 flex-1">
            <h3 className="text-[19px] font-semibold leading-tight text-white">
              {data.me ? "Hạng của bạn" : "Bạn chưa có hạng"}
            </h3>
            <p className="mt-1.5 text-sm text-[#8a8a8f]">
              {data.me
                ? `${data.me.approved} video · ${pts(data.me.points)} điểm`
                : "Chưa có video được duyệt tháng này"}
            </p>
          </div>
        </div>
        <div className="mt-3 flex justify-center">
          <button
            onClick={() => navigate("/creator/videos")}
            className="rounded-xl bg-[#d1fe17] px-6 py-3 text-[15px] font-semibold text-[#111] active:opacity-80"
          >
            {data.me ? "Xem video của tôi" : "Gửi video ngay"}
          </button>
        </div>
      </div>

      {rest.map((it) => (
        <div
          key={it.rank}
          className="flex items-center gap-[18px] border-b border-[#1c1c1e] py-3"
        >
          <RankTile rank={it.rank} me={it.is_me} />
          <div className="min-w-0 flex-1">
            <h3
              className={`truncate text-[19px] font-semibold leading-tight ${
                it.is_me ? "text-white" : "text-[#dcdce0]"
              }`}
            >
              {it.name}
              {it.is_me && <span className="ml-1.5 text-xs text-[#d1fe17]">(bạn)</span>}
            </h3>
            <p className="mt-1.5 text-sm text-[#8a8a8f]">
              {it.approved} video · {pts(it.points)} điểm
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}
