import React, { useCallback, useEffect, useRef, useState } from "react";
import { History as HistoryIcon, Loader2 } from "lucide-react";
import { supabase } from "../../lib/supabaseClient.js";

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
    <div className="mt-5 border-t border-emerald-100 pt-4">
      <div className="flex items-center justify-between gap-2 px-1">
        <h3 className="flex items-center gap-1.5 text-base font-extrabold text-slate-900">
          <HistoryIcon size={16} className="text-emerald-500" />
          Lịch sử Offerwall
        </h3>
        <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-700">
          Tổng: {rows.length} hoạt động
        </span>
      </div>
      <p className="mt-0.5 px-1 text-[12px] text-slate-400">
        Hoạt động nhiệm vụ gần nhất của bạn
      </p>

      <div className="mt-3 grid grid-cols-2 gap-2">
        <div className="rounded-2xl bg-amber-50 p-3">
          <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">
            Tổng xu đã nhận
          </p>
          <p className="mt-1 text-lg font-extrabold text-amber-700">
            +{fmt.format(total)} xu
          </p>
        </div>
        <div className="rounded-2xl bg-emerald-50 p-3">
          <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">
            Đơn thành công
          </p>
          <p className="mt-1 text-lg font-extrabold text-emerald-700">
            {rows.length} đơn
          </p>
        </div>
      </div>

      <div className="mt-3 space-y-2">
        {loading && (
          <div className="flex items-center justify-center gap-2 py-6 text-sm text-slate-400">
            <Loader2 size={16} className="animate-spin" /> Đang tải…
          </div>
        )}

        {!loading && rows.length === 0 && (
          <div className="rounded-2xl border border-dashed border-emerald-200 py-8 text-center text-sm text-slate-400">
            Không có lịch sử nhiệm vụ nào.
          </div>
        )}

        {!loading &&
          rows.map((r) => (
            <div
              key={r.txn_id}
              className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-100 bg-white px-3.5 py-2.5"
            >
              <div className="min-w-0">
                <p className="truncate text-[13px] font-bold uppercase text-slate-800">
                  {r.offer || "Offerwall"}
                </p>
                <p className="text-[11px] text-slate-400">
                  {fmtDate(r.created_at)}
                </p>
              </div>
              <span className="shrink-0 text-[14px] font-extrabold text-emerald-600">
                +{fmt.format(r.amount || 0)} xu
              </span>
            </div>
          ))}
      </div>
    </div>
  );
}
