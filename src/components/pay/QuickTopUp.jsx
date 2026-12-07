import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Check, ChevronDown, FileText, Loader2, Search } from "lucide-react";

// Khối nạp 1 màn hình (theo ảnh mẫu duckmoney, màu theo web): Chọn game → UID → Gói nạp → Xác nhận,
// bên dưới có "Tóm tắt đơn nạp" và "Lưu ý khi nạp game".
// Component chỉ lo giao diện; việc tạo đơn / trừ Coin do trang game truyền vào qua onConfirm.

const fmt = (n) => Number(n || 0).toLocaleString("vi-VN");

const CARD = "rounded-3xl border border-slate-200 bg-white p-5 shadow-sm";
const H2 = "mb-3 text-[15px] font-extrabold uppercase tracking-wide text-emerald-700";

function GameIcon({ src, size = 28 }) {
  const [err, setErr] = useState(false);
  return (
    <span
      className="flex shrink-0 items-center justify-center overflow-hidden rounded-lg bg-slate-100"
      style={{ width: size, height: size }}
    >
      {src && !err ? (
        <img
          src={src}
          alt=""
          className="h-full w-full object-cover"
          onError={() => setErr(true)}
        />
      ) : (
        <span className="text-sm">🎮</span>
      )}
    </span>
  );
}

