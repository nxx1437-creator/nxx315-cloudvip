import React, { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import {
  getAppearance,
  setAppearance,
  subscribe,
  isSafeImageUrl,
  checkImage,
  MUSIC_URL,
} from "../lib/appearance.js";

/* Không hiện ở trang giới thiệu, trang đăng nhập/đăng ký và admin */
const OFF_EXACT = new Set([
  "/",
  "/about",
  "/login",
  "/register",
  "/auth/callback",
  "/onboarding",
  "/verify-email",
  "/forgot-password",
  "/banned",
  "/account-review",
]);
function isOff(p) {
  const path = p.replace(/\/+$/, "") || "/";
  return OFF_EXACT.has(path) || path.startsWith("/admin");
}

const FX_LIST = [
  { key: "sakura", label: "Hoa anh đào", color: "text-pink-500" },
  { key: "leaf", label: "Lá xanh", color: "text-emerald-500" },
  { key: "maple", label: "Lá phong thu", color: "text-amber-500" },
  { key: "snow", label: "Tuyết rơi", color: "text-sky-400" },
];

/* ---------- Hiệu ứng rơi (canvas nhẹ: tối đa ~24 hạt, dừng khi ẩn tab) ---------- */
function drawParticle(ctx, p) {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.rot);
  ctx.globalAlpha = p.alpha;
  const s = p.size;
  ctx.beginPath();
  if (p.kind === "sakura") {
    ctx.fillStyle = "#ffb7c5";
    ctx.ellipse(0, 0, s * 0.55, s * 0.32, 0, 0, Math.PI * 2);
  } else if (p.kind === "leaf") {
    ctx.fillStyle = "#4ade80";
    ctx.moveTo(0, -s * 0.6);
    ctx.quadraticCurveTo(s * 0.5, 0, 0, s * 0.6);
    ctx.quadraticCurveTo(-s * 0.5, 0, 0, -s * 0.6);
  } else if (p.kind === "maple") {
    ctx.fillStyle = p.alt ? "#f59e0b" : "#ea580c";
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? s * 0.6 : s * 0.28;
      const a = (Math.PI / 5) * i - Math.PI / 2;
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
  } else {
    ctx.fillStyle = "#ffffff";
    ctx.arc(0, 0, s * 0.28, 0, Math.PI * 2);
  }
  ctx.fill();
  ctx.restore();
}

function FallingFx({ kinds }) {
  const ref = useRef(null);
  const kindsKey = kinds.join(",");

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || !kinds.length) return undefined;
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return undefined;
    }
    const ctx = canvas.getContext("2d");
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    let w = 0;
    let h = 0;
    const resize = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const total = 24;
    const per = Math.max(5, Math.floor(total / kinds.length));
    const make = (kind, scatter) => ({
      kind,
      alt: Math.random() > 0.5,
      x: Math.random() * w,
      y: scatter ? Math.random() * h : -20 - Math.random() * 60,
      size: kind === "snow" ? 7 + Math.random() * 8 : 12 + Math.random() * 10,
      vy: kind === "snow" ? 25 + Math.random() * 30 : 35 + Math.random() * 40,
      sway: 10 + Math.random() * 25,
      phase: Math.random() * Math.PI * 2,
      rot: Math.random() * Math.PI * 2,
      vr: (Math.random() - 0.5) * 1.6,
      alpha: 0.65 + Math.random() * 0.3,
    });
    const parts = [];
    kinds.forEach((k) => {
      for (let i = 0; i < per; i++) parts.push(make(k, true));
    });

    let raf = 0;
    let last = performance.now();
    let t = 0;
    const loop = (now) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      t += dt;
      ctx.clearRect(0, 0, w, h);
      for (let i = 0; i < parts.length; i++) {
        const p = parts[i];
        p.y += p.vy * dt;
        p.rot += p.vr * dt;
        const x = p.x + Math.sin(t * 0.8 + p.phase) * p.sway;
        if (p.y > h + 24) {
          parts[i] = make(p.kind, false);
          continue;
        }
        drawParticle(ctx, { ...p, x });
      }
      raf = requestAnimationFrame(loop);
    };
    const start = () => {
      cancelAnimationFrame(raf);
      last = performance.now();
      raf = requestAnimationFrame(loop);
    };
    const onVis = () => {
      if (document.hidden) cancelAnimationFrame(raf);
      else start();
    };
    document.addEventListener("visibilitychange", onVis);
    start();

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVis);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kindsKey]);

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      style={{
        position: "fixed",
        inset: 0,
        width: "100%",
        height: "100%",
        pointerEvents: "none",
        zIndex: 50,
      }}
    />
  );
}

/* ---------- Tiếng bấm (WebAudio, không cần file âm thanh) ---------- */
let audioCtx = null;
function tick() {
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    audioCtx = audioCtx || new AC();
    if (audioCtx.state === "suspended") audioCtx.resume();
    const o = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    o.type = "sine";
    o.frequency.value = 720;
    g.gain.setValueAtTime(0.05, audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.06);
    o.connect(g);
    g.connect(audioCtx.destination);
    o.start();
    o.stop(audioCtx.currentTime + 0.07);
  } catch {}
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
      <span className={tint || "text-slate-800 dark:text-slate-100"}>{label}</span>
      <span
        className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
          on ? "bg-emerald-500" : "bg-slate-300 dark:bg-slate-600"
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

