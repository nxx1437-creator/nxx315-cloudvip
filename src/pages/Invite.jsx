import React, { useState, useEffect } from "react";
import {
  Users,
  Coins,
  Copy,
  Check,
  Share2,
  Loader2,
  QrCode,
  Trophy,
  Crown,
  X,
  HelpCircle,
} from "lucide-react";

import useSession from "../hooks/useSession.js";
import useProfile from "../hooks/useProfile.js";
import { supabase } from "../lib/supabaseClient.js";
import BottomNav from "../components/BottomNav.jsx";
import TopHeader from "../components/TopHeader.jsx";

const formatCoins = (v) => Number(v || 0).toLocaleString("vi-VN");

// Màu dùng chung: mỗi cặp là (sáng) + dark: (tối) để theo chế độ đen/trắng của web
const MUTED = "text-slate-500 dark:text-white/50";
const DIM = "text-slate-400 dark:text-white/40";
const DIVIDER = "border-slate-100 dark:border-white/10";
const BTN_PRIMARY = "bg-[#3478F6] text-white hover:bg-[#2b6ae0]";
const BTN_OUTLINE =
  "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-white/15 dark:bg-white/[0.03] dark:text-white dark:hover:bg-white/[0.07]";

// Avatar có fallback chữ cái
function Avatar({ src, name, size = "h-10 w-10", text = "text-sm" }) {
  const initial = (name || "?").charAt(0).toUpperCase();
  const [failed, setFailed] = useState(false);

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={name}
        onError={() => setFailed(true)}
        className={`${size} shrink-0 rounded-full object-cover`}
      />
    );
  }

  return (
    <div
      className={`${size} ${text} flex shrink-0 items-center justify-center rounded-full bg-slate-100 font-bold text-slate-500 dark:bg-white/10 dark:text-white/70`}
    >
      {initial}
    </div>
  );
}

function Card({ className = "", children }) {
  return (
    <div
      className={`rounded-2xl border border-slate-200 bg-white p-4 dark:border-white/[0.12] dark:bg-white/[0.03] ${className}`}
    >
      {children}
    </div>
  );
}

function SectionTitle({ children, right }) {
  return (
    <div className="mb-3 flex items-center justify-between">
      <p className="text-sm font-bold">{children}</p>
      {right !== undefined && (
        <span className={`text-xs font-semibold ${DIM}`}>{right}</span>
      )}
    </div>
  );
}

function StepRow({ number, text }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 dark:border-white/10 dark:bg-white/[0.04]">
      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#3478F6] text-[11px] font-bold text-white">
        {number}
      </span>
      <p className="text-[13px] font-medium leading-5 text-slate-700 dark:text-white/80">
        {text}
      </p>
    </div>
  );
}

