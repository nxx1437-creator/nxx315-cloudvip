import React, { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { getAppearance, subscribe } from "../lib/appearance.js";

/* Lớp hiển thị (không có nút): hình nền, hiệu ứng rơi, tiếng bấm.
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
    // Người dùng đã tự bật hiệu ứng thì luôn chạy (không chặn theo chế độ "giảm chuyển động" của máy)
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

export default function AppearanceLayer() {
  const { pathname } = useLocation();
  const [st, setSt] = useState(getAppearance);
  useEffect(() => subscribe(setSt), []);

  const off = isOff(pathname);
  const hasBg = !off && !!st.bg_url;
  const kinds = off ? [] : FX_KEYS.filter((k) => st.fx[k]);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("has-user-bg", hasBg);
    return () => root.classList.remove("has-user-bg");
  }, [hasBg]);

  useEffect(() => {
    if (off || !st.click_sound) return undefined;
    const onDown = (e) => {
      const el =
        e.target && e.target.closest
          ? e.target.closest("button,a,[role='button'],[role='switch']")
          : null;
      if (el) tick();
    };
    document.addEventListener("pointerdown", onDown, true);
    return () => document.removeEventListener("pointerdown", onDown, true);
  }, [off, st.click_sound]);

  return (
    <>
      <style>{`
        html.has-user-bg body { background: transparent !important; }
        html.has-user-bg [class~="min-h-screen"] { background-color: transparent !important; background-image: none !important; }
        /* Lớp trang trí (mảng xanh mint + lưới) ở đầu trang che mất ảnh nền */
        html.has-user-bg [aria-hidden="true"].pointer-events-none.absolute { display: none !important; }
        /* Thanh đầu trang: kính mờ sáng thay vì nền mint đặc */
        html.has-user-bg header.sticky { background-color: rgb(255 255 255 / 0.85) !important; }
        html.dark.has-user-bg header.sticky { background-color: rgb(18 26 43 / 0.85) !important; }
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
              background: "linear-gradient(rgba(0,0,0,0.12), rgba(0,0,0,0.3))",
            }}
          />
        </div>
      )}

      {kinds.length > 0 && <FallingFx kinds={kinds} />}
    </>
  );
}
