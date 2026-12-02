import React, { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { getAppearance, subscribe, checkImage } from "../lib/appearance.js";
import { bgMusic } from "../lib/bgMusic.js";
import { startPrefsSync } from "../lib/userPrefs.js";
import { applyRootBg, clearRootBg } from "../lib/rootBg.js";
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

/* Hiệu ứng rơi bản nhẹ: ~14 hạt, 30 khung/giây, độ phân giải canvas 1x, dừng khi ẩn tab */
function FallingFx({ kinds }) {
  const ref = useRef(null);
  const kindsKey = kinds.join(",");

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || !kinds.length) return undefined;
    const ctx = canvas.getContext("2d");
    let w = 0;
    let h = 0;
    const resize = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = w;
      canvas.height = h;
    };
    resize();
    window.addEventListener("resize", resize);

    const total = 14;
    const per = Math.max(4, Math.floor(total / kinds.length));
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
      raf = requestAnimationFrame(loop);
      if (now - last < 32) return; // ~30 khung/giây
      const dt = Math.min((now - last) / 1000, 0.1);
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

/* Tiếng bấm = tiếng mèo kêu "meo~".
 * 1) Ưu tiên file thật: public/sounds/meow.mp3 (tiếng mèo ghi âm thật). Có file này thì dùng, mỗi lần bấm
 *    chỉnh tốc độ phát lệch nhẹ ngẫu nhiên cho tự nhiên và chỉ phát tối đa ~1,2 giây.
 * 2) Chưa có file → dùng bản tổng hợp WebAudio, bản MỀM: sóng tam giác (không rè như sóng răng cưa),
 *    ngắn ~0,28 giây, qua bộ lọc nguyên âm nhẹ rồi lọc bớt âm chói, âm lượng nhỏ. */
let audioCtx = null;
let meowBuf = null;
let meowTry = 0; // 0 chưa thử, 1 đang tải, 2 có file thật, 3 không có file → dùng bản tổng hợp

function loadMeowFile(ac) {
  if (meowTry !== 0) return;
  meowTry = 1;
  fetch("/sounds/meow.mp3", { cache: "force-cache" })
    .then((r) => {
      const type = r.headers.get("content-type") || "";
      if (!r.ok || !/audio|octet-stream|mpeg|ogg|wav/i.test(type)) throw new Error("no meow file");
      return r.arrayBuffer();
    })
    .then((ab) => new Promise((res, rej) => ac.decodeAudioData(ab, res, rej)))
    .then((buf) => {
      meowBuf = buf;
      meowTry = 2;
    })
    .catch(() => {
      meowTry = 3;
    });
}

function playMeowFile(ac) {
  const now = ac.currentTime;
  const src = ac.createBufferSource();
  src.buffer = meowBuf;
  src.playbackRate.value = 0.94 + Math.random() * 0.14;
  const g = ac.createGain();
  g.gain.setValueAtTime(0.9, now);
  g.gain.setValueAtTime(0.9, now + 0.9);
  g.gain.exponentialRampToValueAtTime(0.0001, now + 1.2);
  src.connect(g);
  g.connect(ac.destination);
  src.start(now);
  src.stop(now + 1.25);
}

function tick() {
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    audioCtx = audioCtx || new AC();
    if (audioCtx.state === "suspended") audioCtx.resume();

    loadMeowFile(audioCtx);
    if (meowBuf) {
      playMeowFile(audioCtx);
      return;
    }

    const now = audioCtx.currentTime;
    const k = 0.96 + Math.random() * 0.1; // lệch cao độ nhẹ ±5%
    const dur = 0.28;

    // sóng tam giác: êm hơn nhiều so với sóng răng cưa
    const osc = audioCtx.createOscillator();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(540 * k, now);
    osc.frequency.linearRampToValueAtTime(780 * k, now + 0.09); // "me" nhích lên
    osc.frequency.linearRampToValueAtTime(610 * k, now + dur); // "ow" hạ xuống

    // rung rất nhẹ
    const lfo = audioCtx.createOscillator();
    const lfoGain = audioCtx.createGain();
    lfo.frequency.value = 7;
    lfoGain.gain.value = 6;
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    // nguyên âm mềm (Q thấp để không chói)
    const formant = audioCtx.createBiquadFilter();
    formant.type = "bandpass";
    formant.Q.value = 1.2;
    formant.frequency.setValueAtTime(900, now);
    formant.frequency.linearRampToValueAtTime(1700, now + 0.09);
    formant.frequency.linearRampToValueAtTime(1000, now + dur);

    // cắt bớt âm cao gây khó chịu
    const soft = audioCtx.createBiquadFilter();
    soft.type = "lowpass";
    soft.frequency.value = 2400;
    soft.Q.value = 0.5;

    // vào ra từ từ, âm lượng nhỏ
    const gain = audioCtx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.1, now + 0.05);
    gain.gain.setValueAtTime(0.1, now + 0.14);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur + 0.04);

    osc.connect(formant);
    formant.connect(soft);
    soft.connect(gain);
    gain.connect(audioCtx.destination);

    osc.start(now);
    lfo.start(now);
    osc.stop(now + dur + 0.06);
    lfo.stop(now + dur + 0.06);
  } catch {}
}

