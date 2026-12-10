import React, { useState } from "react";
import { Trophy, Zap } from "lucide-react";
import TaskvnFrame from "./TaskvnFrame.jsx";
import MissionvnSection from "./MissionvnSection.jsx";
import OpenNewTabButton from "./OpenNewTabButton.jsx";

// Nội dung tab Taskvn: 2 nút chuyển (Taskvn / Offerwall) ở trên cùng, không có khung bọc ngoài.
const VIEWS = [
  { id: "taskvn", label: "Taskvn", I: Zap },
  { id: "offerwall", label: "Offerwall", I: Trophy },
];

export default function TaskvnTab({ userId }) {
  const [view, setView] = useState("taskvn");
  if (!userId) return null;

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2">
        {VIEWS.map(({ id, label, I }) => (
          <button
            key={id}
            type="button"
            onClick={() => setView(id)}
            className={`inline-flex items-center justify-center gap-1.5 rounded-full border py-2 text-[13px] font-bold transition ${
              view === id
                ? "border-emerald-300 bg-emerald-50 text-emerald-700"
                : "border-slate-200 bg-white text-slate-500"
            }`}
          >
            <I size={14} />
            {label}
          </button>
        ))}
      </div>

      <div className="flex items-center justify-between gap-2 px-1">
        <h2 className="text-[15px] font-extrabold text-slate-900">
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
