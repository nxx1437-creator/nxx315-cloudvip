import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  X,
  Banknote,
  History,
  Headphones,
  Wallet as WalletIcon,
  ChevronRight,
  ArrowRight,
  Receipt,
  Percent,
  Loader2,
  CheckCircle2,
} from "lucide-react";
import { supabase } from "../lib/supabaseClient.js";
import {
  SUPABASE_URL,
  FEE,
  MAX_AMOUNT,
  MAX_PER_DAY,
  MAX_TIMES_PER_DAY,
  MIN_WALLET,
  WALLETS,
  formatMoney,
  getImageUrl,
  startOfServerDay,
} from "../lib/withdrawData.js";

const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

const RED = "#ED1F27";
const YELLOW = "#FFD62F";
const QUICK = [10000, 20000, 50000, 100000];

const fmt = (n) => Number(n || 0).toLocaleString("vi-VN");
const digits = (s, max) => String(s || "").replace(/\D/g, "").slice(0, max);

function WalletLogo({ w }) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <span
        className="flex h-9 w-9 items-center justify-center rounded-full text-[12px] font-black text-white"
        style={{ background: w.color }}
      >
        {w.name.slice(0, 2)}
      </span>
    );
  }
  return (
    <img
      src={getImageUrl(w.logo)}
      alt=""
      onError={() => setFailed(true)}
      className="h-9 w-9 rounded-xl object-contain"
    />
  );
}

function Row({ label, children, onClick }) {
  const Tag = onClick ? "button" : "div";
  return (
    <Tag
      type={onClick ? "button" : undefined}
      onClick={onClick}
      className="flex w-full items-center gap-3 border-t border-slate-200 px-5 py-4 text-left"
    >
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] text-slate-400">{label}</span>
        {children}
      </span>
      {onClick && <ChevronRight size={22} className="shrink-0 text-slate-400" />}
    </Tag>
  );
}

const FIELD =
  "mt-0.5 w-full bg-transparent text-[19px] font-medium text-slate-900 outline-none placeholder:text-[19px] placeholder:font-normal placeholder:text-slate-300";

