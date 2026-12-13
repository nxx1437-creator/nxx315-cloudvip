import React, { useEffect, useState } from "react";

// Màn hình chờ khi chuyển trang (Suspense): ngôi sao có viền màu chạy vòng quanh (kiểu Supabase).
// Chờ lâu thì hiện dòng liên hệ hỗ trợ. Có bản trắng và đen theo class "dark" trên <html>.
const SLOW_MS = 6000;

const STAR =
  "M50 8 L61.2 36.6 L91.8 38.4 L68.1 57.9 L75.9 87.6 L50 71 L24.1 87.6 L31.9 57.9 L8.2 38.4 L38.8 36.6 Z";

const CSS = `
.pl-root{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;padding:24px;text-align:center;background:#fcfcfc;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
html.dark .pl-root{background:#0b1120}
.pl-star{width:96px;height:96px;overflow:visible}
.pl-star path{fill:none;stroke-linejoin:round;stroke-linecap:round}
.pl-base{stroke:rgba(62,207,142,.22);stroke-width:2.4}
html.dark .pl-base{stroke:rgba(62,207,142,.18)}
.pl-run{stroke-width:3.2;stroke-dasharray:26 74;stroke-dashoffset:0;animation:pl-trace 2.4s linear infinite}
.pl-run2{stroke-width:3;stroke-dasharray:14 86;animation-delay:-1.2s}
@keyframes pl-trace{from{stroke-dashoffset:0}to{stroke-dashoffset:-100}}
.pl-help{position:absolute;left:0;right:0;bottom:calc(env(safe-area-inset-bottom,0px) + 48px);margin:0 auto;max-width:300px;font-size:13px;line-height:1.55;color:#64748b;opacity:0;transform:translateY(6px);transition:opacity .5s ease,transform .5s ease;pointer-events:none}
.pl-help a{color:inherit;font-weight:600;text-decoration:underline;text-underline-offset:2px}
html.dark .pl-help{color:#94a3b8}
.pl-root.slow .pl-help{opacity:1;transform:none;pointer-events:auto}
@media (prefers-reduced-motion:reduce){.pl-run{animation-duration:4.8s}}
`;

export default function PageLoader() {
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setSlow(true), SLOW_MS);
    return () => clearTimeout(t);
  }, []);

  return (
    <div className={"pl-root" + (slow ? " slow" : "")}>
      <svg className="pl-star" viewBox="0 0 100 100" role="img" aria-label="Đang tải">
        <defs>
          <linearGradient id="pl-g1" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#3ecf8e" />
            <stop offset="1" stopColor="#86efac" />
          </linearGradient>
          <linearGradient id="pl-g2" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#22d3ee" />
            <stop offset="1" stopColor="#8b5cf6" />
          </linearGradient>
        </defs>
        <path className="pl-base" d={STAR} />
        <path className="pl-run pl-run1" pathLength="100" stroke="url(#pl-g1)" d={STAR} />
        <path className="pl-run pl-run2" pathLength="100" stroke="url(#pl-g2)" d={STAR} />
      </svg>
      <p className="pl-help">
        Bạn đang gặp sự cố? Liên hệ <a href="mailto:support@nxx315.com">support@nxx315.com</a> để được hỗ trợ
      </p>
      <style>{CSS}</style>
    </div>
  );
}
