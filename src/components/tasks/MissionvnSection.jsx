import React from "react";
import MissionvnOffers from "./MissionvnOffers.jsx";
import MissionvnHistory from "./MissionvnHistory.jsx";

// Nội dung Offerwall MissionVN: thẻ nhiệm vụ tự vẽ + lịch sử ở cuối.
// Khung bao ngoài, tiêu đề và nút Mở tab mới do trang Nhiệm vụ (Tasks.jsx) đặt.
export default function MissionvnSection({ userId }) {
  if (!userId) return null;
  return (
    <div>
      <MissionvnOffers userId={userId} />
      <MissionvnHistory userId={userId} />
    </div>
  );
}