export default function Withdraw() {
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);
  const [balance, setBalance] = useState(0);
  const [withdrawals, setWithdrawals] = useState([]);

  const [wallet, setWallet] = useState("momo");
  const [amount, setAmount] = useState("");
  const [account, setAccount] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [useMax, setUseMax] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const loadData = async () => {
    try {
      const {
        data: { user: u },
      } = await supabase.auth.getUser();
      if (!u) return;
      setUser(u);

      const { data: prof } = await supabase.from("profiles").select("coins").eq("id", u.id).single();
      setBalance(prof?.coins || 0);

      const { data: hist } = await supabase
        .from("withdrawals")
        .select("id, amount, created_at")
        .eq("user_id", u.id)
        .gte("created_at", startOfServerDay().toISOString());
      setWithdrawals(hist || []);
    } catch (err) {
      console.error("Load error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const today = useMemo(
    () => ({ count: withdrawals.length, amount: withdrawals.reduce((s, w) => s + (w.amount || 0), 0) }),
    [withdrawals]
  );

  const amt = Number(amount) || 0;
  const maxCan = Math.max(0, Math.min(MAX_AMOUNT, balance - FEE, MAX_PER_DAY - today.amount));
  const remaining = Math.max(0, MAX_TIMES_PER_DAY - today.count);
  const current = WALLETS.find((w) => w.id === wallet);

  const toggleMax = () => {
    const next = !useMax;
    setUseMax(next);
    if (next) setAmount(String(maxCan));
  };

  const handleSubmit = async () => {
    setError("");
    setSuccess("");
    const total = amt + FEE;

    if (!user) return setError("Vui lòng đăng nhập.");
    if (amt < MIN_WALLET) return setError(`Số tiền tối thiểu ${formatMoney(MIN_WALLET)}.`);
    if (amt > MAX_AMOUNT) return setError(`Số tiền tối đa ${formatMoney(MAX_AMOUNT)}.`);
    if (total > balance)
      return setError(`Số dư không đủ. Cần ${formatMoney(total)} (gồm phí ${formatMoney(FEE)}).`);
    if (today.count >= MAX_TIMES_PER_DAY) return setError(`Đã đạt ${MAX_TIMES_PER_DAY} lần rút/ngày.`);
    if (today.amount + amt > MAX_PER_DAY) return setError(`Vượt giới hạn ${formatMoney(MAX_PER_DAY)}/ngày.`);
    if (account.trim().length < 6) return setError("Số tài khoản ví không hợp lệ.");
    if (name.trim().length < 3) return setError("Nhập tên chủ ví.");
    if (!/^[0-9]{10,11}$/.test(phone.trim())) return setError("SĐT liên hệ không hợp lệ.");

    setSubmitting(true);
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
          method: wallet,
          bank_code: null,
          account_number: account.trim(),
          account_name: name.trim(),
          contact_phone: phone.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok || data.error) {
        setError(data.error || "Có lỗi xảy ra.");
        return;
      }
      setSuccess(`Đã gửi yêu cầu rút ${formatMoney(data.amount)}. Vui lòng chờ trong 24h.`);
      setAmount("");
      setUseMax(false);
      await loadData();
    } catch (err) {
      setError(err?.message || "Không thể gửi yêu cầu.");
    } finally {
      setSubmitting(false);
    }
  };

  if (!loading && !user) {
    return (
      <div
        className="flex min-h-screen flex-col items-center justify-center px-6 text-center text-white"
        style={{ background: RED }}
      >
        <h2 className="text-xl font-bold">Vui lòng đăng nhập</h2>
        <button
          onClick={() => navigate("/login")}
          className="mt-5 rounded-2xl px-8 py-3 font-bold text-slate-900"
          style={{ background: YELLOW }}
        >
          Đăng nhập
        </button>
      </div>
    );
  }

  const TABS = [
    { label: "Rút tiền", icon: Banknote, active: true },
    { label: "Lịch sử", icon: History, to: "/withdraw/history" },
    { label: "Hỗ trợ", icon: Headphones, to: "/support" },
  ];

  return (
    <div
      className="flex min-h-screen flex-col font-['Be_Vietnam_Pro',sans-serif]"
      style={{ background: RED, paddingTop: "env(safe-area-inset-top, 0px)" }}
    >
      {/* Tiêu đề + nút đóng */}
      <div className="flex items-center justify-between px-5 pb-5 pt-6">
        <h1 className="text-[26px] font-extrabold tracking-tight text-white">Rút tiền</h1>
        <button
          type="button"
          onClick={() => navigate(-1)}
          aria-label="Đóng"
          className="flex h-[52px] w-[52px] items-center justify-center rounded-full bg-white/20 text-white active:scale-95"
        >
          <X size={26} />
        </button>
      </div>

      {/* Tab */}
      <div className="flex items-center gap-1 px-4 pb-4">
        {TABS.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.label}
              type="button"
              onClick={() => t.to && navigate(t.to)}
              className={`flex items-center gap-2 px-3 pb-2 text-[18px] font-bold text-white ${
                t.active ? "border-b-[3px] border-white" : "opacity-95"
              }`}
            >
              <Icon size={22} />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Thẻ trắng */}
      <div className="mx-3 mb-3 flex flex-1 flex-col rounded-[28px] bg-white pb-5 pt-5">
        {/* Phương thức */}
        <div className="mx-5 grid grid-cols-2 rounded-full bg-slate-200/70 p-1.5">
          <button
            type="button"
            className="rounded-full bg-white py-3 text-[17px] font-semibold text-slate-900 shadow"
          >
            Ví điện tử
          </button>
          <button
            type="button"
            onClick={() => navigate("/withdraw/bank")}
            className="rounded-full py-3 text-[17px] font-semibold text-slate-600"
          >
            Ngân hàng
          </button>
        </div>

        {/* Chọn ví */}
        <div className="mt-4 grid grid-cols-2">
          {WALLETS.map((w) => {
            const on = wallet === w.id;
            return (
              <button
                key={w.id}
                type="button"
                onClick={() => setWallet(w.id)}
                className="flex flex-col items-center gap-2 py-3 active:scale-[0.98]"
              >
                <WalletLogo w={w} />
                <span
                  className={`border-b-2 px-1 pb-0.5 text-[18px] ${
                    on ? "border-amber-400 font-bold text-slate-900" : "border-transparent text-slate-500"
                  }`}
                >
                  {w.name}
                </span>
              </button>
            );
          })}
        </div>

        {/* Các dòng nhập */}
        <div className="mt-2">
          <Row label="Số tiền rút (đ)">
            <input
              inputMode="numeric"
              value={amount ? fmt(amount) : ""}
              onChange={(e) => {
                setUseMax(false);
                setAmount(digits(e.target.value, 7));
              }}
              placeholder={`Tối thiểu ${fmt(MIN_WALLET)}`}
              className={FIELD}
            />
            <span className="mt-2 flex flex-wrap gap-1.5">
              {QUICK.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => {
                    setUseMax(false);
                    setAmount(String(q));
                  }}
                  className={`rounded-full border px-3 py-1 text-[14px] font-semibold ${
                    amt === q ? "border-amber-400 bg-amber-50 text-slate-900" : "border-slate-200 text-slate-600"
                  }`}
                >
                  {fmt(q)}
                </button>
              ))}
            </span>
          </Row>

          <Row label={`SĐT ví ${current?.name || ""}`}>
            <input
              inputMode="numeric"
              value={account}
              onChange={(e) => setAccount(digits(e.target.value, 19))}
              placeholder="Nhập số tài khoản ví"
              className={FIELD}
            />
          </Row>

          <Row label="Tên chủ ví">
            <input
              value={name}
              onChange={(e) => setName(e.target.value.slice(0, 60))}
              placeholder="Nhập tên chủ ví"
              className={FIELD}
            />
          </Row>

          <Row label="SĐT liên hệ">
            <input
              inputMode="numeric"
              value={phone}
              onChange={(e) => setPhone(digits(e.target.value, 11))}
              placeholder="Để admin liên hệ khi cần"
              className={FIELD}
            />
          </Row>

          <Row label="Số dư khả dụng" onClick={() => navigate("/wallet")}>
            <span className="mt-0.5 block text-[19px] font-medium text-slate-900">
              {loading ? "Đang tải..." : `${fmt(balance)} xu (≈ ${fmt(balance)}đ)`}
            </span>
          </Row>
        </div>

        {/* Thẻ viền: phí + rút tối đa */}
        <div className="mx-5 mt-3 rounded-[24px] border border-slate-200 px-5">
          <div className="flex items-center gap-4 border-b border-slate-200 py-4">
            <Receipt size={26} className="shrink-0 text-orange-500" />
            <span className="flex-1 text-[18px] text-slate-900">
              Phí rút · còn {remaining}/{MAX_TIMES_PER_DAY} lượt hôm nay
            </span>
            <span className="text-[17px] font-bold text-slate-900">{fmt(FEE)}đ</span>
          </div>
          <div className="flex items-center gap-4 py-4">
            <Percent size={26} className="shrink-0 text-orange-500" />
            <span className="flex-1 text-[18px] text-slate-900">Rút tối đa có thể</span>
            <button
              type="button"
              role="switch"
              aria-checked={useMax}
              onClick={toggleMax}
              disabled={maxCan < MIN_WALLET}
              className={`relative h-8 w-[58px] rounded-full transition-colors disabled:opacity-40 ${
                useMax ? "bg-emerald-500" : "bg-slate-300"
              }`}
            >
              <span
                className={`absolute top-1 h-6 w-6 rounded-full bg-white shadow transition-all ${
                  useMax ? "left-[30px]" : "left-1"
                }`}
              />
            </button>
          </div>
        </div>

        {/* Thông báo */}
        {error && (
          <p className="mx-5 mt-3 rounded-2xl bg-rose-50 px-4 py-3 text-[14.5px] font-semibold text-rose-600">
            {error}
          </p>
        )}
        {success && (
          <p className="mx-5 mt-3 flex items-start gap-2 rounded-2xl bg-emerald-50 px-4 py-3 text-[14.5px] font-semibold text-emerald-700">
            <CheckCircle2 size={18} className="mt-0.5 shrink-0" /> {success}
          </p>
        )}

        <div className="flex-1" />

        {/* Nút vàng */}
        <div className="mt-6 px-5">
          <button
            type="button"
            onClick={handleSubmit}
            disabled={submitting || loading}
            className="flex w-full items-center justify-center gap-2.5 rounded-2xl py-[18px] text-[20px] font-medium text-slate-900 shadow-sm transition active:scale-[0.99] disabled:opacity-60"
            style={{ background: YELLOW }}
          >
            {submitting ? <Loader2 size={20} className="animate-spin" /> : null}
            Gửi yêu cầu rút
            <ArrowRight size={22} />
          </button>
          <p className="mt-3 text-center text-[13px] text-slate-400">
            Duyệt trong 24 giờ · 1 xu = 1đ · tối thiểu {formatMoney(MIN_WALLET)}
          </p>
        </div>
      </div>
    </div>
  );
}
