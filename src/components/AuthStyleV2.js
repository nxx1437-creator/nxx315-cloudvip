// src/components/AuthStyleV2.js
// Giao diện: Đăng ký (thẻ giữa trang) và Đăng nhập (kiểu Supabase).
// Chỉ áp dụng khi AuthShell nhận mode="register" hoặc mode="login".
export const AUTH_CSS_V2 = `
/* ảnh: không cho giữ lâu / chọn / kéo / lưu */
.au-img{display:block;max-width:100%;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;-webkit-user-drag:none;pointer-events:none}
.au-top-abs{position:absolute;top:12px;right:14px;left:14px;z-index:5}

/* ===== ĐĂNG NHẬP (kiểu Supabase) ===== */
.au-sb .au-bg{display:none}
.au-sb{background:var(--card)}
.au-sb .au-body{display:flex;flex-direction:column;margin-top:0}
/* xếp lại: Google -> hoặc -> form */
.au-sb .au-body>.au-note{order:-1}
.au-sb .au-google{order:1}
.au-sb .au-or{order:2;text-transform:none;letter-spacing:0;font-size:15px;font-weight:400;margin:22px 0}
.au-sb .au-form{order:3;gap:16px}
.au-sb .au-lab{text-transform:none;letter-spacing:0;font-size:15px;font-weight:600}
.au-sb .au-in{height:48px;border-radius:10px;background:var(--in2)}
.au-sb .au-btn{height:50px;box-shadow:none;border-radius:10px;background:var(--acc2)}
.au-sb-main{max-width:440px;margin:0 auto;padding:72px 24px 40px}
.au-sb-logo{font-size:24px!important;margin-bottom:44px}
.au-sb-h1{font-weight:500;font-size:clamp(28px,8vw,34px);letter-spacing:-.03em;line-height:1.15}
.au-sb-sub{margin:8px 0 30px;color:var(--mut);font-size:15px}
.au-sb-foot{margin-top:28px;text-align:center;font-size:15px;color:var(--mut)}

/* ===== ĐĂNG KÝ (thẻ giữa trang) ===== */
.au-rg{position:relative;overflow:hidden;min-height:100vh;
  background:linear-gradient(160deg,#eef6ff 0%,#f6f0ff 55%,#eefbf5 100%)}
.au-rg[data-theme="dark"]{background:linear-gradient(160deg,#0a1020 0%,#17113a 60%,#0b1f1c 100%)}
.au-rg::before{content:"";position:absolute;inset:0;pointer-events:none;
  background:
   radial-gradient(circle at 12% 8%,rgba(99,102,241,.20),transparent 42%),
   radial-gradient(circle at 92% 88%,rgba(16,185,129,.18),transparent 42%)}
.au-rg .au-bg{display:none}
.au-rg-main{position:relative;z-index:1;max-width:440px;margin:0 auto;padding:76px 16px 40px}
.au-rg-card{background:var(--card);border:1px solid rgba(120,130,160,.22);border-radius:24px;
  padding:28px 22px 22px;box-shadow:0 24px 60px -28px rgba(60,40,160,.40)}
.au-rg-head{text-align:center;margin-bottom:22px}
.au-rg-mascot{display:flex;justify-content:center;margin-bottom:8px}
.au-rg-mascot .au-img{height:84px;width:auto;filter:drop-shadow(0 4px 6px rgba(60,40,160,.14))}
.au-rg-logowrap{display:flex;justify-content:center}
.au-rg .au-logo{font-size:22px!important}
.au-rg-h1{margin-top:16px;font-weight:700;font-size:26px;letter-spacing:-.02em;line-height:1.2}
.au-rg-sub{margin-top:6px;color:var(--mut);font-size:15px}
.au-rg .au-body{display:flex;flex-direction:column;margin-top:0}
/* xếp: thông báo -> form -> hoặc -> Google */
.au-rg .au-body>.au-note{order:-1}
.au-rg .au-form{order:1;gap:16px}
.au-rg .au-or{order:2;text-transform:none;letter-spacing:0;font-size:14px;font-weight:400;margin:20px 0}
.au-rg .au-google{order:3}
.au-rg .au-lab{text-transform:none;letter-spacing:0;font-size:15px;font-weight:600}
.au-rg .au-in{height:50px;border-radius:14px}
.au-rg .au-btn{height:52px;border-radius:999px;box-shadow:none;background:var(--acc2)}
.au-rg-foot{margin-top:22px;padding-top:18px;border-top:1px solid rgba(120,130,160,.22);
  text-align:center;font-size:15px;color:var(--mut)}
.au-rg-foot .au-link{color:var(--accfg);font-weight:600;text-decoration:none}
.au-rg-foot .au-link::after{content:" \\2192"}
`;
