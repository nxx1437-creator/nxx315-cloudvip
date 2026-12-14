import React, { useState } from "react";
import { Link } from "react-router-dom";
import { NOT_FOUND_CHARACTER } from "../lib/notFoundCharacter.js";

export default function NotFoundPage() {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div className="nf-root">
      <style>{`
        .nf-root {
          --nf-bg: #ffffff;
          --nf-ink: #14141c;
          --nf-mut: #5b5d72;
          --nf-ghost: #f1ecff;
          --nf-glow: rgba(167, 139, 250, 0.22);
          min-height: 100vh;
          background: var(--nf-bg);
          color: var(--nf-ink);
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          text-align: center;
          padding: 32px 24px 56px;
          position: relative;
          overflow: hidden;
        }
        html.dark .nf-root {
          --nf-bg: #0b0b12;
          --nf-ink: #f4f4fa;
          --nf-mut: #a3a5bb;
          --nf-ghost: #181530;
          --nf-glow: rgba(167, 139, 250, 0.2);
        }
        .nf-hero {
          position: relative; width: min(21rem, 92vw);
          display: flex; align-items: center; justify-content: center;
        }
        .nf-hero::before {
          content: ""; position: absolute; left: 50%; top: 50%;
          width: 120%; aspect-ratio: 1; transform: translate(-50%, -50%);
          background: radial-gradient(closest-side, var(--nf-glow), transparent);
          pointer-events: none;
        }
        .nf-ghost {
          position: absolute; left: 50%; top: 50%; transform: translate(-50%, -52%);
          font-weight: 900; line-height: 1; letter-spacing: -0.04em;
          font-size: clamp(8.5rem, 44vw, 12.5rem);
          color: var(--nf-ghost); user-select: none; pointer-events: none;
        }
        .nf-char {
          position: relative; width: clamp(10rem, 50vw, 15rem); aspect-ratio: 424 / 391;
          display: flex; align-items: center; justify-content: center;
        }
        .nf-char img {
          width: 100%; height: 100%; object-fit: contain; user-select: none; -webkit-user-drag: none;
          filter: drop-shadow(0 14px 18px rgba(124, 92, 220, 0.25));
          animation: nf-float 3.2s ease-in-out infinite;
        }
        .nf-fallback { font-size: 5rem; }
        @keyframes nf-float { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-9px); } }
        @media (prefers-reduced-motion: reduce) { .nf-char img { animation: none; } }
        .nf-title { margin-top: 24px; font-size: 1.5rem; font-weight: 800; letter-spacing: -0.02em; }
        .nf-text { margin-top: 10px; max-width: 21rem; font-size: 0.9rem; color: var(--nf-mut); line-height: 1.55; }
        .nf-home {
          margin-top: 22px;
          display: inline-block;
          padding: 10px 22px;
          border-radius: 999px;
          background: var(--nf-ink);
          color: var(--nf-bg);
          font-size: 0.8rem;
          font-weight: 500;
          line-height: 1.2;
          text-decoration: none;
        }
        .nf-home:hover { opacity: 0.85; }
      `}</style>

      <div className="nf-hero">
        <span className="nf-ghost" aria-hidden="true">404</span>
        <div className="nf-char">
          {imgFailed ? (
            <span className="nf-fallback" role="img" aria-label="404">⚠️</span>
          ) : (
            <img
              src={NOT_FOUND_CHARACTER}
              alt=""
              draggable={false}
              onError={() => setImgFailed(true)}
            />
          )}
        </div>
      </div>

      <h1 className="nf-title">Không tìm thấy trang</h1>
      <p className="nf-text">
        Lỗi 404: đường dẫn bạn vào không tồn tại, hoặc đã được chuyển đi chỗ khác.
      </p>

      <Link to="/dashboard" className="nf-home">Về Trang chủ</Link>
    </div>
  );
}
