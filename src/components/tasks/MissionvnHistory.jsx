import React, { useCallback, useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { supabase } from "../../lib/supabaseClient.js";
import { Badge, CodeChip, SectionCard } from "./missionvnUi.jsx";

// Lịch sử Offerwall MissionVN: chỉ các nhiệm vụ đã được cộng xu (bảng missionvn_rewards).
const fmt = new Intl.NumberFormat("vi-VN");

const fmtDate = (iso) => {
  try {
    return new Date(iso).toLocaleString("vi-VN", {
      day: "2-digit",
      month: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
};

export default function MissionvnHistory({ userId }) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const lastRef = useRef(0);

  const load = useCallback(async () => {
    if (!userId) return;
    lastRef.current = Date.now();
    try {
      const { data, error } = await supabase
        .from("missionvn_rewards")
        .select("txn_id, amount, offer, created_at")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(100);
      if (error) throw error;
      setRows(data || []);
    } catch (err) {
      console.error("Missionvn history error:", err);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    setLoading(true);
    load();
  }, [load]);

  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState !== "visible") return;
      if (Date.now() - lastRef.current < 5000) return;
      load();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [load]);

  const total = rows.reduce((s, r) => s + (r.amount || 0), 0);

  return (
    <div className="mt-4">
      <SectionCard
        title="Lịch sử Offerwall"
        right={<Badge tone="green">+{fmt.format(total)} xu</Badge>}
      >
        <div className="px-4 py-3 text-[14px] text-[#6b7673]">
          <b className="font-semibold tabular-nums text-[#2b3432]">{rows.length}</b>{" "}
          đơn thành công
        </div>

        {loading && (
          <div className="flex items-center justify-center gap-2 px-4 py-6 text-sm text-[#8a9490]">
            <Loader2 size={16} className="animate-spin" /> Đang tải…
          </div>
        )}

        {!loading && rows.length === 0 && (
          <p className="px-4 py-6 text-center text-[13px] text-[#8a9490]">
            Không có lịch sử nhiệm vụ nào.
          </p>
        )}

        {!loading &&
          rows.map((r) => (
            <div
              key={r.txn_id}
              className="flex items-center justify-between gap-3 px-4 py-3.5"
            >
              <div className="min-w-0">
                <CodeChip>{r.offer || "Offerwall"}</CodeChip>
                <p className="mt-1.5 text-[12px] tabular-nums text-[#8a9490]">
                  {fmtDate(r.created_at)}
                </p>
              </div>
              <span className="shrink-0 text-[14px] font-semibold tabular-nums text-[#13a06a]">
                +{fmt.format(r.amount || 0)} xu
              </span>
            </div>
          ))}
      </SectionCard>
    </div>
  );
}
