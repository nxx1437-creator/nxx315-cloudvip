import React, { useState, useEffect, useRef, useMemo } from "react";
import {
  Coins, TrendingUp, ArrowUpRight, CheckSquare, Sparkles, Gift,
  ArrowLeftRight, CheckCircle2, AlertTriangle, Ticket, ChevronRight,
  CalendarCheck, Users, Trophy,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import useSession from "../hooks/useSession.js";
import useProfile from "../hooks/useProfile.js";
import { supabase } from "../lib/supabaseClient.js";
import BottomNav from "../components/BottomNav.jsx";
import TopHeader from "../components/TopHeader.jsx";
import GiftCodeSheet from "../components/GiftCodeSheet.jsx";

const formatCoins = (v) => Number(v || 0).toLocaleString("vi-VN");
const formatVND = (v) => Number(v || 0).toLocaleString("vi-VN") + "đ";
const dayKey = (d) => new Date(d).toLocaleDateString("en-CA", { timeZone: "Asia/Ho_Chi_Minh" });

// Cộng/trừ ngày trên chuỗi YYYY-MM-DD (không phụ thuộc múi giờ)
const shiftKey = (key, deltaDays) => {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d) + deltaDays * 86400000).toISOString().slice(0, 10);
};
const labelOf = (key) => {
  const [, m, d] = key.split("-");
  return `${d}/${m}`;
};

// Bảng màu phẳng kiểu GitHub
const PX = {
  blue: "#1A6FE8",
  green: "#16C04A",
  dgreen: "#0E7A2F",
  btn: "#1F883D",
  sky: "#7CCBFF",
  purple: "#C79BFF",
  pink: "#FF84CF",
  orange: "#E8820C",
  gray: "#E5E9EC",
};
const LINE_COLORS = [PX.blue, PX.green, PX.sky, PX.purple, PX.pink, PX.dgreen];
const LEVEL_COLORS = [PX.gray, PX.sky, PX.green, PX.dgreen, PX.purple];

const GRID_BG = {
  backgroundImage:
    "linear-gradient(#EDF0EE 1px, transparent 1px), linear-gradient(90deg, #EDF0EE 1px, transparent 1px)",
  backgroundSize: "16px 16px",
};

// Linh vật: upload file mascot.png vào bucket game_logos (Supabase Storage)
const MASCOT_URL = supabase.storage.from("game_logos").getPublicUrl("mascot.png").data.publicUrl;

function Mascot({ className = "", style }) {
  const [ok, setOk] = useState(true);
  if (!ok) return null;
  return (
    <img
      src={MASCOT_URL}
      alt=""
      draggable={false}
      onError={() => setOk(false)}
      className={className}
      style={style}
    />
  );
}

function Px({ color, size = 12, style, delay = 0 }) {
  return (
    <span
      className="wallet-blink absolute block"
      style={{ width: size, height: size, background: color, animationDelay: `${delay}s`, ...style }}
    />
  );
}

// Đường kẻ nhiều màu + linh vật ló đầu lên trên (kiểu GitHub)
function PixelLine({ peek = true }) {
  return (
    <div className="relative mt-5">
      {peek && (
        <div className="pointer-events-none absolute bottom-[6px] left-1/2 h-[84px] w-[230px] -translate-x-1/2">
          <Px color={PX.purple} style={{ left: 22, top: 10 }} />
          <Px color={PX.orange} style={{ left: 36, top: 24 }} delay={0.3} />
          <Px color={PX.dgreen} style={{ left: 22, top: 38 }} delay={0.6} />
          <Px color={PX.purple} style={{ right: 38, top: 24 }} delay={0.2} />
          <Px color={PX.pink} style={{ right: 22, top: 6 }} delay={0.5} />
          <Px color={PX.blue} style={{ right: 24, top: 40 }} delay={0.8} />
          <div className="wallet-peek absolute bottom-0 left-1/2 h-[60px] w-[86px] -translate-x-1/2 overflow-hidden">
            <Mascot className="absolute left-0 top-0 w-[86px] max-w-none" />
          </div>
        </div>
      )}
      <div className="flex h-[6px] overflow-hidden rounded-b-2xl">
        {LINE_COLORS.map((c, i) => (
          <span key={i} className="flex-1" style={{ background: c }} />
        ))}
      </div>
    </div>
  );
}