/* Khi có ảnh nền: dùng giao diện ĐEN sẵn có (darkMode.css) rồi làm các mặt nền trong suốt.
 * Tối ưu cho máy yếu: TẪT backdrop-filter (làm mờ kính rất nặng khi cuộn trên ảnh), chỉ dùng selector theo
 * từng class cụ thể (không dùng [class*=...] quét mọi phần tử).
 * Bảng nổi/modal (fixed hoặc shadow-xl/2xl) dùng nền tối đặc cho dễ đọc. */
const GLASS_CSS = `
html.has-user-bg, html.has-user-bg body { background: transparent !important; }
html.has-user-bg [class~="min-h-screen"] { background-color: transparent !important; background-image: none !important; }
html.has-user-bg [aria-hidden="true"].pointer-events-none.absolute { display: none !important; }
html.has-user-bg [class~="bg-[#eefaf7]"], html.has-user-bg [class~="bg-[#eefaf7]/90"],
html.has-user-bg [class~="bg-[#f6f8fa]"], html.has-user-bg [class~="bg-[#f8fafc]"] { background-color: transparent !important; }

html.has-user-bg .backdrop-blur, html.has-user-bg .backdrop-blur-sm, html.has-user-bg .backdrop-blur-md,
html.has-user-bg .backdrop-blur-lg, html.has-user-bg .backdrop-blur-xl, html.has-user-bg .backdrop-blur-2xl {
  -webkit-backdrop-filter: none !important;
  backdrop-filter: none !important;
}

html.has-user-bg header.sticky, html.has-user-bg footer { background: rgb(8 12 20 / 0.6) !important; }

html.has-user-bg .bg-white:not(.fixed):not(.shadow-xl):not(.shadow-2xl),
html.has-user-bg [class~="bg-white/95"]:not(.fixed), html.has-user-bg [class~="bg-white/90"]:not(.fixed),
html.has-user-bg [class~="bg-white/85"]:not(.fixed), html.has-user-bg [class~="bg-white/80"]:not(.fixed),
html.has-user-bg [class~="bg-white/75"]:not(.fixed), html.has-user-bg [class~="bg-white/70"]:not(.fixed),
html.has-user-bg [class~="dark:bg-[#0d1117]"]:not(.fixed), html.has-user-bg [class~="dark:bg-[#161b22]"]:not(.fixed),
html.has-user-bg [class~="dark:bg-[#21262d]"]:not(.fixed) {
  background-color: rgb(8 12 20 / 0.6) !important;
}
html.has-user-bg .bg-white.fixed,
html.has-user-bg .bg-white.shadow-xl,
html.has-user-bg .bg-white.shadow-2xl {
  background-color: rgb(15 23 42 / 0.97) !important;
}

html.has-user-bg .bg-slate-50, html.has-user-bg .bg-gray-50, html.has-user-bg .bg-zinc-50,
html.has-user-bg .bg-slate-100, html.has-user-bg .bg-gray-100, html.has-user-bg .bg-zinc-100 {
  background-color: rgb(255 255 255 / 0.07) !important;
}
`;

function isDarkStored() {
  let mode = "light";
  try {
    mode = localStorage.getItem("theme_mode") || "light";
  } catch {}
  if (mode === "system") return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  return mode === "dark";
}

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

  // Chỉ bật giao diện nền khi ảnh tải được thật (link hỏng thì giữ giao diện bình thường)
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

  // Có ảnh nền → ép dùng giao diện ĐEN; tắt nền → trả về đúng chế độ đã chọn
  useEffect(() => {
    if (!hasBg) return undefined;
    const el = document.documentElement;
    el.classList.add("has-user-bg");
    const force = () => {
      if (!el.classList.contains("dark")) el.classList.add("dark");
    };
    force();
    const mo = new MutationObserver(force);
    mo.observe(el, { attributes: true, attributeFilter: ["class"] });
    return () => {
      mo.disconnect();
      el.classList.remove("has-user-bg");
      el.classList.toggle("dark", isDarkStored());
    };
  }, [hasBg]);

  // Vẽ thêm ảnh lên nền của cả trang: khi thanh công cụ trình duyệt điện thoại thu lại lúc cuộn,
  // phần đáy vẫn là ảnh chứ không lòi dải đen.
  useEffect(() => {
    if (!hasBg || !st.bg_url) return undefined;
    applyRootBg("appearance", st.bg_url, "rgba(5,8,15,0.52)");
    return () => clearRootBg("appearance");
  }, [hasBg, st.bg_url]);

  // Tiếng bấm (meo): tạm bỏ qua khi đang bật nhạc nền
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
            top: 0,
            left: 0,
            right: 0,
            // Kéo dài xuống dưới đáy: khi thanh công cụ trình duyệt điện thoại thu lại lúc cuộn
            // thì ảnh vẫn phủ kín, không lòi dải đen ở dưới cùng.
            bottom: "-30vh",
            zIndex: -1,
            // 1 lớp duy nhất (lớp phủ tối + ảnh), tách riêng trên GPU để cuộn không phải vẽ lại ảnh
            backgroundImage: `linear-gradient(rgba(5,8,15,0.42), rgba(5,8,15,0.62)), url("${st.bg_url}")`,
            backgroundSize: "cover",
            backgroundPosition: "center",
            transform: "translateZ(0)",
            willChange: "transform",
            contain: "strict",
          }}
        />
      )}

      {kinds.length > 0 && <FallingFx kinds={kinds} />}
    </>
  );
}
