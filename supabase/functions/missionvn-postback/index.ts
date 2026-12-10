// supabase/functions/missionvn-postback/index.ts
//
// Nhận Postback S2S từ MissionVN (Offerwall) rồi cộng xu cho member (gọi hàm SQL missionvn_credit).
// Postback URL: https://<project>.supabase.co/functions/v1/missionvn-postback
//
// SECRETS (Edge Functions -> Manage secrets):
//   MSVN_APP    = msvn_app_...   (khoá công khai của site)
//   MSVN_SECRET = msvn_sec_...   (KHÔNG để trong code/GitHub)
//   (SUPABASE_URL và SUPABASE_SERVICE_ROLE_KEY Supabase tự có sẵn)
// Verify JWT phải TẮT (MissionVN gọi vào không kèm đăng nhập; hàm tự kiểm tra chữ ký).
//
// Chữ ký: msvn_sign = HMAC_SHA256(MSVN_SECRET, uid|reward|tx|time|state) dạng hex.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import crypto from "node:crypto";
import { Buffer } from "node:buffer";

const APP = Deno.env.get("MSVN_APP") ?? "msvn_app_8d621fd3139a0013c55373c1";
const SECRET = Deno.env.get("MSVN_SECRET") ?? "";
const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";

const MAX_AMOUNT = 20000; // chặn số xu bất thường
const MAX_SKEW_SEC = 900; // lệch giờ tối đa 15 phút
const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const text = (body: string, status = 200) =>
  new Response(body, {
    status,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });

const safeEqual = (a: string, b: string) =>
  a.length === b.length &&
  crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));

Deno.serve(async (req) => {
  if (req.method !== "GET") return text("method", 405);

  if (!SECRET || !SUPABASE_URL || !SERVICE_KEY) {
    console.error("missionvn-postback: thiếu secret MSVN_SECRET");
    return text("config", 500);
  }

  const q = Object.fromEntries(new URL(req.url).searchParams.entries());
  const uid = String(q.msvn_uid ?? "");
  const reward = String(q.msvn_reward ?? "");
  const tx = String(q.msvn_tx ?? "");
  const time = String(q.msvn_time ?? "");
  const state = String(q.msvn_state ?? "");
  const sign = String(q.msvn_sign ?? "");
  const offer = String(q.msvn_offer ?? "").slice(0, 60);

  if (
    q.msvn_app !== APP ||
    !Number.isFinite(Number(time)) ||
    Math.abs(Date.now() / 1000 - Number(time)) > MAX_SKEW_SEC
  ) {
    return text("invalid", 403);
  }

  const base = [uid, reward, tx, time, state].join("|");
  const calc = crypto.createHmac("sha256", SECRET).update(base).digest("hex");
  if (!safeEqual(sign, calc)) return text("invalid", 403);

  // state=test (gửi thử) hoặc trạng thái khác: không cộng xu
  if (state !== "completed") return text("ok");

  const amount = Math.floor(Number(reward));
  if (
    !UUID_RE.test(uid) ||
    !tx ||
    tx.length > 120 ||
    !Number.isFinite(amount) ||
    amount <= 0 ||
    amount > MAX_AMOUNT
  ) {
    console.warn("missionvn: dữ liệu không hợp lệ", uid, reward, tx);
    // Trả ok để MissionVN không gửi lại mãi dữ liệu hỏng
    return text("ok");
  }

  try {
    const admin = createClient(SUPABASE_URL, SERVICE_KEY, {
      auth: { persistSession: false },
    });
    const { data, error } = await admin.rpc("missionvn_credit", {
      p_txn_id: tx,
      p_user_id: uid,
      p_amount: amount,
      p_offer: offer || null,
    });
    if (error) throw error;
    console.log("missionvn credit", data, uid, amount, tx, offer);
    // Trả ok cả khi 'duplicate'/'no_user'
    return text("ok");
  } catch (err) {
    console.error("missionvn credit error:", err);
    // 500 để MissionVN có thể gửi lại sau
    return text("error", 500);
  }
});
