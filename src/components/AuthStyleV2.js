// src/components/AuthStyleV2.js
// Giao diện mới: Đăng ký (khu giới thiệu Rewards + card xanh trắng) và Đăng nhập (kiểu Supabase).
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
.au-rg-logo{font-size:19px!important;gap:8px}
.au.au-gh .au-rg-top .au-tbtn,.au.au-gh .au-rg-top .au-tbtn.theme{height:38px;background:rgba(255,255,255,.16);border-color:rgba(255,255,255,.32);color:#fff}

/* ===== ĐĂNG KÝ: khu giới thiệu NXX315 Studio Rewards ===== */
.au-rg-hero{position:relative;overflow:hidden;color:#fff;background:linear-gradient(155deg,#0a6e49 0%,#0f9a68 55%,#2fbf8c 100%)}
.au-gh[data-theme="dark"] .au-rg-hero{background:linear-gradient(155deg,#04261c 0%,#0a4a36 55%,#0e6e4e 100%)}
.au-rg-ring{position:absolute;border-radius:50%;pointer-events:none}
.au-rg-ring.r1{width:260px;height:260px;right:-90px;top:-70px;border:1.5px solid rgba(255,255,255,.16)}
.au-rg-ring.r2{width:160px;height:160px;left:-64px;bottom:34px;background:rgba(255,255,255,.06)}
.au-rg-in{position:relative;z-index:1;max-width:480px;margin:0 auto;padding:78px 20px 64px}
.au-rg-kicker{display:inline-flex;align-items:center;gap:8px;padding:6px 12px;border-radius:999px;background:rgba(255,255,255,.14);border:1px solid rgba(255,255,255,.26);font-size:11.5px;font-weight:700;letter-spacing:.08em}
.au-rg-kicker i{display:block;width:7px;height:7px;border-radius:50%;background:#bff5da;box-shadow:0 0 0 3px rgba(191,245,218,.25)}
.au-rg-h1{margin-top:14px;max-width:15em;font-weight:800;font-size:clamp(25px,7.4vw,32px);line-height:1.15;letter-spacing:-.025em}
.au-rg-sub{margin-top:10px;max-width:30em;font-size:14.5px;line-height:1.55;color:rgba(255,255,255,.88)}

/* đồ họa ví xu minh họa */
.au-rg-wallet{margin-top:20px;width:min(200px,58%);padding:13px 14px;border-radius:18px;background:rgba(255,255,255,.14);border:1px solid rgba(255,255,255,.28);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)}
.au-rg-wtop{display:flex;justify-content:space-between;align-items:center;gap:6px;font-size:11.5px;color:rgba(255,255,255,.85)}
.au-rg-wtop em{font-style:normal;font-size:10px;padding:2px 7px;border-radius:999px;background:rgba(255,255,255,.18);white-space:nowrap}
.au-rg-bal{display:flex;align-items:center;gap:6px;margin-top:6px}
.au-rg-bal strong{font-size:26px;font-weight:800;letter-spacing:-.02em;line-height:1.1}
.au-rg-bal span{font-size:12px;color:rgba(255,255,255,.82)}
.au-rg-coin{display:block;flex-shrink:0;width:18px;height:18px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff2b3,#f6c445 60%,#d9a021);box-shadow:inset 0 0 0 2px rgba(255,255,255,.35)}
.au-rg-bar{margin-top:10px;height:7px;border-radius:999px;background:rgba(255,255,255,.22);overflow:hidden}
.au-rg-bar i{display:block;width:60%;height:100%;border-radius:inherit;background:#fff}
.au-rg-wrow{display:flex;justify-content:space-between;margin-top:6px;font-size:11.5px;color:rgba(255,255,255,.85)}
.au-rg-tags{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}
.au-rg-tags span{font-size:10.5px;font-weight:600;padding:3px 8px;border-radius:999px;background:rgba(255,255,255,.94);color:#0a6e49}

/* ===== ĐĂNG KÝ: card xanh trắng độc lập + mascot góc phải ===== */
.au-rg-stage{position:relative;max-width:480px;margin:-40px auto 0;padding:0 16px 48px}
.au-rg-mascot{position:absolute;right:6px;top:-122px;z-index:3;pointer-events:none;animation:auBob 4s ease-in-out infinite}
.au-rg-mascot .au-img{height:150px;width:auto;filter:drop-shadow(0 8px 12px rgba(5,60,40,.28))}
@keyframes auBob{0%,100%{transform:translateY(0)}50%{transform:translateY(-5px)}}
.au-rg-card{position:relative;overflow:hidden;padding:28px 20px 22px;border-radius:24px;background:var(--card);border:1px solid rgba(15,138,92,.2);box-shadow:0 18px 44px rgba(8,70,48,.16)}
.au-rg-card::before{content:"";position:absolute;left:0;right:0;top:0;height:5px;background:linear-gradient(90deg,var(--acc2),var(--acc),#5fd6a6)}
.au-gh[data-theme="dark"] .au-rg-card{border-color:var(--line);box-shadow:0 18px 44px rgba(0,0,0,.45)}
.au-rg-h2{font-weight:800;font-size:24px;line-height:1.2;letter-spacing:-.02em;color:var(--fg)}
.au-rg-hsub{margin-top:4px;font-size:14px;color:var(--mut)}
.au-rg-card .au-body{margin-top:18px}
.au-rg-foot{margin-top:20px;padding-top:16px;border-top:1px solid var(--line);text-align:center;font-size:14px;color:var(--mut)}
.au-rg-foot .au-link::after{content:" \\2192"}

/* ===== ĐĂNG NHẬP (kiểu Supabase) ===== */
.au-sb-main{max-width:440px;margin:0 auto;padding:72px 24px 40px}
.au-sb-logo{font-size:24px!important;margin-bottom:44px}
.au-sb-h1{font-weight:500;font-size:clamp(28px,8vw,34px);letter-spacing:-.03em;line-height:1.15}
.au-sb-sub{margin:8px 0 30px;color:var(--mut);font-size:15px}
.au-sb-foot{margin-top:28px;text-align:center;font-size:15px;color:var(--mut)}
`;
