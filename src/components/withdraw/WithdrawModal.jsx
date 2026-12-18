import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  X,
  Banknote,
  History,
  Headphones,
  ChevronRight,
  ChevronDown,
  ArrowRight,
  Receipt,
  Percent,
  Loader2,
} from "lucide-react";
import { supabase } from "../../lib/supabaseClient.js";
import WithdrawHistoryPanel from "./WithdrawHistoryPanel.jsx";
import WithdrawDetail from "./WithdrawDetail.jsx";
import {
  SUPABASE_URL,
  FEE,
  MAX_AMOUNT,
  MAX_PER_DAY,
  MAX_TIMES_PER_DAY,
  MIN_BANK,
  MIN_WALLET,
  BANKS,
  WALLETS,
  formatMoney,
  getImageUrl,
  startOfServerDay,
} from "../../lib/withdrawData.js";

const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

// Màu khung: xanh đen đậm (slate) cho sang, nút vàng vẫn nổi bật
const BRAND = "linear-gradient(180deg,#0f172a 0%,#1e293b 100%)";
const YELLOW = "#FFD62F";
const QUICK = [10000, 20000, 50000, 100000];

const fmt = (n) => Number(n || 0).toLocaleString("vi-VN");
const digits = (s, max) => String(s || "").replace(/\D/g, "").slice(0, max);
// Tài khoản ví điện tử: cho phép chữ và số (SĐT hoặc ID ví)
const walletId = (s) => String(s || "").replace(/[^A-Za-z0-9._@-]/g, "").slice(0, 30);
const normName = (s) =>
  String(s || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/gi, "d")
    .toUpperCase()
    .replace(/[^A-Z ]/g, "")
    .slice(0, 60);

function WalletLogo({ w }) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <span
        className="flex h-8 w-8 items-center justify-center rounded-full text-[11px] font-black text-white"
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
      className="h-8 w-8 rounded-lg object-contain"
    />
  );
}

function Row({ label, children, onClick }) {
  const Tag = onClick ? "button" : "div";
  return (
    <Tag
      type={onClick ? "button" : undefined}
      onClick={onClick}
      className="flex w-full items-center gap-3 border-t border-slate-200 px-5 py-3 text-left"
    >
      <span className="min-w-0 flex-1">
        <span className="block text-[13px] text-slate-400">{label}</span>
        {children}
      </span>
      {onClick && <ChevronRight size={20} className="shrink-0 text-slate-400" />}
    </Tag>
  );
}

const FIELD =
  "mt-0.5 w-full bg-transparent text-[16px] font-medium text-slate-900 outline-none placeholder:text-[16px] placeholder:font-normal placeholder:text-slate-300";

