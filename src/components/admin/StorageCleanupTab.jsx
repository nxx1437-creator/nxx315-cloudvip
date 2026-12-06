import React, { useRef, useState } from "react";
import { supabase } from "../../lib/supabaseClient.js";
import { compressImage } from "../../lib/imageCompress.js";

// Tab admin "Dọn ảnh Storage":
// 1) Quét 1 bucket, liệt kê file kèm dung lượng.
// 2) Nén các ảnh nặng ngay trên máy admin rồi ghi đè lại ĐÚNG đường dẫn cũ (link không đổi).
// Mục đích: giảm băng thông "Cached Egress" của Supabase. Cần Supabase đang hoạt động (không bị 402).

const BUCKETS = [
  {
    id: "game_logos",
    label: "Ảnh vật phẩm / logo game",
    hint: "Nặng nhất (khoảng 100 MB). Nên nén đầu tiên. Giữ nền trong suốt (WebP).",
    opts: { maxSide: 1000, quality: 0.85, type: "image/webp" },
  },
  {
    id: "avatars",
    label: "Avatar",
    hint: "Cắt vuông 400×400.",
    opts: { maxSide: 400, quality: 0.85, square: true, type: "image/jpeg" },
  },
  {
    id: "creator-avatars",
    label: "Avatar creator",
    hint: "Cắt vuông 400×400.",
    opts: { maxSide: 400, quality: 0.85, square: true, type: "image/jpeg" },
  },
  {
    id: "community-images",
    label: "Ảnh bài viết",
    hint: "Tối đa 1280 px.",
    opts: { maxSide: 1280, quality: 0.82, type: "image/jpeg" },
  },
];

const IMG_EXT = /\.(jpe?g|png|webp)$/i;

