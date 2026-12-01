import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  getAppearance,
  setAppearance,
  subscribe,
  isSafeImageUrl,
  checkImage,
} from "../lib/appearance.js";

const FX_LIST = [
  { key: "sakura", label: "Hoa anh đào", color: "text-pink-500" },
  { key: "leaf", label: "Lá xanh", color: "text-emerald-500" },
  { key: "maple", label: "Lá phong thu", color: "text-amber-500" },
  { key: "snow", label: "Tuyết rơi", color: "text-sky-400" },
];

// Dùng để menu hiện nhãn "Đang bật" khi có nền hoặc hiệu ứng
export function useAppearanceState() {
  const [st, setSt] = useState(getAppearance);
  useEffect(() => subscribe(setSt), []);
  return st;
}

export function appearanceIsOn(st) {
  return !!st.bg_url || Object.values(st.fx || {}).some(Boolean);
}

function Toggle({ on, onChange, label, tint }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={() => onChange(!on)}
      className="flex w-full items-center justify-between py-2 text-left"
    >
      <span className={`text-sm font-semibold ${tint || "text-slate-800"}`}>{label}</span>
      <span
        className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
          on ? "bg-emerald-500" : "bg-slate-300"
        }`}
      >
        <span
          className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${
            on ? "left-[22px]" : "left-0.5"
          }`}
        />
      </span>
    </button>
  );
}

export default function AppearanceModal({ open, onClose }) {
  const st = useAppearanceState();
  const [draft, setDraft] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) {
      setDraft(getAppearance().bg_url || "");
      setMsg("");
    }
  }, [open]);

  if (!open) return null;

  const saveBg = async () => {
    const v = draft.trim();
    if (!v) {
      setAppearance({ bg_url: "" });
      setMsg("Đã xóa hình nền");
      return;
    }
    const safe = isSafeImageUrl(v);
    if (!safe) {
      setMsg("Link phải bắt đầu bằng https://");
      return;
    }
    // Lưu luôn, rồi mới kiểm tra ảnh để báo kết quả (không chặn lưu)
    setAppearance({ bg_url: safe });
    setBusy(true);
    setMsg("Đã lưu, đang tải ảnh...");
    const ok = await checkImage(safe);
    setBusy(false);
    setMsg(
      ok
        ? "Đã lưu hình nền"
        : "Đã lưu nhưng không tải được ảnh này. Hãy dùng link ảnh trực tiếp: mở link ra chỉ thấy mỗi tấm ảnh, thường có đuôi .jpg .png .webp"
    );
  };

  // Render ra body để không bị thanh đầu trang (có backdrop-blur) làm lệch vị trí
  return createPortal(
    <div
      className="fixed inset-0 z-[80] flex items-end justify-center bg-black/50 sm:items-center"
      onClick={onClose}
    >
      <div
        className="max-h-[88vh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-white p-5 shadow-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-lg font-extrabold text-slate-900">Hình nền & hiệu ứng</h3>
          <button type="button" onClick={onClose} className="rounded-lg px-2 py-1 text-slate-500">
            ✕
          </button>
        </div>

        <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">
          Hình nền (link ảnh)
        </p>
        <div className="flex gap-2">
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Dán link ảnh https://..."
            className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
          />
          <button
            type="button"
            disabled={busy}
            onClick={saveBg}
            className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-60"
          >
            Lưu
          </button>
        </div>
        <p className="mt-2 text-xs text-slate-400">
          Dùng link ảnh trực tiếp (thường đuôi .jpg, .png, .webp), không phải link trang web chứa ảnh.
        </p>
        {st.bg_url && (
          <button
            type="button"
            onClick={() => {
              setAppearance({ bg_url: "" });
              setDraft("");
              setMsg("Đã xóa hình nền");
            }}
            className="mt-2 text-sm font-semibold text-rose-500"
          >
            Xóa hình nền
          </button>
        )}
        {msg && <p className="mt-2 text-sm text-slate-500">{msg}</p>}

        <div className="my-3 border-t border-slate-100" />
        <p className="mb-1 text-xs font-bold uppercase tracking-wider text-slate-400">Hiệu ứng rơi</p>
        {FX_LIST.map((f) => (
          <Toggle
            key={f.key}
            label={f.label}
            tint={f.color}
            on={!!st.fx[f.key]}
            onChange={(v) => setAppearance({ fx: { [f.key]: v } })}
          />
        ))}

        <div className="my-3 border-t border-slate-100" />
        <Toggle
          label="Tiếng khi bấm"
          on={st.click_sound}
          onChange={(v) => setAppearance({ click_sound: v })}
        />
      </div>
    </div>,
    document.body
  );
}
