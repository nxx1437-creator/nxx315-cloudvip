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

// Bảng màu phẳng kiểu GitHub (màu trang trí giữ nguyên ở cả nền sáng và đen)
const PX = {
  blue: "#1A6FE8",
  green: "#16C04A",
  btn: "#1F883D",
  sky: "#7CCBFF",
  purple: "#C79BFF",
  pink: "#FF84CF",
  orange: "#E8820C",
};
const LINE_COLORS = [PX.blue, PX.green, PX.sky, PX.purple, PX.pink, "#0E7A2F"];
// Màu tự đổi theo chế độ sáng/đen qua biến CSS (xem khối <style> bên dưới)
const LEVEL_COLORS = ["var(--w-track)", PX.sky, PX.green, "var(--w-g2)", PX.purple];

// Linh vật: dùng chung ảnh con mèo tai nghe với trang Cửa hàng (public/store-mascot.webp).
// Đổi số v khi thay ảnh để tránh cache cũ.
const MASCOT_URL = "/store-mascot.webp?v=20261214";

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

// Đường kẻ nhiều màu + linh vật ló đầu lên trên (kiểu GitHub)
function PixelLine({ peek = true }) {
  return (
    <div className={`relative ${peek ? "mt-[66px]" : "mt-5"}`}>
      {peek && (
        <div className="pointer-events-none absolute bottom-[6px] left-1/2 h-[60px] w-[230px] -translate-x-1/2">
          <div className="wallet-peek absolute bottom-0 left-1/2 h-[60px] w-[86px] -translate-x-1/2 overflow-hidden">
            <Mascot className="absolute left-0 top-0 w-[86px] max-w-none" />
          </div>
        </div>
      )}
      <div className="flex h-[6px] overflow-hidden rounded-b-xl">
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
        <circle cx="130" cy="130" r="88" style={{ fill: "var(--w-card)" }} />
        <g transform="rotate(135 130 130)">
          <circle
            cx="130" cy="130" r={R} fill="none"
            strokeWidth="16" strokeLinecap="butt"
            strokeDasharray={`${ARC} ${C}`}
            style={{ stroke: "var(--w-track)" }}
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
        <Coins size={20} style={{ color: PX.orange }} />
        <span className="w-text mt-1 font-bold leading-none" style={{ fontSize, letterSpacing: "-0.03em" }}>
          {coinText}
        </span>
        <span className="w-sub mt-2 text-xs font-medium">Coin khả dụng</span>
        {level != null && (
          <span className="chip-blue mt-2 inline-flex items-center gap-1 rounded-md px-2.5 py-0.5 text-xs font-semibold">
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
          className="h-4 flex-1 rounded-[2px]"
          style={{
            background: i < filled ? (i % 5 === 4 ? PX.green : "var(--w-g2)") : "var(--w-track)",
            transition: "background 0.4s",
          }}
        />
      ))}
    </div>
  );
}

// Hành trình 14 ngày: "địa hình" cột pixel lên xuống như đường đời,
// linh vật đi từ ngày đầu tới hôm nay, leo lên/xuống theo độ cao từng cột.
// Không có khung thẻ: trải ngang hết màn hình như một đoạn của trang.
const ROWS = 7;
const WALK_MS = 650;
const TILE_TONES = [0.22, 0.5, 0.12, 0.36, 0.65, 0.28, 0.08];
const tileTone = (col, row) => TILE_TONES[(col * 5 + row * 3 + (col % 3)) % TILE_TONES.length];

