import React, { useCallback, useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { supabase } from "../../lib/supabaseClient.js";
import { OfferLogo, SectionDivider } from "./missionvnUi.jsx";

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
    <div className="mt-5 space-y-2">
      <SectionDivider>Lịch sử Offerwall</SectionDivider>

      <div className="flex items-center justify-between rounded-lg border border-[#e6e6e6] bg-[#fafafa] px-3.5 py-2.5 text-[13px]">
        <span className="text-[#707070]">
          <b className="font-mono font-semibold text-[#171717]">{rows.length}</b>{" "}
          đơn thành công
        </span>
        <span className="font-mono font-semibold text-[#0f8a5f]">
          +{fmt.format(total)} xu
        </span>
      </div>

      {loading && (
        <div className="flex items-center justify-center gap-2 py-5 text-sm text-[#8a8a8a]">
          <Loader2 size={16} className="animate-spin" /> Đang tải…
        </div>
      )}

      {!loading && rows.length === 0 && (
        <p className="rounded-lg border border-dashed border-[#e6e6e6] py-6 text-center text-[13px] text-[#8a8a8a]">
          Không có lịch sử nhiệm vụ nào.
        </p>
      )}

      {!loading && rows.length > 0 && (
        <div className="divide-y divide-[#ededed] overflow-hidden rounded-lg border border-[#e6e6e6] bg-white">
          {rows.map((r) => (
            <div key={r.txn_id} className="flex items-center gap-3 px-3 py-2.5">
              <OfferLogo
                code={r.offer}
                name={r.offer}
                className="h-8 w-8 rounded-md text-xs"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-medium uppercase leading-tight text-[#171717]">
                  {r.offer || "Offerwall"}
                </p>
                <p className="font-mono text-[11px] text-[#8a8a8a]">
                  {fmtDate(r.created_at)}
                </p>
              </div>
              <span className="shrink-0 font-mono text-[13px] font-semibold text-[#0f8a5f]">
                +{fmt.format(r.amount || 0)} xu
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
