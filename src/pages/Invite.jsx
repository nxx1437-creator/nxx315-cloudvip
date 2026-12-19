import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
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
  ArrowLeft,
  Gift,
  Star,
} from "lucide-react";

import useSession from "../hooks/useSession.js";
import useProfile from "../hooks/useProfile.js";
import { supabase } from "../lib/supabaseClient.js";
import BottomNav from "../components/BottomNav.jsx";

const formatCoins = (v) => Number(v || 0).toLocaleString("vi-VN");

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
      className={`${size} ${text} flex shrink-0 items-center justify-center rounded-full bg-white/10 font-bold text-white/70`}
    >
      {initial}
    </div>
  );
}

// Khối bo tròn viền mảnh, kiểu Krea
function Card({ className = "", children }) {
  return (
    <div
      className={`rounded-[28px] border border-white/[0.14] bg-white/[0.02] p-5 ${className}`}
    >
      {children}
    </div>
  );
}

function StepRow({ number, text }) {
  return (
    <div className="flex items-center gap-3.5 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3.5">
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/30 text-xs font-bold text-white">
        {number}
      </span>
      <p className="text-sm font-medium leading-5 text-white/80">{text}</p>
    </div>
  );
}

function SocialShareButton({ icon, label, color, onClick }) {
  return (
    <button
      onClick={onClick}
      className="flex flex-1 flex-col items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.03] py-3.5 transition active:scale-95 hover:border-white/25"
    >
      <span
        className={`flex h-9 w-9 items-center justify-center rounded-full ${color}`}
      >
        {icon}
      </span>
      <span className="text-[11px] font-semibold text-white/80">{label}</span>
    </button>
  );
}

