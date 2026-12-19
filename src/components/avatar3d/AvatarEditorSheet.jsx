// src/components/avatar3d/AvatarEditorSheet.jsx — bảng tạo / sửa nhân vật chibi (hiện từ hồ sơ của mình, không cần trang riêng).
// Chọn mẫu bạn nam / bạn nữ rồi chỉnh tóc, màu, áo, quần/váy, giày, biểu cảm, phụ kiện. Vuốt vào nhân vật để xoay.
// Lưu bằng RPC set_avatar_config (supabase/avatar_toon.sql). Lưu xong gọi onSaved(config) để thẻ hồ sơ đổi ngay.
import React, { useState } from "react";
import { Check, Loader2, X } from "lucide-react";
import { supabase } from "../../lib/supabaseClient.js";
import ToonAvatar, { BOY, GIRL, normalizeConfig } from "./ToonAvatar.jsx";

const HAIR_COLORS = ["#2b2227", "#5a3a2e", "#8a5a34", "#c9a15a", "#e8d3a2", "#d4506b", "#6a5acd", "#f5f5f5"];
const SKIN_COLORS = ["#ffe3d3", "#f9d3bd", "#e9b99a", "#c98f6b", "#8d5a3b"];
const SHIRT_COLORS = ["#ffffff", "#fde047", "#7dd3fc", "#f9a8d4", "#86efac", "#1f2937", "#ef4444"];
const PANTS_COLORS = ["#3a3236", "#1f2937", "#4b5563", "#7c3aed", "#e11d48", "#1d4ed8", "#f5f5f5"];
const SHOE_COLORS = ["#ffffff", "#111827", "#ef4444", "#fde047", "#60a5fa"];

const HAIR_STYLES = [["short", "Ngắn"], ["long", "Dài"], ["twin", "Hai bím"], ["spiky", "Nhọn"]];
const OUTFITS = [["tee", "Áo thun"], ["blouse", "Áo sơ mi"]];
const BOTTOMS = [["shorts", "Quần short"], ["skirt", "Váy"]];
const FACES = [["smile", "Cười"], ["happy", "Vui"], ["cool", "Ngầu"], ["wink", "Nháy mắt"]];
const HATS = [
  ["none", "Không"], ["neckphones", "Tai nghe cổ"], ["headphones", "Tai nghe"], ["bow", "Nơ"],
  ["cat", "Tai mèo"], ["cap", "Mũ lưỡi trai"], ["crown", "Vương miện"],
];

