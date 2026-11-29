import React from "react";

// Màn hình chờ khi chuyển trang (Suspense). Có bản trắng và đen theo class "dark" trên <html>.
const CSS = `
.pl-root{position:fixed;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;background:#ffffff;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
.pl-logo{font-size:22px;font-weight:800;letter-spacing:-0.5px}
.pl-logo .a{color:#0f172a}
.pl-logo .b{color:#38bdf8}
.pl-spin{margin-top:22px;width:28px;height:28px;border:3px solid #e2e8f0;border-top-color:#0068FF;border-radius:50%;animation:pl-spin .8s linear infinite}
html.dark .pl-root{background:#0b1120}
html.dark .pl-logo .a{color:#f1f5f9}
html.dark .pl-logo .b{color:#34d399}
html.dark .pl-spin{border-color:#26324a;border-top-color:#34d399}
@keyframes pl-spin{to{transform:rotate(360deg)}}
`;

export default function PageLoader() {
  return (
    <div className="pl-root">
      <div className="pl-logo">
        <span className="a">NXX315</span> <span className="b">Studio</span>
      </div>
      <div className="pl-spin" />
      <style>{CSS}</style>
    </div>
  );
}