export default function Invite() {
  const navigate = useNavigate();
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
    // Bọc "dark" để cả BottomNav dùng giao diện tối giống ảnh mẫu
    <div className="dark min-h-screen bg-[#111111] pb-32 text-white">
      {/* Header: nút tròn + viên thuốc trắng ở giữa */}
      <header className="mx-auto flex max-w-md items-center justify-between px-5 pt-5">
        <button
          type="button"
          aria-label="Quay lại"
          onClick={() => navigate(-1)}
          className="flex h-12 w-12 items-center justify-center rounded-full border border-white/20 text-white transition active:scale-95"
        >
          <ArrowLeft size={20} />
        </button>
        <span className="rounded-full bg-white px-7 py-3 text-sm font-semibold text-black">
          Mời bạn bè
        </span>
        <button
          type="button"
          aria-label="Hướng dẫn"
          onClick={() => setShowGuide(true)}
          className="flex h-12 w-12 items-center justify-center rounded-full border border-white/20 text-white transition active:scale-95"
        >
          <HelpCircle size={20} />
        </button>
      </header>

      <main className="mx-auto max-w-md space-y-6 px-5 pt-6">
        {/* Banner ưu đãi (giống khung 70% OFF) */}
        <section
          className="relative overflow-hidden rounded-[28px] border border-white/[0.14] p-6"
          style={{
            backgroundImage:
              "radial-gradient(120% 90% at 85% 10%, rgba(59,130,246,0.45) 0%, rgba(17,24,39,0) 60%), linear-gradient(180deg, #0b1220 0%, #101826 55%, #161310 100%)",
          }}
        >
          <Gift
            size={84}
            strokeWidth={1.6}
            className="absolute right-5 top-5 text-white"
          />
          <Star
            size={76}
            strokeWidth={1.6}
            className="absolute bottom-24 left-4 text-white"
          />
          <p className="max-w-[210px] text-[40px] font-semibold uppercase leading-[1.05] tracking-tight">
            +200 Coin cho bạn bè
          </p>
          <p className="mt-16 text-right text-[40px] font-semibold uppercase leading-[1.05] tracking-tight">
            15% hoa hồng
            <br />
            mãi mãi
          </p>
          <button
            onClick={() => handleCopy(inviteLink, "link")}
            className="mt-8 flex h-14 w-full items-center justify-center gap-2 rounded-full bg-white text-base font-semibold text-black transition active:scale-[0.98]"
          >
            {copiedLink ? <Check size={18} /> : <Copy size={18} />}
            {copiedLink ? "Đã sao chép link" : "Sao chép link mời"}
          </button>
        </section>

        {/* Tiêu đề lớn, chữ trắng + xám + viên xanh lá */}
        <section className="px-1 text-center">
          <p className="text-sm font-semibold text-[#2f7cf6]">
            Giới thiệu bạn bè là gì?
          </p>
          <h1 className="mt-5 text-[34px] font-semibold leading-[1.12] tracking-tight text-white">
            Mời bạn — họ nhận 200 Coin ngay khi đăng ký
          </h1>
          <p className="mt-2 text-[34px] font-semibold leading-[1.12] tracking-tight text-white/40">
            Bạn ăn 15% hoa hồng từ mỗi nhiệm vụ họ hoàn thành, mọi thứ diễn ra
            <span className="ml-2 inline-flex items-center gap-1.5 rounded-full bg-[#143d22] px-3 py-0.5 align-middle text-[#3ddc6a]">
              <Check size={22} strokeWidth={3} className="rounded-full bg-[#3ddc6a] p-0.5 text-[#143d22]" />
              tự động
            </span>
            .
          </p>
        </section>

        {/* Số liệu lớn */}
        <section className="grid grid-cols-1 gap-2 px-1 text-center">
          <p className="text-[56px] font-semibold leading-[1.05] tracking-tight">
            {referredUsers.length} bạn bè
            <br />
            đã tham gia
          </p>
          <p className="text-[56px] font-semibold leading-[1.05] tracking-tight text-[#1ea1f2]">
            {formatCoins(totalCommission)}đ
          </p>
          <p className="text-sm text-white/45">Tổng hoa hồng bạn đã nhận</p>
        </section>

        {/* Mã giới thiệu + link */}
        <Card>
          <p className="text-sm text-white/45">
            Mã giới thiệu <span className="font-bold text-white">của bạn</span>
          </p>
          <div className="mt-3 flex items-center gap-3">
            <div className="flex-1 rounded-2xl border border-dashed border-white/30 py-4 text-center">
              <span className="text-2xl font-semibold tracking-[0.25em] text-white">
                {referralCode || "..."}
              </span>
            </div>
            <button
              onClick={() => handleCopy(referralCode, "code")}
              aria-label="Sao chép mã"
              className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-full transition active:scale-95 ${
                copiedCode ? "bg-[#3ddc6a] text-black" : "bg-white text-black"
              }`}
            >
              {copiedCode ? <Check size={20} /> : <Copy size={20} />}
            </button>
          </div>

          <p className="mt-6 text-sm text-white/45">
            Link <span className="font-bold text-white">mời bạn bè</span>
          </p>
          <div className="mt-3 flex items-center gap-3">
            <div className="flex-1 truncate rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-4 text-xs text-white/60">
              {inviteLink}
            </div>
            <button
              onClick={handleShare}
              aria-label="Chia sẻ"
              className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-white/20 text-white transition active:scale-95"
            >
              <Share2 size={20} />
            </button>
          </div>

          <div className="mt-5 grid grid-cols-3 gap-2.5">
            <SocialShareButton
              icon={<span className="text-base font-bold text-white">Z</span>}
              label="Zalo"
              color="bg-[#0068FF]"
              onClick={shareZalo}
            />
            <SocialShareButton
              icon={<span className="text-base font-bold text-white">f</span>}
              label="Facebook"
              color="bg-[#1877F2]"
              onClick={shareFacebook}
            />
            <SocialShareButton
              icon={<span className="text-base font-bold text-white">✈</span>}
              label="Telegram"
              color="bg-[#229ED9]"
              onClick={shareTelegram}
            />
          </div>

          <button
            onClick={() => setShowQr(true)}
            className="mt-4 flex h-14 w-full items-center justify-center gap-2 rounded-full border border-white/20 text-sm font-semibold text-white transition active:scale-[0.98]"
          >
            <QrCode size={16} />
            Hiện mã QR để bạn bè quét
          </button>
        </Card>

        {/* 3 bước */}
        <section className="space-y-2.5">
          <StepRow number="1" text="Chia sẻ mã hoặc link cho bạn bè" />
          <StepRow
            number="2"
            text="Bạn của bạn nhập mã khi đăng ký → +200 Coin"
          />
          <StepRow
            number="3"
            text="Bạn ăn 15% Coin từ mỗi nhiệm vụ họ hoàn thành"
          />
        </section>

        {/* Top 3 */}
        {topReferrals.length > 0 && (
          <Card>
            <p className="mb-4 flex items-center gap-2 text-sm text-white/45">
              <Trophy size={15} className="text-amber-400" />
              <span>
                Top 3 <span className="font-bold text-white">bạn kiếm nhiều nhất</span>
              </span>
            </p>

            <div className="grid grid-cols-3 gap-2.5">
              {topReferrals.map((u, idx) => {
                const rank = idx + 1;
                const bgColors = {
                  1: "border-amber-400/50 bg-amber-400/10",
                  2: "border-slate-300/40 bg-slate-300/10",
                  3: "border-orange-400/40 bg-orange-400/10",
                };
                const textColors = {
                  1: "text-amber-300",
                  2: "text-slate-200",
                  3: "text-orange-300",
                };
                const icons = {
                  1: <Crown size={16} className="text-amber-400" />,
                  2: <Trophy size={16} className="text-slate-300" />,
                  3: <Trophy size={16} className="text-orange-400" />,
                };
                return (
                  <div
                    key={u.id}
                    className={`flex flex-col items-center rounded-2xl border p-3 ${bgColors[rank]}`}
                  >
                    <div className="mb-1 flex h-6 items-center justify-center">
                      {icons[rank]}
                    </div>
                    <Avatar
                      src={u.avatar_url}
                      name={u.username}
                      size="h-10 w-10"
                      text="text-sm"
                    />
                    <p
                      className={`mt-2 w-full truncate text-center text-[11px] font-bold ${textColors[rank]}`}
                    >
                      {u.username || "Người dùng"}
                    </p>
                    <div className="mt-0.5 flex items-center gap-0.5 text-amber-300">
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

        {/* Hoa hồng 7 ngày: thước kẻ + nhãn thứ, giống khung "Tóm tắt" */}
        <Card>
          <p className="text-sm text-white/45">
            Hoa hồng <span className="font-bold text-white">7 ngày qua</span>
          </p>
          <p className="mt-2 text-xl font-semibold leading-snug">
            Hôm nay bạn nhận được {formatCoins(todayCommission)} Coin hoa hồng.
          </p>
          <p className="mt-1 text-sm text-white/40">
            Tổng 7 ngày:{" "}
            {formatCoins(commissionByDay.reduce((s, d) => s + d.total, 0))} Coin
          </p>

          <div
            className="mt-6 flex items-end justify-between gap-2"
            style={{ height: "110px" }}
          >
            {commissionByDay.map((d, i) => {
              const heightPct =
                d.total === 0
                  ? 6
                  : Math.max(14, Math.round((d.total / maxCommission) * 100));
              return (
                <div
                  key={i}
                  className="flex flex-1 flex-col items-center justify-end gap-1.5"
                >
                  <span
                    className={`text-[10px] font-bold ${
                      d.total > 0 ? "text-white/80" : "text-transparent"
                    }`}
                  >
                    {d.total > 0 ? d.total : "0"}
                  </span>
                  <div className="flex w-full flex-1 items-end justify-center">
                    <div
                      className={`w-1.5 rounded-full transition-all ${
                        d.isToday
                          ? "bg-[#1ea1f2]"
                          : d.total > 0
                          ? "bg-white/70"
                          : "bg-white/20"
                      }`}
                      style={{ height: `${heightPct}%`, minHeight: "6px" }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
          <div className="mt-2 flex justify-between gap-2">
            {commissionByDay.map((d, i) => (
              <span
                key={i}
                className={`flex-1 text-center text-sm ${
                  d.isToday ? "font-bold text-white" : "text-white/40"
                }`}
              >
                {d.label}
              </span>
            ))}
          </div>
        </Card>

        {loading ? (
          <div className="flex justify-center py-8">
            <Loader2 size={22} className="animate-spin text-white/30" />
          </div>
        ) : (
          <>
            {/* Người đã giới thiệu */}
            <Card>
              <div className="mb-3 flex items-center justify-between">
                <p className="text-sm text-white/45">
                  Người <span className="font-bold text-white">đã giới thiệu</span>
                </p>
                <span className="text-sm font-semibold text-white/40">
                  {referredUsers.length}
                </span>
              </div>

              {referredUsers.length === 0 ? (
                <p className="py-6 text-center text-sm text-white/40">
                  Chưa có ai dùng mã của bạn.
                </p>
              ) : (
                <div className="space-y-3">
                  {referredUsers.map((u) => (
                    <div
                      key={u.id}
                      className="flex items-center justify-between border-b border-white/10 pb-3 last:border-0 last:pb-0"
                    >
                      <div className="flex items-center gap-3">
                        <Avatar
                          src={u.avatar_url}
                          name={u.username}
                          size="h-10 w-10"
                          text="text-xs"
                        />
                        <div>
                          <p className="text-sm font-semibold text-white">
                            {u.username || "Người dùng"}
                          </p>
                          <p className="text-[11px] text-white/40">
                            {new Date(u.created_at).toLocaleDateString("vi-VN")}
                          </p>
                        </div>
                      </div>
                      <span className="text-sm font-bold text-[#3ddc6a]">
                        +{formatCoins(commissionByUser[u.id] || 0)}đ
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            {/* Lịch sử hoa hồng */}
            <Card>
              <div className="mb-3 flex items-center justify-between">
                <p className="text-sm text-white/45">
                  Lịch sử <span className="font-bold text-white">hoa hồng</span>
                </p>
                <span className="text-sm font-semibold text-white/40">
                  {commissions.length}
                </span>
              </div>

              {commissions.length === 0 ? (
                <p className="py-6 text-center text-sm text-white/40">
                  Chưa có hoa hồng nào.
                </p>
              ) : (
                <div className="space-y-3">
                  {commissions.map((c) => (
                    <div
                      key={c.id}
                      className="flex items-center justify-between border-b border-white/10 pb-3 last:border-0 last:pb-0"
                    >
                      <div>
                        <p className="text-sm font-semibold text-white">
                          {nameMap[c.referred_id] || "Người dùng"} ·{" "}
                          {c.source_amount}đ
                        </p>
                        <p className="text-[11px] text-white/40">
                          {new Date(c.created_at).toLocaleString("vi-VN")}
                        </p>
                      </div>
                      <span className="text-sm font-bold text-[#1ea1f2]">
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-[28px] border border-white/[0.14] bg-[#161616] p-6 text-center shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-white">
                Mã QR giới thiệu
              </h3>
              <button
                onClick={() => setShowQr(false)}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 text-white/70"
              >
                <X size={18} />
              </button>
            </div>

            <p className="mt-2 text-xs text-white/50">
              Cho bạn bè quét mã này để đăng ký và nhận 200 Coin
            </p>

            <div className="mt-4 flex justify-center">
              <img
                src={qrUrl}
                alt="QR Code"
                className="h-60 w-60 rounded-2xl border-[10px] border-white bg-white"
              />
            </div>

            <p className="mt-3 text-sm font-semibold tracking-[0.25em] text-white">
              {referralCode}
            </p>

            <button
              onClick={() => handleCopy(inviteLink, "link")}
              className="mt-4 flex h-14 w-full items-center justify-center gap-2 rounded-full bg-white text-sm font-semibold text-black"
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-[28px] border border-white/[0.14] bg-[#161616] p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-white">
                Cách mời bạn bè
              </h3>
              <button
                onClick={() => setShowGuide(false)}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 text-white/70"
              >
                <X size={18} />
              </button>
            </div>

            <div className="mt-4 space-y-2.5">
              <StepRow number="1" text="Chia sẻ mã hoặc link cho bạn bè" />
              <StepRow
                number="2"
                text="Bạn của bạn nhập mã khi đăng ký → +200 Coin"
              />
              <StepRow
                number="3"
                text="Bạn ăn 15% Coin từ mỗi nhiệm vụ họ làm"
              />
            </div>

            <div className="mt-4 rounded-2xl border border-amber-400/30 bg-amber-400/10 p-3.5">
              <p className="text-xs leading-5 text-amber-200">
                💡 <b>Mẹo:</b> Chia sẻ link lên Facebook, Zalo, Telegram để có
                nhiều người đăng ký hơn.
              </p>
            </div>

            <button
              onClick={() => setShowGuide(false)}
              className="mt-4 h-14 w-full rounded-full bg-white text-sm font-semibold text-black"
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
