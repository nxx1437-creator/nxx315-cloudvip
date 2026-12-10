import React, { useState } from "react";
import { Trophy, Zap } from "lucide-react";
import TaskvnFrame from "./TaskvnFrame.jsx";
import MissionvnSection from "./MissionvnSection.jsx";
import OpenNewTabButton from "./OpenNewTabButton.jsx";
import { loadTaskPlace, saveTaskPlace } from "../../lib/taskPlace.js";

// Nội dung tab Taskvn: tiêu đề + mô tả, rồi 2 nút chuyển (Taskvn / Offerwall), rồi nút Mở tab mới.
// Nút đang chọn được nhớ (taskPlace.js) để quay về từ nhà cung cấp thì đứng đúng chỗ đó.
const VIEWS = [
  { id: "taskvn", label: "Taskvn", I: Zap },
  { id: "offerwall", label: "Offerwall", I: Trophy },
];

export default function TaskvnTab({ userId }) {
  const [view, setView] = useState(() => loadTaskPlace().view);
  if (!userId) return null;

  const pick = (id) => {
    setView(id);
    saveTaskPlace({ category: "taskvn", view: id });
  };

  return (
    <div className="space-y-4">
      <div className="px-1 pt-1">
        <h2 className="text-[24px] font-semibold leading-tight tracking-tight text-[#2b3432]">
          {view === "taskvn" ? "Nhiệm vụ Taskvn" : "Offerwall MissionVN"}
        </h2>
        <p className="mt-1 text-[14px] leading-6 text-[#6b7673]">
          {view === "taskvn"
            ? "Làm nhiệm vụ Taskvn để nhận xu, xu được cộng tự động"
            : "Vượt link lấy mã để nhận xu, xu được cộng tự động"}
        </p>
      </div>

      <div className="space-y-2">
        <div className="grid grid-cols-2 gap-1 rounded-xl border border-[#e3ebe7] bg-white/60 p-1">
          {VIEWS.map(({ id, label, I }) => (
            <button
              key={id}
              type="button"
              onClick={() => pick(id)}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-[13px] font-medium transition ${
                view === id
                  ? "bg-white text-[#2b3432] shadow-[0_1px_2px_rgba(16,40,30,0.08)]"
                  : "text-[#6b7673] hover:text-[#2b3432]"
              }`}
            >
              <I size={14} className={view === id ? "text-[#13a06a]" : ""} />
              {label}
            </button>
          ))}
        </div>

        <OpenNewTabButton
          provider={view === "taskvn" ? "taskvn" : "missionvn"}
          userId={userId}
        />
      </div>

      {view === "taskvn" ? (
        <TaskvnFrame userId={userId} />
      ) : (
        <MissionvnSection userId={userId} />
      )}
    </div>
  );
}