const fmt = (b) =>
  b >= 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`;

function explain(e) {
  const code = String((e && (e.statusCode || e.status)) || "");
  const msg = String((e && e.message) || e || "");
  if (code === "402" || /402|quota|restricted/i.test(msg)) {
    return "402: Supabase đang chặn dự án (vượt hạn mức). Chờ hết hạn chế hoặc nâng gói rồi chạy lại.";
  }
  if (/row-level|policy|permission|not allowed|403|unauthorized/i.test(msg)) {
    return "Không đủ quyền ghi vào bucket này (chính sách bảo mật Storage).";
  }
  return msg || "Lỗi không rõ.";
}

// Duyệt đệ quy thư mục trong bucket, gom file kèm dung lượng
async function walk(bucket, prefix, out, ctl, tick, depth = 0) {
  let offset = 0;
  for (;;) {
    if (ctl.stop) return;
    const { data, error } = await supabase.storage.from(bucket).list(prefix, {
      limit: 100,
      offset,
      sortBy: { column: "name", order: "asc" },
    });
    if (error) throw error;
    if (!data || data.length === 0) return;

    const folders = [];
    for (const e of data) {
      const p = prefix ? `${prefix}/${e.name}` : e.name;
      if (e.id) out.push({ path: p, size: (e.metadata && e.metadata.size) || 0, type: (e.metadata && e.metadata.mimetype) || "" });
      else folders.push(p);
    }
    tick(out.length);

    if (depth < 3) {
      for (let i = 0; i < folders.length; i += 6) {
        if (ctl.stop) return;
        await Promise.all(folders.slice(i, i + 6).map((f) => walk(bucket, f, out, ctl, tick, depth + 1)));
      }
    }
    if (data.length < 100) return;
    offset += 100;
  }
}

const BOX = "rounded-xl bg-white p-4 shadow-[0_1px_5px_-4px_rgba(36,36,36,0.7),0_4px_8px_rgba(36,36,36,0.05)]";
const BTN = "rounded-full bg-[#101010] px-4 py-2 text-[13px] font-semibold text-white disabled:opacity-40";
const BTN2 = "rounded-full border border-[#e5e7eb] bg-white px-4 py-2 text-[13px] font-semibold text-[#242424] disabled:opacity-40";

export default function StorageCleanupTab() {
  const [sel, setSel] = useState("game_logos");
  const [custom, setCustom] = useState("");
  const [thresholdKb, setThresholdKb] = useState(200);
  const [files, setFiles] = useState([]);
  const [found, setFound] = useState(0);
  const [busy, setBusy] = useState(""); // "" | "scan" | "run"
  const [err, setErr] = useState("");
  const [log, setLog] = useState([]);
  const [progress, setProgress] = useState(null);
  const [done, setDone] = useState(null);
  const ctl = useRef({ stop: false });

  const preset = BUCKETS.find((b) => b.id === sel);
  const cfg = preset || {
    id: custom.trim(),
    opts: { maxSide: 1280, quality: 0.82, type: "image/jpeg" },
    hint: "Bucket tự nhập: nén JPEG tối đa 1280 px.",
  };

  const limit = Math.max(1, Number(thresholdKb) || 200) * 1024;
  const heavy = files.filter((f) => IMG_EXT.test(f.path) && f.size > limit);
  const total = files.reduce((s, f) => s + f.size, 0);
  const heavyTotal = heavy.reduce((s, f) => s + f.size, 0);

  const scan = async () => {
    if (!cfg.id) {
      setErr("Hãy nhập tên bucket.");
      return;
    }
    ctl.current.stop = false;
    setBusy("scan");
    setErr("");
    setFiles([]);
    setLog([]);
    setDone(null);
    setFound(0);
    const out = [];
    try {
      await walk(cfg.id, "", out, ctl.current, setFound);
    } catch (e) {
      setErr(explain(e));
    }
    out.sort((a, b) => b.size - a.size);
    setFiles(out);
    setBusy("");
  };

  const run = async () => {
    if (!heavy.length) return;
    const ok = window.confirm(
      `Nén ${heavy.length} ảnh (đang nặng ${fmt(heavyTotal)}) trong bucket "${cfg.id}" và ghi đè lại?\n\nGiữ nguyên đường dẫn. Không hoàn tác được.`
    );
    if (!ok) return;

    ctl.current.stop = false;
    setBusy("run");
    setErr("");
    setDone(null);
    let saved = 0;
    let okN = 0;
    let skipped = 0;
    let failed = 0;

    for (let i = 0; i < heavy.length; i++) {
      if (ctl.current.stop) break;
      const f = heavy[i];
      setProgress({ i: i + 1, n: heavy.length, name: f.path });
      try {
        const { data: blob, error } = await supabase.storage.from(cfg.id).download(f.path);
        if (error) throw error;
        const src = new File([blob], f.path.split("/").pop(), { type: blob.type || f.type });
        const out = await compressImage(src, cfg.opts);
        if (out.size > f.size * 0.85) {
          skipped++; // nén không đáng kể → để nguyên
          continue;
        }
        const { error: upErr } = await supabase.storage.from(cfg.id).upload(f.path, out, {
          upsert: true,
          contentType: out.type || cfg.opts.type,
          cacheControl: "31536000",
        });
        if (upErr) throw upErr;
        saved += f.size - out.size;
        okN++;
        setLog((l) => [`✔ ${f.path}: ${fmt(f.size)} → ${fmt(out.size)}`, ...l].slice(0, 30));
      } catch (e) {
        failed++;
        const m = explain(e);
        setLog((l) => [`✖ ${f.path}: ${m}`, ...l].slice(0, 30));
        if (/^402/.test(m)) {
          setErr(m);
          break; // bị chặn thì dừng luôn, khỏi thử tiếp
        }
      }
    }

    setProgress(null);
    setDone({ ok: okN, skipped, failed, saved });
    setBusy("");
  };

  return (
    <div className="space-y-4">
      <div className={BOX}>
        <h2 className="text-[17px] font-semibold">Dọn ảnh Storage</h2>
        <p className="mt-1 text-[13px] leading-relaxed text-[#6b7280]">
          Quét ảnh trong bucket rồi nén ảnh nặng để giảm băng thông "Cached Egress". Ảnh được nén ngay trên máy bạn rồi
          ghi đè đúng đường dẫn cũ nên link không đổi. Giữ tab mở cho tới khi chạy xong.
        </p>

        <div className="mt-3 flex flex-wrap gap-2">
          {BUCKETS.map((b) => (
            <button
              key={b.id}
              type="button"
              disabled={!!busy}
              onClick={() => setSel(b.id)}
              className={sel === b.id ? BTN : BTN2}
            >
              {b.label}
            </button>
          ))}
          <button type="button" disabled={!!busy} onClick={() => setSel("custom")} className={sel === "custom" ? BTN : BTN2}>
            Bucket khác
          </button>
        </div>

        {sel === "custom" && (
          <input
            value={custom}
            onChange={(e) => setCustom(e.target.value)}
            placeholder="Tên bucket, ví dụ: community-images"
            className="mt-3 w-full rounded-xl border border-[#e5e7eb] px-3 py-2 text-[14px] outline-none"
          />
        )}

        <p className="mt-3 text-[12px] text-[#898989]">{cfg.hint}</p>

        <div className="mt-3 flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-[13px] text-[#242424]">
            Chỉ nén ảnh nặng hơn
            <input
              type="number"
              min="1"
              value={thresholdKb}
              onChange={(e) => setThresholdKb(e.target.value)}
              className="w-20 rounded-lg border border-[#e5e7eb] px-2 py-1 text-[13px] outline-none"
            />
            KB
          </label>
          <button type="button" onClick={scan} disabled={!!busy} className={BTN}>
            {busy === "scan" ? `Đang quét… ${found} file` : "Quét bucket"}
          </button>
          {busy && (
            <button type="button" onClick={() => (ctl.current.stop = true)} className={BTN2}>
              Dừng
            </button>
          )}
        </div>
      </div>

      {err && <div className="rounded-xl bg-[#fdf3f1] p-3 text-[13px] text-[#a12c18]">{err}</div>}

      {files.length > 0 && (
        <div className={BOX}>
          <p className="text-[14px] font-semibold">
            {files.length} file · tổng {fmt(total)}
          </p>
          <p className="mt-1 text-[13px] text-[#6b7280]">
            {heavy.length} ảnh nặng hơn {thresholdKb} KB (cộng lại {fmt(heavyTotal)}).
          </p>

          <p className="mt-3 text-[12px] font-medium text-[#898989]">Nặng nhất</p>
          <ul className="mt-1 space-y-1 text-[13px]">
            {files.slice(0, 15).map((f) => (
              <li key={f.path} className="flex items-center justify-between gap-3">
                <span className="min-w-0 truncate text-[#242424]">{f.path}</span>
                <span className="shrink-0 font-semibold text-[#101010]">{fmt(f.size)}</span>
              </li>
            ))}
          </ul>

          <button type="button" onClick={run} disabled={!!busy || heavy.length === 0} className={`${BTN} mt-4`}>
            {busy === "run" && progress
              ? `Đang nén ${progress.i}/${progress.n}…`
              : `Nén ${heavy.length} ảnh nặng`}
          </button>
          {busy === "run" && progress && (
            <p className="mt-2 truncate text-[12px] text-[#6b7280]">{progress.name}</p>
          )}
        </div>
      )}

      {done && (
        <div className="rounded-xl bg-[#f0faf4] p-3 text-[13px] text-[#14532d]">
          Xong: nén {done.ok} ảnh, bỏ qua {done.skipped} (nén không đáng kể), lỗi {done.failed}. Tiết kiệm khoảng{" "}
          <b>{fmt(done.saved)}</b> mỗi lần tải toàn bộ ảnh.
        </div>
      )}

      {log.length > 0 && (
        <div className={BOX}>
          <p className="text-[12px] font-medium text-[#898989]">Nhật ký (30 dòng gần nhất)</p>
          <ul className="mt-2 space-y-1 font-mono text-[11.5px] text-[#242424]">
            {log.map((l, i) => (
              <li key={i} className="break-all">{l}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
