// src/components/AuthStyleV2.js
// Giao diện mới: Đăng ký (kiểu GitHub, có "Xem có gì bên trong" + card xanh trắng) và Đăng nhập (kiểu Supabase).
// Chỉ áp dụng khi AuthShell nhận mode="register" hoặc mode="login".
export const AUTH_CSS_V2 = `
/* ảnh: không cho giữ lâu / chọn / kéo / lưu */
.au-img{display:block;max-width:100%;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;-webkit-user-drag:none;pointer-events:none}
.au-top-abs{position:absolute;top:12px;right:14px;left:14px;z-index:5}
.au-gh .au-bg,.au-sb .au-bg{display:none}
.au-gh{background:var(--bg)}
.au-sb{background:var(--card)}
.au-gh .au-body,.au-sb .au-body{display:flex;flex-direction:column;margin-top:0}
/* xếp lại: Google -> hoặc -> form */
.au-gh .au-body>.au-note,.au-sb .au-body>.au-note{order:-1}
.au-gh .au-google,.au-sb .au-google{order:1}
.au-gh .au-or,.au-sb .au-or{order:2;text-transform:none;letter-spacing:0;font-size:15px;font-weight:400;margin:22px 0}
.au-gh .au-form,.au-sb .au-form{order:3;gap:16px}
.au-gh .au-lab,.au-sb .au-lab{text-transform:none;letter-spacing:0;font-size:15px;font-weight:600}
.au-gh .au-in{height:48px;border-radius:12px;background:var(--in2)}
.au-sb .au-in{height:48px;border-radius:10px;background:var(--in2)}
.au-gh .au-btn,.au-sb .au-btn{height:50px}
.au-gh .au-btn{border-radius:12px;background:linear-gradient(180deg,var(--acc),var(--acc2));box-shadow:0 8px 18px rgba(15,138,92,.22)}
.au-gh .au-btn:disabled{box-shadow:none}
.au-sb .au-btn{border-radius:10px;background:var(--acc2);box-shadow:none}
.au-gh .au-menu{color:var(--fg)}

/* ===== ĐĂNG KÝ: thanh trên (logo trái, nút phải) ===== */
.au-rg-top{left:50%;right:auto;transform:translateX(-50%);width:100%;max-width:480px;padding:0 16px;align-items:center;justify-content:space-between;color:#fff;--accfg:#c9f7e0}
.au-rg-tools{display:flex;gap:10px}
.au-rg-logo{font-size:18px!important;gap:8px}
.au.au-gh .au-rg-top .au-tbtn,.au.au-gh .au-rg-top .au-tbtn.theme{height:36px;min-width:36px;background:rgba(255,255,255,.16);border-color:rgba(255,255,255,.32);color:#fff}

/* ===== ĐĂNG KÝ: khu đầu xanh, gọn như GitHub ===== */
.au-rg-hero{position:relative;overflow:hidden;color:#fff;background:linear-gradient(155deg,#0a6e49 0%,#0f9a68 60%,#25b583 100%)}
.au-gh[data-theme="dark"] .au-rg-hero{background:linear-gradient(155deg,#04261c 0%,#0a4a36 55%,#0e6e4e 100%)}
.au-rg-ring{position:absolute;border-radius:50%;pointer-events:none}
.au-rg-ring.r1{width:240px;height:240px;right:-90px;top:-80px;border:1.5px solid rgba(255,255,255,.14)}
.au-rg-ring.r2{width:130px;height:130px;left:-50px;bottom:40px;background:rgba(255,255,255,.05)}
.au-rg-in{position:relative;z-index:1;max-width:480px;margin:0 auto;padding:68px 20px 92px;transition:padding-bottom .3s}
.au-rg-hero.open .au-rg-in{padding-bottom:112px}
.au-rg-login{font-size:14.5px;color:rgba(255,255,255,.9)}
.au-rg-login .au-link{color:#fff;text-decoration:underline;text-decoration-color:rgba(255,255,255,.7)}
.au-rg-h1{margin-top:14px;font-weight:800;font-size:clamp(26px,7.6vw,32px);line-height:1.18;letter-spacing:-.025em}
.au-rg-sub{margin-top:8px;max-width:28em;font-size:15px;line-height:1.5;color:rgba(255,255,255,.9)}

/* nút "Xem có gì bên trong" */
.au-rg-tog{display:inline-flex;align-items:center;gap:6px;margin-top:16px;padding:4px 0;font-size:15px;font-weight:700;color:#fff}
.au-rg-tog svg{transition:transform .25s}
.au-rg-tog.on svg{transform:rotate(180deg)}
.au-rg-incw{display:grid;grid-template-rows:0fr;transition:grid-template-rows .3s ease}
.au-rg-incw.on{grid-template-rows:1fr}
.au-rg-inc{min-height:0;overflow:hidden;margin:0;padding:0;list-style:none}
.au-rg-incw.on .au-rg-inc{padding-top:12px}
.au-rg-inc li{display:flex;gap:12px;margin-bottom:16px}
.au-rg-inc li:last-child{margin-bottom:0}
.au-rg-inc svg{flex-shrink:0;margin-top:2px;color:#bff5da}
.au-rg-inc b{display:block;font-size:15px;font-weight:700}
.au-rg-inc p{margin-top:2px;font-size:14px;line-height:1.45;color:rgba(255,255,255,.85)}

/* ===== ĐĂNG KÝ: card xanh trắng độc lập + mascot góc phải ===== */
.au-rg-stage{position:relative;max-width:480px;margin:-36px auto 0;padding:0 16px 48px}
.au-rg-mascot{position:absolute;right:14px;top:-96px;z-index:3;pointer-events:none;animation:auBob 4s ease-in-out infinite}
.au-rg-mascot .au-img{height:118px;width:auto;filter:drop-shadow(0 6px 10px rgba(5,60,40,.25))}
@keyframes auBob{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}
.au-rg-card{position:relative;overflow:hidden;padding:26px 20px 24px;border-radius:24px;background:var(--card);border:1px solid rgba(15,138,92,.2);box-shadow:0 16px 40px rgba(8,70,48,.14)}
.au-rg-card::before{content:"";position:absolute;left:0;right:0;top:0;height:5px;background:linear-gradient(90deg,var(--acc2),var(--acc),#5fd6a6)}
.au-gh[data-theme="dark"] .au-rg-card{border-color:var(--line);box-shadow:0 16px 40px rgba(0,0,0,.45)}
.au-rg-h2{font-weight:800;font-size:24px;line-height:1.2;letter-spacing:-.02em;color:var(--fg)}
.au-rg-hsub{margin-top:4px;font-size:14px;color:var(--mut)}
.au-rg-card .au-body{margin-top:16px}
.au-rg-login .au-link::after{content:" \\2192"}

/* ===== ĐĂNG NHẬP (kiểu Supabase) ===== */
.au-sb-main{max-width:440px;margin:0 auto;padding:72px 24px 40px}
.au-sb-logo{font-size:24px!important;margin-bottom:44px}
.au-sb-h1{font-weight:500;font-size:clamp(28px,8vw,34px);letter-spacing:-.03em;line-height:1.15}
.au-sb-sub{margin:8px 0 30px;color:var(--mut);font-size:15px}
.au-sb-foot{margin-top:28px;text-align:center;font-size:15px;color:var(--mut)}
`;
