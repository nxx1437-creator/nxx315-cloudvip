export const SUPABASE_URL = "https://npuisbtdyejdlpqffibw.supabase.co";
const STORAGE_BUCKET = "game_logos";

// Ảnh dùng tên file trong Storage bucket, không còn link ngoài.
// Muốn đổi ảnh thì chỉ cần upload file cùng tên vào bucket.

const IMAGE_OVERRIDES = {
  // Logo
  "free-fire.png": "free-fire.png",
  "roblox.png": "roblox.png",
  "lien-quan-mobile.png": "lien-quan-mobile.png",
  "pubg-mobile-vn.png": "pubg-mobile-vn.png",
  "play-together-vng.png": "play-together-vng.png",
  // Ảnh bìa
  "cover-free-fire.png": "cover-free-fire.png",
  "cover-play-together.png": "cover-play-together.png",
  "cover-lien-quan.png": "cover-lien-quan.png",
  "cover-roblox.png": "cover-roblox.png",
  "cover-pubg-mobile.png": "cover-pubg-mobile.png",
  // Banner "Nổi bật": dùng chung ảnh bìa
  "store-banner-1.png": "cover-free-fire.png",
  "store-banner-2.png": "cover-play-together.png",
  "store-banner-3.png": "cover-lien-quan.png",
  "store-banner-4.png": "cover-roblox.png",
  "store-banner-5.png": "cover-pubg-mobile.png",
};

// Nén ảnh khi tải: dùng Vercel Image Optimization ngay trên domain của web
// (cấu hình trong vercel.json -> "images"). width phải là một trong
// 120 / 400 / 800. Không truyền width thì trả link gốc như cũ.
// Nếu ảnh nén lỗi, StoreCards.jsx tự lùi về link gốc.
export const getImageUrl = (fileName, width) => {
  const resolved = IMAGE_OVERRIDES[fileName] || fileName;
  const raw = `${SUPABASE_URL}/storage/v1/object/public/${STORAGE_BUCKET}/${resolved}`;
  if (!width) return raw;
  return `/_vercel/image?url=${encodeURIComponent(raw)}&w=${width}&q=75`;
};

export const locale = (lang) => (lang === "en" ? "en-US" : "vi-VN");