function SocialShareButton({ icon, label, color, onClick }) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-semibold transition active:scale-95 ${BTN_OUTLINE}`}
    >
      <span
        className={`flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-bold text-white ${color}`}
      >
        {icon}
      </span>
      {label}
    </button>
  );
}

export default function Invite() {
  const { session } = useSession();
  const { profile } = useProfile();

  const [referredUsers, setReferredUsers] = useState([]);
  const [commissions, setCommissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [showQr, setShowQr] = useState(false);
  const [showGuide, setShowGuide] = useState(false);

  const referralCode = profile?.referral_code || "";
  const inviteLink = `${window.location.origin}/register?ref=${referralCode}`;
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=${encodeURIComponent(
    inviteLink
  )}&bgcolor=FFFFFF&color=111111`;

  useEffect(() => {
    if (!session?.user?.id) return;

    const fetchData = async () => {
      const { data: users } = await supabase
        .from("profiles")
        .select("id, username, avatar_url, created_at")
        .eq("referred_by", session.user.id)
        .order("created_at", { ascending: false });

      const { data: comms } = await supabase
        .from("referral_commissions")
        .select("id, referred_id, source_amount, commission, created_at")
        .eq("referrer_id", session.user.id)
        .order("created_at", { ascending: false })
        .limit(50);

      setReferredUsers(users || []);
      setCommissions(comms || []);
      setLoading(false);
    };

    fetchData();
  }, [session?.user?.id]);

  const totalCommission = commissions.reduce((sum, c) => sum + c.commission, 0);

  const nameMap = Object.fromEntries(referredUsers.map((u) => [u.id, u.username]));

  const commissionByUser = {};
  commissions.forEach((c) => {
    if (!commissionByUser[c.referred_id]) commissionByUser[c.referred_id] = 0;
    commissionByUser[c.referred_id] += c.commission;
  });

  const topReferrals = [...referredUsers]
    .map((u) => ({
      ...u,
      totalCommission: commissionByUser[u.id] || 0,
    }))
    .sort((a, b) => b.totalCommission - a.totalCommission)
    .slice(0, 3);

  const last7Days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    d.setHours(0, 0, 0, 0);
    last7Days.push(d);
  }

  const commissionByDay = last7Days.map((d) => {
    const total = commissions
      .filter((c) => {
        const cd = new Date(c.created_at);
        cd.setHours(0, 0, 0, 0);
        return cd.getTime() === d.getTime();
      })
      .reduce((sum, c) => sum + c.commission, 0);
    return {
      total,
      label: ["CN", "T2", "T3", "T4", "T5", "T6", "T7"][d.getDay()],
      isToday: d.toDateString() === new Date().toDateString(),
    };
  });

  const maxCommission = Math.max(...commissionByDay.map((d) => d.total), 1);
  const weekCommission = commissionByDay.reduce((s, d) => s + d.total, 0);
  const todayCommission = commissionByDay.find((d) => d.isToday)?.total || 0;

  const handleCopy = (text, type) => {
    navigator.clipboard.writeText(text);
    if (type === "code") {
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    } else {
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    }
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: "NXX315 Studio Rewards",
          text: `Dùng mã ${referralCode} để nhận 200 Coin miễn phí khi đăng ký NXX315 Studio!`,
          url: inviteLink,
        });
      } catch {}
    } else {
      handleCopy(inviteLink, "link");
    }
  };

  const shareZalo = () => {
    window.open(`https://zalo.me/share?u=${encodeURIComponent(inviteLink)}`, "_blank");
  };
  const shareFacebook = () => {
    window.open(
      `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(inviteLink)}`,
      "_blank"
    );
  };
  const shareTelegram = () => {
    window.open(
      `https://t.me/share/url?url=${encodeURIComponent(
        inviteLink
      )}&text=${encodeURIComponent(
        `Dùng mã ${referralCode} để nhận 200 Coin miễn phí!`
      )}`,
      "_blank"
    );
  };

  return (
    <div className="min-h-screen bg-[#f6f8fa] pb-32 text-slate-900 dark:bg-slate-950 dark:text-white">
      {/* Thanh trên cùng dùng chung với các trang khác */}
      <TopHeader />

      <main className="mx-auto max-w-md space-y-3 px-4 py-3 md:max-w-3xl">
        {/* Tiêu đề + mô tả ngắn, đúng nội dung cũ của trang */}
        <div className="px-1 pb-1">
          <h1 className="text-lg font-bold">Giới thiệu bạn bè</h1>
          <p className={`mt-1 text-[13px] leading-5 ${MUTED}`}>
            Bạn bè đăng ký bằng mã của bạn sẽ nhận 200 Coin. Bạn nhận 15% Coin
            từ mỗi nhiệm vụ họ hoàn thành.
          </p>
        </div>

        {/* Mã + link: phần chính của trang */}
        <Card>
          <p className={`mb-2 text-xs font-semibold ${MUTED}`}>Mã giới thiệu</p>
          <div className="flex items-center gap-2">
            <div className="flex-1 rounded-xl border border-dashed border-slate-300 py-2.5 text-center dark:border-white/25">
              <span className="text-lg font-bold tracking-[0.2em]">
                {referralCode || "..."}
              </span>
            </div>
            <button
              onClick={() => handleCopy(referralCode, "code")}
              aria-label="Sao chép mã"
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition active:scale-95 ${
                copiedCode ? "bg-emerald-500 text-white" : BTN_PRIMARY
              }`}
            >
              {copiedCode ? <Check size={16} /> : <Copy size={16} />}
            </button>
          </div>

          <p className={`mb-2 mt-4 text-xs font-semibold ${MUTED}`}>Link mời</p>
          <div className="flex items-center gap-2">
            <div className="flex-1 truncate rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-xs text-slate-500 dark:border-white/10 dark:bg-white/[0.04] dark:text-white/60">
              {inviteLink}
            </div>
            <button
              onClick={handleShare}
              aria-label="Chia sẻ"
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition active:scale-95 ${BTN_OUTLINE}`}
            >
              <Share2 size={16} />
            </button>
          </div>

          <button
            onClick={() => handleCopy(inviteLink, "link")}
            className={`mt-3 flex h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-semibold transition active:scale-[0.98] ${
              copiedLink ? "bg-emerald-500 text-white" : BTN_PRIMARY
            }`}
          >
            {copiedLink ? <Check size={16} /> : <Copy size={16} />}
            {copiedLink ? "Đã sao chép link" : "Sao chép link mời"}
          </button>

          <div className="mt-3 grid grid-cols-3 gap-2">
            <SocialShareButton
              icon="Z"
              label="Zalo"
              color="bg-[#0068FF]"
              onClick={shareZalo}
            />
            <SocialShareButton
              icon="f"
              label="Facebook"
              color="bg-[#1877F2]"
              onClick={shareFacebook}
            />
            <SocialShareButton
              icon="✈"
              label="Telegram"
              color="bg-[#229ED9]"
              onClick={shareTelegram}
            />
          </div>

          <div className="mt-3 flex items-center justify-between text-xs font-semibold">
            <button
              onClick={() => setShowQr(true)}
              className="flex items-center gap-1.5 text-[#3478F6]"
            >
              <QrCode size={14} />
              Hiện mã QR
            </button>
            <button
              onClick={() => setShowGuide(true)}
              className={`flex items-center gap-1.5 ${MUTED}`}
            >
              <HelpCircle size={14} />
              Cách hoạt động
            </button>
          </div>
        </Card>

        {/* Số liệu: một khối, hai cột */}
        <Card className="grid grid-cols-2 divide-x divide-slate-100 !p-0 dark:divide-white/10">
          <div className="p-4">
            <p className={`flex items-center gap-1 text-xs font-semibold ${MUTED}`}>
              <Users size={12} /> Đã giới thiệu
            </p>
            <p className="mt-1 text-2xl font-bold">{referredUsers.length}</p>
          </div>
          <div className="p-4">
            <p className={`flex items-center gap-1 text-xs font-semibold ${MUTED}`}>
              <Coins size={12} /> Tổng hoa hồng
            </p>
            <p className="mt-1 text-2xl font-bold text-amber-500">
              {formatCoins(totalCommission)}
              <span className="ml-0.5 text-base">đ</span>
            </p>
          </div>
        </Card>

        {/* Top 3 */}
        {topReferrals.length > 0 && (
          <Card>
            <SectionTitle>
              <span className="flex items-center gap-1.5">
                <Trophy size={14} className="text-amber-500" />
                Top bạn kiếm nhiều nhất
              </span>
            </SectionTitle>

            <div className="grid grid-cols-3 gap-2">
              {topReferrals.map((u, idx) => {
                const rank = idx + 1;
                const bgColors = {
                  1: "border-amber-300 bg-amber-50 dark:border-amber-400/40 dark:bg-amber-400/10",
                  2: "border-slate-300 bg-slate-100 dark:border-slate-300/30 dark:bg-slate-300/10",
                  3: "border-orange-300 bg-orange-50 dark:border-orange-400/30 dark:bg-orange-400/10",
                };
                const textColors = {
                  1: "text-amber-700 dark:text-amber-300",
                  2: "text-slate-700 dark:text-slate-200",
                  3: "text-orange-700 dark:text-orange-300",
                };
                const icons = {
                  1: <Crown size={15} className="text-amber-500" />,
                  2: <Trophy size={15} className="text-slate-400" />,
                  3: <Trophy size={15} className="text-orange-500" />,
                };
                return (
                  <div
                    key={u.id}
                    className={`flex flex-col items-center rounded-xl border p-2.5 ${bgColors[rank]}`}
                  >
                    <div className="mb-1 flex h-5 items-center justify-center">
                      {icons[rank]}
                    </div>
                    <Avatar
                      src={u.avatar_url}
                      name={u.username}
                      size="h-9 w-9"
                      text="text-sm"
                    />
                    <p
                      className={`mt-2 w-full truncate text-center text-[11px] font-bold ${textColors[rank]}`}
                    >
                      {u.username || "Người dùng"}
                    </p>
                    <div className="mt-0.5 flex items-center gap-0.5 text-amber-500">
                      <Coins size={10} />
                      <span className="text-[10px] font-black">
                        {formatCoins(u.totalCommission)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        )}

        {/* Hoa hồng 7 ngày: chỉ hiện khi đã có hoa hồng, tránh khối trống */}
        {weekCommission > 0 && (
          <Card>
            <SectionTitle
              right={
                todayCommission > 0
                  ? `+${formatCoins(todayCommission)} hôm nay`
                  : undefined
              }
            >
              Hoa hồng 7 ngày qua
            </SectionTitle>

            <div className="flex items-end justify-between gap-2">
              {commissionByDay.map((d, i) => {
                const heightPx =
                  d.total === 0
                    ? 4
                    : Math.max(10, Math.round((d.total / maxCommission) * 72));
                return (
                  <div key={i} className="flex flex-1 flex-col items-center gap-1">
                    <span
                      className={`text-[10px] font-semibold ${
                        d.total > 0
                          ? "text-slate-700 dark:text-white/80"
                          : "text-transparent"
                      }`}
                    >
                      {d.total}
                    </span>
                    <div className="flex h-[72px] w-full items-end justify-center">
                      <div
                        className={`w-4 rounded-md ${
                          d.isToday
                            ? "bg-[#3478F6]"
                            : d.total > 0
                            ? "bg-slate-400 dark:bg-white/60"
                            : "bg-slate-200 dark:bg-white/15"
                        }`}
                        style={{ height: `${heightPx}px` }}
                      />
                    </div>
                    <span
                      className={`text-[10px] ${
                        d.isToday ? "font-bold text-[#3478F6]" : DIM
                      }`}
                    >
                      {d.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </Card>
        )}

        {loading ? (
          <div className="flex justify-center py-8">
            <Loader2 size={20} className="animate-spin text-slate-300 dark:text-white/30" />
          </div>
        ) : (
          <>
            {/* Người đã giới thiệu */}
            <Card>
              <SectionTitle right={referredUsers.length}>
                Người đã giới thiệu
              </SectionTitle>

              {referredUsers.length === 0 ? (
                <p className={`py-4 text-center text-xs ${DIM}`}>
                  Chưa có ai dùng mã của bạn.
                </p>
              ) : (
                <div className="space-y-3">
                  {referredUsers.map((u) => (
                    <div
                      key={u.id}
                      className={`flex items-center justify-between border-b pb-3 last:border-0 last:pb-0 ${DIVIDER}`}
                    >
                      <div className="flex items-center gap-2.5">
                        <Avatar
                          src={u.avatar_url}
                          name={u.username}
                          size="h-9 w-9"
                          text="text-xs"
                        />
                        <div>
                          <p className="text-[13px] font-semibold">
                            {u.username || "Người dùng"}
                          </p>
                          <p className={`text-[10px] ${DIM}`}>
                            {new Date(u.created_at).toLocaleDateString("vi-VN")}
                          </p>
                        </div>
                      </div>
                      <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                        +{formatCoins(commissionByUser[u.id] || 0)}đ
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            {/* Lịch sử hoa hồng */}
            <Card>
              <SectionTitle right={commissions.length}>
                Lịch sử hoa hồng
              </SectionTitle>

              {commissions.length === 0 ? (
                <p className={`py-4 text-center text-xs ${DIM}`}>
                  Chưa có hoa hồng nào.
                </p>
              ) : (
                <div className="space-y-3">
                  {commissions.map((c) => (
                    <div
                      key={c.id}
                      className={`flex items-center justify-between border-b pb-3 last:border-0 last:pb-0 ${DIVIDER}`}
                    >
                      <div>
                        <p className="text-[13px] font-semibold">
                          {nameMap[c.referred_id] || "Người dùng"} ·{" "}
                          {c.source_amount}đ
                        </p>
                        <p className={`text-[10px] ${DIM}`}>
                          {new Date(c.created_at).toLocaleString("vi-VN")}
                        </p>
                      </div>
                      <span className="text-sm font-bold text-amber-500">
                        +{c.commission}đ
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </>
        )}
      </main>

      {/* Modal QR */}
      {showQr && (
        <div
          onClick={() => setShowQr(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-2xl dark:border-white/[0.12] dark:bg-[#161616]"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold">Mã QR giới thiệu</h3>
              <button
                onClick={() => setShowQr(false)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-white/10"
              >
                <X size={18} />
              </button>
            </div>

            <p className={`mt-2 text-xs ${MUTED}`}>
              Cho bạn bè quét mã này để đăng ký và nhận 200 Coin
            </p>

            <div className="mt-4 flex justify-center">
              <img
                src={qrUrl}
                alt="QR Code"
                className="h-60 w-60 rounded-xl border-[10px] border-white bg-white"
              />
            </div>

            <p className="mt-3 text-sm font-bold tracking-[0.2em]">
              {referralCode}
            </p>

            <button
              onClick={() => handleCopy(inviteLink, "link")}
              className={`mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-semibold ${BTN_PRIMARY}`}
            >
              {copiedLink ? <Check size={16} /> : <Copy size={16} />}
              {copiedLink ? "Đã sao chép" : "Sao chép link"}
            </button>
          </div>
        </div>
      )}

      {/* Modal hướng dẫn */}
      {showGuide && (
        <div
          onClick={() => setShowGuide(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-white/[0.12] dark:bg-[#161616]"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold">Cách mời bạn bè</h3>
              <button
                onClick={() => setShowGuide(false)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-white/10"
              >
                <X size={18} />
              </button>
            </div>

            <div className="mt-4 space-y-2">
              <StepRow number="1" text="Chia sẻ mã hoặc link cho bạn bè" />
              <StepRow
                number="2"
                text="Bạn của bạn nhập mã khi đăng ký → +200 Coin"
              />
              <StepRow
                number="3"
                text="Bạn nhận 15% Coin từ mỗi nhiệm vụ họ hoàn thành"
              />
            </div>

            <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 dark:border-amber-400/30 dark:bg-amber-400/10">
              <p className="text-[11px] leading-5 text-amber-700 dark:text-amber-200">
                💡 <b>Mẹo:</b> Chia sẻ link lên Facebook, Zalo, Telegram để có
                nhiều người đăng ký hơn.
              </p>
            </div>

            <button
              onClick={() => setShowGuide(false)}
              className={`mt-4 h-11 w-full rounded-xl text-sm font-semibold ${BTN_PRIMARY}`}
            >
              Đã hiểu
            </button>
          </div>
        </div>
      )}

      <BottomNav />
    </div>
  );
}
