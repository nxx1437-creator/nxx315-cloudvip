// src/pages/WithdrawBank.jsx — Rút Coin về Ngân hàng (/withdraw/bank)
// Giao diện đồng bộ với trang Bảng xếp hạng / trang chủ (khung bo tròn, nhấn vàng, sáng + tối).
// Dùng chung edge function request-withdrawal; thông tin nhận tiền tự điền từ Cài đặt tài khoản.
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  History,
  Coins,
  TrendingUp,
  CalendarDays,
  FileText,
  Info,
  ChevronDown,
  Loader2,
  CheckCircle2,
} from "lucide-react";
import TopHeader from "../components/TopHeader.jsx";
import BottomNav from "../components/BottomNav.jsx";
import { supabase } from "../lib/supabaseClient.js";
import {
  SUPABASE_URL,
  FEE,
  MIN_BANK,
  MAX_AMOUNT,
  MAX_PER_DAY,
  MAX_TIMES_PER_DAY,
  BANKS,
  TOP_BANKS,
  getBankInfo,
  getImageUrl,
  formatMoney,
  startOfServerDay,
} from "../lib/withdrawData.js";

const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;
const QUICK = [10000, 20000, 50000, 100000, 200000, 500000];

const fmt = (n) => Number(n || 0).toLocaleString("vi-VN");
const digits = (s, max) => String(s || "").replace(/\D/g, "").slice(0, max);
const normName = (s) =>
  String(s || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/gi, "d")
    .toUpperCase()
    .replace(/[^A-Z ]/g, "")
    .slice(0, 60);

const LABEL =
  "mb-1.5 block text-[12px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400";
const INPUT =
  "w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-[15.5px] font-semibold text-slate-900 outline-none placeholder:font-normal placeholder:text-slate-400 focus-visible:ring-2 focus-visible:ring-yellow-300 dark:border-white/10 dark:bg-black dark:text-white";
const HINT = "mt-1.5 text-[12.5px] text-slate-500 dark:text-slate-400";

function Card({ className = "", children }) {
  return (
    <section
      className={`rounded-[28px] border border-slate-200 bg-white shadow-sm dark:border-white/10 dark:bg-[#0d1117]/95 dark:shadow-none ${className}`}
    >
      {children}
    </section>
  );
}

/* Thẻ số liệu: icon vàng + nhãn + giá trị */
function Stat({ icon: Icon, label, highlight, className = "", children }) {
  return (
    <Card className={`flex items-center gap-3 p-4 ${highlight ? "border-yellow-400/60" : ""} ${className}`}>
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-yellow-100 text-yellow-600 dark:bg-yellow-300/10 dark:text-yellow-300">
        <Icon size={20} />
      </span>
      <div className="min-w-0">
        <p className="text-[11.5px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          {label}
        </p>
        {children}
      </div>
    </Card>
  );
}

/* Logo ngân hàng trong ô vuông trắng cố định → mọi logo đều cân đối, không bị nhỏ/lệch */
function BankLogo({ bank }) {
  const [failed, setFailed] = useState(false);
  if (!bank) return null;
  return (
    <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-100 bg-white p-1 dark:border-transparent">
      {failed ? (
        <span className="text-[10px] font-black text-slate-600">{bank.code}</span>
      ) : (
        <img
          src={getImageUrl(bank.logo)}
          alt=""
          onError={() => setFailed(true)}
          className="h-full w-full object-contain"
        />
      )}
    </span>
  );
}

function SumRow({ label, children }) {
  return (
    <div className="flex items-start justify-between gap-4 text-[15px]">
      <span className="text-slate-500 dark:text-slate-400">{label}</span>
      <span className="min-w-0 break-words text-right font-bold text-slate-900 dark:text-white">{children}</span>
    </div>
  );
}

