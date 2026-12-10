import React, { useCallback, useEffect, useRef, useState } from "react";
import { ExternalLink, Loader2, RefreshCw, Trophy } from "lucide-react";

// Danh sách nhiệm vụ Offerwall MissionVN tự vẽ (API JSON của MissionVN).
// 1) GET  /api/v1/tasks?msvn_app&msvn_uid  -> { offers: [...] }
// 2) POST /api/v1/task/open                -> { ok, url }
// Xu được cộng tự động qua Postback (hàm missionvn-postback), không cộng ở trình duyệt.
const BASE = "https://offerwall.missionvn.online";
const APP = "msvn_app_8d621fd3139a0013c55373c1"; // khoá công khai
const TIMEOUT_MS = 15000;

const fmtReward = (v) => {
  const n = Number(v);
  if (!Number.isFinite(n)) return String(v ?? "");
  return n.toLocaleString("vi-VN", { maximumFractionDigits: 4 });
};

export default function MissionvnOffers({ userId }) {
  const [offers, setOffers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [openingId, setOpeningId] = useState(null);
  const [notice, setNotice] = useState("");
  const [readyLink, setReadyLink] = useState(null);
  const lastLoadRef = useRef(0);

  const load = useCallback(async () => {
    if (!userId) return;
    lastLoadRef.current = Date.now();
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
    try {
      const qs = new URLSearchParams({
        msvn_app: APP,
        msvn_uid: String(userId),
      }).toString();
      const res = await fetch(`${BASE}/api/v1/tasks?${qs}`, {
        signal: ctrl.signal,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data?.ok === false) {
        setOffers([]);
        setError(
          data?.error || data?.message || "Chưa lấy được danh sách nhiệm vụ."
        );
      } else {
        setOffers(Array.isArray(data?.offers) ? data.offers : []);
        setError("");
      }
    } catch {
      setError(
        "Chưa tải được danh sách nhiệm vụ. Bạn thử tải lại hoặc bấm Mở tab mới nhé."
      );
    } finally {
      clearTimeout(timer);
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    setLoading(true);
    load();
  }, [load]);

  // Quay lại tab thì làm mới số lượt còn lại (tối đa 1 lần / 5 giây)
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState !== "visible") return;
      if (Date.now() - lastLoadRef.current < 5000) return;
      load();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [load]);

  const openOffer = async (offer) => {
    const code = offer.msvn_offer;
    if (!code || openingId) return;

    // Mở sẵn tab trống ngay trong thao tác bấm để trình duyệt không chặn
    let popup = null;
    try {
      popup = window.open("/task-loading.html", "_blank");
    } catch {
      popup = null;
    }
    const closePopup = () => {
      try {
        if (popup && !popup.closed) popup.close();
      } catch {
        /* bỏ qua */
      }
    };

    setOpeningId(code);
    setNotice("");
    setReadyLink(null);

    const call = async (withReturn) => {
      const body = { msvn_app: APP, msvn_uid: String(userId), msvn_offer: code };
      if (withReturn) {
        body.msvn_return = window.location.origin + window.location.pathname;
      }
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
      try {
        const res = await fetch(`${BASE}/api/v1/task/open`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
          signal: ctrl.signal,
        });
        const data = await res.json().catch(() => ({}));
        return { res, data };
      } finally {
        clearTimeout(timer);
      }
    };

    try {
      let { data } = await call(true);
      // Nếu đường dẫn quay về bị từ chối (khác tên miền đã đăng ký) thì thử lại dùng mặc định
      if (!data?.ok || !data?.url) {
        ({ data } = await call(false));
      }
      if (data?.ok && data?.url) {
        let opened = false;
        if (popup && !popup.closed) {
          try {
            popup.location.href = data.url;
            opened = true;
          } catch {
            opened = false;
          }
        }
        if (!opened) setReadyLink(data.url);
        setTimeout(load, 2000);
      } else {
        closePopup();
        setNotice(
          data?.error ||
            data?.message ||
            "Không mở được nhiệm vụ này (có thể đã hết lượt). Bạn thử lại sau nhé."
        );
        load();
      }
    } catch {
      closePopup();
      setNotice("Không kết nối được MissionVN. Bạn thử lại sau ít phút nhé.");
    } finally {
      setOpeningId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 py-8 text-sm text-slate-400">
        <Loader2 size={16} className="animate-spin" /> Đang tải nhiệm vụ…
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {error && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-3 text-center">
          <p className="text-[13px] font-semibold text-amber-700">{error}</p>
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              load();
            }}
            className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-white px-3 py-1.5 text-xs font-bold text-amber-700"
          >
            <RefreshCw size={12} /> Tải lại
          </button>
        </div>
      )}

      {notice && (
        <p className="rounded-xl bg-rose-50 px-3 py-2 text-[13px] font-semibold text-rose-600">
          {notice}
        </p>
      )}

      {readyLink && (
        <a
          href={readyLink}
          target="_blank"
          rel="opener"
          onClick={() => setTimeout(() => setReadyLink(null), 800)}
          className="block rounded-full bg-gradient-to-r from-emerald-500 to-emerald-400 py-3 text-center text-[14px] font-bold text-white"
        >
          Trình duyệt đã chặn tab mới — bấm để mở nhiệm vụ
        </a>
      )}

      {!error && offers.length === 0 && (
        <p className="py-6 text-center text-sm text-slate-400">
          Hiện chưa có nhiệm vụ Offerwall nào.
        </p>
      )}

      {offers.map((o) => {
        const code = o.msvn_offer;
        const remaining = o.remaining;
        const available =
          o.available !== false &&
          !(typeof remaining === "number" && remaining <= 0);
        const busy = openingId === code;
        return (
          <div
            key={code || o.name}
            className="flex items-center gap-3 rounded-2xl border border-emerald-100 bg-white p-3 shadow-[0_1px_2px_rgba(15,23,42,0.05)]"
          >
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50">
              <Trophy size={20} className="text-emerald-500" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[14px] font-extrabold uppercase text-slate-900">
                {o.name || code}
              </p>
              <p className="mt-0.5 text-[12px] text-slate-500">
                {typeof remaining === "number"
                  ? `Còn ${remaining} lượt hôm nay`
                  : available
                  ? "Còn lượt hôm nay"
                  : "Hết lượt hôm nay"}
              </p>
            </div>
            <div className="flex shrink-0 flex-col items-end gap-1.5">
              <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[12px] font-extrabold text-amber-700">
                +{fmtReward(o.reward)} {o.currency || ""}
              </span>
              <button
                type="button"
                disabled={!available || !!openingId}
                onClick={() => openOffer(o)}
                className={`inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                  available
                    ? "bg-gradient-to-r from-emerald-500 to-emerald-400 text-white disabled:opacity-60"
                    : "bg-slate-100 text-slate-400"
                }`}
              >
                {busy ? (
                  <Loader2 size={12} className="animate-spin" />
                ) : (
                  <ExternalLink size={12} />
                )}
                {available ? "Làm ngay" : "Hết lượt"}
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
