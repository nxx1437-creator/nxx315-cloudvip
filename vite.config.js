import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

// Mã build, đổi mỗi lần build/deploy
const BUILD_ID = Date.now().toString(36);

// ============================================================
// CHUYỂN SANG DỰ ÁN SUPABASE MỚI (Halo)
// Dự án cũ (Cloud1) đang bị khóa. Địa chỉ + khóa công khai (publishable key, an toàn để lộ ở frontend).
// Mọi chỗ trong src/ còn ghi địa chỉ cũ sẽ được đổi sang địa chỉ mới lúc build,
// TRỪ đường dẫn ảnh Storage (/storage/...) vẫn giữ nguyên địa chỉ cũ vì ảnh chưa chuyển sang dự án mới.
// ============================================================
const OLD_URL = "https://rwglwovohbyqmbbzdvdj.supabase.co";
const NEW_URL = "https://npuisbtdyejdlpqffibw.supabase.co";
const NEW_KEY = "sb_publishable_1UYvOgcmuZ6wH-rOXAiCNQ_SGWvc0Yr";

// Thư viện nhân vật 3D (three + @react-three/*) và các gói phụ thuộc của chúng.
// Phải khớp theo ĐÚNG tên thư mục: trước đây id.includes("react/") bắt nhầm "suspend-react/", "@use-gesture/react/"...
// đưa vào react-vendor → vòng lặp giữa các chunk → React = undefined → lỗi "reading 'useLayoutEffect'".
const REACT_CORE_RE = /\/node_modules\/(react|react-dom|react-router|react-router-dom|@remix-run\/router|scheduler)\//;
const THREE_RE =
  /\/node_modules\/(three|three-stdlib|@react-three|react-reconciler|suspend-react|its-fine|react-use-measure|zustand|@use-gesture|maath|meshline|troika-three-text|troika-three-utils|troika-worker-utils|detect-gpu|stats-gl|stats\.js|camera-controls|@monogrid|potpack|tunnel-rat|utility-types|glsl-noise|webgl-sdf-generator|bidi-js|use-sync-external-store|react-composer|hls\.js|draco3d|fflate|meshoptimizer|@mediapipe|lodash\.omit|lodash\.pick|its-fine)\//;

export default defineConfig({
  define: {
    __BUILD_ID__: JSON.stringify(BUILD_ID),
    "import.meta.env.VITE_SUPABASE_URL": JSON.stringify(NEW_URL),
    "import.meta.env.VITE_SUPABASE_ANON_KEY": JSON.stringify(NEW_KEY),
  },
  plugins: [
    {
      name: "swap-supabase-project",
      enforce: "pre",
      transform(code, id) {
        if (!id.includes("/src/") || !/\.(jsx?|tsx?)$/.test(id)) return null;
        if (!code.includes("rwglwovohbyqmbbzdvdj") && !code.includes("${SUPABASE_URL}/storage")) {
          return null;
        }
        // 1) ảnh Storage dựng bằng ${SUPABASE_URL}/storage... → giữ địa chỉ cũ
        let out = code.split("${SUPABASE_URL}/storage").join(OLD_URL + "/storage");
        // 2) bảo vệ đường dẫn Storage cũ, đổi các địa chỉ còn lại sang dự án mới
        out = out.split(OLD_URL + "/storage").join("@@OLD_STORAGE@@");
        out = out.split(OLD_URL).join(NEW_URL);
        out = out.split("@@OLD_STORAGE@@").join(OLD_URL + "/storage");
        return { code: out, map: null };
      },
    },
    react(),
    {
      name: "emit-version",
      generateBundle() {
        this.emitFile({
          type: "asset",
          fileName: "version.json",
          source: JSON.stringify({ version: BUILD_ID }),
        });
      },
    },
    VitePWA({
      registerType: "prompt",
      includeAssets: ["favicon.ico"],
      manifest: {
        name: "NXX315 Studio Rewards",
        short_name: "NXX315",
        description: "Kiếm coin, đổi thưởng, mini game",
        theme_color: "#3478F6",
        background_color: "#F5F7FB",
        display: "standalone",
        orientation: "portrait",
        start_url: "/",
        icons: [
          { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
          {
            src: "/icon-512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "any maskable",
          },
        ],
      },
      workbox: {
        globPatterns: [
          "**/*.{css,ico,png,svg,woff,woff2,ttf,otf,webp,js,html}",
        ],
        skipWaiting: false,
        clientsClaim: true,
        cleanupOutdatedCaches: true,
        navigateFallback: "index.html",
        navigateFallbackDenylist: [
          /^\/api/,
          /^\/task\/callback/,
          /^\/version\.json$/,
          // Các trang HTML tĩnh trong public/ phải tải thẳng từ máy chủ, không được trả về index.html
          /^\/embed-tab\.html/,
          /^\/task-loading\.html/,
        ],
        runtimeCaching: [
          {
            urlPattern: /\/version\.json$/,
            handler: "NetworkOnly",
          },
          {
            urlPattern: /\/assets\/.*\.(js|css)$/,
            handler: "NetworkFirst",
            options: {
              cacheName: "bundles",
              networkTimeoutSeconds: 3,
              expiration: { maxEntries: 50, maxAgeSeconds: 60 * 60 },
            },
          },
          {
            urlPattern: /^https:\/\/(rwglwovohbyqmbbzdvdj|npuisbtdyejdlpqffibw)\.supabase\.co\/.*/i,
            handler: "NetworkFirst",
            options: {
              cacheName: "supabase-api",
              networkTimeoutSeconds: 5,
              expiration: { maxEntries: 100, maxAgeSeconds: 60 * 60 },
            },
          },
          {
            urlPattern: /\.(?:png|jpg|jpeg|svg|gif|webp|ico)$/,
            handler: "CacheFirst",
            options: {
              cacheName: "images",
              expiration: {
                maxEntries: 200,
                maxAgeSeconds: 60 * 60 * 24 * 30,
              },
            },
          },
          {
            urlPattern: /^https:\/\/fonts\.(googleapis|gstatic)\.com\/.*/i,
            handler: "CacheFirst",
            options: {
              cacheName: "google-fonts",
              expiration: {
                maxEntries: 20,
                maxAgeSeconds: 60 * 60 * 24 * 365,
              },
            },
          },
        ],
      },
      devOptions: {
        enabled: false,
      },
    }),
  ],
  build: {
    rollupOptions: {
      output: {
        // Đổi hậu tố tên file JS (-r2) để mọi máy lỡ giữ bản cũ/hỏng của file cùng tên
        // (vd. file JS bị cache nhầm nội dung "recover.js" 1 năm) bắt buộc tải lại file mới.
        // Nếu sau này cần "ép tải lại" toàn bộ lần nữa thì đổi -r2 thành -r3...
        entryFileNames: "assets/[name]-[hash]-r2.js",
        chunkFileNames: "assets/[name]-[hash]-r2.js",
        manualChunks(id) {
          if (id.includes("/pages/")) {
            const parts = id.split("/pages/");
            const fileName = parts[1].split(".")[0];
            const pageName = fileName.replace(/[^a-zA-Z0-9]/g, "-");
            return `page-${pageName}`;
          }
          if (id.includes("node_modules")) {
            if (REACT_CORE_RE.test(id)) return "react-vendor";
            if (THREE_RE.test(id)) return "three-vendor";
            if (id.includes("@supabase")) return "supabase";
            if (id.includes("lucide")) return "lucide";
            if (id.includes("@fingerprintjs")) return "fingerprint";
            return "vendor";
          }
        },
      },
    },
    chunkSizeWarningLimit: 500,
  },
});