function Group({ title, children }) {
  return (
    <div className="mt-4">
      <div className="mb-1.5 text-[13px] font-semibold text-slate-500 dark:text-zinc-400">{title}</div>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

function Chip({ active, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-full border px-3.5 py-1.5 text-[13.5px] font-medium active:scale-95 ${
        active
          ? "border-sky-500 bg-sky-50 text-sky-700 dark:border-sky-400 dark:bg-sky-400/10 dark:text-sky-300"
          : "border-slate-200 bg-white text-slate-700 dark:border-white/10 dark:bg-white/[0.03] dark:text-zinc-200"
      }`}
    >
      {children}
    </button>
  );
}

function Swatches({ list, value, onPick }) {
  return list.map((c) => (
    <button
      key={c}
      type="button"
      aria-label={c}
      onClick={() => onPick(c)}
      style={{ background: c }}
      className={`h-9 w-9 rounded-full border active:scale-95 ${
        value === c ? "ring-2 ring-sky-500 ring-offset-2 ring-offset-white dark:ring-offset-[#101216]" : ""
      } border-slate-300 dark:border-white/20`}
    />
  ));
}

export default function AvatarEditorSheet({ initial, onClose, onSaved }) {
  const [cfg, setCfg] = useState(() => normalizeConfig(initial || BOY));
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const set = (k, v) => setCfg((c) => ({ ...c, [k]: v }));

  async function save() {
    setBusy(true);
    setErr("");
    try {
      const { data, error } = await supabase.rpc("set_avatar_config", { p_config: cfg });
      if (error || data?.success === false) throw new Error("save_failed");
      onSaved?.(cfg);
      onClose?.();
    } catch (e) {
      setErr("Chưa lưu được, bạn thử lại nhé.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/55" onClick={onClose}>
      <div
        className="flex h-[92vh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl bg-white dark:bg-[#101216]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3">
          <h3 className="text-[17px] font-bold text-slate-900 dark:text-white">Nhân vật của bạn</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-600 active:scale-95 dark:bg-white/10 dark:text-zinc-300"
          >
            <X size={18} />
          </button>
        </div>

        {/* xem trước: nền xanh ngọc dịu, vuốt để xoay */}
        <div className="mx-4 overflow-hidden rounded-2xl bg-[#b7efe9] dark:bg-[#1c3b3a]">
          <ToonAvatar config={cfg} height={270} interactive />
        </div>
        <p className="mt-1.5 text-center text-[12px] text-slate-400 dark:text-zinc-500">Vuốt ngang để xoay nhân vật</p>

        <div className="flex-1 overflow-y-auto px-4 pb-4">
          <Group title="Mẫu có sẵn">
            <Chip onClick={() => setCfg(normalizeConfig(BOY))}>Bạn nam</Chip>
            <Chip onClick={() => setCfg(normalizeConfig(GIRL))}>Bạn nữ</Chip>
          </Group>
          <Group title="Kiểu tóc">
            {HAIR_STYLES.map(([v, l]) => (
              <Chip key={v} active={cfg.hairStyle === v} onClick={() => set("hairStyle", v)}>{l}</Chip>
            ))}
          </Group>
          <Group title="Màu tóc"><Swatches list={HAIR_COLORS} value={cfg.hair} onPick={(c) => set("hair", c)} /></Group>
          <Group title="Màu da"><Swatches list={SKIN_COLORS} value={cfg.skin} onPick={(c) => set("skin", c)} /></Group>
          <Group title="Áo">
            {OUTFITS.map(([v, l]) => (
              <Chip key={v} active={cfg.outfit === v} onClick={() => set("outfit", v)}>{l}</Chip>
            ))}
          </Group>
          <Group title="Màu áo"><Swatches list={SHIRT_COLORS} value={cfg.shirt} onPick={(c) => set("shirt", c)} /></Group>
          <Group title="Quần / váy">
            {BOTTOMS.map(([v, l]) => (
              <Chip key={v} active={cfg.bottom === v} onClick={() => set("bottom", v)}>{l}</Chip>
            ))}
          </Group>
          <Group title="Màu quần / váy"><Swatches list={PANTS_COLORS} value={cfg.pants} onPick={(c) => set("pants", c)} /></Group>
          <Group title="Màu giày"><Swatches list={SHOE_COLORS} value={cfg.shoes} onPick={(c) => set("shoes", c)} /></Group>
          <Group title="Biểu cảm">
            {FACES.map(([v, l]) => (
              <Chip key={v} active={cfg.face === v} onClick={() => set("face", v)}>{l}</Chip>
            ))}
          </Group>
          <Group title="Phụ kiện">
            {HATS.map(([v, l]) => (
              <Chip key={v} active={cfg.hat === v} onClick={() => set("hat", v)}>{l}</Chip>
            ))}
          </Group>
        </div>

        <div className="border-t border-slate-200 px-4 py-3 dark:border-white/10">
          {err && <p className="mb-2 text-center text-[13px] font-medium text-rose-600">{err}</p>}
          <button
            type="button"
            onClick={save}
            disabled={busy}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-yellow-400 py-3 text-[15px] font-bold text-black active:scale-[0.98] disabled:opacity-60"
          >
            {busy ? <Loader2 size={18} className="animate-spin" /> : <Check size={18} />}
            {busy ? "Đang lưu..." : "Lưu nhân vật"}
          </button>
        </div>
      </div>
    </div>
  );
}