function CoinGauge({ pct, coinText, level }) {
  const R = 100;
  const C = 2 * Math.PI * R;
  const ARC = C * 0.75;
  const [p, setP] = useState(0);
  useEffect(() => {
    const t = setTimeout(() => setP(pct), 120);
    return () => clearTimeout(t);
  }, [pct]);

  const len = coinText.length;
  const fontSize = len <= 5 ? 46 : len <= 7 ? 36 : 28;

  return (
    <div className="relative mx-auto h-[250px] w-[250px]">
      <svg viewBox="0 0 260 260" className="h-full w-full">
        <circle cx="130" cy="130" r="88" fill="#fff" />
        <g transform="rotate(135 130 130)">
          <circle
            cx="130" cy="130" r={R} fill="none"
            stroke={PX.gray} strokeWidth="16" strokeLinecap="butt"
            strokeDasharray={`${ARC} ${C}`}
          />
          {p > 0 && (
            <circle
              cx="130" cy="130" r={R} fill="none"
              stroke={PX.blue} strokeWidth="16" strokeLinecap="butt"
              strokeDasharray={`${Math.max((ARC * p) / 100, 0.01)} ${C}`}
              style={{ transition: "stroke-dasharray 1s ease-out" }}
            />
          )}
        </g>
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center pb-3">
        <Coins size={22} style={{ color: PX.orange }} />
        <span
          className="mt-1 font-extrabold leading-none tracking-tight text-[#1F2328]"
          style={{ fontSize }}
        >
          {coinText}
        </span>
        <span className="mt-1.5 text-xs font-semibold text-[#57606A]">Coin khả dụng</span>
        {level != null && (
          <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-[#DDF4FF] px-3 py-0.5 text-xs font-bold text-[#0969DA]">
            <Sparkles size={12} /> Cấp {level}
          </span>
        )}
      </div>
    </div>
  );
}

// Thanh tiến độ dạng ô vuông
function BlockBar({ pct }) {
  const total = 20;
  const filled = pct > 0 ? Math.max(1, Math.round((pct / 100) * total)) : 0;
  return (
    <div className="flex gap-[3px]">
      {Array.from({ length: total }).map((_, i) => (
        <span
          key={i}
          className="h-4 flex-1 rounded-[3px]"
          style={{
            background: i < filled ? (i % 5 === 4 ? PX.green : PX.dgreen) : PX.gray,
            transition: "background 0.4s",
          }}
        />
      ))}
    </div>
  );
}

function ActivityStrip({ days, endsToday, endLabel, hasActivity }) {
  const lastIdx = days.length - 1;
  return (
    <div className="overflow-hidden rounded-2xl border border-[#D0D7DE] bg-white">
      <div className="flex h-[6px]">
        {LINE_COLORS.map((c, i) => (
          <span key={i} className="flex-1" style={{ background: c }} />
        ))}
      </div>
      <div className="p-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-[#1F2328]">Hành trình 14 ngày</h2>
            <p className="mt-0.5 text-xs text-[#57606A]">
              {hasActivity && !endsToday
                ? `14 ngày tính đến lần nhận coin gần nhất (${endLabel})`
                : "Mỗi cột là một ngày bạn nhận coin"}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1 pt-0.5 text-[10px] text-[#57606A]">
            Ít
            {LEVEL_COLORS.map((c) => (
              <span key={c} className="h-2.5 w-2.5 rounded-[2px]" style={{ background: c }} />
            ))}
            Nhiều
          </div>
        </div>

        <div
          className="relative mt-3 flex items-end border-b border-[#D0D7DE] pt-[66px]"
          style={GRID_BG}
        >
          {days.map((d, i) => {
            const squares = d.level + 1;
            return (
              <div key={d.key} className="relative flex flex-1 flex-col-reverse">
                {Array.from({ length: squares }).map((_, s) => {
                  const isTop = s === squares - 1;
                  return (
                    <span
                      key={s}
                      className="block aspect-square w-full"
                      style={{
                        background: isTop ? LEVEL_COLORS[d.level] : PX.gray,
                        boxShadow: "inset 0 0 0 1px #fff",
                      }}
                    />
                  );
                })}
                {i === lastIdx && (
                  <Mascot className="wallet-hop pointer-events-none absolute bottom-full right-[-4px] w-[50px] max-w-none object-contain" />
                )}
              </div>
            );
          })}
        </div>
        <div className="mt-1.5 flex justify-between text-[10px] text-[#57606A]">
          <span>{days[0]?.label}</span>
          <span>{endsToday ? "Hôm nay" : endLabel}</span>
        </div>
        {!hasActivity && (
          <p className="mt-2 text-xs text-[#57606A]">
            Bạn chưa nhận coin nào. Làm nhiệm vụ để lấp đầy các cột nhé!
          </p>
        )}
      </div>
    </div>
  );
}

function Tile({ title, value, unit, chip, chipBg, chipText, onClick }) {
  return (
    <button
      onClick={onClick}
      className="rounded-xl border border-[#D0D7DE] bg-white p-3.5 text-left transition active:scale-[0.98]"
    >
      <div className="flex items-start justify-between gap-2">
        <span className="text-[13px] font-medium leading-tight text-[#57606A]">{title}</span>
        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-[#F6F8FA] text-[#57606A]">
          <ChevronRight size={13} />
        </span>
      </div>
      <p className="mt-2 whitespace-nowrap text-xl font-extrabold text-[#1F2328]">
        {value}
        {unit && <span className="ml-1 text-xs font-semibold text-[#57606A]">{unit}</span>}
      </p>
      <span
        className="mt-2 inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold"
        style={{ background: chipBg, color: chipText }}
      >
        {chip}
      </span>
    </button>
  );
}

function ActionRow({ icon: Icon, iconBg, iconColor, title, sub, pill, onClick }) {
  return (
    <button
      onClick={onClick}
      className="flex w-full items-center gap-3 rounded-xl border border-[#D0D7DE] bg-white p-3 text-left transition active:scale-[0.99]"
    >
      <span
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg"
        style={{ background: iconBg, color: iconColor }}
      >
        <Icon size={20} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-bold text-[#1F2328]">{title}</span>
        <span className="block text-xs leading-snug text-[#57606A]">{sub}</span>
      </span>
      <span
        className="shrink-0 rounded-lg px-3 py-1.5 text-xs font-bold text-white"
        style={{ background: PX.btn }}
      >
        {pill}
      </span>
    </button>
  );
}

function WalletSkeleton() {
  return (
    <>
      <div className="rounded-2xl border border-[#D0D7DE] bg-white p-6">
        <div className="mx-auto h-4 w-32 rounded skeleton-shimmer" />
        <div className="mx-auto mt-4 h-44 w-44 rounded-full skeleton-shimmer" />
        <div className="mx-auto mt-3 h-3 w-56 rounded skeleton-shimmer" />
        <div className="mt-5 flex gap-3">
          <div className="h-12 flex-1 rounded-xl skeleton-shimmer" />
          <div className="h-12 flex-1 rounded-xl skeleton-shimmer" />
        </div>
      </div>

      <div className="rounded-2xl border border-[#D0D7DE] bg-white p-4">
        <div className="mb-4 flex items-center justify-between">
          <div className="h-4 w-24 rounded skeleton-shimmer" />
          <div className="h-3 w-16 rounded skeleton-shimmer" />
        </div>
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex items-center justify-between border-b border-[#F3F4F6] pb-3 last:border-0 last:pb-0">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-full skeleton-shimmer" />
                <div>
                  <div className="h-3.5 w-32 rounded skeleton-shimmer" />
                  <div className="mt-1.5 h-2.5 w-24 rounded skeleton-shimmer" />
                </div>
              </div>
              <div className="h-4 w-16 rounded skeleton-shimmer" />
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

export default function Wallet() {
  const navigate = useNavigate();
  const { session } = useSession();
  const { profile } = useProfile();
  const [loading, setLoading] = useState(true);
  const [showSkeleton, setShowSkeleton] = useState(false);
  const [error, setError] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [refundTransactions, setRefundTransactions] = useState([]);
  const [showAll, setShowAll] = useState(false);
  const [showGift, setShowGift] = useState(false);
  const historyRef = useRef(null);

  useEffect(() => {
    if (!session?.user?.id) return;

    // Chỉ hiện skeleton sau 300ms — mạng nhanh không thấy
    const skeletonTimer = setTimeout(() => {
      setShowSkeleton(true);
    }, 300);

    const fetchTransactions = async () => {
      try {
        const userId = session.user.id;

        const [tasksRes, milestonesRes, ordersRes, gamesRes, historyRes, refundRes, giftRes] = await Promise.all([
          supabase
            .from("task_completions")
            .select("id, completed_at, coins_earned")
            .eq("user_id", userId)
            .order("completed_at", { ascending: false })
            .limit(30),
          supabase
            .from("milestone_claims")
            .select("id, milestone, reward, claimed_at")
            .eq("user_id", userId)
            .order("claimed_at", { ascending: false })
            .limit(30),
          supabase
            .from("redemption_orders")
            .select("id, package_name, coins_charged, created_at")
            .eq("user_id", userId)
            .order("created_at", { ascending: false })
            .limit(30),
          supabase
            .from("game_plays")
            .select("id, game_type, reward, played_at")
            .eq("user_id", userId)
            .order("played_at", { ascending: false })
            .limit(30),
          supabase
            .from("transaction_history")
            .select("*")
            .eq("user_id", userId)
            .in("type", ["convert_star_to_coin", "pay_refund"])
            .order("created_at", { ascending: false })
            .limit(30),
          supabase
            .from("affiliate_transactions")
            .select("id, product_name, amount, star_points_awarded, refund_paid, refund_paid_at, refund_paid_amount, refund_paid_method, note, status")
            .eq("user_id", userId)
            .eq("refund_paid", true)
            .order("refund_paid_at", { ascending: false })
            .limit(30),
          supabase
            .from("gift_code_redemptions")
            .select("id, coins, created_at")
            .eq("user_id", userId)
            .order("created_at", { ascending: false })
            .limit(30),
        ]);

        const queryErrors = [
          tasksRes.error,
          milestonesRes.error,
          ordersRes.error,
          gamesRes.error,
          historyRes.error,
          refundRes.error,
          giftRes.error,
        ].filter(Boolean);

        if (queryErrors.length > 0) {
          console.error("Query errors:", queryErrors);
          throw new Error("Không thể tải dữ liệu. Vui lòng kiểm tra kết nối mạng.");
        }

        // Các nguồn coin bổ sung: lỗi từng nguồn không làm hỏng cả trang
        const extra = await Promise.allSettled([
          supabase.from("taskvn_rewards").select("task_id, amount, created_at").eq("user_id", userId).order("created_at", { ascending: false }).limit(30),
          supabase.from("missionvn_rewards").select("txn_id, amount, created_at, offer").eq("user_id", userId).order("created_at", { ascending: false }).limit(30),
          supabase.from("coin_checkin_days").select("day, reward").eq("user_id", userId).order("day", { ascending: false }).limit(30),
          supabase.from("monthly_mission_claims").select("id, coins, created_at").eq("user_id", userId).order("created_at", { ascending: false }).limit(20),
          supabase.from("weekly_mission_claims").select("id, coins, created_at").eq("user_id", userId).order("created_at", { ascending: false }).limit(20),
          supabase.from("referral_commissions").select("id, commission, created_at").eq("referrer_id", userId).order("created_at", { ascending: false }).limit(30),
          supabase.from("first_task_bonus").select("coins, granted_at").eq("user_id", userId).limit(1),
        ]);
        const rowsOf = (i) => {
          const r = extra[i];
          return r.status === "fulfilled" && !r.value.error ? r.value.data || [] : [];
        };

        const taskTx = (tasksRes.data || []).map((t) => ({
          id: "task-" + t.id,
          type: "task",
          title: "Hoàn thành nhiệm vụ",
          amount: t.coins_earned || 0,
          date: t.completed_at,
          icon: CheckSquare,
          iconCls: "bg-[#DDF4FF] text-[#0969DA]",
        }));

        const milestoneTx = (milestonesRes.data || []).map((m) => ({
          id: "milestone-" + m.id,
          type: "milestone",
          title: `Thưởng mốc ${m.milestone} nhiệm vụ`,
          amount: m.reward,
          date: m.claimed_at,
          icon: Sparkles,
          iconCls: "bg-[#FFF8C5] text-[#9A6700]",
        }));

        const orderTx = (ordersRes.data || []).map((o) => ({
          id: "order-" + o.id,
          type: "spend",
          title: o.package_name || "Đổi phần thưởng",
          amount: -(o.coins_charged || 0),
          date: o.created_at,
          icon: Gift,
          iconCls: "bg-[#FFEBE9] text-[#CF222E]",
        }));

        const gameLabel = (t) => (t === "wheel" ? "Vòng quay may mắn" : t === "scratch" ? "Cào thẻ trúng thưởng" : "Xúc xắc may mắn");

        const gameTx = (gamesRes.data || []).map((g) => ({
          id: "game-" + g.id,
          type: "game",
          title: gameLabel(g.game_type),
          amount: g.reward || 0,
          date: g.played_at,
          icon: Gift,
          iconCls: "bg-[#DAFBE1] text-[#1A7F37]",
        }));

        const historyTx = (historyRes.data || []).map((h) => ({
          id: "history-" + h.id,
          type: h.type === "convert_star_to_coin" ? "convert_star" : "pay_refund",
          title: h.type === "convert_star_to_coin"
            ? `Đổi ${h.star_points_used || 0} sao → ${h.coins_received || 0} Xu`
            : `Trả nợ ${formatVND(h.amount)}`,
          amount: h.type === "convert_star_to_coin"
            ? (h.coins_received || 0)
            : -(h.coins_used || 0),
          date: h.created_at,
          icon: h.type === "convert_star_to_coin" ? ArrowLeftRight : CheckCircle2,
          iconCls: h.type === "convert_star_to_coin"
            ? "bg-[#DDF4FF] text-[#0969DA]"
            : "bg-[#DAFBE1] text-[#1A7F37]",
          isRefund: h.type === "pay_refund",
        }));

        const refundTx = (refundRes.data || []).map((r) => ({
          id: "refund-" + r.id,
          type: "refund",
          title: `Trả nợ đơn "${r.product_name || "Sản phẩm"}"`,
          amount: -(r.refund_paid_amount || r.star_points_awarded || 0),
          date: r.refund_paid_at,
          icon: CheckCircle2,
          iconCls: "bg-[#DAFBE1] text-[#1A7F37]",
          isRefund: true,
        }));

        const giftTx = (giftRes.data || []).map((g) => ({
          id: "gift-" + g.id,
          type: "gift",
          title: "Nhập Gift Code",
          amount: g.coins || 0,
          date: g.created_at,
          icon: Ticket,
          iconCls: "bg-[#FBEFFF] text-[#8250DF]",
        }));

        // ----- nguồn bổ sung -----
        const taskvnTx = rowsOf(0).map((r, i) => ({
          id: `taskvn-${r.task_id}-${i}`,
          type: "offerwall",
          title: "Nhiệm vụ Offerwall",
          amount: r.amount || 0,
          date: r.created_at,
          icon: CheckSquare,
          iconCls: "bg-[#DDF4FF] text-[#0969DA]",
        }));

        const missionvnTx = rowsOf(1).map((r) => ({
          id: "missionvn-" + r.txn_id,
          type: "offerwall",
          title: r.offer ? `Offerwall: ${r.offer}` : "Nhiệm vụ Offerwall",
          amount: r.amount || 0,
          date: r.created_at,
          icon: CheckSquare,
          iconCls: "bg-[#DDF4FF] text-[#0969DA]",
        }));

        const checkinTx = rowsOf(2).map((r) => ({
          id: "checkin-" + r.day,
          type: "checkin",
          title: "Điểm danh hằng ngày",
          amount: r.reward || 0,
          // Ngày điểm danh theo giờ Việt Nam
          date: `${r.day}T12:00:00+07:00`,
          icon: CalendarCheck,
          iconCls: "bg-[#DAFBE1] text-[#1A7F37]",
        }));

        const monthlyTx = rowsOf(3).map((r) => ({
          id: "monthly-" + r.id,
          type: "mission",
          title: "Thưởng nhiệm vụ tháng",
          amount: r.coins || 0,
          date: r.created_at,
          icon: Trophy,
          iconCls: "bg-[#FFF8C5] text-[#9A6700]",
        }));

        const weeklyTx = rowsOf(4).map((r) => ({
          id: "weekly-" + r.id,
          type: "mission",
          title: "Thưởng nhiệm vụ tuần",
          amount: r.coins || 0,
          date: r.created_at,
          icon: Trophy,
          iconCls: "bg-[#FFF8C5] text-[#9A6700]",
        }));

        const referralTx = rowsOf(5).map((r) => ({
          id: "refcom-" + r.id,
          type: "referral",
          title: "Hoa hồng giới thiệu bạn bè",
          amount: r.commission || 0,
          date: r.created_at,
          icon: Users,
          iconCls: "bg-[#FBEFFF] text-[#8250DF]",
        }));

        const firstBonusTx = rowsOf(6).map((r) => ({
          id: "firstbonus",
          type: "bonus",
          title: "Thưởng nhiệm vụ đầu tiên",
          amount: r.coins || 0,
          date: r.granted_at,
          icon: Sparkles,
          iconCls: "bg-[#FFF8C5] text-[#9A6700]",
        }));

        const merged = [
          ...taskTx, ...milestoneTx, ...orderTx, ...gameTx, ...historyTx, ...refundTx, ...giftTx,
          ...taskvnTx, ...missionvnTx, ...checkinTx, ...monthlyTx, ...weeklyTx, ...referralTx, ...firstBonusTx,
        ]
          .filter((t) => t.date)
          .sort((a, b) => new Date(b.date) - new Date(a.date));

        setTransactions(merged);
        setRefundTransactions(refundTx);
        setError(null);
      } catch (err) {
        console.error("fetchTransactions error:", err);
        setError(err.message || "Không thể tải dữ liệu");
      } finally {
        clearTimeout(skeletonTimer);
        setLoading(false);
        setShowSkeleton(false);
      }
    };

    fetchTransactions();

    return () => clearTimeout(skeletonTimer);
  }, [session]);

  const coins = profile?.coins || 0;
  const starPoints = Number(profile?.star_points || 0);

  // Mốc kế tiếp co giãn theo số coin (1.000 / 10.000 / 100.000 ...)
  const step = coins < 10000 ? 1000 : Math.pow(10, String(Math.floor(coins)).length - 1);
  const nextMilestone = (Math.floor(coins / step) + 1) * step;
  const remaining = nextMilestone - coins;
  const ringPct = Math.round(((coins % step) / step) * 100);

  // Số liệu tổng quan (tính từ các giao dịch đã tải, không tính khoản trả nợ bằng đ)
  const stats = useMemo(() => {
    const coinTx = transactions.filter((t) => t.type !== "pay_refund" && t.type !== "refund");
    const earned = coinTx.filter((t) => t.amount > 0).reduce((s, t) => s + t.amount, 0);
    const spent = coinTx.filter((t) => t.amount < 0).reduce((s, t) => s + Math.abs(t.amount), 0);
    const today = dayKey(new Date());
    const tasksToday = transactions.filter(
      (t) => (t.type === "task" || t.type === "offerwall") && t.date && dayKey(t.date) === today
    ).length;
    return { earned, spent, tasksToday };
  }, [transactions]);

  // Dải hoạt động: 14 ngày tính đến ngày gần nhất có nhận coin
  const strip = useMemo(() => {
    const earnedByDay = {};
    transactions.forEach((t) => {
      if (!t.date || t.amount <= 0) return;
      if (t.type === "pay_refund" || t.type === "refund") return;
      const k = dayKey(t.date);
      earnedByDay[k] = (earnedByDay[k] || 0) + t.amount;
    });
    const activeKeys = Object.keys(earnedByDay).sort();
    const todayKey = dayKey(new Date());
    const endKey = activeKeys.length ? activeKeys[activeKeys.length - 1] : todayKey;

    const days = Array.from({ length: 14 }).map((_, i) => {
      const key = shiftKey(endKey, i - 13);
      const v = earnedByDay[key] || 0;
      const level = v === 0 ? 0 : v < 200 ? 1 : v < 500 ? 2 : v < 1000 ? 3 : 4;
      return { key, level, label: labelOf(key) };
    });
    return {
      days,
      endsToday: endKey === todayKey,
      endLabel: labelOf(endKey),
      hasActivity: activeKeys.length > 0,
    };
  }, [transactions]);

  const taskChip =
    stats.tasksToday === 0
      ? { text: "Chưa làm", bg: "#FFF1E5", color: "#BC4C00" }
      : stats.tasksToday < 5
      ? { text: "Khá", bg: "#DDF4FF", color: "#0969DA" }
      : { text: "Tốt", bg: "#DAFBE1", color: "#1A7F37" };

  const mascotSay =
    remaining <= step * 0.1
      ? `Sắp tới mốc rồi, chỉ còn ${formatCoins(remaining)} Coin nữa thôi!`
      : stats.tasksToday === 0
      ? "Hôm nay bạn chưa làm nhiệm vụ nào, thử một cái nhé!"
      : `Giỏi lắm! Hôm nay bạn đã xong ${stats.tasksToday} nhiệm vụ.`;

  const displayTransactions = showAll ? transactions : transactions.slice(0, 5);
  const level = profile?.level;

  return (
    <div className="min-h-screen bg-[#F6F8FA] pb-24 text-[#1F2328]">
      <style>{`
        @keyframes shimmer {
          0% { background-position: 200% 0; }
          100% { background-position: -200% 0; }
        }
        .skeleton-shimmer {
          background-image: linear-gradient(90deg, #f1f5f9 0%, #e2e8f0 50%, #f1f5f9 100%);
          background-size: 200% 100%;
          animation: shimmer 1.5s infinite linear;
        }
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(6px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .fade-in { animation: fadeIn 0.5s ease-out; }
        @keyframes walletHop {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-5px); }
        }
        .wallet-hop { animation: walletHop 1.1s ease-in-out infinite; }
        @keyframes walletPeek {
          0%, 100% { transform: translate(-50%, 0); }
          50% { transform: translate(-50%, 5px); }
        }
        .wallet-peek { animation: walletPeek 2.6s ease-in-out infinite; }
        @keyframes walletBlink {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.35; }
        }
        .wallet-blink { animation: walletBlink 2.2s ease-in-out infinite; }
        @media (prefers-reduced-motion: reduce) {
          .wallet-hop, .wallet-peek, .wallet-blink { animation: none; }
        }
      `}</style>

      <TopHeader />

      <main className="mx-auto max-w-md space-y-5 px-4 py-5 md:max-w-2xl">
        {showSkeleton && loading && <WalletSkeleton />}

        {!loading && error && (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-center">
            <AlertTriangle size={24} className="mx-auto mb-2 text-rose-500" />
            <p className="text-sm font-bold text-rose-700">Không thể tải dữ liệu</p>
            <p className="mt-1 text-xs text-rose-600">{error}</p>
            <button
              onClick={() => window.location.reload()}
              className="mt-3 rounded-xl bg-rose-500 px-4 py-2 text-xs font-semibold text-white"
            >
              Thử lại
            </button>
          </div>
        )}

        {!loading && !error && (
          <div className="fade-in space-y-5">
            {/* HERO: vòng coin + đường kẻ nhiều màu + linh vật ló đầu */}
            <section
              className="relative rounded-2xl border border-[#D0D7DE] bg-white pt-5"
              style={{ ...GRID_BG, boxShadow: `-6px 6px 0 0 ${PX.btn}` }}
            >
              <CoinGauge pct={ringPct} coinText={formatCoins(coins)} level={level} />

              <p className="-mt-1 px-5 text-center text-sm font-semibold text-[#1F2328]">
                Còn {formatCoins(remaining)} Coin nữa tới mốc {formatCoins(nextMilestone)}
              </p>

              <div className="mt-4 flex gap-3 px-5">
                <button
                  onClick={() => navigate("/store")}
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold text-white transition active:scale-[0.98]"
                  style={{ background: PX.btn }}
                >
                  Đổi quà <ArrowUpRight size={16} />
                </button>
                <button
                  onClick={() => historyRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })}
                  className="flex flex-1 items-center justify-center rounded-xl border border-[#D0D7DE] bg-[#F6F8FA] py-3 text-sm font-bold text-[#1F2328] transition active:scale-[0.98]"
                >
                  Xem biến động
                </button>
              </div>

              <p className="mt-3 px-5 text-center text-xs font-medium text-[#57606A]">{mascotSay}</p>

              <PixelLine />
            </section>

            {/* Tổng quan ví */}
            <section className="rounded-2xl border border-[#D0D7DE] bg-white p-4">
              <h2 className="mb-3 text-base font-bold text-[#1F2328]">Tổng quan ví</h2>
              <div className="grid grid-cols-2 gap-3">
                <Tile
                  title="Sao thưởng"
                  value={formatCoins(starPoints)}
                  unit="sao"
                  chip="Đổi sang xu"
                  chipBg="#FFF8C5"
                  chipText="#9A6700"
                  onClick={() => navigate("/shop-earn")}
                />
                <Tile
                  title="Nhiệm vụ hôm nay"
                  value={stats.tasksToday}
                  unit="nhiệm vụ"
                  chip={taskChip.text}
                  chipBg={taskChip.bg}
                  chipText={taskChip.color}
                  onClick={() => navigate("/tasks")}
                />
                <Tile
                  title="Coin đã nhận"
                  value={formatCoins(stats.earned)}
                  chip="Gần đây"
                  chipBg="#DAFBE1"
                  chipText="#1A7F37"
                  onClick={() => historyRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })}
                />
                <Tile
                  title="Coin đã tiêu"
                  value={formatCoins(stats.spent)}
                  chip="Đổi quà"
                  chipBg="#FFEBE9"
                  chipText="#CF222E"
                  onClick={() => navigate("/store")}
                />
              </div>
            </section>

            {/* Tiến tới mốc */}
            <section className="rounded-2xl border border-[#D0D7DE] bg-white p-4">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-bold text-[#1F2328]">Tiến tới mốc</h2>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF8C5] px-3 py-1 text-xs font-bold text-[#9A6700]">
                  <Coins size={13} /> {formatCoins(nextMilestone)} Coin
                </span>
              </div>

              <div className="mt-3">
                <BlockBar pct={ringPct} />
                <div className="mt-2 flex justify-between text-sm text-[#57606A]">
                  <span>Bạn đang có <b className="text-[#1F2328]">{formatCoins(coins)}</b></span>
                  <span>còn lại <b className="text-[#1F2328]">{formatCoins(remaining)}</b></span>
                </div>
              </div>

              <p className="mb-3 mt-5 text-sm font-semibold text-[#1F2328]">Làm nhiệm vụ để tăng coin ngay</p>
              <div className="space-y-3">
                <ActionRow
                  icon={CheckSquare}
                  iconBg="#DDF4FF"
                  iconColor="#0969DA"
                  title="Làm nhiệm vụ"
                  sub="Vượt link, nhận coin mỗi ngày"
                  pill="Kiếm xu"
                  onClick={() => navigate("/tasks")}
                />
                <ActionRow
                  icon={Ticket}
                  iconBg="#FBEFFF"
                  iconColor="#8250DF"
                  title="Nhập Gift Code"
                  sub="Có mã quà tặng? Nhận xu ngay"
                  pill="Nhập mã"
                  onClick={() => setShowGift(true)}
                />
                <ActionRow
                  icon={ArrowLeftRight}
                  iconBg="#FFF8C5"
                  iconColor="#9A6700"
                  title="Đổi sao thành xu"
                  sub="Dùng sao thưởng từ Shop kiếm tiền"
                  pill="Đổi sao"
                  onClick={() => navigate("/shop-earn")}
                />
              </div>

              <button
                onClick={() => navigate("/tasks")}
                className="mt-4 flex w-full items-center justify-center gap-1.5 text-sm font-bold text-[#0969DA]"
              >
                Tất cả nhiệm vụ <TrendingUp size={16} />
              </button>
            </section>

            {/* Dải hoạt động kiểu pixel + linh vật */}
            <ActivityStrip
              days={strip.days}
              endsToday={strip.endsToday}
              endLabel={strip.endLabel}
              hasActivity={strip.hasActivity}
            />

            {/* Lịch sử hoạt động */}
            <section ref={historyRef} className="scroll-mt-20 rounded-2xl border border-[#D0D7DE] bg-white p-4">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-base font-bold text-[#1F2328]">Biến động coin</h2>
                {transactions.length > 5 && (
                  <button
                    onClick={() => setShowAll(!showAll)}
                    className="text-xs font-semibold text-[#0969DA] hover:underline"
                  >
                    {showAll ? "Thu gọn" : "Xem tất cả"}
                  </button>
                )}
              </div>

              <div className="space-y-3">
                {displayTransactions.length === 0 ? (
                  <p className="py-8 text-center text-sm text-[#57606A]">Chưa có giao dịch nào.</p>
                ) : (
                  displayTransactions.map((tx) => {
                    const Icon = tx.icon || ArrowUpRight;
                    const iconCls = tx.iconCls || "bg-[#FFEBE9] text-[#CF222E]";
                    const isRefund = tx.isRefund || false;

                    return (
                      <div key={tx.id} className="flex items-center justify-between border-b border-[#EAEEF2] pb-3 last:border-0 last:pb-0">
                        <div className="flex items-center gap-3">
                          <span className={`flex h-10 w-10 items-center justify-center rounded-lg ${iconCls}`}>
                            <Icon size={17} />
                          </span>
                          <div>
                            <p className="text-sm font-semibold text-[#1F2328]">{tx.title}</p>
                            <p className="text-xs text-[#57606A]">
                              {tx.type === "checkin"
                                ? new Date(tx.date).toLocaleDateString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })
                                : tx.date ? new Date(tx.date).toLocaleString("vi-VN") : ""}
                              {isRefund && (
                                <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-[#DAFBE1] px-1.5 py-0.5 text-[8px] font-bold text-[#1A7F37]">
                                  <CheckCircle2 size={8} /> Đã trả nợ
                                </span>
                              )}
                            </p>
                          </div>
                        </div>
                        <span className={`text-sm font-bold ${
                          tx.amount > 0 ? "text-[#1A7F37]" :
                          tx.amount < 0 ? "text-[#CF222E]" :
                          "text-[#57606A]"
                        }`}>
                          {tx.amount > 0 ? "+" : ""}{tx.amount.toLocaleString("vi-VN")}
                          {tx.type === "convert_star" ? " Xu" :
                           tx.type === "pay_refund" || tx.type === "refund" ? "đ" :
                           " Coin"}
                        </span>
                      </div>
                    );
                  })
                )}
              </div>
            </section>

            {/* Thống kê trả nợ */}
            {refundTransactions.length > 0 && (
              <div className="rounded-2xl border border-[#D0D7DE] bg-white p-4">
                <div className="mb-3 flex items-center gap-2">
                  <CheckCircle2 size={16} className="text-[#1A7F37]" />
                  <h2 className="text-sm font-bold text-[#1F2328]">Đã trả nợ thành công</h2>
                  <span className="ml-auto text-xs text-[#57606A]">{refundTransactions.length} đơn</span>
                </div>
                <div className="space-y-2">
                  {refundTransactions.slice(0, 3).map((r) => (
                    <div key={r.id} className="flex items-center justify-between rounded-xl bg-[#DAFBE1] p-2.5">
                      <div>
                        <p className="text-[10px] font-semibold text-[#1F2328]">{r.title}</p>
                        <p className="text-[8px] text-[#57606A]">
                          {r.date ? new Date(r.date).toLocaleString("vi-VN") : ""}
                        </p>
                      </div>
                      <span className="text-[10px] font-bold text-[#1A7F37]">
                        {formatVND(Math.abs(r.amount))}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      <GiftCodeSheet open={showGift} onClose={() => setShowGift(false)} />
      <BottomNav />
    </div>
  );
}