export default function AppearanceLayer() {
  const { pathname } = useLocation();
  const [st, setSt] = useState(getAppearance);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => subscribe(setSt), []);

  const off = isOff(pathname);
  const hasBg = !off && !!st.bg_url;
  const kinds = off ? [] : FX_LIST.filter((f) => st.fx[f.key]).map((f) => f.key);

  // Bật/tắt lớp nền: cho phần nền của trang trong suốt để thấy ảnh phía sau
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("has-user-bg", hasBg);
    return () => root.classList.remove("has-user-bg");
  }, [hasBg]);

  // Tiếng bấm
  useEffect(() => {
    if (off || !st.click_sound) return undefined;
    const onDown = (e) => {
      const el = e.target && e.target.closest ? e.target.closest("button,a,[role='button'],[role='switch']") : null;
      if (el) tick();
    };
    document.addEventListener("pointerdown", onDown, true);
    return () => document.removeEventListener("pointerdown", onDown, true);
  }, [off, st.click_sound]);

  // Nhạc nền (chỉ khi có MUSIC_URL)
  useEffect(() => {
    if (!MUSIC_URL || off || !st.music) return undefined;
    const a = new Audio(MUSIC_URL);
    a.loop = true;
    a.volume = 0.4;
    a.play().catch(() => {});
    return () => a.pause();
  }, [off, st.music]);

  useEffect(() => {
    if (open) {
      setDraft(st.bg_url || "");
      setMsg("");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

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
    setBusy(true);
    setMsg("Đang kiểm tra ảnh...");
    const ok = await checkImage(safe);
    setBusy(false);
    if (!ok) {
      setMsg("Không tải được ảnh từ link này");
      return;
    }
    setAppearance({ bg_url: safe });
    setMsg("Đã lưu hình nền");
  };

  return (
    <>
      <style>{`
        html.has-user-bg body { background: transparent !important; }
        html.has-user-bg [class~="min-h-screen"] { background-color: transparent !important; background-image: none !important; }
        html.has-user-bg .bg-white { background-color: rgb(255 255 255 / 0.9) !important; }
        html.dark.has-user-bg .bg-white { background-color: rgb(18 26 43 / 0.88) !important; }
      `}</style>

      {hasBg && (
        <div
          aria-hidden="true"
          style={{
            position: "fixed",
            inset: 0,
            zIndex: -1,
            backgroundImage: `url("${st.bg_url}")`,
            backgroundSize: "cover",
            backgroundPosition: "center",
          }}
        >
          <div
            style={{
              position: "absolute",
              inset: 0,
              background: "linear-gradient(rgba(0,0,0,0.18), rgba(0,0,0,0.38))",
            }}
          />
        </div>
      )}

      {kinds.length > 0 && <FallingFx kinds={kinds} />}

      {!off && (
        <>
          <button
            type="button"
            aria-label="Cài đặt giao diện"
            onClick={() => setOpen(true)}
            className="fixed right-3 z-[60] flex h-11 w-11 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-lg dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            style={{ bottom: 92 }}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="3" />
              <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
            </svg>
          </button>

          {open && (
            <div className="fixed inset-0 z-[70] flex items-end justify-center bg-black/50" onClick={() => setOpen(false)}>
              <div
                className="max-h-[85vh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-white p-5 shadow-2xl dark:bg-slate-900"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="mb-2 flex items-center justify-between">
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">Cài đặt giao diện</h3>
                  <button type="button" onClick={() => setOpen(false)} className="rounded-lg px-2 py-1 text-slate-500">
                    ✕
                  </button>
                </div>

                <Toggle label="Tiếng khi bấm" on={st.click_sound} onChange={(v) => setAppearance({ click_sound: v })} />
                {MUSIC_URL && (
                  <Toggle label="Nhạc nền" on={st.music} onChange={(v) => setAppearance({ music: v })} />
                )}

                <div className="my-3 border-t border-slate-200 dark:border-slate-700" />
                <p className="mb-2 text-xs font-bold tracking-wider text-slate-500">HÌNH NỀN (LINK ẢNH)</p>
                <div className="flex gap-2">
                  <input
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder="Dán link ảnh https://..."
                    className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                  <button
                    type="button"
                    disabled={busy}
                    onClick={saveBg}
                    className="rounded-xl bg-emerald-500 px-4 py-2 text-sm font-bold text-white disabled:opacity-60"
                  >
                    Lưu
                  </button>
                </div>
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

                <div className="my-3 border-t border-slate-200 dark:border-slate-700" />
                <p className="mb-1 text-xs font-bold tracking-wider text-slate-500">HIỆU ỨNG RƠI</p>
                {FX_LIST.map((f) => (
                  <Toggle
                    key={f.key}
                    label={f.label}
                    tint={f.color}
                    on={!!st.fx[f.key]}
                    onChange={(v) => setAppearance({ fx: { [f.key]: v } })}
                  />
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </>
  );
}
