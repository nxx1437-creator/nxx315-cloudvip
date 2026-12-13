import React, { useEffect, useState } from "react";

// Màn hình chờ khi chuyển trang (Suspense): viền ngôi sao 4 cánh có dải màu chạy quanh.
// Chờ lâu thì hiện dòng liên hệ hỗ trợ. Có bản trắng và đen theo class "dark" trên <html>.
const SLOW_MS = 6000;

const CSS = `
.pl-root{position:fixed;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;padding:24px;text-align:center;background:#ffffff;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
html.dark .pl-root{background:#0b1120}
.pl-star{width:96px;height:96px;overflow:visible}
.pl-star path{fill:none;stroke-linejoin:round;stroke-linecap:round}
.pl-star .main{stroke-width:3.4}
.pl-star .glow{stroke-width:6;opacity:.45}
.pl-logo{font-size:20px;font-weight:800;letter-spacing:-.5px;color:#0f172a}
.pl-logo .b{color:#1e6fd9}
html.dark .pl-logo{color:#f1f5f9}
html.dark .pl-logo .b{color:#34d399}
.pl-help{margin:0;max-width:320px;font-size:13.5px;line-height:1.55;color:#475569;opacity:0;transform:translateY(6px);transition:opacity .5s ease,transform .5s ease;pointer-events:none}
.pl-help a{color:#1e6fd9;font-weight:600;text-decoration:none}
html.dark .pl-help{color:#cbd5e1}
html.dark .pl-help a{color:#34d399}
.pl-root.slow .pl-help{opacity:1;transform:none;pointer-events:auto}
`;

const STAR = "M50 6 C54 34 66 46 94 50 C66 54 54 66 50 94 C46 66 34 54 6 50 C34 46 46 34 50 6 Z";

export default function PageLoader() {
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setSlow(true), SLOW_MS);
    return () => clearTimeout(t);
  }, []);

  return (
    <div className={"pl-root" + (slow ? " slow" : "")}>
      <svg className="pl-star" viewBox="0 0 100 100" aria-hidden="true">
        <defs>
          <linearGradient
            id="plg"
            gradientUnits="userSpaceOnUse"
            x1="0"
            y1="0"
            x2="60"
            y2="60"
            spreadMethod="repeat"
          >
            <stop offset="0" stopColor="#22d3ee" />
            <stop offset="0.25" stopColor="#6366f1" />
            <stop offset="0.5" stopColor="#ec4899" />
            <stop offset="0.75" stopColor="#f59e0b" />
            <stop offset="1" stopColor="#22d3ee" />
            <animateTransform
              attributeName="gradientTransform"
              type="translate"
              from="0 0"
              to="60 60"
              dur="2.2s"
              repeatCount="indefinite"
            />
          </linearGradient>
          <filter id="plb" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="2.4" />
          </filter>
        </defs>
        <path className="glow" stroke="url(#plg)" filter="url(#plb)" d={STAR} />
        <path className="main" stroke="url(#plg)" d={STAR} />
      </svg>

      <div className="pl-logo">
        NXX315 <span className="b">Studio</span>
      </div>

      <p className="pl-help">
        Bạn đang gặp sự cố? Liên hệ <a href="mailto:support@nxx315.com">support@nxx315.com</a> để được hỗ trợ
      </p>

      <style>{CSS}</style>
    </div>
  );
}
