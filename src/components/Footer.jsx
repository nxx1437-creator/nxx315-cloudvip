import React, { useEffect } from "react";
import { Link } from "react-router-dom";

const COLUMNS = [
  {
    title: "Sản phẩm",
    links: [
      { label: "Trang chủ", to: "/" },
      { label: "Nhiệm vụ", to: "/tasks" },
      { label: "Cửa hàng", to: "/store" },
      { label: "Ví", to: "/wallet" },
      { label: "Bảng xếp hạng", to: "/leaderboard" },
    ],
  },
  {
    title: "Tài nguyên",
    links: [
      { label: "Hướng dẫn", to: "/guide" },
      { label: "Cộng đồng", to: "/community" },
      { label: "Cửa hàng vật phẩm", to: "/shop" },
    ],
  },
  {
    title: "Công ty",
    links: [
      { label: "Về chúng tôi", to: "/about" },
      { label: "Liên hệ", to: "/contact" },
    ],
  },
  {
    title: "Hỗ trợ",
    links: [
      { label: "Trung tâm trợ giúp", to: "/help" },
      { label: "Điều khoản sử dụng", to: "/terms" },
      { label: "Chính sách bảo mật", to: "/privacy" },
      { label: "Chống gian lận", to: "/fraud" },
      { label: "Quy định đổi thưởng", to: "/redemption-policy" },
    ],
  },
];

const socialCls =
  "flex h-10 w-10 items-center justify-center rounded-lg text-white/50 transition hover:text-white";

export default function Footer() {
  useEffect(() => {
    const existingScript = document.querySelector(
      'script[src="https://images.dmca.com/Badges/DMCABadgeHelper.min.js"]'
    );
    if (!existingScript) {
      const script = document.createElement("script");
      script.src =
        "https://images.dmca.com/Badges/DMCABadgeHelper.min.js";
      script.async = true;
      document.body.appendChild(script);
    }
  }, []);

  return (
    <footer className="relative mt-10 overflow-hidden bg-[#08080a] px-6 pb-40 pt-12 text-white">
      {/* Ánh sáng nền */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(60% 40% at 80% 45%, rgba(120,70,60,0.22), transparent 70%), radial-gradient(50% 35% at 15% 75%, rgba(70,60,110,0.22), transparent 70%)",
        }}
      />

      <div className="relative mx-auto max-w-6xl">
        {/* Logo + bản quyền */}
        <div className="flex items-center gap-4">
          <svg width="48" height="48" viewBox="0 0 48 48" fill="#d4d4d8" aria-hidden="true">
            <rect x="2" y="2" width="20" height="20" rx="6" />
            <rect x="26" y="2" width="20" height="20" rx="10" />
            <rect x="2" y="26" width="20" height="20" rx="10" />
            <rect x="26" y="26" width="20" height="20" rx="6" />
          </svg>
          <div className="text-sm leading-snug text-white/50">
            <div>Copyright © 2026 NXX315 Studio</div>
            <div>Nền tảng nhiệm vụ & phần thưởng.</div>
            <div>All rights reserved.</div>
          </div>
        </div>

        {/* Mạng xã hội */}
        <div className="mt-8 flex gap-3">
          <a
            href="https://www.tiktok.com/@nxx3150"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="TikTok"
            className={socialCls}
          >
            <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor">
              <path d="M16.6 5.8A4.3 4.3 0 0 1 15.5 3h-3.1v12.4a2.6 2.6 0 1 1-2.6-2.6c.3 0 .5 0 .8.1V9.7a5.7 5.7 0 1 0 4.9 5.7V9a7.4 7.4 0 0 0 4.3 1.4V7.3a4.3 4.3 0 0 1-3.2-1.5z" />
            </svg>
          </a>
          <a
            href="https://youtube.com/@nxx3155"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="YouTube"
            className={socialCls}
          >
            <svg width="30" height="30" viewBox="0 0 24 24" fill="currentColor">
              <path d="M21.6 7.2a2.5 2.5 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4A2.5 2.5 0 0 0 2.4 7.2C2 8.8 2 12 2 12s0 3.2.4 4.8a2.5 2.5 0 0 0 1.8 1.8C5.8 19 12 19 12 19s6.2 0 7.8-.4a2.5 2.5 0 0 0 1.8-1.8c.4-1.6.4-4.8.4-4.8s0-3.2-.4-4.8zM10 15V9l5.2 3L10 15z" />
            </svg>
          </a>
        </div>

        {/* Các cột liên kết */}
        <div className="mt-10 grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-4">
          {COLUMNS.map((col) => (
            <div key={col.title}>
              <h4 className="text-lg font-semibold text-white">{col.title}</h4>
              <ul className="mt-3 space-y-2.5">
                {col.links.map((l) => (
                  <li key={l.to + l.label}>
                    <Link
                      to={l.to}
                      className="text-base text-white/50 transition hover:text-white"
                    >
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* DMCA */}
        <div className="mt-12 flex justify-start">
          <a
            href="//www.dmca.com/Protection/Status.aspx?ID=589ed88f-5735-4ea1-8a59-fb1a4ad96159"
            title="DMCA.com Protection Status"
            className="dmca-badge"
          >
            <img
              src="https://images.dmca.com/Badges/dmca_protected_sml_120n.png?ID=589ed88f-5735-4ea1-8a59-fb1a4ad96159"
              alt="DMCA.com Protection Status"
            />
          </a>
        </div>
      </div>

      {/* Chữ watermark lớn dưới đáy */}
      <div
        className="pointer-events-none absolute -bottom-6 left-0 right-0 select-none whitespace-nowrap text-center leading-none text-white/[0.07]"
        style={{
          fontFamily: "'Playfair Display', Georgia, 'Times New Roman', serif",
          fontStyle: "italic",
          fontWeight: 700,
          fontSize: "clamp(96px, 30vw, 300px)",
        }}
        aria-hidden="true"
      >
        NXX315
      </div>
    </footer>
  );
}
