import React from "react";
import { Link, useLocation } from "react-router-dom";
import { Home } from "lucide-react";

// Nhân vật (WebP nền trong suốt) nhúng thẳng vào code, không cần file ngoài.
const CHARACTER_IMG =
  "data:image/webp;base64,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";

export default function NotFoundPage() {
  const location = useLocation();

  return (
    <div className="nf-root flex min-h-screen flex-col items-center justify-center px-6 text-center">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Baloo+2:wght@700;800&display=swap');
        .nf-root { background: #ffffff; }
        .nf-row { display: flex; align-items: center; justify-content: center; gap: 0.1rem; }
        .nf-digit {
          font-family: 'Baloo 2', sans-serif;
          font-weight: 800;
          line-height: 1;
          color: #14141c;
          font-size: clamp(6.5rem, 30vw, 10rem);
        }
        .nf-char {
          width: clamp(9.5rem, 42vw, 13.5rem);
          aspect-ratio: 200 / 183;
          flex-shrink: 0;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .nf-char img {
          width: 100%;
          height: 100%;
          object-fit: contain;
          user-select: none;
          -webkit-user-drag: none;
          animation: nf-float 3.2s ease-in-out infinite;
          filter: drop-shadow(0 10px 18px rgba(150, 110, 230, 0.28));
        }
        @keyframes nf-float {
          0%, 100% { transform: translateY(0) rotate(-1.5deg); }
          50% { transform: translateY(-8px) rotate(1.5deg); }
        }
        @media (prefers-reduced-motion: reduce) { .nf-char img { animation: none; } }
      `}</style>

      <div className="nf-row">
        <span className="nf-digit">4</span>
        <div className="nf-char">
          <img src={CHARACTER_IMG} alt="" draggable={false} />
        </div>
        <span className="nf-digit">4</span>
      </div>

      <h2 className="mt-3 text-xl font-bold text-slate-900">Không tìm thấy trang!</h2>
      <p className="mt-2 max-w-xs text-sm text-slate-500">
        Đường dẫn bạn vào không tồn tại, hoặc đã được chuyển đi chỗ khác.
      </p>

      <Link
        to="/dashboard"
        className="mt-7 flex items-center justify-center gap-2 rounded-full bg-slate-900 px-8 py-3 text-sm font-bold text-white shadow-lg shadow-slate-900/20 transition hover:bg-slate-800"
      >
        <Home size={16} /> Về Trang chủ
      </Link>

      <p className="mt-8 rounded-full bg-slate-100 px-3.5 py-1.5 font-mono text-xs text-slate-400">
        ID: {location.pathname}
      </p>
    </div>
  );
}
