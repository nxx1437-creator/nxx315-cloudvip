import React from "react";
import TopHeader from "../../components/TopHeader.jsx";
import { GUIDE_BG_URL } from "./guideMeta.js";
import "./Guide.css";

/* Khung chung: dùng TopHeader của web (menu, chuông, ngôn ngữ, avatar) + tiêu đề trang */
export default function GuideShell({ children }) {
  return (
    <div className="dark guide-bg guide-smooth-scroll relative min-h-screen text-zinc-100">
      {GUIDE_BG_URL && (
        <div
          className="pointer-events-none fixed inset-0"
          style={{
            backgroundImage: `url(${GUIDE_BG_URL})`,
            backgroundSize: "cover",
            backgroundPosition: "center",
          }}
        >
          <div className="absolute inset-0 bg-[#0B1120]/85" />
        </div>
      )}

      <div className="relative z-10">
        <TopHeader variant="gh" />

        <div className="mx-auto max-w-md px-4 pb-16 pt-5 md:max-w-3xl">
          <h1 className="text-[24px] font-extrabold leading-tight tracking-tight text-white md:text-[30px]">
            Trung Tâm Hướng Dẫn
          </h1>
          <p className="mt-1.5 text-[14px] leading-6 text-zinc-400 md:text-[15px]">
            Tài liệu, hướng dẫn kiếm xu và giải đáp thắc mắc
          </p>

          <div className="mt-5">{children}</div>
        </div>
      </div>
    </div>
  );
}
