import React from "react";
import { ExternalLink } from "lucide-react";

// Nút mở khung nhiệm vụ (Taskvn / MissionVN) trong tab mới, dùng trang trợ giúp public/embed-tab.html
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
      className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-[#e6e6e6] bg-white px-2.5 py-1.5 text-xs font-medium text-[#404040] transition hover:border-[#d4d4d4] hover:bg-[#fafafa]"
    >
      <ExternalLink size={13} />
      Mở tab mới
    </button>
  );
}
