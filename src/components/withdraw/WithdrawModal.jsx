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
  CheckCircle2,
  Clock3,
  XCircle,
  RotateCw,
  AlertCircle,
} from "lucide-react";
import { supabase } from "../../lib/supabaseClient.js";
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

const STATUS = {
  pending: { label: "Chờ duyệt", cls: "border-amber-200 bg-amber-50 text-amber-700", Icon: Clock3 },
  processing: { label: "Đang xử lý", cls: "border-sky-200 bg-sky-50 text-sky-700", Icon: Loader2 },
  completed: { label: "Đã chuyển", cls: "border-emerald-200 bg-emerald-50 text-emerald-700", Icon: CheckCircle2 },
  rejected: { label: "Từ chối", cls: "border-rose-200 bg-rose-50 text-rose-700", Icon: XCircle },
  cancelled: { label: "Đã hủy", cls: "border-slate-200 bg-slate-50 text-slate-600", Icon: XCircle },
};

const FILTERS = [
  { id: "all", label: "Tất cả" },
  { id: "pending", label: "Chờ duyệt" },
  { id: "completed", label: "Đã chuyển" },
  { id: "rejected", label: "Từ chối" },
];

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

const fmtDate = (v) =>
  v
    ? new Date(v).toLocaleString("vi-VN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "—";

const methodLabel = (w) => {
  if (w.method === "bank") return BANKS.find((b) => b.code === w.bank_code)?.name || w.bank_code || "Ngân hàng";
  return WALLETS.find((x) => x.id === w.method)?.name || w.method;
};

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
  const [success, setSuccess] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Lịch sử
  const [hist, setHist] = useState([]);
  const [histLoading, setHistLoading] = useState(false);
  const [filter, setFilter] = useState("all");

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

  const stats = useMemo(
    () => ({
      total: hist.length,
      pending: hist.filter((w) => w.status === "pending" || w.status === "processing").length,
      done: hist.filter((w) => w.status === "completed").length,
    }),
    [hist]
  );

  const shown = useMemo(
    () => (filter === "all" ? hist : hist.filter((w) => w.status === filter)),
    [hist, filter]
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
    setSuccess("");
    setUseMax(false);
  };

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

      setSuccess(`Đã gửi yêu cầu rút ${formatMoney(data.amount || amt)}. Vui lòng chờ trong 24h.`);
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
          <h1 className="text-[22px] font-extrabold tracking-tight text-white">
            {tab === "history" ? "Lịch sử rút tiền" : "Rút tiền"}
          </h1>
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
                onClick={() => (t.to ? navigate(t.to) : setTab(t.id))}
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
          {tab === "history" ? (
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-4 pt-4">
              <div className="grid grid-cols-3 gap-2">
                {[
                  ["Tổng yêu cầu", stats.total, "border-slate-200 bg-white text-slate-900"],
                  ["Đang chờ", stats.pending, "border-amber-200 bg-amber-50 text-amber-700"],
                  ["Thành công", stats.done, "border-emerald-200 bg-emerald-50 text-emerald-700"],
                ].map(([label, n, cls]) => (
                  <div key={label} className={`rounded-2xl border p-2.5 text-center ${cls}`}>
                    <p className="text-[11px] opacity-80">{label}</p>
                    <p className="mt-0.5 text-[19px] font-black">{n}</p>
                  </div>
                ))}
              </div>

              <div className="mt-3 flex items-center gap-2">
                <div className="flex flex-1 gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  {FILTERS.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setFilter(f.id)}
                      className={`shrink-0 rounded-full border px-3.5 py-1.5 text-[12.5px] font-bold ${
                        filter === f.id
                          ? "border-slate-900 bg-slate-900 text-white"
                          : "border-slate-200 bg-white text-slate-600"
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={loadHistory}
                  aria-label="Tải lại"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-700"
                >
                  <RotateCw size={15} className={histLoading ? "animate-spin" : ""} />
                </button>
              </div>

              <div className="mt-3 space-y-2.5">
                {histLoading && hist.length === 0 ? (
                  <div className="flex justify-center py-14">
                    <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
                  </div>
                ) : shown.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-slate-200 py-12 text-center">
                    <AlertCircle size={32} className="mx-auto text-slate-300" />
                    <p className="mt-2 text-[14px] font-bold text-slate-700">
                      {hist.length === 0 ? "Chưa có yêu cầu rút nào" : "Không có yêu cầu phù hợp"}
                    </p>
                    {hist.length === 0 && (
                      <button
                        type="button"
                        onClick={() => setTab("withdraw")}
                        className="mt-3 rounded-xl bg-slate-900 px-5 py-2 text-[13px] font-bold text-white"
                      >
                        Rút tiền ngay
                      </button>
                    )}
                  </div>
                ) : (
                  shown.map((w) => {
                    const st = STATUS[w.status] || STATUS.pending;
                    const Icon = st.Icon;
                    return (
                      <div key={w.id} className="rounded-2xl border border-slate-100 p-3.5 shadow-sm">
                        <div className="flex items-start gap-3">
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-[14px] font-bold text-slate-900">{methodLabel(w)}</p>
                            <p className="mt-0.5 text-[11px] text-slate-400">{fmtDate(w.created_at)}</p>
                          </div>
                          <span
                            className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[10.5px] font-bold ${st.cls}`}
                          >
                            <Icon size={10} strokeWidth={2.6} />
                            {st.label}
                          </span>
                        </div>
                        <div className="mt-2.5 flex items-baseline justify-between border-t border-slate-100 pt-2.5">
                          <div>
                            <p className="text-[10.5px] text-slate-400">Số tiền rút</p>
                            <p className="text-[18px] font-black text-slate-900">{formatMoney(w.amount)}</p>
                          </div>
                          <div className="text-right">
                            <p className="text-[10.5px] text-slate-400">Phí</p>
                            <p className="text-[12.5px] font-bold text-rose-600">-{formatMoney(w.fee)}</p>
                          </div>
                        </div>
                        {w.rejected_reason && (
                          <p className="mt-2.5 rounded-lg bg-rose-50 p-2.5 text-[12px] text-rose-700">
                            <b>Lý do từ chối:</b> {w.rejected_reason}
                          </p>
                        )}
                        {(w.status === "pending" || w.status === "processing") && (
                          <p className="mt-2.5 flex items-center gap-1.5 text-[11.5px] text-amber-600">
                            <Clock3 size={12} /> Vui lòng chờ admin duyệt trong 24h
                          </p>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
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

              {/* Chân thẻ: thông báo + nút vàng, luôn thấy được */}
              <div className="shrink-0 px-4 pb-4 pt-2">
                {error && (
                  <p className="mb-2 rounded-2xl bg-rose-50 px-4 py-2 text-[13px] font-semibold text-rose-600">
                    {error}
                  </p>
                )}
                {success && (
                  <p className="mb-2 flex items-start gap-2 rounded-2xl bg-emerald-50 px-4 py-2 text-[13px] font-semibold text-emerald-700">
                    <CheckCircle2 size={16} className="mt-0.5 shrink-0" /> {success}
                    <button
                      type="button"
                      onClick={() => setTab("history")}
                      className="ml-auto shrink-0 underline"
                    >
                      Xem lịch sử
                    </button>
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
