// src/components/LeaderboardCard.jsx — mục "Vinh danh tuần này" (trang chủ)
// - Giao diện đồng bộ với trang Bảng xếp hạng: khung bo tròn, thẻ top nền đen có ảnh bìa, số liệu vàng.
// - Chỉ vinh danh TUẦN NÀY (Top 2 theo Coin), lấy từ RPC get_leaderboard_v2 giống trang Bảng xếp hạng.
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Crown, ChevronRight } from "lucide-react";
import { supabase } from "../lib/supabaseClient.js";
import { useI18n } from "../i18n/index.js";
import useSession from "../hooks/useSession.js";
import VerifiedBadge from "./VerifiedBadge.jsx";
import { LbAvatar } from "../pages/Leaderboard.jsx";

const formatCoins = (n) => Number(n || 0).toLocaleString("vi-VN");
const nameOf = (u) => u?.display_name || u?.username || "Người dùng";

const T = {
  vi: { title: "Vinh danh tuần này", all: "Xem bảng xếp hạng", xu: "Coin", earned: "Kiếm được" },
  en: { title: "This week's top players", all: "See leaderboard", xu: "Coin", earned: "Earned" },
};

// Cùng bảng màu với thẻ top trên trang Bảng xếp hạng
const PODIUM = {
  1: { border: "border-amber-400", badge: "from-amber-300 to-orange-500", ring: "ring-amber-300" },
  2: { border: "border-slate-400/80", badge: "from-slate-200 to-slate-400", ring: "ring-slate-300" },
};

function HonorCard({ user, rank, x, onOpen }) {
  const [coverOk, setCoverOk] = useState(true);
  if (!user) return null;
  const s = PODIUM[rank];
  const name = nameOf(user);
  const showCover = Boolean(user.cover_url) && coverOk;

  return (
    <div className={`min-w-0 overflow-hidden rounded-xl border ${s.border} bg-black`}>
      <div
        className={`relative h-[84px] ${
          showCover ? "bg-black" : "bg-gradient-to-br from-accent-600/50 via-zinc-900 to-black"
        }`}
      >
        {showCover && (
          <img
            src={user.cover_url}
            alt=""
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setCoverOk(false)}
            className="h-full w-full object-cover"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-black/10 via-transparent to-black" />

        <div className="absolute inset-x-0 top-6 flex justify-center">
          <button
            onClick={() => onOpen(user)}
            aria-label={name}
            className="relative block transition active:scale-95"
          >
            {rank === 1 && (
              <Crown
                size={24}
                className="absolute -top-6 left-1/2 -translate-x-1/2 fill-amber-400 text-amber-500 drop-shadow"
              />
            )}
            <LbAvatar
              src={user.avatar_url}
              name={name}
              size="h-[48px] w-[48px]"
              text="text-lg"
              ring={`ring-2 ${s.ring}`}
              userId={user.id}
              frameW={3}
            />
            <span
              className={`absolute -bottom-2 left-1/2 flex h-[18px] min-w-[24px] -translate-x-1/2 items-center justify-center rounded-full bg-gradient-to-b px-1.5 text-[10.5px] font-black text-slate-900 shadow ring-2 ring-black ${s.badge}`}
            >
              #{rank}
            </span>
          </button>
        </div>
      </div>

      <button
        onClick={() => onOpen(user)}
        className="mx-2 mb-2 mt-1 block w-[calc(100%-1rem)] rounded-lg border border-white/10 bg-zinc-950 px-2 py-1.5 text-center transition active:scale-[0.99]"
      >
        <span className="flex items-center justify-center gap-1.5 text-[14px] font-extrabold text-white">
          <span className="truncate">{name}</span>
          {user.is_verified === true && <VerifiedBadge size={13} />}
        </span>
        <span className="block text-[16px] font-black leading-tight text-yellow-300">
          {formatCoins(user.value)} {x.xu}
        </span>
        <span className="block text-[10.5px] font-semibold uppercase tracking-wider text-slate-400">
          {x.earned}
        </span>
      </button>
    </div>
  );
}

export default function LeaderboardCard() {
  const navigate = useNavigate();
  const { lang } = useI18n();
  const { session } = useSession();
  const myId = session?.user?.id;
  const x = T[lang] || T.vi;
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    const load = async () => {
      setLoading(true);
      try {
        const { data, error } = await supabase.rpc("get_leaderboard_v2", {
          p_mode: "coins",
          p_period: "week",
          p_limit: 2,
        });
        if (error) throw error;
        if (alive) setUsers(data?.items || []);
      } catch (err) {
        console.error("Load leaderboard error:", err);
        if (alive) setUsers([]);
      } finally {
        if (alive) setLoading(false);
      }
    };
    load();
    return () => {
      alive = false;
    };
  }, []);

  const openUser = (u) => {
    if (!u?.id) return;
    if (u.id === myId) navigate("/profile", { state: { screen: "profile" } });
    else navigate(`/u/${u.id}`);
  };

  if (loading) {
    return (
      <div className="h-52 animate-pulse rounded-[28px] border border-slate-200 bg-white dark:border-white/10 dark:bg-[#0d1117]/95" />
    );
  }

  if (users.length === 0) return null;

  return (
    <section className="rounded-[28px] border border-slate-200 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-[#0d1117]/95 dark:shadow-none">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-[18px] font-extrabold leading-tight text-slate-900 dark:text-white">{x.title}</h2>
        <button
          onClick={() => navigate("/leaderboard")}
          className="flex shrink-0 items-center gap-0.5 text-[13px] font-bold text-amber-600 dark:text-yellow-300"
        >
          {x.all} <ChevronRight size={14} />
        </button>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2.5">
        <HonorCard user={users[0]} rank={1} x={x} onOpen={openUser} />
        <HonorCard user={users[1]} rank={2} x={x} onOpen={openUser} />
      </div>
    </section>
  );
}
