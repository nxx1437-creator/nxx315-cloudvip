import React, { useEffect, useState } from "react";

// Màn hình chờ khi chuyển trang (Suspense), tối giản: một vòng tròn quay.
// Chờ lâu thì hiện dòng liên hệ hỗ trợ. Có bản trắng và đen theo class "dark" trên <html>.
const SLOW_MS = 6000;

const CSS = `
.pl-root{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;padding:24px;text-align:center;background:#fafafa;color:#8b5cf6;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
html.dark .pl-root{background:#0b1120;color:#a78bfa}
.pl-spin{width:44px;height:44px;border-radius:50%;border:3.5px solid rgba(139,92,246,.18);border-top-color:currentColor;animation:pl-rotate .8s linear infinite}
html.dark .pl-spin{border-color:rgba(167,139,250,.2);border-top-color:currentColor}
@keyframes pl-rotate{to{transform:rotate(360deg)}}
.pl-help{position:absolute;left:0;right:0;bottom:calc(env(safe-area-inset-bottom,0px) + 48px);margin:0 auto;max-width:300px;font-size:13px;line-height:1.55;color:#64748b;opacity:0;transform:translateY(6px);transition:opacity .5s ease,transform .5s ease;pointer-events:none}
.pl-help a{color:inherit;font-weight:600;text-decoration:underline;text-underline-offset:2px}
html.dark .pl-help{color:#94a3b8}
.pl-root.slow .pl-help{opacity:1;transform:none;pointer-events:auto}
@media (prefers-reduced-motion:reduce){.pl-spin{animation-duration:2s}}
`;

export default function PageLoader() {
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setSlow(true), SLOW_MS);
    return () => clearTimeout(t);
  }, []);

  return (
    <div className={"pl-root" + (slow ? " slow" : "")}>
      <div className="pl-spin" role="status" aria-label="Đang tải" />
      <p className="pl-help">
        Bạn đang gặp sự cố? Liên hệ <a href="mailto:support@nxx315.com">support@nxx315.com</a> để được hỗ trợ
      </p>
      <style>{CSS}</style>
    </div>
  );
}
