import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { LOGO_STAR } from "../components/logoStar.js";

// Nhân vật (WebP nền trong suốt) nhúng thẳng vào code, không cần file ngoài.
const CHARACTER_IMG =
  "data:image/webp;base64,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";

export default function NotFoundPage() {
  const navigate = useNavigate();
  const [imgFailed, setImgFailed] = useState(false);

  const goBack = () => {
    if (window.history.length > 1) navigate(-1);
    else navigate("/dashboard");
  };

  return (
    <div className="nf-root">
      <style>{`
        .nf-root {
          --nf-bg: #ffffff;
          --nf-ink: #14141c;
          --nf-mut: #5b5d72;
          --nf-ghost: #f1ecff;
          --nf-glow: rgba(167, 139, 250, 0.22);
          --nf-line: #d9d9e3;
          --nf-acc: #2f7bff;
          min-height: 100vh;
          background: var(--nf-bg);
          color: var(--nf-ink);
          display: flex;
          flex-direction: column;
          position: relative;
          overflow: hidden;
        }
        html.dark .nf-root {
          --nf-bg: #0b0b12;
          --nf-ink: #f4f4fa;
          --nf-mut: #a3a5bb;
          --nf-ghost: #181530;
          --nf-glow: rgba(167, 139, 250, 0.2);
          --nf-line: #34344a;
        }
        .nf-top { padding: 20px 22px; position: relative; z-index: 2; }
        .nf-logo {
          display: inline-flex; align-items: center; gap: 8px;
          font-weight: 800; font-size: 1.3rem; letter-spacing: -0.03em; line-height: 1.1;
          color: var(--nf-ink); text-decoration: none;
        }
        .nf-logo img { display: block; height: 1.5em; width: auto; flex-shrink: 0; }
        .nf-logo .a { color: var(--nf-acc); }
        .nf-logo .s { margin-left: 0.28em; }
        .nf-main {
          flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center;
          text-align: center; padding: 0 24px 64px; position: relative; z-index: 1;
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
          position: relative; width: clamp(10rem, 52vw, 14.5rem); aspect-ratio: 240 / 221;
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
        .nf-title { margin-top: 26px; font-size: 1.5rem; font-weight: 800; letter-spacing: -0.02em; }
        .nf-text { margin-top: 10px; max-width: 21rem; font-size: 0.9rem; color: var(--nf-mut); line-height: 1.55; }
        .nf-actions { margin-top: 26px; display: flex; gap: 10px; flex-wrap: wrap; justify-content: center; }
        .nf-btn {
          display: inline-flex; align-items: center; justify-content: center;
          padding: 12px 26px; border-radius: 999px; font-size: 0.9rem; font-weight: 700;
          text-decoration: none; cursor: pointer; border: 1.5px solid transparent;
          transition: transform 0.12s, background 0.15s;
        }
        .nf-btn:active { transform: scale(0.97); }
        .nf-btn.p { background: var(--nf-ink); color: var(--nf-bg); }
        .nf-btn.p:hover { opacity: 0.88; }
        .nf-btn.g { background: transparent; color: var(--nf-ink); border-color: var(--nf-line); }
        .nf-btn.g:hover { background: rgba(127, 127, 160, 0.1); }
      `}</style>

      <div className="nf-top">
        <Link to="/" className="nf-logo" aria-label="NXX315 Studio">
          <img src={LOGO_STAR} alt="" aria-hidden="true" />
          <span>
            <span className="a">NXX315</span>
            <span className="s">STUDIO</span>
          </span>
        </Link>
      </div>

      <div className="nf-main">
        <div className="nf-hero">
          <span className="nf-ghost" aria-hidden="true">404</span>
          <div className="nf-char">
            {imgFailed ? (
              <span className="nf-fallback" role="img" aria-label="404">⚠️</span>
            ) : (
              <img src={CHARACTER_IMG} alt="" draggable={false} onError={() => setImgFailed(true)} />
            )}
          </div>
        </div>

        <h1 className="nf-title">Không tìm thấy trang</h1>
        <p className="nf-text">
          Lỗi 404: đường dẫn bạn vào không tồn tại, hoặc đã được chuyển đi chỗ khác.
        </p>

        <div className="nf-actions">
          <Link to="/dashboard" className="nf-btn p">Về Trang chủ</Link>
          <button type="button" className="nf-btn g" onClick={goBack}>Quay lại</button>
        </div>
      </div>
    </div>
  );
}
