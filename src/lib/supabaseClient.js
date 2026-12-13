import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.error(
    "Thiếu VITE_SUPABASE_URL hoặc VITE_SUPABASE_ANON_KEY. " +
      "Kiểm tra file .env ở thư mục gốc (xem .env.example)."
  );
}

// =====================================================
// CHỐNG KẸT "ĐANG TẢI" TRONG TRÌNH DUYỆT TÍCH HỢP (TikTok, Zalo, Facebook...)
// Các WebView này hay: chặn localStorage, treo navigator.locks, hoặc để request treo mãi.
// =====================================================
const UA = typeof navigator !== "undefined" ? navigator.userAgent || "" : "";
export const IN_APP_BROWSER =
  /musical_ly|BytedanceWebview|TikTok|trill|Zalo|FBAN|FBAV|FB_IAB|Messenger|Instagram|Line\//i.test(UA);

// Bộ nhớ an toàn: localStorage bị chặn/lỗi thì dùng tạm trong RAM, không làm sập Supabase
const memoryStore = {};
const safeStorage = {
  getItem(key) {
    try {
      const v = window.localStorage.getItem(key);
      if (v !== null && v !== undefined) return v;
    } catch (e) {}
    return Object.prototype.hasOwnProperty.call(memoryStore, key) ? memoryStore[key] : null;
  },
  setItem(key, value) {
    memoryStore[key] = value;
    try {
      window.localStorage.setItem(key, value);
    } catch (e) {}
  },
  removeItem(key) {
    delete memoryStore[key];
    try {
      window.localStorage.removeItem(key);
    } catch (e) {}
  },
};

// Request đăng nhập/dữ liệu quá 20 giây thì hủy, để giao diện không chờ mãi
function timedFetch(input, init) {
  const opts = init || {};
  try {
    const url = typeof input === "string" ? input : (input && input.url) || "";
    if (opts.signal || typeof AbortController === "undefined" || !/\/(auth|rest)\/v1\//.test(url)) {
      return fetch(input, opts);
    }
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 20000);
    return fetch(input, { ...opts, signal: ctrl.signal }).finally(() => clearTimeout(timer));
  } catch (e) {
    return fetch(input, opts);
  }
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: safeStorage,
    // navigator.locks hay bị treo trong WebView -> bỏ khóa khi ở trong app
    ...(IN_APP_BROWSER ? { lock: async (_name, _timeout, fn) => await fn() } : {}),
  },
  global: { fetch: timedFetch },
});

// =====================================================
// ANTI-SPAM HELPERS
// =====================================================

let cachedIp = null;
let ipCacheTime = 0;

export async function getClientIp() {
  const now = Date.now();
  // Cache IP 5 phút
  if (cachedIp && now - ipCacheTime < 5 * 60 * 1000) {
    return cachedIp;
  }

  try {
    // ✅ Dùng Edge Function — chính xác 100%
    const { data, error } = await supabase.functions.invoke("get-my-ip-");

    if (error) {
      console.error("[getClientIp] Edge Function error:", error);
      return null;
    }

    cachedIp = data?.ip || null;
    ipCacheTime = now;
    return cachedIp;
  } catch (err) {
    console.error("[getClientIp] exception:", err);
    return null;
  }
}

export async function checkRateLimit(
  endpoint,
  maxRequests = 30,
  windowSeconds = 60
) {
  try {
    const ip = await getClientIp();
    if (!ip) return true;

    const { data: allowed, error } = await supabase.rpc("check_rate_limit", {
      p_ip: ip,
      p_endpoint: endpoint,
      p_max_requests: maxRequests,
      p_window_seconds: windowSeconds,
    });

    if (error) {
      console.error("[rate limit] error:", error);
      return true;
    }

    return allowed;
  } catch (err) {
    console.error("[rate limit] exception:", err);
    return true;
  }
}

export async function logFraudEvent(
  userId,
  eventType,
  severity = "low",
  details = {}
) {
  try {
    const ip = await getClientIp();
    const { data, error } = await supabase.rpc("log_fraud_event", {
      p_user_id: userId,
      p_event_type: eventType,
      p_severity: severity,
      p_details: details,
      p_ip: ip,
    });

    if (error) console.error("[fraud log] error:", error);
    return data;
  } catch (err) {
    console.error("[fraud log] exception:", err);
    return null;
  }
}