function ActivityStrip({ days, endsToday, endLabel, hasActivity }) {
  const n = days.length;
  const lastIdx = n - 1;
  const lastKey = days[lastIdx]?.key;
  const [pos, setPos] = useState(0);

  // Linh vật đi từng ngày một, dừng ở ngày cuối
  useEffect(() => {
    if (lastIdx < 0) return undefined;
    const reduce =
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      setPos(lastIdx);
      return undefined;
    }
    setPos(0);
    let cur = 0;
    const t = setInterval(() => {
      cur += 1;
      setPos(cur);
      if (cur >= lastIdx) clearInterval(t);
    }, WALK_MS);
    return () => clearInterval(t);
  }, [lastIdx, lastKey]);

  const curDay = days[Math.min(pos, lastIdx)];
  const curFilled = (curDay?.level ?? 0) + 1;

  return (
    <section className="-mx-4 pt-1">
      <div className="px-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="w-text text-[15px] font-semibold">Hành trình 14 ngày</h2>
            <p className="w-sub mt-0.5 text-xs leading-snug">
              {hasActivity && !endsToday
                ? `14 ngày tính đến lần nhận coin gần nhất (${endLabel})`
                : "Mỗi cột là một ngày bạn nhận coin"}
            </p>
          </div>
          <div className="w-sub flex shrink-0 items-center gap-1 pt-0.5 text-[11px]">
            Ít
            {LEVEL_COLORS.map((c, i) => (
              <span key={i} className="h-2.5 w-2.5 rounded-[2px]" style={{ background: c }} />
            ))}
            Nhiều
          </div>
        </div>
      </div>

      <div className="w-line relative mt-4 flex border-t">
        {days.map((d, i) => {
          const filled = d.level + 1;
          return (
            <div key={d.key} className="flex flex-1 flex-col-reverse">
              {Array.from({ length: ROWS }).map((_, r) => {
                if (r < filled) {
                  const isTop = r === filled - 1;
                  const bg =
                    d.level === 0
                      ? "var(--w-track)"
                      : isTop
                      ? LEVEL_COLORS[d.level]
                      : "var(--w-g2)";
                  return (
                    <span
                      key={r}
                      className="block aspect-square w-full"
                      style={{ background: bg, boxShadow: "inset 0 0 0 1px var(--w-bg)" }}
                    />
                  );
                }
                return (
                  <span
                    key={r}
                    className="block aspect-square w-full"
                    style={{
                      background: "var(--w-track)",
                      opacity: tileTone(i, r),
                      boxShadow: "inset 0 0 0 1px var(--w-bg)",
                    }}
                  />
                );
              })}
            </div>
          );
        })}

        {/* Linh vật đi trên đỉnh các cột */}
        {n > 0 && (
          <div
            className="pointer-events-none absolute z-10"
            style={{
              width: 46,
              left: `${((pos + 0.5) / n) * 100}%`,
              bottom: `calc(${(curFilled / ROWS) * 100}% - 3px)`,
              transform: "translateX(-50%)",
              transition: `left ${WALK_MS}ms linear, bottom ${WALK_MS}ms cubic-bezier(0.3, 1.5, 0.5, 1)`,
            }}
          >
            <Mascot className="wallet-hop block w-full max-w-none object-contain" />
          </div>
        )}
      </div>
      <div className="flex h-[6px]">
        {LINE_COLORS.map((c, i) => (
          <span key={i} className="flex-1" style={{ background: c }} />
        ))}
      </div>

      <div className="px-4 pt-2">
        <div className="w-sub flex justify-between text-[11px]">
          <span>{days[0]?.label}</span>
          <span>{endsToday ? "Hôm nay" : endLabel}</span>
        </div>
        {!hasActivity && (
          <p className="w-sub mt-2 text-xs">
            Bạn chưa nhận coin nào. Làm nhiệm vụ để lấp đầy các cột nhé!
          </p>
        )}
      </div>
    </section>
  );
}

function Tile({ title, value, unit, chip, chipCls, onClick }) {
  return (
    <button
      onClick={onClick}
      className="w-card rounded-lg p-3.5 text-left transition active:scale-[0.98]"
    >
      <div className="flex items-start justify-between gap-2">
        <span className="w-sub text-[13px] font-medium leading-tight">{title}</span>
        <span className="w-soft w-sub flex h-5 w-5 shrink-0 items-center justify-center rounded">
          <ChevronRight size={13} />
        </span>
      </div>
      <p className="w-text mt-2 whitespace-nowrap text-xl font-bold" style={{ letterSpacing: "-0.02em" }}>
        {value}
        {unit && <span className="w-sub ml-1 text-xs font-medium">{unit}</span>}
      </p>
      <span className={`${chipCls} mt-2 inline-block rounded-md px-2 py-0.5 text-[11px] font-semibold`}>
        {chip}
      </span>
    </button>
  );
}