export default function WithdrawBank() {
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);
  const [balance, setBalance] = useState(0);
  const [today, setToday] = useState({ count: 0, amount: 0 });
  const [saved, setSaved] = useState(false);

  const [bank, setBank] = useState("");
  const [number, setNumber] = useState("");
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [phone, setPhone] = useState("");
  const [saveInfo, setSaveInfo] = useState(true);

  const [error, setError] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(null); // số tiền vừa gửi yêu cầu

  const load = useCallback(async () => {
    try {
      const {
        data: { user: u },
      } = await supabase.auth.getUser();
      if (!u) return;
      setUser(u);

      const [prof, hist, info] = await Promise.all([
        supabase.from("profiles").select("coins").eq("id", u.id).single(),
        supabase
          .from("withdrawals")
          .select("id, amount, created_at")
          .eq("user_id", u.id)
          .gte("created_at", startOfServerDay().toISOString()),
        supabase.rpc("get_payout_info"),
      ]);

      setBalance(prof.data?.coins || 0);
      const rows = hist.data || [];
      setToday({ count: rows.length, amount: rows.reduce((s, w) => s + (w.amount || 0), 0) });

      const info_ = info.data || null;
      if (info_) {
        setSaved(true);
        setBank((v) => v || info_.bank_code || "");
        setNumber((v) => v || info_.account_number || "");
        setName((v) => v || info_.account_name || "");
      }
    } catch (err) {
      console.error("Load withdraw bank error:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const bankInfo = getBankInfo(bank);
  const amt = Number(amount) || 0;
  const total = amt > 0 ? amt + FEE : 0;
  const after = Math.max(0, balance - total);
  const remaining = Math.max(0, MAX_TIMES_PER_DAY - today.count);
  const maxCanWithdraw = Math.max(0, Math.min(MAX_AMOUNT, balance - FEE, MAX_PER_DAY - today.amount));

  const topBanks = useMemo(() => TOP_BANKS.map((c) => getBankInfo(c)).filter(Boolean), []);

  const validate = () => {
    if (!user) return "Vui lòng đăng nhập.";
    if (!bank) return "Vui lòng chọn ngân hàng.";
    if (number.length < 6) return "Số tài khoản phải từ 6 đến 19 chữ số.";
    if (name.trim().length < 3) return "Nhập tên chủ tài khoản (viết hoa không dấu, tối thiểu 3 ký tự).";
    if (amt < MIN_BANK) return `Số tiền rút tối thiểu ${formatMoney(MIN_BANK)}.`;
    if (amt > MAX_AMOUNT) return `Số tiền rút tối đa ${formatMoney(MAX_AMOUNT)} mỗi lần.`;
    if (total > balance)
      return `Số dư không đủ. Cần ${fmt(total)} Coin (gồm phí ${fmt(FEE)} Coin).`;
    if (today.count >= MAX_TIMES_PER_DAY) return `Bạn đã đạt giới hạn ${MAX_TIMES_PER_DAY} lượt rút/ngày.`;
    if (today.amount + amt > MAX_PER_DAY) return `Vượt giới hạn ${formatMoney(MAX_PER_DAY)}/ngày.`;
    if (!/^[0-9]{10,11}$/.test(phone.trim())) return "SĐT liên hệ không hợp lệ (10–11 số).";
    return "";
  };

  const onContinue = () => {
    const msg = validate();
    setError(msg);
    if (!msg) setConfirmOpen(true);
  };

  const onSubmit = async () => {
    setSubmitting(true);
    setError("");
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session?.access_token) throw new Error("Chưa đăng nhập");

      const res = await fetch(`${SUPABASE_URL}/functions/v1/request-withdrawal`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
          apikey: SUPABASE_ANON_KEY,
        },
        body: JSON.stringify({
          amount: amt,
          method: "bank",
          bank_code: bank,
          account_number: number.trim(),
          account_name: name.trim(),
          contact_phone: phone.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok || data.error) {
        setError(data.error || "Có lỗi xảy ra.");
        setConfirmOpen(false);
        return;
      }

      // Lần đầu: lưu lại thông tin nhận tiền cho các lần rút sau
      if (!saved && saveInfo) {
        try {
          await supabase.rpc("save_payout_info", {
            p_bank_code: bank,
            p_account_number: number.trim(),
            p_account_name: name.trim(),
          });
          setSaved(true);
        } catch (e) {
          console.error("Save payout info error:", e);
        }
      }

      setConfirmOpen(false);
      setDone(data.amount || amt);
      setAmount("");
      setPhone("");
      await load();
    } catch (err) {
      setError(err?.message || "Không thể gửi yêu cầu.");
      setConfirmOpen(false);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f6f8fa] pb-28 dark:bg-[#080c12]">
        <TopHeader />
        <div className="flex items-center justify-center py-24">
          <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f6f8fa] pb-36 font-['Be_Vietnam_Pro',sans-serif] text-slate-900 dark:bg-[#080c12] dark:text-white">
      <TopHeader />

      <main className="mx-auto max-w-md space-y-3 px-4 py-4 md:max-w-2xl">
        {/* Tiêu đề */}
        <div className="flex items-start gap-3">
          <button
            type="button"
            onClick={() => navigate(-1)}
            aria-label="Quay lại"
            className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white shadow-sm dark:border-white/10 dark:bg-[#0d1117]"
          >
            <ArrowLeft size={20} />
          </button>
          <div className="min-w-0 flex-1">
            <h1 className="text-[24px] font-extrabold leading-tight tracking-tight">Rút về Ngân hàng</h1>
            <p className="mt-0.5 text-[14px] leading-snug text-slate-500 dark:text-slate-400">
              Quy đổi Coin sang tiền mặt về tài khoản ngân hàng.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate("/withdraw/history")}
            aria-label="Lịch sử giao dịch"
            className="mt-0.5 flex h-10 shrink-0 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 text-[13px] font-bold shadow-sm dark:border-white/10 dark:bg-[#0d1117]"
          >
            <History size={16} /> Lịch sử
          </button>
        </div>

        {/* Thông số: số dư rộng, 2 ô nhỏ bên dưới */}
        <Stat icon={Coins} label="Số dư khả dụng" highlight>
          <p className="flex flex-wrap items-baseline gap-x-2">
            <span className="text-[28px] font-black leading-tight text-amber-600 dark:text-yellow-300">
              {fmt(balance)} Coin
            </span>
            <span className="text-[13.5px] text-slate-500 dark:text-slate-400">(≈ {fmt(balance)}đ)</span>
          </p>
        </Stat>
        <div className="grid grid-cols-2 gap-3">
          <Stat icon={TrendingUp} label="Tỉ giá" className="!gap-2.5 !p-3.5">
            <p className="text-[17px] font-black leading-tight">1 Coin = 1đ</p>
          </Stat>
          <Stat icon={CalendarDays} label="Lượt rút hôm nay" className="!gap-2.5 !p-3.5">
            <p className="text-[17px] font-black leading-tight">
              {remaining}/{MAX_TIMES_PER_DAY}{" "}
              <span className="text-[12.5px] font-medium text-slate-500 dark:text-slate-400">còn lại</span>
            </p>
          </Stat>
        </div>

        {/* Thành công */}
        {done != null && (
          <Card className="border-emerald-400/50 p-4">
            <p className="flex items-center gap-2 text-[16px] font-extrabold text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 size={20} /> Đã gửi yêu cầu rút {formatMoney(done)}
            </p>
            <p className="mt-1 text-[14px] text-slate-600 dark:text-slate-300">
              Yêu cầu sẽ được hệ thống duyệt và chuyển tiền trong vòng 24 giờ. Theo dõi trong Lịch sử giao dịch.
            </p>
          </Card>
        )}

        {/* Thông tin nhận tiền đã lưu / chưa lưu */}
        {!saved ? (
          <button
            type="button"
            onClick={() => navigate("/profile", { state: { screen: "payout" } })}
            className="flex w-full items-center gap-3 rounded-2xl border border-amber-300/60 bg-amber-50 px-4 py-3 text-left transition active:scale-[0.99] dark:border-amber-400/30 dark:bg-amber-400/5"
          >
            <span className="min-w-0 flex-1 text-[13.5px] leading-snug text-slate-700 dark:text-slate-200">
              <b className="block text-[14px] text-amber-700 dark:text-yellow-300">Chưa lưu thông tin nhận tiền</b>
              Lưu trong hồ sơ để tự động điền ở các lần rút sau.
            </span>
            <span className="shrink-0 rounded-lg bg-white px-3 py-1.5 text-[13px] font-bold shadow-sm dark:bg-black">
              Cài đặt
            </span>
          </button>
        ) : (
          <p className="px-1 text-[13px] text-slate-500 dark:text-slate-400">
            Đã tự điền từ thông tin nhận tiền của bạn.{" "}
            <button
              type="button"
              onClick={() => navigate("/profile", { state: { screen: "payout" } })}
              className="font-bold text-amber-600 dark:text-yellow-300"
            >
              Sửa
            </button>
          </p>
        )}

        {/* Form */}
        <Card className="space-y-5 p-5">
          <div>
            <label className={LABEL}>Ngân hàng / ví điện tử</label>
            <div className="relative">
              <select
                value={bank}
                onChange={(e) => setBank(e.target.value)}
                className={`${INPUT} appearance-none pr-11`}
              >
                <option value="">Chọn ngân hàng</option>
                {BANKS.map((b) => (
                  <option key={b.code} value={b.code}>
                    {b.name}
                  </option>
                ))}
              </select>
              <ChevronDown
                size={18}
                className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 dark:text-slate-300"
              />
            </div>

            {/* Lưới 2 cột, ô đều nhau */}
            <div className="mt-3 grid grid-cols-2 gap-2">
              {topBanks.map((b) => {
                const on = bank === b.code;
                return (
                  <button
                    key={b.code}
                    type="button"
                    onClick={() => setBank(b.code)}
                    aria-pressed={on}
                    className={`flex min-w-0 items-center gap-2.5 rounded-xl border px-2.5 py-2 text-left transition active:scale-[0.97] ${
                      on
                        ? "border-yellow-400 bg-yellow-50 ring-1 ring-yellow-300 dark:bg-yellow-300/10"
                        : "border-slate-200 bg-white dark:border-white/10 dark:bg-black"
                    }`}
                  >
                    <BankLogo bank={b} />
                    <span className="min-w-0 flex-1 truncate text-[14px] font-semibold">{b.name}</span>
                    {on && <CheckCircle2 size={16} className="shrink-0 text-amber-500" />}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className={LABEL}>Số tài khoản</label>
            <input
              inputMode="numeric"
              value={number}
              onChange={(e) => setNumber(digits(e.target.value, 19))}
              placeholder="Nhập số tài khoản nhận tiền"
              className={INPUT}
            />
            <p className={HINT}>Từ 6 đến 19 chữ số.</p>
          </div>

          <div>
            <label className={LABEL}>Tên chủ tài khoản</label>
            <input
              value={name}
              onChange={(e) => setName(normName(e.target.value))}
              placeholder="NGUYEN VAN A"
              autoCapitalize="characters"
              className={INPUT}
            />
            <p className={HINT}>Viết hoa không dấu, tối thiểu 3 ký tự.</p>
          </div>

          <div>
            <div className="flex items-end justify-between gap-3">
              <label className={`${LABEL} mb-0`}>Số Coin muốn rút</label>
              <span className="text-[12.5px] text-slate-500 dark:text-slate-400">
                Tối thiểu {fmt(MIN_BANK)} Coin
              </span>
            </div>
            <div className="relative mt-1.5">
              <input
                inputMode="numeric"
                value={amount ? fmt(amount) : ""}
                onChange={(e) => setAmount(digits(e.target.value, 7))}
                placeholder="Nhập số Coin muốn rút"
                className={`${INPUT} pr-16`}
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg bg-yellow-300 px-2.5 py-1 text-[12.5px] font-extrabold text-slate-900">
                Coin
              </span>
            </div>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {QUICK.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => setAmount(String(q))}
                  className={`rounded-lg border px-2.5 py-1.5 text-[13px] font-semibold transition active:scale-95 ${
                    amt === q
                      ? "border-yellow-400 bg-yellow-50 dark:bg-yellow-300/10"
                      : "border-slate-200 dark:border-white/10"
                  }`}
                >
                  {fmt(q)}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setAmount(String(maxCanWithdraw))}
                disabled={maxCanWithdraw < MIN_BANK}
                className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-[13px] font-bold text-amber-600 transition active:scale-95 disabled:opacity-40 dark:border-white/10 dark:text-yellow-300"
              >
                Tối đa
              </button>
            </div>
            <p className={HINT}>
              Tương đương {fmt(amt)}đ · Phí rút {fmt(FEE)} Coin.
            </p>
          </div>

          <div>
            <label className={LABEL}>SĐT liên hệ</label>
            <input
              inputMode="numeric"
              value={phone}
              onChange={(e) => setPhone(digits(e.target.value, 11))}
              placeholder="Số điện thoại để admin liên hệ khi cần"
              className={INPUT}
            />
          </div>

          {!saved && (
            <label className="flex items-center gap-2.5 text-[14px] font-semibold">
              <input
                type="checkbox"
                checked={saveInfo}
                onChange={(e) => setSaveInfo(e.target.checked)}
                className="h-4 w-4 accent-yellow-400"
              />
              Lưu thông tin nhận tiền cho lần sau
            </label>
          )}

          {error && (
            <p className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-[14px] font-semibold text-rose-600 dark:bg-rose-500/10 dark:text-rose-300">
              {error}
            </p>
          )}

          <button
            type="button"
            onClick={onContinue}
            className="w-full rounded-2xl bg-yellow-300 py-3.5 text-[16.5px] font-extrabold text-slate-900 shadow-sm transition active:scale-[0.98]"
          >
            Tiếp tục rút tiền
          </button>
        </Card>

        {/* Tóm tắt giao dịch */}
        <Card className="space-y-3 p-5">
          <h2 className="flex items-center gap-2 text-[16px] font-extrabold">
            <FileText size={18} className="text-amber-500" /> Tóm tắt giao dịch
          </h2>
          <SumRow label="Phương thức">Rút về Ngân hàng</SumRow>
          <SumRow label="Ngân hàng">{bankInfo ? bankInfo.name : "Chưa chọn"}</SumRow>
          <SumRow label="Tài khoản nhận">
            {number ? (
              <>
                {number}
                {name ? <span className="block text-[12.5px] font-semibold opacity-70">{name}</span> : null}
              </>
            ) : (
              "—"
            )}
          </SumRow>
          <div className="border-t border-slate-100 dark:border-white/10" />
          <SumRow label="Số Coin rút">{fmt(amt)} Coin</SumRow>
          <SumRow label="Phí rút">{fmt(FEE)} Coin</SumRow>
          <SumRow label="Số dư sau rút">{fmt(after)} Coin</SumRow>
          <div className="flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-3 dark:bg-black">
            <span className="text-[14.5px] font-bold text-slate-500 dark:text-slate-400">Thực nhận</span>
            <span className="text-[21px] font-black text-emerald-600 dark:text-emerald-400">{fmt(amt)} VNĐ</span>
          </div>
        </Card>

        {/* Lưu ý */}
        <Card className="p-5">
          <h2 className="mb-3 flex items-center gap-2 text-[16px] font-extrabold">
            <Info size={18} className="text-amber-500" /> Lưu ý quan trọng
          </h2>
          <ul className="space-y-2.5 text-[14.5px] leading-6 text-slate-600 dark:text-slate-300">
            {[
              <>Kiểm tra kỹ <b className="text-slate-900 dark:text-white">số tài khoản</b> và <b className="text-slate-900 dark:text-white">tên chủ thẻ</b> (viết hoa không dấu) trước khi xác nhận để tránh sai sót.</>,
              <>Mỗi tài khoản được rút tối đa <b className="text-slate-900 dark:text-white">{MAX_TIMES_PER_DAY} lượt/ngày</b> (còn <b className="text-slate-900 dark:text-white">{remaining}/{MAX_TIMES_PER_DAY}</b> lượt) và tối đa {formatMoney(MAX_PER_DAY)}/ngày.</>,
              <>Mỗi lần rút tối thiểu {formatMoney(MIN_BANK)}, mất phí {fmt(FEE)} Coin. Yêu cầu được hệ thống duyệt trong vòng 24 giờ.</>,
              <>Nếu nhập sai thông tin khi đơn còn ở trạng thái <b className="text-slate-900 dark:text-white">Chờ duyệt</b>, bạn có thể tự hủy trong mục{" "}<button type="button" onClick={() => navigate("/withdraw/history")} className="font-bold text-amber-600 dark:text-yellow-300">Lịch sử giao dịch</button>.</>,
            ].map((t, i) => (
              <li key={i} className="flex gap-3">
                <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-yellow-400" />
                <span>{t}</span>
              </li>
            ))}
          </ul>
        </Card>
      </main>

      {/* Xác nhận */}
      {confirmOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-3 sm:items-center">
          <div className="w-full max-w-md space-y-3 rounded-[28px] border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-[#0d1117]">
            <h3 className="text-[19px] font-extrabold">Xác nhận rút tiền</h3>
            <SumRow label="Ngân hàng">{bankInfo?.name}</SumRow>
            <SumRow label="Số tài khoản">{number}</SumRow>
            <SumRow label="Chủ tài khoản">{name}</SumRow>
            <SumRow label="Số Coin rút">{fmt(amt)} Coin</SumRow>
            <SumRow label="Phí rút">{fmt(FEE)} Coin</SumRow>
            <SumRow label="Thực nhận">
              <span className="text-emerald-600 dark:text-emerald-400">{fmt(amt)} VNĐ</span>
            </SumRow>
            <div className="grid grid-cols-2 gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                disabled={submitting}
                className="rounded-2xl border border-slate-200 py-3 text-[15.5px] font-bold dark:border-white/10"
              >
                Kiểm tra lại
              </button>
              <button
                type="button"
                onClick={onSubmit}
                disabled={submitting}
                className="flex items-center justify-center gap-2 rounded-2xl bg-yellow-300 py-3 text-[15.5px] font-extrabold text-slate-900 disabled:opacity-60"
              >
                {submitting && <Loader2 size={16} className="animate-spin" />}
                Xác nhận rút
              </button>
            </div>
          </div>
        </div>
      )}

      {!confirmOpen && <BottomNav />}
    </div>
  );
}