function GamePicker({ current, games, onSelect }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const box = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onDoc = (e) => {
      if (box.current && !box.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("touchstart", onDoc);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("touchstart", onDoc);
    };
  }, [open]);

  const list = useMemo(() => {
    const k = q.trim().toLowerCase();
    return k ? games.filter((g) => g.name.toLowerCase().includes(k)) : games;
  }, [games, q]);

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-left text-slate-900 transition hover:border-emerald-400"
      >
        <GameIcon src={current.logo} size={34} />
        <span className="min-w-0 flex-1 truncate text-[16px] font-semibold">
          {current.name}
        </span>
        <ChevronDown
          size={18}
          className={`shrink-0 text-slate-400 transition ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && (
        <div className="absolute left-0 right-0 top-full z-30 mt-2 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
          <div className="p-3">
            <div className="flex items-center gap-2 rounded-xl border border-emerald-500 bg-white px-3 py-2.5 ring-4 ring-emerald-100">
              <Search size={16} className="shrink-0 text-slate-400" />
              <input
                autoFocus
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Tìm game..."
                className="min-w-0 flex-1 bg-transparent text-[15px] text-slate-900 outline-none placeholder:text-slate-400"
              />
            </div>
          </div>
          <div className="max-h-[320px] overflow-y-auto border-t border-slate-100">
            {list.length === 0 && (
              <p className="px-4 py-6 text-center text-sm text-slate-500">
                Không tìm thấy game
              </p>
            )}
            {list.map((g) => (
              <button
                key={g.path}
                type="button"
                disabled={g.disabled}
                onClick={() => {
                  setOpen(false);
                  setQ("");
                  onSelect(g);
                }}
                className={`flex w-full items-center gap-3 px-4 py-3 text-left transition ${
                  g.disabled ? "cursor-not-allowed opacity-50" : "hover:bg-emerald-50"
                }`}
              >
                <GameIcon src={g.logo} size={38} />
                <span className="min-w-0 flex-1 truncate text-[15px] font-medium text-slate-900">
                  {g.name}
                </span>
                {g.disabled && (
                  <span className="shrink-0 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-600">
                    Đang tắt
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function QuickTopUp({
  current, // { name, logo }
  games, // [{ name, logo, path, disabled? }]
  onSelectGame,

  uidLabel = "ID người chơi (UID)",
  uidPlaceholder = "Nhập ID/Username tài khoản game...",
  uidHint = "Kiểm tra kỹ ID — nạp nhầm tài khoản sẽ không được hoàn Coin.",
  uidInputMode,
  uid,
  setUid,

  packages, // [{ id, title, cost, soldOut? }]
  selectedId,
  onSelectPackage,

  balance, // số Coin hiện có (null = chưa biết)
  coinLabel = "Coin",

  summaryGame,
  notes = [],

  agreed,
  setAgreed,
  confirming,
  onConfirm,
}) {
  const selected = packages.find((p) => p.id === selectedId) || null;
  const bal = balance == null ? null : Number(balance);
  const cost = selected ? Number(selected.cost || 0) : 0;
  const afterBal = bal == null ? null : bal - cost;

  const canConfirm =
    !!selected && !!String(uid || "").trim() && agreed && !confirming;

  return (
    <div className="space-y-4">
      {/* ===== Khối nạp ===== */}
      <section className={CARD}>
        <h2 className={H2}>Chọn game</h2>
        <GamePicker current={current} games={games} onSelect={onSelectGame} />

        <h2 className={`${H2} mt-5`}>{uidLabel}</h2>
        <input
          value={uid}
          onChange={(e) => setUid(e.target.value)}
          inputMode={uidInputMode}
          placeholder={uidPlaceholder}
          className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-[15px] text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100"
        />
        <p className="mt-2.5 text-[13px] leading-5 text-slate-500">{uidHint}</p>

        <h2 className={`${H2} mt-5`}>Gói nạp</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {packages.map((p) => {
            const active = p.id === selectedId;
            const short =
              bal != null && !p.soldOut && Number(p.cost) > bal
                ? Number(p.cost) - bal
                : 0;
            return (
              <button
                key={p.id}
                type="button"
                disabled={p.soldOut}
                onClick={() => onSelectPackage(p)}
                className={`relative flex min-h-[96px] flex-col items-center justify-center rounded-2xl border px-2 py-3 text-center transition ${
                  p.soldOut
                    ? "cursor-not-allowed border-slate-100 bg-slate-50 opacity-60"
                    : active
                    ? "border-emerald-500 bg-emerald-50 ring-1 ring-emerald-500"
                    : "border-slate-200 bg-white hover:border-emerald-300 hover:bg-emerald-50/40"
                }`}
              >
                {active && !p.soldOut && (
                  <span className="absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-emerald-600">
                    <Check size={12} className="text-white" strokeWidth={3} />
                  </span>
                )}
                <span className="text-[15px] font-bold leading-snug text-slate-900">
                  {p.title}
                </span>
                <span className="mt-1 text-[15px] font-bold text-emerald-600">
                  {fmt(p.cost)} {coinLabel}
                </span>
                {p.soldOut ? (
                  <span className="mt-0.5 text-[13px] font-medium text-slate-400">
                    Hết hàng
                  </span>
                ) : short > 0 ? (
                  <span className="mt-0.5 text-[13px] font-medium text-rose-500">
                    Thiếu {fmt(short)} {coinLabel}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>

        <p className="mt-4 text-[13px] text-slate-500">
          {selected
            ? `Cần dùng ${fmt(cost)} ${coinLabel} cho gói đã chọn.`
            : `Chọn gói nạp để xem số ${coinLabel} cần dùng.`}
        </p>

        <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
          <input
            type="checkbox"
            checked={!!agreed}
            onChange={(e) => setAgreed(e.target.checked)}
            className="mt-0.5 h-5 w-5 shrink-0 accent-emerald-600"
          />
          <span className="text-xs leading-5 text-slate-600">
            Tôi đã đọc và đồng ý với{" "}
            <Link
              to="/redemption-policy"
              target="_blank"
              className="font-bold text-emerald-700 hover:underline"
              onClick={(e) => e.stopPropagation()}
            >
              Quy định đổi thưởng
            </Link>{" "}
            và{" "}
            <Link
              to="/privacy"
              target="_blank"
              className="font-bold text-emerald-700 hover:underline"
              onClick={(e) => e.stopPropagation()}
            >
              Chính sách quyền riêng tư
            </Link>{" "}
            của NXX315 Studio Rewards.
          </span>
        </label>

        <button
          type="button"
          onClick={onConfirm}
          disabled={!canConfirm}
          className="mt-4 flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 text-[17px] font-extrabold text-white shadow-sm transition hover:bg-emerald-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
        >
          {confirming ? (
            <>
              <Loader2 size={18} className="animate-spin" />
              Đang xử lý...
            </>
          ) : (
            "Xác Nhận Nạp Game"
          )}
        </button>
      </section>

      {/* ===== Tóm tắt đơn nạp ===== */}
      <section className={CARD}>
        <h2 className="mb-4 flex items-center gap-2 text-[16px] font-extrabold uppercase tracking-wide text-emerald-700">
          <FileText size={19} />
          Tóm tắt đơn nạp
        </h2>

        <div className="space-y-3 text-[15px]">
          <Row k="Game" v={summaryGame || current.name} />
          <Row k="Tài khoản nhận" v={String(uid || "").trim() || "—"} />
        </div>

        <div className="my-4 border-t border-slate-100" />

        <div className="space-y-3 text-[15px]">
          <Row k={`Số ${coinLabel} sử dụng`} v={`${fmt(cost)} ${coinLabel}`} />
          <Row
            k="Số dư sau nạp"
            v={afterBal == null ? "—" : `${fmt(afterBal)} ${coinLabel}`}
            danger={afterBal != null && afterBal < 0}
          />
        </div>

        <div className="mt-4 flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3.5">
          <span className="text-[14px] text-slate-500">Gói nạp</span>
          <span
            className={`text-[17px] font-extrabold ${
              selected ? "text-emerald-700" : "text-slate-400"
            }`}
          >
            {selected ? selected.title : "Chưa chọn"}
          </span>
        </div>
      </section>

      {/* ===== Lưu ý ===== */}
      {notes.length > 0 && (
        <section className={CARD}>
          <h2 className="mb-3 text-[17px] font-extrabold text-slate-900">
            Lưu ý khi nạp game
          </h2>
          <ul className="space-y-3">
            {notes.map((n, i) => (
              <li key={i} className="flex gap-3 text-[14px] leading-6 text-slate-600">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                <span>{n}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function Row({ k, v, danger }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <span className="text-slate-500">{k}</span>
      <span
        className={`min-w-0 break-all text-right font-bold ${
          danger ? "text-rose-500" : "text-slate-900"
        }`}
      >
        {v}
      </span>
    </div>
  );
}