export default function WithdrawModal({ onClose, initialTab = "withdraw" }) {
  const navigate = useNavigate();

  const [tab, setTab] = useState(initialTab === "history" ? "history" : "withdraw");
  // view: màn hình thành công / chi tiết giao dịch (thay cho nội dung của tab)
  const [view, setView] = useState(null); // { variant: "success" | "detail", w }

  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);
  const [balance, setBalance] = useState(0);
  const [withdrawals, setWithdrawals] = useState([]);

  const [mode, setMode] = useState("wallet"); // wallet | bank
  const [wallet, setWallet] = useState("momo");
  const [bank, setBank] = useState("");
  const [wAccount, setWAccount] = useState("");
  const [wName, setWName] = useState("");
  const [bAccount, setBAccount] = useState("");
  const [bName, setBName] = useState("");
  const [amount, setAmount] = useState("");
  const [phone, setPhone] = useState("");
  const [useMax, setUseMax] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saveInfo, setSaveInfo] = useState(true);

  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Lịch sử
  const [hist, setHist] = useState([]);
  const [histLoading, setHistLoading] = useState(false);

  // Khóa cuộn trang phía sau + phím Esc để đóng
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e) => e.key === "Escape" && onClose?.();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  const loadData = async () => {
    try {
      const {
        data: { user: u },
      } = await supabase.auth.getUser();
      if (!u) return;
      setUser(u);

      const [prof, today, info] = await Promise.all([
        supabase.from("profiles").select("coins").eq("id", u.id).single(),
        supabase
          .from("withdrawals")
          .select("id, amount, created_at")
          .eq("user_id", u.id)
          .gte("created_at", startOfServerDay().toISOString()),
        supabase.rpc("get_payout_info"),
      ]);
      setBalance(prof.data?.coins || 0);
      setWithdrawals(today.data || []);

      const i = info?.data;
      if (i && i.account_number) {
        setSaved(true);
        setBank((v) => v || i.bank_code || "");
        setBAccount((v) => v || i.account_number || "");
        setBName((v) => v || i.account_name || "");
      }
    } catch (err) {
      console.error("Load error:", err);
    } finally {
      setLoading(false);
    }
  };

  const loadHistory = async () => {
    setHistLoading(true);
    try {
      const {
        data: { user: u },
      } = await supabase.auth.getUser();
      if (!u) return;
      const { data, error: e } = await supabase
        .from("withdrawals")
        .select("id, method, bank_code, amount, fee, status, rejected_reason, created_at")
        .eq("user_id", u.id)
        .order("created_at", { ascending: false })
        .limit(100);
      if (e) throw e;
      setHist(data || []);
    } catch (err) {
      console.error("Load history error:", err);
    } finally {
      setHistLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (tab === "history") loadHistory();
  }, [tab]);

  const today = useMemo(
    () => ({ count: withdrawals.length, amount: withdrawals.reduce((s, w) => s + (w.amount || 0), 0) }),
    [withdrawals]
  );

  const isBank = mode === "bank";
  const min = isBank ? MIN_BANK : MIN_WALLET;
  const amt = Number(amount) || 0;
  const maxCan = Math.max(0, Math.min(MAX_AMOUNT, balance - FEE, MAX_PER_DAY - today.amount));
  const remaining = Math.max(0, MAX_TIMES_PER_DAY - today.count);
  const currentWallet = WALLETS.find((w) => w.id === wallet);

  const account = isBank ? bAccount : wAccount;
  const name = isBank ? bName : wName;

  const switchMode = (m) => {
    setMode(m);
    setError("");
    setUseMax(false);
  };

  const toggleMax = () => {
    const next = !useMax;
    setUseMax(next);
    if (next) setAmount(String(maxCan));
  };

  const goTab = (id) => {
    setView(null);
    setTab(id);
  };

  const handleSubmit = async () => {
    setError("");
    const total = amt + FEE;

    if (!user) return setError("Vui lòng đăng nhập.");
    if (isBank && !bank) return setError("Vui lòng chọn ngân hàng.");
    if (amt < min)
      return setError(
        `Rút về ${isBank ? "ngân hàng" : "ví điện tử"} tối thiểu ${formatMoney(min)}.`
      );
    if (amt > MAX_AMOUNT) return setError(`Số tiền tối đa ${formatMoney(MAX_AMOUNT)}.`);
    if (total > balance)
      return setError(`Số dư không đủ. Cần ${formatMoney(total)} (gồm phí ${formatMoney(FEE)}).`);
    if (today.count >= MAX_TIMES_PER_DAY) return setError(`Đã đạt ${MAX_TIMES_PER_DAY} lần rút/ngày.`);
    if (today.amount + amt > MAX_PER_DAY) return setError(`Vượt giới hạn ${formatMoney(MAX_PER_DAY)}/ngày.`);
    if (isBank) {
      if (!/^[0-9]{6,19}$/.test(account.trim())) return setError("Số tài khoản ngân hàng không hợp lệ.");
    } else if (account.trim().length < 3) {
      return setError(`Nhập tài khoản ví ${currentWallet?.name || ""}.`);
    }
    if (name.trim().length < 3) return setError("Nhập tên chủ tài khoản.");
    // SĐT liên hệ không bắt buộc; nếu có nhập thì phải đúng định dạng
    if (phone.trim() && !/^[0-9]{10,11}$/.test(phone.trim())) return setError("SĐT liên hệ không hợp lệ.");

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
          method: isBank ? "bank" : wallet,
          bank_code: isBank ? bank : null,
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

      // Lần đầu rút về ngân hàng: lưu thông tin nhận tiền cho lần sau
      if (isBank && !saved && saveInfo) {
        try {
          await supabase.rpc("save_payout_info", {
            p_bank_code: bank,
            p_account_number: account.trim(),
            p_account_name: name.trim(),
          });
          setSaved(true);
        } catch (e) {
          console.error("Save payout info error:", e);
        }
      }

      // Hiện màn hình thành công (giống trang thanh toán thành công của cửa hàng)
      setView({
        variant: "success",
        w: {
          id: data.withdrawal_id,
          method: isBank ? "bank" : wallet,
          bank_code: isBank ? bank : null,
          amount: data.amount ?? amt,
          fee: data.fee ?? FEE,
          status: "pending",
          created_at: new Date().toISOString(),
          account: account.trim(),
          accountName: name.trim(),
          remaining: data.new_balance,
        },
      });
      setAmount("");
      setUseMax(false);
      await loadData();
    } catch (err) {
      setError(err?.message || "Không thể gửi yêu cầu.");
    } finally {
      setSubmitting(false);
    }
  };

  const TABS = [
    { id: "withdraw", label: "Rút tiền", icon: Banknote },
    { id: "history", label: "Lịch sử", icon: History },
    { id: "support", label: "Hỗ trợ", icon: Headphones, to: "/support" },
  ];

  const title = view
    ? view.variant === "success"
      ? "Rút tiền"
      : "Chi tiết giao dịch"
    : tab === "history"
    ? "Lịch sử rút tiền"
    : "Rút tiền";

  return (
    <div
      className="fixed inset-0 z-[70] bg-black/45"
      role="dialog"
      aria-modal="true"
      onClick={(e) => e.target === e.currentTarget && onClose?.()}
    >
      {/* Khung: bo góc trên, chừa một dải phía trên để thấy trang phía sau */}
      <div
        className="absolute inset-x-0 bottom-0 flex flex-col overflow-hidden rounded-t-[28px] font-['Be_Vietnam_Pro',sans-serif]"
        style={{ background: BRAND, top: "calc(env(safe-area-inset-top, 0px) + 44px)" }}
      >
        <div className="flex shrink-0 items-center justify-between px-5 pb-3 pt-4">
          <h1 className="text-[22px] font-extrabold tracking-tight text-white">{title}</h1>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white active:scale-95"
          >
            <X size={22} />
          </button>
        </div>

        <div className="grid shrink-0 grid-cols-3 px-3 pb-3">
          {TABS.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => (t.to ? navigate(t.to) : goTab(t.id))}
                className={`flex items-center justify-center gap-1.5 whitespace-nowrap border-b-[3px] px-1 pb-2 text-[14.5px] font-bold text-white ${
                  active ? "border-white" : "border-transparent opacity-75"
                }`}
              >
                <Icon size={18} className="shrink-0" />
                {t.label}
              </button>
            );
          })}
        </div>

        <div className="mx-2.5 mb-2.5 flex min-h-0 flex-1 flex-col rounded-[24px] bg-white">
          {view ? (
            view.variant === "success" ? (
              <WithdrawDetail
                w={view.w}
                variant="success"
                primaryLabel="Xong"
                onPrimary={() => setView(null)}
                secondaryLabel="Xem lịch sử rút tiền"
                onSecondary={() => goTab("history")}
              />
            ) : (
              <WithdrawDetail
                w={view.w}
                variant="detail"
                primaryLabel="Quay lại lịch sử"
                onPrimary={() => setView(null)}
                secondaryLabel="Cần hỗ trợ? Liên hệ chúng tôi"
                onSecondary={() => navigate("/support")}
              />
            )
          ) : tab === "history" ? (
            <WithdrawHistoryPanel
              hist={hist}
              loading={histLoading}
              onReload={loadHistory}
              onWithdraw={() => setTab("withdraw")}
              onSelect={(w) => setView({ variant: "detail", w })}
            />
          ) : (
            <>
              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pt-4">
                <div className="mx-4 grid grid-cols-2 rounded-full bg-slate-200/70 p-1">
                  {[
                    ["wallet", "Ví điện tử"],
                    ["bank", "Ngân hàng"],
                  ].map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => switchMode(id)}
                      className={`rounded-full py-2.5 text-[15px] font-semibold ${
                        mode === id ? "bg-white text-slate-900 shadow" : "text-slate-600"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {!isBank && (
                  <div className="mt-3 grid grid-cols-2">
                    {WALLETS.map((w) => {
                      const on = wallet === w.id;
                      return (
                        <button
                          key={w.id}
                          type="button"
                          onClick={() => setWallet(w.id)}
                          className="flex flex-col items-center gap-1.5 py-2 active:scale-[0.98]"
                        >
                          <WalletLogo w={w} />
                          <span
                            className={`border-b-2 px-1 pb-0.5 text-[15px] ${
                              on ? "border-amber-400 font-bold text-slate-900" : "border-transparent text-slate-500"
                            }`}
                          >
                            {w.name}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}

                <div className={isBank ? "mt-3" : "mt-1"}>
                  {isBank && (
                    <Row label="Ngân hàng">
                      <span className="relative block">
                        <select
                          value={bank}
                          onChange={(e) => setBank(e.target.value)}
                          className="mt-0.5 w-full appearance-none bg-transparent pr-7 text-[16px] font-medium text-slate-900 outline-none"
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
                          className="pointer-events-none absolute right-0 top-1/2 -translate-y-1/2 text-slate-400"
                        />
                      </span>
                    </Row>
                  )}

                  <Row label="Số tiền rút (đ)">
                    <input
                      inputMode="numeric"
                      value={amount ? fmt(amount) : ""}
                      onChange={(e) => {
                        setUseMax(false);
                        setAmount(digits(e.target.value, 7));
                      }}
                      placeholder={`Tối thiểu ${fmt(min)}`}
                      className={FIELD}
                    />
                    <span className="mt-2 flex flex-wrap gap-1.5">
                      {QUICK.filter((q) => q >= min).map((q) => (
                        <button
                          key={q}
                          type="button"
                          onClick={() => {
                            setUseMax(false);
                            setAmount(String(q));
                          }}
                          className={`rounded-full border px-2.5 py-1 text-[12.5px] font-semibold ${
                            amt === q
                              ? "border-amber-400 bg-amber-50 text-slate-900"
                              : "border-slate-200 text-slate-600"
                          }`}
                        >
                          {fmt(q)}
                        </button>
                      ))}
                    </span>
                  </Row>

                  <Row label={isBank ? "Số tài khoản" : `Tài khoản ví ${currentWallet?.name || ""}`}>
                    {isBank ? (
                      <input
                        inputMode="numeric"
                        value={bAccount}
                        onChange={(e) => setBAccount(digits(e.target.value, 19))}
                        placeholder="Nhập số tài khoản"
                        className={FIELD}
                      />
                    ) : (
                      <input
                        type="text"
                        value={wAccount}
                        onChange={(e) => setWAccount(walletId(e.target.value))}
                        placeholder="Nhập SĐT hoặc ID ví (chữ và số)"
                        autoCapitalize="none"
                        autoCorrect="off"
                        spellCheck={false}
                        className={FIELD}
                      />
                    )}
                  </Row>

                  <Row label={isBank ? "Tên chủ tài khoản" : "Tên chủ ví"}>
                    <input
                      value={name}
                      onChange={(e) =>
                        isBank ? setBName(normName(e.target.value)) : setWName(e.target.value.slice(0, 60))
                      }
                      placeholder={isBank ? "NGUYEN VAN A (viết hoa, không dấu)" : "Nhập tên chủ ví"}
                      autoCapitalize={isBank ? "characters" : "words"}
                      className={FIELD}
                    />
                  </Row>

                  <Row label="SĐT liên hệ (không bắt buộc)">
                    <input
                      inputMode="numeric"
                      value={phone}
                      onChange={(e) => setPhone(digits(e.target.value, 11))}
                      placeholder="Có thể bỏ trống"
                      className={FIELD}
                    />
                  </Row>

                  <Row label="Số dư khả dụng" onClick={() => navigate("/wallet")}>
                    <span className="mt-0.5 block text-[16px] font-medium text-slate-900">
                      {loading ? "Đang tải..." : `${fmt(balance)} xu (≈ ${fmt(balance)}đ)`}
                    </span>
                  </Row>
                </div>

                <div className="mx-4 mb-3 mt-3 rounded-[20px] border border-slate-200 px-4">
                  <div className="flex items-center gap-3 border-b border-slate-200 py-3">
                    <Receipt size={22} className="shrink-0 text-orange-500" />
                    <span className="min-w-0 flex-1 text-[14.5px] leading-tight text-slate-900">
                      Phí rút
                      <span className="block text-[12px] text-slate-400">
                        Còn {remaining}/{MAX_TIMES_PER_DAY} lượt hôm nay
                      </span>
                    </span>
                    <span className="text-[15px] font-bold text-slate-900">{fmt(FEE)}đ</span>
                  </div>
                  <div className="flex items-center gap-3 py-3">
                    <Percent size={22} className="shrink-0 text-orange-500" />
                    <span className="flex-1 text-[14.5px] text-slate-900">Rút tối đa có thể</span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={useMax}
                      onClick={toggleMax}
                      disabled={maxCan < min}
                      className={`relative h-7 w-12 rounded-full transition-colors disabled:opacity-40 ${
                        useMax ? "bg-emerald-500" : "bg-slate-300"
                      }`}
                    >
                      <span
                        className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${
                          useMax ? "left-[26px]" : "left-1"
                        }`}
                      />
                    </button>
                  </div>
                </div>

                {isBank && !saved && (
                  <label className="mx-5 mb-3 flex items-center gap-2.5 text-[13.5px] font-semibold text-slate-700">
                    <input
                      type="checkbox"
                      checked={saveInfo}
                      onChange={(e) => setSaveInfo(e.target.checked)}
                      className="h-4 w-4 accent-emerald-600"
                    />
                    Lưu thông tin nhận tiền cho lần sau
                  </label>
                )}
              </div>

              {/* Chân thẻ: thông báo lỗi + nút vàng, luôn thấy được */}
              <div className="shrink-0 px-4 pb-4 pt-2">
                {error && (
                  <p className="mb-2 rounded-2xl bg-rose-50 px-4 py-2 text-[13px] font-semibold text-rose-600">
                    {error}
                  </p>
                )}
                <button
                  type="button"
                  onClick={handleSubmit}
                  disabled={submitting || loading}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-[17px] font-semibold text-slate-900 shadow-sm transition active:scale-[0.99] disabled:opacity-60"
                  style={{ background: YELLOW }}
                >
                  {submitting ? <Loader2 size={18} className="animate-spin" /> : null}
                  Gửi yêu cầu rút
                  <ArrowRight size={19} />
                </button>
                <p className="mt-2 text-center text-[12px] text-slate-400">
                  Duyệt trong 24 giờ · 1 xu = 1đ · tối thiểu {formatMoney(min)}
                </p>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
