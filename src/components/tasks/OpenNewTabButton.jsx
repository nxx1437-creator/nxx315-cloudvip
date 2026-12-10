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
      className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 transition hover:bg-emerald-100"
    >
      <ExternalLink size={13} />
      Mở tab mới
    </button>
  );
}
