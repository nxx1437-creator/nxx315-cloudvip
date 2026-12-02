// src/components/profile/PayoutInfoCard.jsx — "Thông tin nhận tiền" trong Cài đặt tài khoản
// Lưu ngân hàng + số tài khoản + tên chủ tài khoản (mã hóa ở máy chủ) để trang Rút tiền tự điền.
import React, { useEffect, useState } from "react";
import { CheckCircle2, ChevronDown, Loader2, Save, Wallet } from "lucide-react";
import { supabase } from "../../lib/supabaseClient.js";
import { BANKS } from "../../lib/withdrawData.js";

const digits = (s, max) => String(s || "").replace(/\D/g, "").slice(0, max);
const normName = (s) =>
  String(s || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/gi, "d")
    .toUpperCase()
    .replace(/[^A-Z ]/g, "")
    .slice(0, 60);

const LABEL = "mb-1.5 block text-[12.5px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400";
const INPUT =
  "w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-[15.5px] font-semibold text-slate-900 outline-none placeholder:font-normal placeholder:text-slate-400 focus-visible:ring-2 focus-visible:ring-accent-500 dark:border-white/10 dark:bg-black/40 dark:text-white";

export default function PayoutInfoCard() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [bank, setBank] = useState("");
  const [number, setNumber] = useState("");
  const [name, setName] = useState("");
  const [msg, setMsg] = useState(null); // { ok, text }

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const { data, error } = await supabase.rpc("get_payout_info");
        if (error) throw error;
        if (alive && data) {
          setBank(data.bank_code || "");
          setNumber(data.account_number || "");
          setName(data.account_name || "");
          setSaved(true);
        }
      } catch (err) {
        console.error("Load payout info error:", err);
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  const onSave = async () => {
    setMsg(null);
    if (!bank) return setMsg({ ok: false, text: "Vui lòng chọn ngân hàng." });
    if (number.length < 6) return setMsg({ ok: false, text: "Số tài khoản phải từ 6 đến 19 chữ số." });
    if (name.trim().length < 3) return setMsg({ ok: false, text: "Tên chủ tài khoản tối thiểu 3 ký tự." });

    setSaving(true);
    try {
      const { data, error } = await supabase.rpc("save_payout_info", {
        p_bank_code: bank,
        p_account_number: number,
        p_account_name: name.trim(),
      });
      if (error) throw error;
      if (data?.error) return setMsg({ ok: false, text: data.error });
      setSaved(true);
      setMsg({ ok: true, text: "Đã lưu thông tin nhận tiền." });
    } catch (err) {
      setMsg({ ok: false, text: err?.message || "Không thể lưu, vui lòng thử lại." });
    } finally {
      setSaving(false);
    }
  };

  return (
    <section id="grp-payout" className="scroll-mt-24">
      <div className="rounded-2xl bg-white p-4 dark:bg-slate-900">
        <div className="flex items-center gap-3 border-b border-slate-100 pb-3 dark:border-slate-800">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-yellow-100 text-yellow-600 dark:bg-yellow-300/10 dark:text-yellow-300">
            <Wallet size={20} />
          </span>
          <h2 className="flex-1 text-[17px] font-bold text-slate-900 dark:text-white">Thông Tin Nhận Tiền</h2>
          <span
            className={`shrink-0 rounded-full px-3 py-1 text-[12.5px] font-semibold ${
              saved
                ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400"
                : "bg-amber-50 text-amber-600 dark:bg-amber-400/10 dark:text-amber-300"
            }`}
          >
            {saved ? "Đã Thiết Lập" : "Chưa Thiết Lập"}
          </span>
        </div>

        {loading ? (
          <div className="flex justify-center py-10">
            <Loader2 className="h-5 w-5 animate-spin text-slate-400" />
          </div>
        ) : (
          <div className="space-y-3.5 pt-4">
            <div>
              <label className={LABEL}>Ngân hàng hoặc ví điện tử</label>
              <div className="relative">
                <select
                  value={bank}
                  onChange={(e) => setBank(e.target.value)}
                  className={`${INPUT} appearance-none pr-11`}
                >
                  <option value="">-- Chọn Ngân Hàng --</option>
                  {BANKS.map((b) => (
                    <option key={b.code} value={b.code}>
                      {b.name}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  size={18}
                  className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-slate-500"
                />
              </div>
            </div>

            <div>
              <label className={LABEL}>Số tài khoản ngân hàng</label>
              <input
                inputMode="numeric"
                value={number}
                onChange={(e) => setNumber(digits(e.target.value, 19))}
                placeholder="Nhập 6–19 chữ số tài khoản"
                className={INPUT}
              />
            </div>

            <div>
              <label className={LABEL}>Họ và tên chủ tài khoản (không dấu)</label>
              <input
                value={name}
                onChange={(e) => setName(normName(e.target.value))}
                placeholder="NGUYEN VAN A"
                autoCapitalize="characters"
                className={INPUT}
              />
            </div>

            {msg && (
              <p
                className={`flex items-center gap-1.5 text-[13.5px] font-semibold ${
                  msg.ok ? "text-emerald-600 dark:text-emerald-400" : "text-rose-500"
                }`}
              >
                {msg.ok && <CheckCircle2 size={16} />}
                {msg.text}
              </p>
            )}

            <button
              type="button"
              onClick={onSave}
              disabled={saving}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-yellow-300 py-3.5 text-[16px] font-extrabold text-slate-900 transition active:scale-[0.98] disabled:opacity-60"
            >
              {saving ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />}
              Lưu Thông Tin Thanh Toán
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
