export const SUPABASE_URL = "https://npuisbtdyejdlpqffibw.supabase.co";
const STORAGE_BUCKET = "game_logos";

// Đổi số này khi thay ảnh trong Storage để trình duyệt/CDN lấy lại ảnh mới
// (tránh bị kẹt ảnh lỗi 400 cũ từ lúc file chưa được upload).
const IMG_VERSION = "20261209";

// Ảnh tự đặt bằng link: tên file gốc -> link ảnh trực tiếp (postimg).
// Ảnh nào có ở đây thì dùng link này, không thì lấy từ Supabase Storage.
const COVER_FREE_FIRE = "https://i.postimg.cc/9f8Gq4Y4/b302457d4857148aedb837109781d46b.jpg";
const COVER_PLAY_TOGETHER = "https://i.postimg.cc/3rsb0f36/aac404082ead91b1e6b3f4d87728bbb7.jpg";
const COVER_LIEN_QUAN = "https://i.postimg.cc/RhkrCVDD/Khong-Co-Tieu-De83-20261207193824.png";
const COVER_ROBLOX = "https://i.postimg.cc/V6KHvLdS/e4835de8902d76964fc74570f034eaa4.jpg";
const COVER_PUBG = "https://i.postimg.cc/8Cmrh7dG/1ea2f6f00412e6e9fe31a0155736f586.jpg";

const IMAGE_OVERRIDES = {
  // Logo
  "free-fire.png": "https://i.postimg.cc/V6fjJqCt/35bb5af231507e04fa472687d360b560.jpg",
  "roblox.png": "https://i.postimg.cc/43kCRd9f/3fd94f4396a61a3b603a085e17bd2262.jpg",
  "lien-quan-mobile.png": "https://i.postimg.cc/vBPbyyyz/edc7c5fd981c44e2dfc533688f28d6c8.jpg",
  "pubg-mobile-vn.png": "https://i.postimg.cc/L68vhppV/d700358872ea04fd5639226cd072d148.jpg",
  "play-together-vng.png": "https://i.postimg.cc/mrBwNKnd/fe69c77723f3ffb1b6685413b4ffb924.jpg",
  // Ảnh bìa
  "cover-free-fire.png": COVER_FREE_FIRE,
  "cover-play-together.png": COVER_PLAY_TOGETHER,
  "cover-lien-quan.png": COVER_LIEN_QUAN,
  "cover-roblox.png": COVER_ROBLOX,
  "cover-pubg-mobile.png": COVER_PUBG,
  // Banner "Nổi bật": dùng chung ảnh bìa
  "store-banner-1.png": COVER_FREE_FIRE,
  "store-banner-2.png": COVER_PLAY_TOGETHER,
  "store-banner-3.png": COVER_LIEN_QUAN,
  "store-banner-4.png": COVER_ROBLOX,
  "store-banner-5.png": COVER_PUBG,
};

