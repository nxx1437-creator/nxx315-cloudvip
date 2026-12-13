import React, { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Home } from "lucide-react";

// Video nhân vật xoay 360° đặt tại public/404-character.mp4
const CHARACTER_VIDEO = "/404-character.mp4";

export default function NotFoundPage() {
  const location = useLocation();
  const [videoFailed, setVideoFailed] = useState(false);

  return (
    <div className="nf-root flex min-h-screen flex-col items-center justify-center px-6 text-center">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Baloo+2:wght@700;800&display=swap');
        .nf-root { background: radial-gradient(ellipse at 50% 30%, #1c1830 0%, #0d0b16 60%, #07060d 100%); }
        .nf-digit {
          font-family: 'Baloo 2', sans-serif;
          font-weight: 800;
          line-height: 1;
          color: #fff;
          font-size: clamp(6.5rem, 30vw, 10rem);
          text-shadow: 0 6px 30px rgba(168, 120, 255, 0.35);
        }
        .nf-char {
          width: clamp(9.5rem, 42vw, 14rem);
          aspect-ratio: 420 / 384;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }
        .nf-char video {
          width: 100%;
          height: 100%;
          object-fit: contain;
          /* nền đen của video hòa vào nền trang */
          mix-blend-mode: screen;
          pointer-events: none;
        }
        .nf-fallback { font-size: 5rem; filter: drop-shadow(0 6px 20px rgba(168,120,255,.5)); }
      `}</style>

      <div className="flex items-center justify-center" style={{ gap: "0.25rem" }}>
        <span className="nf-digit">4</span>
        <div className="nf-char">
          {videoFailed ? (
            <span className="nf-fallback" role="img" aria-label="404">🐱</span>
          ) : (
            <video
              src={CHARACTER_VIDEO}
              autoPlay
              loop
              muted
              playsInline
              preload="auto"
              aria-hidden="true"
              onError={() => setVideoFailed(true)}
            />
          )}
        </div>
        <span className="nf-digit">4</span>
      </div>

      <h2 className="mt-4 text-xl font-bold text-white">Không tìm thấy trang!</h2>
      <p className="mt-2 max-w-xs text-sm text-slate-400">
        Đường dẫn bạn vào không tồn tại, hoặc đã được chuyển đi chỗ khác.
      </p>

      <Link
        to="/dashboard"
        className="mt-7 flex w-full max-w-xs items-center justify-center gap-2 rounded-full bg-gradient-to-r from-violet-400 to-fuchsia-500 py-3 text-sm font-bold text-white shadow-lg shadow-violet-500/30 transition hover:brightness-110"
      >
        <Home size={16} /> Về Trang chủ
      </Link>

      <p className="mt-8 rounded-full bg-white/5 px-3.5 py-1.5 font-mono text-xs text-slate-500">
        ID: {location.pathname}
      </p>
    </div>
  );
}
