// src/components/AuthStyleV2.js
// Giao diện mới: Đăng ký (kiểu GitHub) và Đăng nhập (kiểu Supabase).
// Chỉ áp dụng khi AuthShell nhận mode="register" hoặc mode="login".
export const AUTH_CSS_V2 = `
/* ảnh: không cho giữ lâu / chọn / kéo / lưu */
.au-img{display:block;max-width:100%;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;-webkit-user-drag:none;pointer-events:none}
.au-top-abs{position:absolute;top:12px;right:14px;left:14px;z-index:5}
.au-gh .au-bg,.au-sb .au-bg{display:none}
.au-gh,.au-sb{background:var(--card)}
.au-gh .au-body,.au-sb .au-body{display:flex;flex-direction:column;margin-top:0}
/* xếp lại: Google -> hoặc -> form */
.au-gh .au-body>.au-note,.au-sb .au-body>.au-note{order:-1}
.au-gh .au-google,.au-sb .au-google{order:1}
.au-gh .au-or,.au-sb .au-or{order:2;text-transform:none;letter-spacing:0;font-size:15px;font-weight:400;margin:22px 0}
.au-gh .au-form,.au-sb .au-form{order:3;gap:16px}
.au-gh .au-lab,.au-sb .au-lab{text-transform:none;letter-spacing:0;font-size:15px;font-weight:600}
.au-gh .au-in{height:48px;border-radius:8px}
.au-sb .au-in{height:48px;border-radius:10px;background:var(--in2)}
.au-gh .au-btn,.au-sb .au-btn{height:50px;box-shadow:none}
.au-gh .au-btn{border-radius:8px;background:#1a7f37}
.au-sb .au-btn{border-radius:10px;background:var(--acc2)}

/* ===== ĐĂNG KÝ (kiểu GitHub) ===== */
.au-hero{position:relative;overflow:hidden;color:#fff;
  background:
   radial-gradient(ellipse 80% 120px at 50% 100%,rgba(150,100,255,.75),rgba(99,60,220,.3) 55%,transparent 78%),
   radial-gradient(1.5px 1.5px at 12% 22%,rgba(255,255,255,.8),transparent),
   radial-gradient(1px 1px at 78% 18%,rgba(255,255,255,.7),transparent),
   radial-gradient(1.5px 1.5px at 60% 55%,rgba(255,255,255,.6),transparent),
   radial-gradient(1px 1px at 30% 70%,rgba(255,255,255,.6),transparent),
   radial-gradient(1px 1px at 90% 62%,rgba(255,255,255,.6),transparent),
   radial-gradient(1px 1px at 45% 38%,rgba(255,255,255,.7),transparent),
   radial-gradient(1.5px 1.5px at 20% 86%,rgba(255,255,255,.7),transparent),
   radial-gradient(1px 1px at 72% 84%,rgba(255,255,255,.8),transparent),
   radial-gradient(1px 1px at 8% 60%,rgba(255,255,255,.5),transparent),
   linear-gradient(180deg,#000 0%,#000 50%,#2b1d73 100%)}
.au-hero-bg{position:absolute;inset:0;width:100%;height:100%;max-width:none;object-fit:cover}
.au-hero-in{position:relative;z-index:1;max-width:520px;margin:0 auto;padding:68px 24px 72px}
.au-hero-row{font-size:15px;color:#e6edf3}
.au-hero .au-link{color:#fff;text-decoration:underline;text-decoration-color:#fff}
.au-hero-row .au-link::after{content:" \\2192"}
.au-hero-h1{margin-top:18px;font-weight:700;font-size:clamp(26px,7.5vw,32px);line-height:1.2;letter-spacing:-.02em}
.au-hero-sub{margin-top:12px;font-size:16px;line-height:1.5;color:#e6edf3}
.au-mascot{position:relative;z-index:2;height:0;display:flex;justify-content:center}
.au-mascot .au-img{height:96px;width:auto;transform:translateY(-48px);filter:drop-shadow(0 10px 16px rgba(60,40,160,.35))}
.au-gh-main{max-width:480px;margin:0 auto;padding:28px 24px 48px}
.au-gh-main.has-m{padding-top:68px}
.au-gh-h2{font-weight:700;font-size:26px;letter-spacing:-.02em;margin-bottom:24px}

/* ===== ĐĂNG NHẬP (kiểu Supabase) ===== */
.au-sb-main{max-width:440px;margin:0 auto;padding:72px 24px 40px}
.au-sb-logo{font-size:24px!important;margin-bottom:44px}
.au-sb-h1{font-weight:500;font-size:clamp(28px,8vw,34px);letter-spacing:-.03em;line-height:1.15}
.au-sb-sub{margin:8px 0 30px;color:var(--mut);font-size:15px}
.au-sb-foot{margin-top:28px;text-align:center;font-size:15px;color:var(--mut)}
`;
