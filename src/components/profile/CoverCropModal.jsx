// src/components/profile/CoverCropModal.jsx — khung căn chỉnh ảnh bìa: kéo để di chuyển, chụm / thanh trượt để phóng to.
// Khung hiển thị đúng tỉ lệ 3:1 = phần sẽ lưu. Gọi bằng openCoverCropper(file) → Promise<Blob | null> (null = người dùng bấm Hủy).
// Ảnh tĩnh → JPEG 1200×400. Ảnh GIF → GIF đã cắt 900×300 vẫn giữ chuyển động (xem lib/gifCrop.js).
// Không cần gắn sẵn vào trang nào: hàm tự mở và tự đóng popup.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { Check, Loader2, ZoomIn, ZoomOut } from "lucide-react";
import { cropGif } from "../../lib/gifCrop.js";

const OUT_W = 1200;
const OUT_H = 400; // tỉ lệ 3:1
const GIF_OUT_W = 900;
const GIF_OUT_H = 300;
const GIF_MAX_BYTES = 3000000; // bucket covers giới hạn 3MB
const MAX_ZOOM = 4;

function CoverCropModal({ file, onDone, onCancel, onFail }) {
  const isGif = file.type === "image/gif";
  const url = useMemo(() => URL.createObjectURL(file), [file]);
  useEffect(() => () => URL.revokeObjectURL(url), [url]);

  // kích thước khung hiển thị (px), luôn 3:1
  const FW = useMemo(() => Math.min(420, Math.max(240, window.innerWidth - 56)), []);
  const FH = FW / 3;

  const [dims, setDims] = useState(null);
  const [zoom, setZoom] = useState(1);
  const [off, setOff] = useState({ x: 0, y: 0 });
  const [busy, setBusy] = useState(false);

  const pts = useRef(new Map());
  const drag = useRef(null);
  const pinch = useRef(null);
  const imgRef = useRef(null);

  // zoom = 1: ảnh vừa phủ kín khung (không bao giờ hở mép)
  const base = dims ? Math.max(FW / dims.w, FH / dims.h) : 1;

  const clampZoom = (z) => Math.min(MAX_ZOOM, Math.max(1, z));
  const clampOff = (o, z) => {
    if (!dims) return { x: 0, y: 0 };
    const s = base * z;
    const mx = Math.max(0, (dims.w * s - FW) / 2);
    const my = Math.max(0, (dims.h * s - FH) / 2);
    return { x: Math.min(mx, Math.max(-mx, o.x)), y: Math.min(my, Math.max(-my, o.y)) };
  };

  const down = (e) => {
    e.currentTarget.setPointerCapture?.(e.pointerId);
    pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.current.size === 1) {
      drag.current = { x: e.clientX - off.x, y: e.clientY - off.y };
    } else {
      drag.current = null;
      pinch.current = null;
    }
  };

  const move = (e) => {
    if (!pts.current.has(e.pointerId)) return;
    pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.current.size >= 2) {
      const [a, b] = [...pts.current.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      if (!pinch.current) {
        pinch.current = { dist, zoom };
        return;
      }
      const z = clampZoom(pinch.current.zoom * (dist / pinch.current.dist));
      setZoom(z);
      setOff((o) => clampOff(o, z));
      return;
    }
    if (!drag.current) return;
    setOff(clampOff({ x: e.clientX - drag.current.x, y: e.clientY - drag.current.y }, zoom));
  };

  const up = (e) => {
    pts.current.delete(e.pointerId);
    pinch.current = null;
    if (pts.current.size === 1) {
      const p = [...pts.current.values()][0];
      drag.current = { x: p.x - off.x, y: p.y - off.y };
    } else {
      drag.current = null;
    }
  };

  const onWheel = (e) => {
    const z = clampZoom(zoom - e.deltaY * 0.002);
    setZoom(z);
    setOff((o) => clampOff(o, z));
  };

  const onSlide = (e) => {
    const z = clampZoom(Number(e.target.value));
    setZoom(z);
    setOff((o) => clampOff(o, z));
  };

  const reset = () => {
    setZoom(1);
    setOff({ x: 0, y: 0 });
  };

  const save = async () => {
    if (!dims || busy) return;
    setBusy(true);
    try {
      const s = base * zoom;

      if (isGif) {
        // GIF: cắt theo khung nhưng vẫn giữ chuyển động. region = phần ảnh gốc đang nằm trong khung
        const region = {
          sx: dims.w / 2 - (FW / 2 + off.x) / s,
          sy: dims.h / 2 - (FH / 2 + off.y) / s,
          sw: FW / s,
          sh: FH / s,
        };
        const gifBlob = await cropGif(file, {
          region,
          outW: GIF_OUT_W,
          outH: GIF_OUT_H,
          maxBytes: GIF_MAX_BYTES,
          bg: "#000000",
        });
        onDone(gifBlob);
        return;
      }

      const canvas = document.createElement("canvas");
      canvas.width = OUT_W;
      canvas.height = OUT_H;
      const ctx = canvas.getContext("2d");
      const k = OUT_W / FW;
      const w = dims.w * s;
      const h = dims.h * s;
      ctx.fillStyle = "#000";
      ctx.fillRect(0, 0, OUT_W, OUT_H);
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(imgRef.current, (FW / 2 + off.x - w / 2) * k, (FH / 2 + off.y - h / 2) * k, w * k, h * k);
      const blob = await new Promise((r) => canvas.toBlob(r, "image/jpeg", 0.85));
      if (!blob) throw new Error("Không thể xử lý ảnh.");
      onDone(blob);
    } catch (err) {
      setBusy(false);
      onFail(err);
    }
  };

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/80 p-4">
      <div className="w-full max-w-[460px] overflow-hidden rounded-2xl bg-white shadow-2xl dark:bg-slate-900">
        <div className="px-5 pb-3 pt-5">
          <h3 className="text-center text-lg font-bold text-slate-900 dark:text-white">Căn chỉnh ảnh bìa</h3>
        </div>

        <div className="flex justify-center px-4">
          <div
            className="relative overflow-hidden rounded-xl bg-black"
            style={{ width: FW, height: FH, touchAction: "none" }}
            onPointerDown={down}
            onPointerMove={move}
            onPointerUp={up}
            onPointerCancel={up}
            onWheel={onWheel}
          >
            <img
              ref={imgRef}
              src={url}
              alt=""
              draggable={false}
              onLoad={(e) => setDims({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })}
              onError={() => onFail(new Error("Không thể đọc ảnh."))}
              className="absolute left-1/2 top-1/2 max-w-none cursor-grab select-none active:cursor-grabbing"
              style={
                dims
                  ? {
                      width: dims.w * base * zoom,
                      height: dims.h * base * zoom,
                      transform: `translate(calc(-50% + ${off.x}px), calc(-50% + ${off.y}px))`,
                    }
                  : { visibility: "hidden" }
              }
            />
            {/* khung + lưới 3x3 giúp căn bố cục */}
            <div className="pointer-events-none absolute inset-0 rounded-xl border-2 border-white/90" />
            <div className="pointer-events-none absolute inset-y-0 left-1/3 w-px bg-white/40" />
            <div className="pointer-events-none absolute inset-y-0 left-2/3 w-px bg-white/40" />
            <div className="pointer-events-none absolute inset-x-0 top-1/3 h-px bg-white/40" />
            <div className="pointer-events-none absolute inset-x-0 top-2/3 h-px bg-white/40" />
          </div>
        </div>

        <div className="px-6 pb-2 pt-5">
          <div className="flex items-center gap-3">
            <ZoomOut size={18} className="text-slate-400" />
            <input
              type="range"
              value={zoom}
              min={1}
              max={MAX_ZOOM}
              step={0.01}
              onChange={onSlide}
              className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-slate-200 accent-blue-600 dark:bg-slate-700"
            />
            <ZoomIn size={18} className="text-slate-400" />
          </div>
          <div className="mt-3 flex justify-center">
            <button
              type="button"
              onClick={reset}
              className="rounded-full border border-slate-200 px-3 py-1 text-[11px] font-semibold text-slate-600 dark:border-slate-700 dark:text-slate-300"
            >
              Đặt lại
            </button>
          </div>
          <p className="mt-2 text-center text-[11px] text-slate-500">
            Kéo ảnh để di chuyển • chụm hai ngón hoặc dùng thanh trượt để phóng to. Phần trong khung là phần sẽ hiển thị làm ảnh bìa.
          </p>
          {isGif && (
            <p className="mt-1 text-center text-[11px] text-slate-500">
              Ảnh GIF sẽ được cắt và giữ chuyển động, bấm Lưu có thể mất vài giây.
            </p>
          )}
        </div>

        <div className="flex gap-3 p-5 pt-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            className="flex-1 rounded-xl border border-slate-200 bg-white py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
          >
            Hủy
          </button>
          <button
            type="button"
            onClick={save}
            disabled={busy || !dims}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-blue-600 py-3 text-sm font-semibold text-white shadow-md shadow-blue-500/20 transition hover:bg-blue-700 disabled:opacity-50"
          >
            {busy ? <Loader2 size={18} className="animate-spin" /> : <Check size={18} />} {busy ? "Đang xử lý..." : "Lưu"}
          </button>
        </div>
      </div>
    </div>
  );
}

// Mở khung căn chỉnh cho ảnh `file`. Trả về Blob (JPEG 1200×400, hoặc GIF 900×300 nếu file là GIF), hoặc null nếu người dùng hủy.
export function openCoverCropper(file) {
  return new Promise((resolve, reject) => {
    const host = document.createElement("div");
    document.body.appendChild(host);
    const root = createRoot(host);
    const finish = (fn, value) => {
      setTimeout(() => {
        root.unmount();
        host.remove();
      }, 0);
      fn(value);
    };
    root.render(
      <CoverCropModal
        file={file}
        onDone={(blob) => finish(resolve, blob)}
        onCancel={() => finish(resolve, null)}
        onFail={(err) => finish(reject, err)}
      />
    );
  });
}
