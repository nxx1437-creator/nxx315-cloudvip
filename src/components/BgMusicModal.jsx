import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Music, X, Shuffle, Square, Play, Trash2, Sparkles, Plus, RefreshCw } from "lucide-react";

import { bgMusic, useBgMusic } from "../lib/bgMusic.js";
import { SUGGESTED_SONGS } from "../lib/bgMusicSuggestions.js";
import { fetchSuggestions } from "../lib/bgMusicDiscover.js";

function Switch({ checked, onChange }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${
        checked ? "bg-emerald-500" : "bg-slate-300"
      }`}
    >
      <span
        className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all ${
          checked ? "left-[22px]" : "left-0.5"
        }`}
      />
    </button>
  );
}

// Cửa sổ cài đặt nhạc nền YouTube (vẽ ra ngoài thanh đầu trang bằng portal)
export default function BgMusicModal({ open, onClose }) {
  const m = useBgMusic();
  const [link, setLink] = useState("");
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  const [addingId, setAddingId] = useState(null);
  const [found, setFound] = useState(null); // null = chưa tìm; [] = tìm lỗi -> dùng danh sách cố định
  const [loadingSug, setLoadingSug] = useState(false);

  // Tự tìm nhạc đề xuất trên YouTube lần đầu mở cửa sổ
  const loadSug = (force) => {
    setLoadingSug(true);
    fetchSuggestions(force)
      .then((r) => setFound(r))
      .catch(() => setFound([]))
      .finally(() => setLoadingSug(false));
  };

  useEffect(() => {
    if (open && found === null && !loadingSug) loadSug(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  if (!open) return null;

  const submit = async () => {
    if (busy || !link.trim()) return;
    setBusy(true);
    setMsg(null);
    const r = await bgMusic.add(link);
    setBusy(false);
    if (r.ok) setLink("");
    setMsg(r);
  };

  // Thêm 1 bài trong mục đề xuất vào danh sách
  const addSuggested = async (s) => {
    if (busy || addingId) return;
    setAddingId(s.id);
    setMsg(null);
    const r = await bgMusic.add(s.id);
    setAddingId(null);
    setMsg(r);
  };

  const clearAll = () => {
    if (window.confirm("Xoá toàn bộ danh sách nhạc?")) bgMusic.clearAll();
  };

  // Đề xuất: ưu tiên nhạc tự tìm trên YouTube, lỗi thì dùng danh sách cố định; bỏ bài đã có trong danh sách
  const fromYouTube = !!(found && found.length);
  const pool = fromYouTube ? found : SUGGESTED_SONGS;
  const suggestions = pool.filter((s) => !m.list.some((x) => x.id === s.id)).slice(0, 5);
  const searching = loadingSug && found === null;

  return createPortal(
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-900/40 p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl border border-slate-200 bg-white p-5 shadow-2xl"
      >
        {/* Tiêu đề */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
              <Music size={20} />
            </span>
            <h2 className="text-lg font-extrabold leading-tight text-slate-900">
              Nhạc nền YouTube
            </h2>
          </div>
          <button
            onClick={onClose}
            aria-label="Đóng"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-500 transition hover:bg-slate-100"
          >
            <X size={18} />
          </button>
        </div>

        <p className="mt-3 text-sm text-slate-500">
          Dán link hoặc ID YouTube, nhạc sẽ phát ngẫu nhiên khi bạn ở trên web, kể cả lúc làm nhiệm vụ.
        </p>

        {/* Bật / tắt + Random / Dừng */}
        <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm font-bold text-slate-900">Phát nhạc nền</span>
            <Switch
              checked={m.enabled}
              onChange={(v) => bgMusic.setEnabled(v)}
            />
          </div>
          <div className="mt-3 flex gap-2">
            <button
              onClick={() => bgMusic.playRandom()}
              className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 transition active:scale-95"
            >
              <Shuffle size={15} />
              Random
            </button>
            <button
              onClick={() => bgMusic.stop()}
              className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 transition active:scale-95"
            >
              <Square size={13} />
              Dừng
            </button>
          </div>
        </div>

        {/* Thêm bài */}
        <div className="mt-4 flex gap-2">
          <input
            value={link}
            onChange={(e) => setLink(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") submit();
            }}
            placeholder="Dán link YouTube hoặc ID..."
            className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-800 outline-none placeholder:text-slate-400 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
          />
          <button
            onClick={submit}
            disabled={busy || !link.trim()}
            className="shrink-0 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white transition active:scale-95 disabled:opacity-50"
          >
            {busy ? "..." : "Thêm"}
          </button>
        </div>

        {msg && (
          <p className={`mt-2 text-xs font-semibold ${msg.ok ? "text-emerald-600" : "text-rose-500"}`}>
            {msg.msg}
          </p>
        )}
        {m.error && <p className="mt-2 text-xs font-semibold text-rose-500">{m.error}</p>}

        {/* Đề xuất nhạc (tự tìm trên YouTube) */}
        <div className="mt-5">
          <div className="flex items-center justify-between gap-2">
            <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-400">
              <Sparkles size={13} className="text-amber-500" />
              Đề xuất cho bạn
              {fromYouTube && (
                <span className="rounded-md bg-rose-50 px-1.5 py-0.5 text-[9.5px] font-extrabold text-rose-500">
                  Từ YouTube
                </span>
              )}
            </p>
            <button
              onClick={() => loadSug(true)}
              disabled={loadingSug}
              aria-label="Làm mới đề xuất"
              className="flex h-8 items-center gap-1 rounded-lg border border-slate-200 px-2 text-[11px] font-bold text-slate-500 transition active:scale-95 disabled:opacity-50"
            >
              <RefreshCw size={12} className={loadingSug ? "animate-spin" : ""} />
              Làm mới
            </button>
          </div>

          {searching ? (
            <div className="mt-2 rounded-2xl border border-dashed border-slate-200 p-4 text-center text-sm text-slate-400">
              Đang tìm nhạc trên YouTube...
            </div>
          ) : (
            <div className="mt-2 space-y-2">
              {suggestions.map((s) => (
                <div
                  key={s.id}
                  className="flex items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50/60 p-2.5"
                >
                  <img
                    src={`https://i.ytimg.com/vi/${s.id}/default.jpg`}
                    alt=""
                    className="h-10 w-14 shrink-0 rounded-lg bg-slate-100 object-cover"
                    onError={(e) => {
                      e.currentTarget.style.visibility = "hidden";
                    }}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-semibold text-slate-800">{s.title}</p>
                    {s.tag && <p className="truncate text-[11px] text-slate-400">{s.tag}</p>}
                  </div>
                  <button
                    onClick={() => addSuggested(s)}
                    disabled={!!addingId}
                    aria-label="Thêm vào danh sách"
                    className="flex h-9 shrink-0 items-center gap-1 rounded-xl bg-emerald-600 px-3 text-xs font-bold text-white transition active:scale-95 disabled:opacity-50"
                  >
                    {addingId === s.id ? (
                      "..."
                    ) : (
                      <>
                        <Plus size={14} />
                        Thêm
                      </>
                    )}
                  </button>
                </div>
              ))}
              {suggestions.length === 0 && (
                <div className="rounded-2xl border border-dashed border-slate-200 p-4 text-center text-sm text-slate-400">
                  Bạn đã thêm hết đề xuất. Bấm "Làm mới" để tìm thêm.
                </div>
              )}
            </div>
          )}
        </div>

        {/* Danh sách */}
        <div className="mt-5 flex items-center justify-between gap-2">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Danh sách nhạc ({m.list.length})
          </p>
          {m.list.length > 0 && (
            <button onClick={clearAll} className="text-xs font-bold text-rose-500">
              Xoá tất cả
            </button>
          )}
        </div>

        <div className="mt-2 max-h-60 space-y-2 overflow-y-auto">
          {m.list.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 p-5 text-center text-sm text-slate-400">
              Chưa có bài nào. Dán link YouTube ở trên hoặc chọn một bài đề xuất để thêm.
            </div>
          ) : (
            m.list.map((s) => {
              const isCurrent = m.currentId === s.id;
              return (
                <div
                  key={s.id}
                  className={`flex items-center gap-3 rounded-2xl border p-2.5 ${
                    isCurrent && m.playing
                      ? "border-emerald-300 bg-emerald-50"
                      : "border-slate-200 bg-white"
                  }`}
                >
                  <img
                    src={s.thumb || `https://i.ytimg.com/vi/${s.id}/default.jpg`}
                    alt=""
                    className="h-10 w-14 shrink-0 rounded-lg bg-slate-100 object-cover"
                    onError={(e) => {
                      e.currentTarget.style.visibility = "hidden";
                    }}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-semibold text-slate-800">{s.title}</p>
                    {isCurrent && m.playing ? (
                      <span className="mt-0.5 inline-block rounded-md bg-emerald-500 px-1.5 py-0.5 text-[9.5px] font-extrabold uppercase text-white">
                        Đang phát
                      </span>
                    ) : (
                      <p className="truncate text-[11px] text-slate-400">ID: {s.id}</p>
                    )}
                  </div>
                  <button
                    onClick={() => bgMusic.play(s.id)}
                    aria-label="Phát"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition active:scale-95"
                  >
                    <Play size={15} />
                  </button>
                  <button
                    onClick={() => bgMusic.remove(s.id)}
                    aria-label="Xoá"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-rose-200 bg-rose-50 text-rose-500 transition active:scale-95"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              );
            })
          )}
        </div>

        <p className="mt-4 text-[11px] text-slate-400">
          Danh sách được lưu trên trình duyệt này. Trình duyệt chặn tự phát tiếng nên nhạc sẽ bắt đầu
          ở lần bạn chạm vào trang.
        </p>
      </div>
    </div>,
    document.body
  );
}
