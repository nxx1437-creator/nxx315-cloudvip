import React from "react";
import { ExternalLink } from "lucide-react";

// Nút mở khung nhiệm vụ (Taskvn / MissionVN) trong tab mới, dùng trang trợ giúp public/embed-tab.html
// Kiểu nút viền trắng giống nút "Docs" của Supabase, tràn hết chiều ngang.
export default function OpenNewTabButton({ provider, userId }) {
  const open = () => {
    if (!userId) return;
    try {
      window.open(
        `/embed-tab.html?p=${provider}&uid=${encodeURIComponent(userId)}`,
        "_blank"
      );
    } catch {
      /* bỏ qua */
    }
  };

  return (
    <button
      type="button"
      onClick={open}
      className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#e3ebe7] bg-white/90 py-2.5 text-[14px] font-medium text-[#2b3432] transition hover:bg-white"
    >
      <ExternalLink size={15} className="text-[#6b7673]" />
      Mở tab mới
    </button>
  );
}