function ActionRow({ icon: Icon, iconCls, title, sub, pill, onClick }) {
  return (
    <button
      onClick={onClick}
      className="w-card flex w-full items-center gap-3 rounded-lg p-3 text-left transition active:scale-[0.99]"
    >
      <span className={`${iconCls} flex h-11 w-11 shrink-0 items-center justify-center rounded-lg`}>
        <Icon size={20} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="w-text block text-sm font-semibold">{title}</span>
        <span className="w-sub block text-xs leading-snug">{sub}</span>
      </span>
      <span
        className="shrink-0 rounded-md px-3 py-1.5 text-xs font-semibold text-white"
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
      <div className="w-card rounded-xl p-6">
        <div className="mx-auto h-4 w-32 rounded skeleton-shimmer" />
        <div className="mx-auto mt-4 h-44 w-44 rounded-full skeleton-shimmer" />
        <div className="mx-auto mt-3 h-3 w-56 rounded skeleton-shimmer" />
        <div className="mt-5 flex gap-3">
          <div className="h-12 flex-1 rounded-lg skeleton-shimmer" />
          <div className="h-12 flex-1 rounded-lg skeleton-shimmer" />
        </div>
      </div>

      <div className="w-card rounded-xl p-4">
        <div className="mb-4 flex items-center justify-between">
          <div className="h-4 w-24 rounded skeleton-shimmer" />
          <div className="h-3 w-16 rounded skeleton-shimmer" />
        </div>
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex items-center justify-between pb-3">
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
          iconCls: "chip-blue",
        }));

        const milestoneTx = (milestonesRes.data || []).map((m) => ({
          id: "milestone-" + m.id,
          type: "milestone",
          title: `Thưởng mốc ${m.milestone} nhiệm vụ`,
          amount: m.reward,
          date: m.claimed_at,
          icon: Sparkles,
          iconCls: "chip-yellow",
        }));

        const orderTx = (ordersRes.data || []).map((o) => ({
          id: "order-" + o.id,
          type: "spend",
          title: o.package_name || "Đổi phần thưởng",
          amount: -(o.coins_charged || 0),
          date: o.created_at,
          icon: Gift,
          iconCls: "chip-red",
        }));

        const gameLabel = (t) => (t === "wheel" ? "Vòng quay may mắn" : t === "scratch" ? "Cào thẻ trúng thưởng" : "Xúc xắc may mắn");

        const gameTx = (gamesRes.data || []).map((g) => ({
          id: "game-" + g.id,
          type: "game",
          title: gameLabel(g.game_type),
          amount: g.reward || 0,
          date: g.played_at,
          icon: Gift,
          iconCls: "chip-green",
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
          iconCls: h.type === "convert_star_to_coin" ? "chip-blue" : "chip-green",
          isRefund: h.type === "pay_refund",
        }));

        const refundTx = (refundRes.data || []).map((r) => ({
          id: "refund-" + r.id,
          type: "refund",
          title: `Trả nợ đơn "${r.product_name || "Sản phẩm"}"`,
          amount: -(r.refund_paid_amount || r.star_points_awarded || 0),
          date: r.refund_paid_at,
          icon: CheckCircle2,
          iconCls: "chip-green",
          isRefund: true,
        }));

        const giftTx = (giftRes.data || []).map((g) => ({
          id: "gift-" + g.id,
          type: "gift",
          title: "Nhập Gift Code",
          amount: g.coins || 0,
          date: g.created_at,
          icon: Ticket,
          iconCls: "chip-purple",
        }));

        // ----- nguồn bổ sung -----
        const taskvnTx = rowsOf(0).map((r, i) => ({
          id: `taskvn-${r.task_id}-${i}`,
          type: "offerwall",
          title: "Nhiệm vụ Offerwall",
          amount: r.amount || 0,
          date: r.created_at,
          icon: CheckSquare,
          iconCls: "chip-blue",
        }));

        const missionvnTx = rowsOf(1).map((r) => ({
          id: "missionvn-" + r.txn_id,
          type: "offerwall",
          title: r.offer ? `Offerwall: ${r.offer}` : "Nhiệm vụ Offerwall",
          amount: r.amount || 0,
          date: r.created_at,
          icon: CheckSquare,
          iconCls: "chip-blue",
        }));

        const checkinTx = rowsOf(2).map((r) => ({
          id: "checkin-" + r.day,
          type: "checkin",
          title: "Điểm danh hằng ngày",
          amount: r.reward || 0,
          // Ngày điểm danh theo giờ Việt Nam
          date: `${r.day}T12:00:00+07:00`,
          icon: CalendarCheck,
          iconCls: "chip-green",
        }));

        const monthlyTx = rowsOf(3).map((r) => ({
          id: "monthly-" + r.id,
          type: "mission",
          title: "Thưởng nhiệm vụ tháng",
          amount: r.coins || 0,
          date: r.created_at,
          icon: Trophy,
          iconCls: "chip-yellow",
        }));

        const weeklyTx = rowsOf(4).map((r) => ({
          id: "weekly-" + r.id,
          type: "mission",
          title: "Thưởng nhiệm vụ tuần",
          amount: r.coins || 0,
          date: r.created_at,
          icon: Trophy,
          iconCls: "chip-yellow",
        }));

        const referralTx = rowsOf(5).map((r) => ({
          id: "refcom-" + r.id,
          type: "referral",
          title: "Hoa hồng giới thiệu bạn bè",
          amount: r.commission || 0,
          date: r.created_at,
          icon: Users,
          iconCls: "chip-purple",
        }));

        const firstBonusTx = rowsOf(6).map((r) => ({
          id: "firstbonus",
          type: "bonus",
          title: "Thưởng nhiệm vụ đầu tiên",
          amount: r.coins || 0,
          date: r.granted_at,
          icon: Sparkles,
          iconCls: "chip-yellow",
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
      ? { text: "Chưa làm", cls: "chip-orange" }
      : stats.tasksToday < 5
      ? { text: "Khá", cls: "chip-blue" }
      : { text: "Tốt", cls: "chip-green" };

  const mascotSay =
    remaining <= step * 0.1
      ? `Sắp tới mốc rồi, chỉ còn ${formatCoins(remaining)} Coin nữa thôi!`
      : stats.tasksToday === 0
      ? "Hôm nay bạn chưa làm nhiệm vụ nào, thử một cái nhé!"
      : `Giỏi lắm! Hôm nay bạn đã xong ${stats.tasksToday} nhiệm vụ.`;

  const displayTransactions = showAll ? transactions : transactions.slice(0, 5);
  const level = profile?.level;

  return (
    <div className="wallet-root min-h-screen pb-24">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700&display=swap');

        /* ===== Bảng màu riêng của trang Ví: SÁNG ===== */
        .wallet-root {
          --w-bg: #F6F8FA; --w-card: #FFFFFF; --w-text: #1F2328; --w-sub: #57606A;
          --w-line: #D0D7DE; --w-soft: #F6F8FA; --w-row: #EAEEF2; --w-grid: #EDF0EE;
          --w-track: #E5E9EC; --w-g2: #0E7A2F; --w-hs: #1F883D;
          --c-blue-bg: #DDF4FF;   --c-blue-fg: #0969DA;
          --c-yellow-bg: #FFF8C5; --c-yellow-fg: #9A6700;
          --c-green-bg: #DAFBE1;  --c-green-fg: #1A7F37;
          --c-red-bg: #FFEBE9;    --c-red-fg: #CF222E;
          --c-orange-bg: #FFF1E5; --c-orange-fg: #BC4C00;
          --c-purple-bg: #FBEFFF; --c-purple-fg: #8250DF;
          background-color: var(--w-bg);
          color: var(--w-text);
          font-family: "Be Vietnam Pro", ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif;
          font-feature-settings: "tnum" 1;
        }
        /* ===== ĐEN ===== */
        html.dark .wallet-root {
          --w-bg: #0B1120; --w-card: #121A2B; --w-text: #E6EDF3; --w-sub: #9AA8BF;
          --w-line: #26324A; --w-soft: #0F1626; --w-row: #1D283D; --w-grid: #1A2438;
          --w-track: #26324A; --w-g2: #2EA043; --w-hs: #238636;
          --c-blue-bg: rgba(56,139,253,.16);   --c-blue-fg: #58A6FF;
          --c-yellow-bg: rgba(210,153,34,.16); --c-yellow-fg: #E3B341;
          --c-green-bg: rgba(46,160,67,.16);   --c-green-fg: #3FB950;
          --c-red-bg: rgba(248,81,73,.16);     --c-red-fg: #FF7B72;
          --c-orange-bg: rgba(219,109,40,.16); --c-orange-fg: #FFA657;
          --c-purple-bg: rgba(163,113,247,.16);--c-purple-fg: #D2A8FF;
        }
        .wallet-root .w-text { color: var(--w-text); }
        .wallet-root .w-sub { color: var(--w-sub); }
        .wallet-root .w-link { color: var(--c-blue-fg); }
        .wallet-root .w-pos { color: var(--c-green-fg); }
        .wallet-root .w-neg { color: var(--c-red-fg); }
        .wallet-root .w-card { background-color: var(--w-card); border: 1px solid var(--w-line); }
        .wallet-root .w-soft { background-color: var(--w-soft); }
        .wallet-root .w-line { border-color: var(--w-line); }
        .wallet-root .w-rowline { border-color: var(--w-row); }
        .wallet-root .w-gridbg {
          background-image:
            linear-gradient(var(--w-grid) 1px, transparent 1px),
            linear-gradient(90deg, var(--w-grid) 1px, transparent 1px);
          background-size: 16px 16px;
        }
        .wallet-root .chip-blue   { background-color: var(--c-blue-bg);   color: var(--c-blue-fg); }
        .wallet-root .chip-yellow { background-color: var(--c-yellow-bg); color: var(--c-yellow-fg); }
        .wallet-root .chip-green  { background-color: var(--c-green-bg);  color: var(--c-green-fg); }
        .wallet-root .chip-red    { background-color: var(--c-red-bg);    color: var(--c-red-fg); }
        .wallet-root .chip-orange { background-color: var(--c-orange-bg); color: var(--c-orange-fg); }
        .wallet-root .chip-purple { background-color: var(--c-purple-bg); color: var(--c-purple-fg); }

        @keyframes shimmer {
          0% { background-position: 200% 0; }
          100% { background-position: -200% 0; }
        }
        .skeleton-shimmer {
          background-image: linear-gradient(90deg, #f1f5f9 0%, #e2e8f0 50%, #f1f5f9 100%);
          background-size: 200% 100%;
          animation: shimmer 1.5s infinite linear;
        }
        html.dark .skeleton-shimmer {
          background-image: linear-gradient(90deg, #1a2438 0%, #243049 50%, #1a2438 100%);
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
        @media (prefers-reduced-motion: reduce) {
          .wallet-hop, .wallet-peek { animation: none; }
        }
      `}</style>

      <TopHeader />

      <main className="mx-auto max-w-md space-y-4 px-4 py-5 md:max-w-2xl">
        {showSkeleton && loading && <WalletSkeleton />}

        {!loading && error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-5 text-center">
            <AlertTriangle size={24} className="mx-auto mb-2 text-rose-500" />
            <p className="text-sm font-semibold text-rose-700">Không thể tải dữ liệu</p>
            <p className="mt-1 text-xs text-rose-600">{error}</p>
            <button
              onClick={() => window.location.reload()}
              className="mt-3 rounded-lg bg-rose-500 px-4 py-2 text-xs font-semibold text-white"
            >
              Thử lại
            </button>
          </div>
        )}

        {!loading && !error && (
          <div className="fade-in space-y-4">
            {/* HERO: vòng coin + đường kẻ nhiều màu + linh vật ló đầu */}
            <section
              className="w-card w-gridbg relative rounded-xl pt-5"
              style={{ boxShadow: "-6px 6px 0 0 var(--w-hs)" }}
            >
              <CoinGauge pct={ringPct} coinText={formatCoins(coins)} level={level} />

              <p className="w-text -mt-1 px-5 text-center text-sm font-medium">
                Còn {formatCoins(remaining)} Coin nữa tới mốc {formatCoins(nextMilestone)}
              </p>

              <div className="mt-4 flex gap-3 px-5">
                <button
                  onClick={() => navigate("/store")}
                  className="flex flex-1 items-center justify-center gap-2 rounded-lg py-3 text-sm font-semibold text-white transition active:scale-[0.98]"
                  style={{ background: PX.btn }}
                >
                  Đổi quà <ArrowUpRight size={16} />
                </button>
                <button
                  onClick={() => historyRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })}
                  className="w-soft w-line w-text flex flex-1 items-center justify-center rounded-lg border py-3 text-sm font-semibold transition active:scale-[0.98]"
                >
                  Xem biến động
                </button>
              </div>

              <p className="w-sub mt-3 px-5 text-center text-xs">{mascotSay}</p>

              <PixelLine />
            </section>

            {/* Tổng quan ví */}
            <section className="w-card rounded-xl p-4">
              <h2 className="w-text mb-3 text-[15px] font-semibold">Tổng quan ví</h2>
              <div className="grid grid-cols-2 gap-3">
                <Tile
                  title="Sao thưởng"
                  value={formatCoins(starPoints)}
                  unit="sao"
                  chip="Đổi sang xu"
                  chipCls="chip-yellow"
                  onClick={() => navigate("/shop-earn")}
                />
                <Tile
                  title="Nhiệm vụ hôm nay"
                  value={stats.tasksToday}
                  unit="nhiệm vụ"
                  chip={taskChip.text}
                  chipCls={taskChip.cls}
                  onClick={() => navigate("/tasks")}
                />
                <Tile
                  title="Coin đã nhận"
                  value={formatCoins(stats.earned)}
                  chip="Gần đây"
                  chipCls="chip-green"
                  onClick={() => historyRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })}
                />
                <Tile
                  title="Coin đã tiêu"
                  value={formatCoins(stats.spent)}
                  chip="Đổi quà"
                  chipCls="chip-red"
                  onClick={() => navigate("/store")}
                />
              </div>
            </section>

            {/* Tiến tới mốc */}
            <section className="w-card rounded-xl p-4">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="w-text text-[15px] font-semibold">Tiến tới mốc</h2>
                <span className="chip-yellow inline-flex items-center gap-1 rounded-md px-2.5 py-0.5 text-xs font-semibold">
                  <Coins size={13} /> {formatCoins(nextMilestone)} Coin
                </span>
              </div>

              <div className="mt-3">
                <BlockBar pct={ringPct} />
                <div className="w-sub mt-2 flex justify-between text-sm">
                  <span>Bạn đang có <b className="w-text font-semibold">{formatCoins(coins)}</b></span>
                  <span>còn lại <b className="w-text font-semibold">{formatCoins(remaining)}</b></span>
                </div>
              </div>

              <p className="w-text mb-3 mt-5 text-sm font-medium">Làm nhiệm vụ để tăng coin ngay</p>
              <div className="space-y-3">
                <ActionRow
                  icon={CheckSquare}
                  iconCls="chip-blue"
                  title="Làm nhiệm vụ"
                  sub="Vượt link, nhận coin mỗi ngày"
                  pill="Kiếm xu"
                  onClick={() => navigate("/tasks")}
                />
                <ActionRow
                  icon={Ticket}
                  iconCls="chip-purple"
                  title="Nhập Gift Code"
                  sub="Có mã quà tặng? Nhận xu ngay"
                  pill="Nhập mã"
                  onClick={() => setShowGift(true)}
                />
                <ActionRow
                  icon={ArrowLeftRight}
                  iconCls="chip-yellow"
                  title="Đổi sao thành xu"
                  sub="Dùng sao thưởng từ Shop kiếm tiền"
                  pill="Đổi sao"
                  onClick={() => navigate("/shop-earn")}
                />
              </div>

              <button
                onClick={() => navigate("/tasks")}
                className="w-link mt-4 flex w-full items-center justify-center gap-1.5 text-sm font-semibold"
              >
                Tất cả nhiệm vụ <TrendingUp size={16} />
              </button>
            </section>

            {/* Hành trình 14 ngày: địa hình pixel + linh vật đi bộ, không khung */}
            <ActivityStrip
              days={strip.days}
              endsToday={strip.endsToday}
              endLabel={strip.endLabel}
              hasActivity={strip.hasActivity}
            />

            {/* Lịch sử hoạt động */}
            <section ref={historyRef} className="w-card scroll-mt-20 rounded-xl p-4">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="w-text text-[15px] font-semibold">Biến động coin</h2>
                {transactions.length > 5 && (
                  <button
                    onClick={() => setShowAll(!showAll)}
                    className="w-link text-xs font-semibold hover:underline"
                  >
                    {showAll ? "Thu gọn" : "Xem tất cả"}
                  </button>
                )}
              </div>

              <div className="space-y-3">
                {displayTransactions.length === 0 ? (
                  <p className="w-sub py-8 text-center text-sm">Chưa có giao dịch nào.</p>
                ) : (
                  displayTransactions.map((tx) => {
                    const Icon = tx.icon || ArrowUpRight;
                    const iconCls = tx.iconCls || "chip-red";
                    const isRefund = tx.isRefund || false;

                    return (
                      <div key={tx.id} className="w-rowline flex items-center justify-between border-b pb-3 last:border-0 last:pb-0">
                        <div className="flex items-center gap-3">
                          <span className={`${iconCls} flex h-10 w-10 items-center justify-center rounded-lg`}>
                            <Icon size={17} />
                          </span>
                          <div>
                            <p className="w-text text-sm font-medium">{tx.title}</p>
                            <p className="w-sub text-xs">
                              {tx.type === "checkin"
                                ? new Date(tx.date).toLocaleDateString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })
                                : tx.date ? new Date(tx.date).toLocaleString("vi-VN") : ""}
                              {isRefund && (
                                <span className="chip-green ml-2 inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-semibold">
                                  <CheckCircle2 size={9} /> Đã trả nợ
                                </span>
                              )}
                            </p>
                          </div>
                        </div>
                        <span className={`text-sm font-semibold ${
                          tx.amount > 0 ? "w-pos" :
                          tx.amount < 0 ? "w-neg" :
                          "w-sub"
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
              <div className="w-card rounded-xl p-4">
                <div className="mb-3 flex items-center gap-2">
                  <CheckCircle2 size={16} className="w-pos" />
                  <h2 className="w-text text-sm font-semibold">Đã trả nợ thành công</h2>
                  <span className="w-sub ml-auto text-xs">{refundTransactions.length} đơn</span>
                </div>
                <div className="space-y-2">
                  {refundTransactions.slice(0, 3).map((r) => (
                    <div key={r.id} className="chip-green flex items-center justify-between rounded-lg p-2.5">
                      <div>
                        <p className="w-text text-xs font-medium">{r.title}</p>
                        <p className="w-sub text-[11px]">
                          {r.date ? new Date(r.date).toLocaleString("vi-VN") : ""}
                        </p>
                      </div>
                      <span className="w-pos text-xs font-semibold">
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