// Có link tự đặt thì dùng luôn; không thì lấy từ Supabase Storage.
export const getImageUrl = (fileName, width) => {
  const resolved = IMAGE_OVERRIDES[fileName];
  if (resolved && /^https?:\/\//.test(resolved)) return resolved;
  const base = `${SUPABASE_URL}/storage/v1/object/public/${STORAGE_BUCKET}/${resolved || fileName}`;
  return width
    ? `${base}?width=${width}&quality=75&v=${IMG_VERSION}`
    : `${base}?v=${IMG_VERSION}`;
};

export const locale = (lang) => (lang === "en" ? "en-US" : "vi-VN");

// ============= BANNER =============
export const BANNERS = [
  {
    image: "store-banner-1.png",
    path: "/store/free-fire",
    desc: {
      vi: "Nạp Kim Cương Free Fire nhanh chóng, giao thẳng vào tài khoản.",
      en: "Top up Free Fire Diamonds fast, delivered straight to your account.",
    },
  },
  {
    image: "store-banner-2.png",
    path: "/store/play-together",
    desc: {
      vi: "Nạp Thỏi Vàng Play Together VNG bằng Coin tích lũy.",
      en: "Get Play Together VNG Gold Bars with your saved Coins.",
    },
  },
  {
    image: "store-banner-3.png",
    path: "/store/lien-quan",
    desc: {
      vi: "Nạp Quân Huy Liên Quân Mobile an toàn, nhận nhanh.",
      en: "Safe and fast Arena of Valor Quân Huy top-ups.",
    },
  },
  {
    image: "store-banner-4.png",
    path: "/store/roblox",
    desc: {
      vi: "Đổi Robux và thẻ Roblox, giao qua Discord hoặc Zalo.",
      en: "Redeem Robux and Roblox cards, delivered via Discord or Zalo.",
    },
  },
  {
    image: "store-banner-5.png",
    path: "/store/pubg-mobile",
    desc: {
      vi: "Nạp UC PUBG Mobile VN giá tốt, nhận thêm thưởng.",
      en: "Top up PUBG Mobile VN UC at great prices with bonus rewards.",
    },
  },
];

export const BANNER_INTERVAL = 5000;

// ============= GAMES =============
export const GAMES = [
  { id: 1, name: "Roblox", category: "pc", logo: "roblox.png", cover: "cover-roblox.png", path: "/store/roblox", hot: true },
  { id: 2, name: "Play Together VNG", category: "mobile", logo: "play-together-vng.png", cover: "cover-play-together.png", path: "/store/play-together", hot: true },
  { id: 3, name: "Liên Quân Mobile", category: "mobile", logo: "lien-quan-mobile.png", cover: "cover-lien-quan.png", path: "/store/lien-quan", hot: true },
  { id: 4, name: "Free Fire", category: "mobile", logo: "free-fire.png", cover: "cover-free-fire.png", path: "/store/free-fire", hot: true },
  { id: 6, name: "VALORANT", category: "pc", logo: "valorant.png", cover: "cover-valorant.png", path: "/store/valorant" },
  { id: 7, name: "FC Mobile VN", category: "mobile", logo: "fc-mobile.png", cover: "cover-fc-mobile.png", path: "/store/fc-mobile" },
];

// ============= TRACKING (gợi ý "Dành cho bạn") =============
const VIEW_STORAGE_KEY = "nxx315_viewed_games";
const isBrowser = typeof window !== "undefined";

function getViewedGames() {
  if (!isBrowser) return {};
  try {
    const raw = localStorage.getItem(VIEW_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function trackGameView(gameId) {
  if (!isBrowser) return;
  try {
    const viewed = getViewedGames();
    viewed[gameId] = (viewed[gameId] || 0) + 1;
    const entries = Object.entries(viewed)
      .sort((a, b) => Number(b[1]) - Number(a[1]))
      .slice(0, 20);
    localStorage.setItem(
      VIEW_STORAGE_KEY,
      JSON.stringify(Object.fromEntries(entries))
    );
  } catch {}
}

export function getRecommendedGames(limit = 4) {
  const viewed = getViewedGames();
  if (Object.keys(viewed).length === 0) {
    return GAMES.filter((g) => g.hot).slice(0, limit);
  }
  return GAMES.map((game) => ({
    game,
    score: (viewed[game.id] || 0) * 10 + (game.hot ? 5 : 0),
  }))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((item) => item.game);
}

// ============= LỊCH SỬ ĐƠN HÀNG =============
export function formatHistoryDate(value, lang) {
  if (!value) return "—";
  return new Date(value).toLocaleString(locale(lang), {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

// Trả về { key, cls, bg }: dịch nhãn bằng t(key)
export function getHistoryStatus(status) {
  switch (String(status || "").toLowerCase()) {
    case "pending":
      return { key: "st.s.pending", cls: "text-slate-500", bg: "bg-slate-50" };
    case "paid":
      return { key: "st.s.paid", cls: "text-sky-600", bg: "bg-sky-50" };
    case "processing":
      return { key: "st.s.processing", cls: "text-teal-600", bg: "bg-teal-50" };
    case "delivered":
      return { key: "st.s.delivered", cls: "text-emerald-600", bg: "bg-emerald-50" };
    case "rejected":
      return { key: "st.s.rejected", cls: "text-rose-600", bg: "bg-rose-50" };
    case "cancelled":
    case "canceled":
      return { key: "st.s.cancelled", cls: "text-slate-500", bg: "bg-slate-50" };
    case "failed":
      return { key: "st.s.failed", cls: "text-rose-600", bg: "bg-rose-50" };
    default:
      // status lạ → không đoán bừa "processing", hiển thị trung tính
      return { key: "st.s.unknown", cls: "text-slate-500", bg: "bg-slate-50" };
  }
}

export function getHistoryAmount(order, lang, coinLabel) {
  const coins =
    order?.coin_cost ??
    order?.coins ??
    order?.coin_amount ??
    order?.amount_coins ??
    order?.price_coins;
  if (coins != null)
    return `${Number(coins).toLocaleString(locale(lang))} ${coinLabel}`;

  const money =
    order?.price_vnd ?? order?.amount_vnd ?? order?.amount ?? order?.amount_money;
  if (money != null) {
    const unit = lang === "en" ? "VND" : "đ";
    return `${Number(money).toLocaleString(locale(lang))}${unit === "đ" ? "đ" : " " + unit}`;
  }

  return "—";
}

function detectHistoryGame(packageId) {
  const pid = String(packageId || "").toLowerCase();

  if (
    pid.startsWith("vng-") ||
    pid.startsWith("card-") ||
    pid.startsWith("pass-") ||
    pid.startsWith("plus-") ||
    pid.includes("roblox") ||
    pid.includes("robux")
  )
    return "roblox";
  if (pid.startsWith("lq-") || pid.includes("lienquan")) return "lienquan";
  if (pid.startsWith("pt-") || pid.includes("playtogether")) return "playtogether";
  if (pid.startsWith("ff-") || pid.includes("freefire")) return "freefire";
  if (pid.startsWith("pubg-") || pid.includes("pubg")) return "pubg";
  if (pid.startsWith("fco-") || pid.includes("fco") || pid.includes("fcmobile"))
    return "fco";
  if (pid.startsWith("vp-") || pid.includes("valorant")) return "valorant";
  return null;
}

const GAME_NAMES = {
  roblox: "Roblox",
  lienquan: "Liên Quân Mobile",
  playtogether: "Play Together",
  freefire: "Free Fire",
  pubg: "PUBG Mobile VN",
  fco: "FC Mobile VN",
  valorant: "VALORANT",
};

export const getGameNameByPackage = (packageId) =>
  GAME_NAMES[detectHistoryGame(packageId)] || null;

export function getHistoryName(order, lang, t) {
  const g = detectHistoryGame(order?.package_id);
  const n = (v) => Number(v).toLocaleString(locale(lang));
  const L = {
    gold: lang === "en" ? "Gold Bars" : "Thỏi Vàng",
    quanhuy: lang === "en" ? "Quân Huy" : "Quân Huy", // tên riêng, giữ nguyên
    robux: "Robux",
    diamond: lang === "en" ? "Diamonds" : "Kim Cương",
    uc: "UC",
    bonus: "Bonus",
    fc: "FC",
    vp: "VP",
  };

  if (g === "playtogether" && order?.pt_gold != null) return `${n(order.pt_gold)} ${L.gold}`;
  if (g === "lienquan" && order?.quanhuy != null) return `${n(order.quanhuy)} ${L.quanhuy}`;
  if (g === "roblox" && order?.robux != null) return `${n(order.robux)} ${L.robux}`;
  if (g === "freefire" && order?.ff_diamond != null) return `${n(order.ff_diamond)} ${L.diamond}`;
  if (g === "pubg" && order?.pubg_uc != null) {
    const bonus = Number(order.pubg_bonus || 0);
    return bonus > 0
      ? `${n(order.pubg_uc)} ${L.uc} + ${n(bonus)} ${L.bonus}`
      : `${n(order.pubg_uc)} ${L.uc}`;
  }
  if (g === "fco" && order?.fco_fc != null) return `${n(order.fco_fc)} ${L.fc}`;
  if (g === "valorant" && order?.vp != null) return `${n(order.vp)} ${L.vp}`;

  return t("st.hOrder");
}

export function getHistoryImage(order) {
  const id = String(order?.package_id || "").toLowerCase();

  if (id.startsWith("pubg-") || id.includes("pubg")) return getImageUrl("pubg-mobile-vn.png");
  if (id.startsWith("ff-") || id.includes("freefire")) return getImageUrl("free-fire.png");
  if (id.startsWith("lq-") || id.includes("lienquan")) return getImageUrl("lien-quan-mobile.png");
  if (id.startsWith("pt-") || id.includes("playtogether")) return getImageUrl("play-together-vng.png");
  if (
    id.startsWith("vng-") ||
    id.startsWith("card-") ||
    id.startsWith("pass-") ||
    id.startsWith("plus-") ||
    id.includes("roblox")
  )
    return getImageUrl("roblox.png");
  if (id.startsWith("fco-") || id.includes("fcmobile")) return getImageUrl("fc-mobile.png");
  if (id.startsWith("vp-") || id.includes("valorant")) return getImageUrl("valorant.png");

  return getImageUrl("store-cute.png");
}
