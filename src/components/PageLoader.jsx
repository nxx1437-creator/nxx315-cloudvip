import React, { useEffect, useState } from "react";

// Màn hình chờ khi chuyển trang (Suspense), tối giản: ngôi sao lớn nhấp nhẹ + thanh chạy mảnh.
// Chờ lâu thì hiện dòng liên hệ hỗ trợ. Có bản trắng và đen theo class "dark" trên <html>.
const SLOW_MS = 6000;

const CSS = `
.pl-root{position:fixed;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:34px;padding:24px;text-align:center;background:#fafafa;color:#10b981;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
html.dark .pl-root{background:#0b1120;color:#34d399}
.pl-star{width:112px;height:112px;animation:pl-pulse 1.8s ease-in-out infinite}
.pl-star path{fill:none;stroke:currentColor;stroke-width:3;stroke-linejoin:round;stroke-linecap:round}
@keyframes pl-pulse{0%,100%{opacity:.5;transform:scale(.95)}50%{opacity:1;transform:scale(1)}}
.pl-bar{position:relative;width:160px;height:3px;border-radius:3px;background:rgba(15,23,42,.08);overflow:hidden}
html.dark .pl-bar{background:rgba(255,255,255,.1)}
.pl-bar::after{content:"";position:absolute;inset:0;width:40%;border-radius:3px;background:currentColor;animation:pl-slide 1.2s ease-in-out infinite}
@keyframes pl-slide{0%{transform:translateX(-100%)}100%{transform:translateX(300%)}}
.pl-help{margin:0;max-width:300px;font-size:13px;line-height:1.55;color:#64748b;opacity:0;transform:translateY(6px);transition:opacity .5s ease,transform .5s ease;pointer-events:none}
.pl-help a{color:inherit;font-weight:600;text-decoration:underline;text-underline-offset:2px}
html.dark .pl-help{color:#94a3b8}
.pl-root.slow .pl-help{opacity:1;transform:none;pointer-events:auto}
@media (prefers-reduced-motion:reduce){.pl-star{animation:none}}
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
        <path d={STAR} />
      </svg>
      <div className="pl-bar" />
      <p className="pl-help">
        Bạn đang gặp sự cố? Liên hệ <a href="mailto:support@nxx315.com">support@nxx315.com</a> để được hỗ trợ
      </p>
      <style>{CSS}</style>
    </div>
  );
}
