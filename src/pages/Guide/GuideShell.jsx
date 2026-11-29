import React from "react";
import TopHeader from "../../components/TopHeader.jsx";
import BottomNav from "../../components/BottomNav.jsx";
import "./Guide.css";

/* Khung chung: TopHeader + nền sáng/tối giống các trang khác của web.
   Chữ dùng màu đặc (slate) để dễ đọc, màu nhấn của web chỉ dùng cho nút và nhãn nhỏ. */
export default function GuideShell({ children }) {
  return (
    <div className="guide-smooth-scroll min-h-screen bg-[linear-gradient(180deg,#effbf7_0%,#e6f5fb_100%)] pb-32 dark:bg-slate-950 dark:bg-none">
      <TopHeader />

      <main className="mx-auto max-w-md px-4 py-5 md:max-w-3xl">
        <h1 className="text-[30px] font-black leading-[1.15] tracking-tight text-slate-900 dark:text-white">
          Trung tâm hướng dẫn
        </h1>
        <p className="mt-2 text-[15px] leading-6 text-slate-600 dark:text-slate-300">
          Cách kiếm xu, đổi thưởng và giải đáp thắc mắc.
        </p>

        <div className="mt-5">{children}</div>
      </main>

      <BottomNav />
    </div>
  );
}
