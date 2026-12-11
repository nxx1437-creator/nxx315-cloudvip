import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Check, ChevronDown, FileText, Loader2, Search } from "lucide-react";

// Khối nạp 1 màn hình (theo ảnh mẫu duckmoney, màu theo web): Chọn game → UID → Gói nạp → Xác nhận,
// bên dưới có "Tóm tắt đơn nạp" và "Lưu ý khi nạp game".
// Component chỉ lo giao diện; việc tạo đơn / trừ Coin do trang game truyền vào qua onConfirm.

const fmt = (n) => Number(n || 0).toLocaleString("vi-VN");

const CARD = "rounded-xl border border-slate-200 bg-white p-4";
const H2 = "mb-2 text-[13px] font-semibold text-slate-700";

function GameIcon({ src, size = 22 }) {
  const [err, setErr] = useState(false);
  return (
    <span
      className="flex shrink-0 items-center justify-center overflow-hidden rounded-md bg-slate-100"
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
        <span className="text-xs">🎮</span>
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
        className="flex w-full items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-left text-slate-900 transition hover:border-slate-300"
      >
        <GameIcon src={current.logo} size={26} />
        <span className="min-w-0 flex-1 truncate text-[14px] font-medium">
          {current.name}
        </span>
        <ChevronDown
          size={16}
          className={`shrink-0 text-slate-400 transition ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && (
        <div className="absolute left-0 right-0 top-full z-30 mt-1 overflow-hidden rounded-lg border border-slate-200 bg-white shadow-lg">
          <div className="p-2">
            <div className="flex items-center gap-2 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 focus-within:border-emerald-500">
              <Search size={14} className="shrink-0 text-slate-400" />
              <input
                autoFocus
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Tìm game..."
                className="min-w-0 flex-1 bg-transparent text-[13px] text-slate-900 outline-none placeholder:text-slate-400"
              />
            </div>
          </div>
          <div className="max-h-[240px] overflow-y-auto border-t border-slate-100">
            {list.length === 0 && (
              <p className="px-3 py-4 text-center text-[13px] text-slate-500">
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
                className={`flex w-full items-center gap-2 px-3 py-1.5 text-left transition ${
                  g.disabled ? "cursor-not-allowed opacity-50" : "hover:bg-slate-50"
                }`}
              >
                <GameIcon src={g.logo} size={24} />
                <span className="min-w-0 flex-1 truncate text-[13px] text-slate-900">
                  {g.name}
                </span>
                {g.disabled && (
                  <span className="shrink-0 rounded bg-rose-50 px-1.5 py-0.5 text-[11px] font-medium text-rose-600">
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
    <div className="space-y-3">
      {/* ===== Khối nạp ===== */}
      <section className={CARD}>
        <h2 className={H2}>Chọn game</h2>
        <GamePicker current={current} games={games} onSelect={onSelectGame} />

        <h2 className={`${H2} mt-4`}>{uidLabel}</h2>
        <input
          value={uid}
          onChange={(e) => setUid(e.target.value)}
          inputMode={uidInputMode}
          placeholder={uidPlaceholder}
          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-[14px] text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-500"
        />
        <p className="mt-1.5 text-[12px] leading-4 text-slate-500">{uidHint}</p>

        <h2 className={`${H2} mt-4`}>Gói nạp</h2>
        <div className="grid grid-cols-3 gap-2">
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
                className={`relative flex min-h-[64px] flex-col items-center justify-center rounded-lg border px-1.5 py-2 text-center transition ${
                  p.soldOut
                    ? "cursor-not-allowed border-slate-100 bg-slate-50 opacity-60"
                    : active
                    ? "border-emerald-500 bg-emerald-50"
                    : "border-slate-200 bg-white hover:border-slate-300"
                }`}
              >
                {active && !p.soldOut && (
                  <span className="absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-600">
                    <Check size={10} className="text-white" strokeWidth={3} />
                  </span>
                )}
                <span className="text-[13px] font-semibold leading-tight text-slate-900">
                  {p.title}
                </span>
                <span className="mt-0.5 text-[12px] font-medium text-emerald-600">
                  {fmt(p.cost)} {coinLabel}
                </span>
                {p.soldOut ? (
                  <span className="text-[11px] text-slate-400">Hết hàng</span>
                ) : short > 0 ? (
                  <span className="text-[11px] text-rose-500">
                    Thiếu {fmt(short)} {coinLabel}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>

        <p className="mt-3 text-[12px] text-slate-500">
          {selected
            ? `Cần dùng ${fmt(cost)} ${coinLabel} cho gói đã chọn.`
            : `Chọn gói nạp để xem số ${coinLabel} cần dùng.`}
        </p>

        <label className="mt-3 flex cursor-pointer items-start gap-2 rounded-lg bg-slate-50 p-2.5">
          <input
            type="checkbox"
            checked={!!agreed}
            onChange={(e) => setAgreed(e.target.checked)}
            className="mt-0.5 h-4 w-4 shrink-0 accent-emerald-600"
          />
          <span className="text-[12px] leading-4 text-slate-600">
            Tôi đã đọc và đồng ý với{" "}
            <Link
              to="/redemption-policy"
              target="_blank"
              className="font-semibold text-emerald-700 hover:underline"
              onClick={(e) => e.stopPropagation()}
            >
              Quy định đổi thưởng
            </Link>{" "}
            và{" "}
            <Link
              to="/privacy"
              target="_blank"
              className="font-semibold text-emerald-700 hover:underline"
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
          className="mt-3 flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 text-[15px] font-bold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
        >
          {confirming ? (
            <>
              <Loader2 size={16} className="animate-spin" />
              Đang xử lý...
            </>
          ) : (
            "Xác Nhận Nạp Game"
          )}
        </button>
      </section>

      {/* ===== Tóm tắt đơn nạp ===== */}
      <section className={CARD}>
        <h2 className="mb-2 flex items-center gap-1.5 text-[13px] font-semibold text-slate-700">
          <FileText size={15} />
          Tóm tắt đơn nạp
        </h2>

        <div className="space-y-2 text-[13px]">
          <Row k="Game" v={summaryGame || current.name} />
          <Row k="Tài khoản nhận" v={String(uid || "").trim() || "—"} />
          <Row k="Gói nạp" v={selected ? selected.title : "Chưa chọn"} />
          <Row k={`Số ${coinLabel} sử dụng`} v={`${fmt(cost)} ${coinLabel}`} />
          <Row
            k="Số dư sau nạp"
            v={afterBal == null ? "—" : `${fmt(afterBal)} ${coinLabel}`}
            danger={afterBal != null && afterBal < 0}
          />
        </div>
      </section>

      {/* ===== Lưu ý ===== */}
      {notes.length > 0 && (
        <section className={CARD}>
          <h2 className="mb-2 text-[13px] font-semibold text-slate-700">
            Lưu ý khi nạp game
          </h2>
          <ul className="space-y-1.5">
            {notes.map((n, i) => (
              <li key={i} className="flex gap-2 text-[12px] leading-5 text-slate-600">
                <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-slate-400" />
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
    <div className="flex items-start justify-between gap-3">
      <span className="text-slate-500">{k}</span>
      <span
        className={`min-w-0 break-all text-right font-semibold ${
          danger ? "text-rose-500" : "text-slate-900"
        }`}
      >
        {v}
      </span>
    </div>
  );
}
