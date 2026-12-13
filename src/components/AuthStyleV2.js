// src/components/AuthStyleV2.js
// Giao diện mới: Đăng ký (kiểu GitHub thật: nền đen có sao + tím, linh vật nằm giữa ranh giới, form phẳng trên nền trắng) và Đăng nhập (kiểu Supabase).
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
.au-gh .au-lab,.au-sb .au-lab{text-transform:none;letter-spacing:0;font-size:16px;font-weight:600}
.au-gh .au-in{height:48px;border-radius:8px;background:var(--card)}
.au-sb .au-in{height:48px;border-radius:10px;background:var(--in2)}
.au-gh .au-btn,.au-sb .au-btn{height:50px}
.au-gh .au-btn{border-radius:8px;background:var(--acc2);box-shadow:none}
.au-gh .au-btn:disabled{box-shadow:none}
.au-sb .au-btn{border-radius:10px;background:var(--acc2);box-shadow:none}
.au-gh .au-menu{color:var(--fg)}

/* ===== ĐĂNG KÝ: thanh trên (logo trái, nút phải) ===== */
.au-rg-top{left:50%;right:auto;transform:translateX(-50%);width:100%;max-width:480px;padding:0 16px;align-items:center;justify-content:space-between;color:#fff;--accfg:#c9f7e0}
.au-rg-tools{display:flex;gap:10px}
.au-rg-logo{font-size:18px!important;gap:8px}
.au.au-gh .au-rg-top .au-tbtn,.au.au-gh .au-rg-top .au-tbtn.theme{height:36px;min-width:36px;background:rgba(255,255,255,.14);border-color:rgba(255,255,255,.3);color:#fff}

/* ===== ĐĂNG KÝ: khu đầu nền đen, sao li ti, chuyển dần sang tím ở đáy (như GitHub) ===== */
.au-rg-hero{position:relative;overflow:hidden;color:#fff;background:
radial-gradient(1.5px 1.5px at 8% 18%,rgba(255,255,255,.85),transparent),
radial-gradient(1px 1px at 22% 52%,rgba(255,255,255,.7),transparent),
radial-gradient(1.5px 1.5px at 38% 12%,rgba(255,255,255,.6),transparent),
radial-gradient(1px 1px at 55% 40%,rgba(255,255,255,.7),transparent),
radial-gradient(2px 2px at 72% 22%,rgba(255,255,255,.8),transparent),
radial-gradient(1px 1px at 88% 48%,rgba(255,255,255,.7),transparent),
radial-gradient(1.5px 1.5px at 15% 78%,rgba(255,255,255,.7),transparent),
radial-gradient(1px 1px at 46% 84%,rgba(255,255,255,.8),transparent),
radial-gradient(2px 2px at 80% 76%,rgba(255,255,255,.8),transparent),
radial-gradient(1px 1px at 93% 90%,rgba(255,255,255,.6),transparent),
radial-gradient(1px 1px at 30% 66%,rgba(255,255,255,.6),transparent),
radial-gradient(1.5px 1.5px at 64% 70%,rgba(255,255,255,.7),transparent),
linear-gradient(180deg,#000 0%,#030210 48%,#1a0f4a 76%,#5a3fd8 100%)}
.au-rg-ring{display:none}
.au-rg-in{position:relative;z-index:1;max-width:480px;margin:0 auto;padding:68px 20px 120px;transition:padding-bottom .3s}
.au-rg-hero.open .au-rg-in{padding-bottom:130px}
.au-rg-login{font-size:15px;color:#fff}
.au-rg-login .au-link{color:#fff;text-decoration:underline;text-decoration-color:rgba(255,255,255,.85)}
.au-rg-h1{margin-top:14px;font-weight:700;font-size:clamp(28px,8.4vw,36px);line-height:1.15;letter-spacing:-.025em}
.au-rg-sub{margin-top:12px;max-width:28em;font-size:16px;line-height:1.5;color:rgba(255,255,255,.92)}

/* nút "Xem có gì bên trong" */
.au-rg-tog{display:inline-flex;align-items:center;gap:6px;margin-top:18px;padding:4px 0;font-size:16px;font-weight:600;color:#fff}
.au-rg-tog svg{transition:transform .25s}
.au-rg-tog.on svg{transform:rotate(180deg)}
.au-rg-incw{display:grid;grid-template-rows:0fr;transition:grid-template-rows .3s ease}
.au-rg-incw.on{grid-template-rows:1fr}
.au-rg-inc{min-height:0;overflow:hidden;margin:0;padding:0;list-style:none}
.au-rg-incw.on .au-rg-inc{padding-top:18px}
.au-rg-inc li{display:flex;gap:14px;margin-bottom:22px}
.au-rg-inc li:last-child{margin-bottom:0}
.au-rg-inc svg{flex-shrink:0;margin-top:2px;color:#fff}
.au-rg-inc b{display:block;font-size:16px;font-weight:600}
.au-rg-inc p{margin-top:4px;font-size:15px;line-height:1.5;color:rgba(255,255,255,.9)}

/* ===== ĐĂNG KÝ: form phẳng trên nền trắng, linh vật nằm giữa ranh giới đen/trắng ===== */
.au-rg-stage{position:relative;max-width:480px;margin:0 auto;padding:0 20px 48px}
.au-rg-mascot{position:absolute;left:50%;right:auto;bottom:auto;margin:0;width:max-content;top:-78px;z-index:3;pointer-events:none;animation:auBobC 4s ease-in-out infinite}
.au-rg-mascot .au-img{height:150px;width:auto;max-width:none;filter:drop-shadow(0 8px 14px rgba(40,20,120,.35))}
@keyframes auBobC{0%,100%{transform:translateX(-50%) translateY(0)}50%{transform:translateX(-50%) translateY(-4px)}}
.au-rg-card{position:relative;padding:96px 0 8px;border:0;border-radius:0;background:transparent;box-shadow:none}
.au-rg-card::before{display:none}
.au-rg-h2{font-weight:700;font-size:28px;line-height:1.2;letter-spacing:-.02em;color:var(--fg)}
.au-rg-hsub{margin-top:6px;font-size:15px;color:var(--mut)}
.au-rg-card .au-body{margin-top:28px}
.au-rg-login .au-link::after{content:" \\2192"}

/* ===== ĐĂNG NHẬP (kiểu Supabase) ===== */
.au-sb-main{max-width:440px;margin:0 auto;padding:72px 24px 40px}
.au-sb-logo{font-size:24px!important;margin-bottom:44px}
.au-sb-h1{font-weight:500;font-size:clamp(28px,8vw,34px);letter-spacing:-.03em;line-height:1.15}
.au-sb-sub{margin:8px 0 30px;color:var(--mut);font-size:15px}
.au-sb-foot{margin-top:28px;text-align:center;font-size:15px;color:var(--mut)}
`;
