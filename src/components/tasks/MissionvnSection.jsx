import React from "react";
import OpenNewTabButton from "./OpenNewTabButton.jsx";
import MissionvnOffers from "./MissionvnOffers.jsx";
import MissionvnHistory from "./MissionvnHistory.jsx";

// Khối Offerwall MissionVN: tiêu đề + nút Mở tab mới + thẻ nhiệm vụ tự vẽ + lịch sử ở cuối.
export default function MissionvnSection({ userId }) {
  if (!userId) return null;
  return (
    <section className="rounded-[2rem] border border-emerald-100 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.05),0_2px_8px_-2px_rgba(15,23,42,0.07)]">
      <div className="mb-3 flex items-center justify-between gap-2 px-1">
        <h2 className="text-base font-extrabold text-slate-900">
          Offerwall MissionVN
        </h2>
        <OpenNewTabButton provider="missionvn" userId={userId} />
      </div>
      <MissionvnOffers userId={userId} />
      <MissionvnHistory userId={userId} />
    </section>
  );
}
