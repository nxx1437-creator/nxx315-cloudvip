import React, { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { getAppearance, subscribe, checkImage } from "../lib/appearance.js";
import { bgMusic } from "../lib/bgMusic.js";
import { startPrefsSync } from "../lib/userPrefs.js";
import useSession from "../hooks/useSession.js";

/* Lớp hiển thị (không có nút): hình nền, hiệu ứng rơi, tiếng bấm, đồng bộ cài đặt theo tài khoản.
 * Cài đặt nằm trong menu avatar / bảng Cài đặt trên thanh đầu trang (AppearanceModal). */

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

const FX_KEYS = ["sakura", "leaf", "maple", "snow"];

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

/* Tiếng bấm (WebAudio, không cần file âm thanh) */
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

/* Khi có ảnh nền: mọi thẻ/thanh thành kính tối trong suốt, chữ chuyển sáng (giống duckmoney).
 * Không dùng backdrop-filter để khỏi lag. Bảng nổi/modal (fixed hoặc shadow-xl/2xl) dùng nền tối đặc cho dễ đọc. */
const GLASS_CSS = `
html.has-user-bg body { background: transparent !important; }
html.has-user-bg [class~="min-h-screen"] { background-color: transparent !important; background-image: none !important; }
html.has-user-bg [aria-hidden="true"].pointer-events-none.absolute { display: none !important; }

html.has-user-bg header.sticky { background-color: rgb(8 12 20 / 0.55) !important; }
html.has-user-bg .bg-white:not(.fixed):not(.shadow-xl):not(.shadow-2xl),
html.has-user-bg [class*="bg-white/9"]:not(.fixed),
html.has-user-bg [class*="bg-white/8"]:not(.fixed),
html.has-user-bg [class*="bg-white/7"]:not(.fixed) {
  background-color: rgb(8 12 20 / 0.5) !important;
  border-color: rgb(255 255 255 / 0.14) !important;
}
html.has-user-bg .bg-white.fixed,
html.has-user-bg .bg-white.shadow-xl,
html.has-user-bg .bg-white.shadow-2xl {
  background-color: rgb(15 23 42 / 0.97) !important;
  border-color: rgb(255 255 255 / 0.14) !important;
}

html.has-user-bg .bg-slate-50, html.has-user-bg .bg-gray-50, html.has-user-bg .bg-zinc-50,
html.has-user-bg .bg-slate-100, html.has-user-bg .bg-gray-100, html.has-user-bg .bg-zinc-100 {
  background-color: rgb(255 255 255 / 0.07) !important;
}
html.has-user-bg .bg-emerald-50, html.has-user-bg .bg-teal-50, html.has-user-bg .bg-green-50,
html.has-user-bg .bg-cyan-50, html.has-user-bg .bg-emerald-100 {
  background-color: rgb(16 185 129 / 0.16) !important;
}
html.has-user-bg .bg-amber-50, html.has-user-bg .bg-yellow-50, html.has-user-bg .bg-orange-50 {
  background-color: rgb(245 158 11 / 0.16) !important;
}
html.has-user-bg .bg-rose-50, html.has-user-bg .bg-red-50 {
  background-color: rgb(244 63 94 / 0.16) !important;
}
html.has-user-bg .bg-sky-50, html.has-user-bg .bg-blue-50, html.has-user-bg .bg-indigo-50, html.has-user-bg .bg-violet-50 {
  background-color: rgb(99 102 241 / 0.16) !important;
}

html.has-user-bg .border-slate-100, html.has-user-bg .border-slate-200, html.has-user-bg .border-slate-300,
html.has-user-bg .border-gray-100, html.has-user-bg .border-gray-200, html.has-user-bg .border-zinc-200,
html.has-user-bg .border-emerald-100, html.has-user-bg .border-emerald-200, html.has-user-bg .border-cyan-200,
html.has-user-bg .border-t, html.has-user-bg .border-b {
  border-color: rgb(255 255 255 / 0.14) !important;
}
html.has-user-bg [class*="divide-"] > :not([hidden]) ~ :not([hidden]) { border-color: rgb(255 255 255 / 0.12) !important; }

html.has-user-bg .text-black, html.has-user-bg .text-slate-900, html.has-user-bg .text-slate-800,
html.has-user-bg .text-gray-900, html.has-user-bg .text-gray-800, html.has-user-bg .text-zinc-900 { color: #f8fafc !important; }
html.has-user-bg .text-slate-700, html.has-user-bg .text-gray-700 { color: #e2e8f0 !important; }
html.has-user-bg .text-slate-600, html.has-user-bg .text-slate-500,
html.has-user-bg .text-gray-600, html.has-user-bg .text-gray-500 { color: #cbd5e1 !important; }
html.has-user-bg .text-slate-400, html.has-user-bg .text-gray-400 { color: #94a3b8 !important; }
html.has-user-bg .text-emerald-600, html.has-user-bg .text-emerald-700, html.has-user-bg .text-emerald-800 { color: #6ee7b7 !important; }
html.has-user-bg .text-cyan-600, html.has-user-bg .text-cyan-700 { color: #67e8f9 !important; }
html.has-user-bg .text-sky-600, html.has-user-bg .text-sky-700, html.has-user-bg .text-blue-600 { color: #7dd3fc !important; }
html.has-user-bg .text-amber-600, html.has-user-bg .text-amber-700 { color: #fcd34d !important; }
html.has-user-bg .text-rose-500, html.has-user-bg .text-rose-600 { color: #fda4af !important; }

html.has-user-bg input, html.has-user-bg textarea, html.has-user-bg select { color: #f8fafc !important; }
html.has-user-bg input::placeholder, html.has-user-bg textarea::placeholder { color: #94a3b8 !important; }
html.has-user-bg option { color: #0f172a; }
`;

export default function AppearanceLayer() {
  const { pathname } = useLocation();
  const { session } = useSession();
  const uid = session?.user?.id;
  const [st, setSt] = useState(getAppearance);
  const [bgOk, setBgOk] = useState(false);
  useEffect(() => subscribe(setSt), []);

  // Đồng bộ danh sách nhạc + cài đặt giao diện theo tài khoản (đổi trình duyệt vẫn còn)
  useEffect(() => {
    if (!uid) return undefined;
    return startPrefsSync(uid);
  }, [uid]);

  // Chỉ bật giao diện kính khi ảnh nền tải được thật (link hỏng thì giữ giao diện bình thường)
  useEffect(() => {
    let alive = true;
    setBgOk(false);
    if (!st.bg_url) return undefined;
    checkImage(st.bg_url).then((ok) => {
      if (alive) setBgOk(ok);
    });
    return () => {
      alive = false;
    };
  }, [st.bg_url]);

  const off = isOff(pathname);
  const hasBg = !off && !!st.bg_url && bgOk;
  const kinds = off ? [] : FX_KEYS.filter((k) => st.fx[k]);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("has-user-bg", hasBg);
    return () => root.classList.remove("has-user-bg");
  }, [hasBg]);

  // Tiếng bấm: tạm bỏ qua khi đang bật nhạc nền (tránh giành âm thanh làm nhạc bị ngắt khi bấm nút)
  useEffect(() => {
    if (off || !st.click_sound) return undefined;
    const onDown = (e) => {
      const el =
        e.target && e.target.closest
          ? e.target.closest("button,a,[role='button'],[role='switch']")
          : null;
      if (el && !bgMusic.getState().enabled) tick();
    };
    document.addEventListener("pointerdown", onDown, true);
    return () => document.removeEventListener("pointerdown", onDown, true);
  }, [off, st.click_sound]);

  return (
    <>
      <style>{GLASS_CSS}</style>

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
              background: "linear-gradient(rgba(0,0,0,0.12), rgba(0,0,0,0.3))",
            }}
          />
        </div>
      )}

      {kinds.length > 0 && <FallingFx kinds={kinds} />}
    </>
  );
}
