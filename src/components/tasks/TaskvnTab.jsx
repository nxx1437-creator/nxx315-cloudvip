import React, { useState } from "react";
import { Trophy, Zap } from "lucide-react";
import TaskvnFrame from "./TaskvnFrame.jsx";
import MissionvnSection from "./MissionvnSection.jsx";
import OpenNewTabButton from "./OpenNewTabButton.jsx";

// Nội dung tab Taskvn: 2 nút chuyển (Taskvn / Offerwall) ở trên cùng, kiểu segmented phẳng của Supabase.
const VIEWS = [
  { id: "taskvn", label: "Taskvn", I: Zap },
  { id: "offerwall", label: "Offerwall", I: Trophy },
];

export default function TaskvnTab({ userId }) {
  const [view, setView] = useState("taskvn");
  if (!userId) return null;

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-0.5 rounded-lg border border-[#e6e6e6] bg-[#f4f4f4] p-0.5">
        {VIEWS.map(({ id, label, I }) => (
          <button
            key={id}
            type="button"
            onClick={() => setView(id)}
            className={`inline-flex items-center justify-center gap-1.5 rounded-md border py-2 text-[13px] font-medium transition ${
              view === id
                ? "border-[#e6e6e6] bg-white text-[#171717]"
                : "border-transparent text-[#707070] hover:text-[#171717]"
            }`}
          >
            <I size={14} className={view === id ? "text-[#3ecf8e]" : ""} />
            {label}
          </button>
        ))}
      </div>

      <div className="flex items-center justify-between gap-2 px-0.5">
        <h2 className="text-[15px] font-semibold tracking-tight text-[#171717]">
          {view === "taskvn" ? "Nhiệm vụ Taskvn" : "Offerwall MissionVN"}
        </h2>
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
