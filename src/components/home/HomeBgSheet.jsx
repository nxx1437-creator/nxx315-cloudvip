import React, { useEffect, useRef, useState } from "react";
import { ImagePlus, Trash2, X } from "lucide-react";

export default function HomeBgSheet({ open, onClose, bg, onSave, onRemove, en }) {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState("");
  const [opacity, setOpacity] = useState(75);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const inputRef = useRef(null);

  useEffect(() => {
    if (open) {
      setFile(null);
      setPreview(bg?.url || "");
      setOpacity(bg?.opacity ?? 75);
      setErr("");
    }
  }, [open, bg]);

  useEffect(
    () => () => {
      if (preview.startsWith("blob:")) URL.revokeObjectURL(preview);
    },
    [preview]
  );

  if (!open) return null;

  const pick = (e) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    if (!f.type.startsWith("image/")) {
      setErr(en ? "Please choose an image" : "Vui lòng chọn file ảnh");
      return;
    }
    if (f.size > 15 * 1024 * 1024) {
      setErr(en ? "Image is larger than 15MB" : "Ảnh lớn hơn 15MB");
      return;
    }
    setErr("");
    setFile(f);
    setPreview(URL.createObjectURL(f));
  };

  const save = async () => {
    setBusy(true);
    setErr("");
    try {
      await onSave(file, opacity);
      onClose();
    } catch {
      setErr(en ? "Could not save, try again" : "Không lưu được, thử lại nhé");
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    setBusy(true);
    try {
      await onRemove();
      onClose();
    } catch {
      setErr(en ? "Could not remove, try again" : "Không xóa được, thử lại nhé");
    } finally {
      setBusy(false);
    }
  };

  const canSave = !busy && (file || bg?.url);

  return (
    <div className="fixed inset-0 z-[100] flex items-end bg-black/60" onClick={onClose}>
      <div
        className="mx-auto w-full max-w-md rounded-t-3xl border border-white/10 bg-[#0c1219] p-4 pb-6 text-white"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h3 className="text-[18px] font-extrabold">
            {en ? "Home background" : "Hình nền trang chủ"}
          </h3>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-slate-300">
            <X size={20} />
          </button>
        </div>

        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="mt-3 flex h-40 w-full items-center justify-center overflow-hidden rounded-2xl border border-dashed border-white/20 bg-white/[0.03]"
          style={
            preview
              ? { backgroundImage: `url("${preview}")`, backgroundSize: "cover", backgroundPosition: "center" }
              : undefined
          }
        >
          {!preview && (
            <span className="flex flex-col items-center gap-1.5 text-[14px] text-slate-300">
              <ImagePlus size={26} className="text-sky-300" />
              {en ? "Choose an image" : "Chọn ảnh nền"}
            </span>
          )}
        </button>
        <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={pick} />

        <div className="mt-4">
          <div className="flex items-center justify-between text-[14px]">
            <span className="text-slate-300">{en ? "Card opacity" : "Độ đậm của thẻ"}</span>
            <span className="font-bold text-sky-300">{opacity}%</span>
          </div>
          <input
            type="range"
            min={40}
            max={100}
            value={opacity}
            onChange={(e) => setOpacity(Number(e.target.value))}
            className="mt-2 w-full accent-sky-400"
          />
          <p className="mt-1 text-[12px] text-slate-400">
            {en ? "Lower = more transparent" : "Thấp hơn = trong suốt hơn, thấy ảnh nền rõ hơn"}
          </p>
        </div>

        {err && <p className="mt-3 text-[13.5px] text-rose-400">{err}</p>}

        <div className="mt-4 flex gap-2.5">
          {bg?.url && (
            <button
              type="button"
              disabled={busy}
              onClick={remove}
              className="flex items-center gap-1.5 rounded-2xl border border-white/15 px-4 py-3 text-[15px] font-bold text-slate-200 disabled:opacity-50"
            >
              <Trash2 size={17} />
              {en ? "Remove" : "Xóa nền"}
            </button>
          )}
          <button
            type="button"
            disabled={!canSave}
            onClick={save}
            className="flex-1 rounded-2xl bg-sky-400 py-3 text-[16px] font-extrabold text-slate-950 disabled:opacity-50"
          >
            {busy ? (en ? "Saving..." : "Đang lưu...") : en ? "Save" : "Lưu"}
          </button>
        </div>
      </div>
    </div>
  );
}
