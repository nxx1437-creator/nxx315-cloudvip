import React, { useCallback, useEffect, useRef, useState } from "react";
import { Loader2, RefreshCw } from "lucide-react";
import { OfferLogo, SectionDivider } from "./missionvnUi.jsx";

// Danh sách nhiệm vụ Offerwall MissionVN tự vẽ (API JSON của MissionVN).
// 1) GET  /api/v1/tasks?msvn_app&msvn_uid  -> { offers: [...] }
// 2) POST /api/v1/task/open                -> { ok, url }
// Xu được cộng tự động qua Postback (hàm missionvn-postback), không cộng ở trình duyệt.
// Giao diện: phong cách Supabase (phẳng, viền mảnh, nút xanh đậm viền xanh lá, số dạng mono).
const BASE = "https://offerwall.missionvn.online";
const APP = "msvn_app_8d621fd3139a0013c55373c1"; // khoá công khai
const TIMEOUT_MS = 15000;

const fmtReward = (v) => {
  const n = Number(v);
  if (!Number.isFinite(n)) return String(v ?? "");
  return n.toLocaleString("vi-VN", { maximumFractionDigits: 4 });
};

const isAvail = (o) =>
  o.available !== false &&
  !(typeof o.remaining === "number" && o.remaining <= 0);

const rewardOf = (o) => Number(o.points ?? o.reward) || 0;

// Một dòng nhiệm vụ: logo | tên + mô tả + thanh tiến độ | thưởng + nút
function OfferRow({ offer, busy, locked, onOpen }) {
  const code = offer.msvn_offer;
  const available = isAvail(offer);
  const limit = Number(offer.daily_limit ?? offer.required) || 0;
  const done = Number(offer.done) || 0;
  const pct = limit > 0 ? Math.min(100, Math.round((done / limit) * 100)) : 0;

  return (
    <div
      className={`flex items-center gap-3 rounded-lg border px-3 py-3 transition ${
        available
          ? "border-[#e6e6e6] bg-white hover:border-[#3ecf8e]/60"
          : "border-[#ededed] bg-[#fafafa]"
      }`}
    >
      <OfferLogo code={code} name={offer.name} muted={!available} />
      <div className="min-w-0 flex-1">
        <p
          className={`truncate text-[14px] font-semibold leading-tight ${
            available ? "text-[#171717]" : "text-[#8a8a8a]"
          }`}
        >
          {offer.name || code}
        </p>
        <p className="mt-0.5 truncate text-[12px] text-[#707070]">
          {offer.description || "Vượt link lấy mã"}
          {limit > 0 && (
            <span className="font-mono">{` · ${done}/${limit} lượt`}</span>
          )}
        </p>
        {limit > 0 && (
          <div className="mt-1.5 h-[3px] w-full overflow-hidden rounded-full bg-[#ededed]">
            <div
              className="h-full rounded-full bg-[#3ecf8e] transition-all"
              style={{ width: `${pct}%` }}
            />
          </div>
        )}
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1.5">
        <span
          className={`font-mono text-[13px] font-semibold leading-none ${
            available ? "text-[#0f8a5f]" : "text-[#a3a3a3]"
          }`}
        >
          +{fmtReward(offer.reward)}{" "}
          <span className="text-[11px] font-medium">
            {offer.currency || "Coin"}
          </span>
        </span>
        <button
          type="button"
          disabled={!available || locked}
          onClick={() => onOpen(offer)}
          className={`inline-flex items-center gap-1 rounded-md border px-3 py-1 text-[12px] font-medium transition ${
            available
              ? "border-[#3ecf8e]/60 bg-[#006239] text-white hover:bg-[#00734a] active:bg-[#004d2d] disabled:opacity-60"
              : "border-[#e6e6e6] bg-[#f4f4f4] text-[#a3a3a3]"
          }`}
        >
          {busy && <Loader2 size={11} className="animate-spin" />}
          {available ? "Nhận link" : "Hết lượt"}
        </button>
      </div>
    </div>
  );
}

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
        const list = Array.isArray(data?.offers)
          ? data.offers
          : Array.isArray(data?.tasks)
          ? data.tasks
          : [];
        setOffers(list);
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
      <div className="flex items-center justify-center gap-2 py-10 text-sm text-[#8a8a8a]">
        <Loader2 size={16} className="animate-spin" /> Đang tải nhiệm vụ…
      </div>
    );
  }

  const sorted = [...offers].sort((a, b) => rewardOf(b) - rewardOf(a));
  const open = sorted.filter(isAvail);
  const closed = sorted.filter((o) => !isAvail(o));
  const locked = !!openingId;

  return (
    <div className="space-y-2">
      {error && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-center">
          <p className="text-[13px] font-medium text-amber-700">{error}</p>
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              load();
            }}
            className="mt-2 inline-flex items-center gap-1.5 rounded-md border border-amber-200 bg-white px-3 py-1.5 text-xs font-medium text-amber-700"
          >
            <RefreshCw size={12} /> Tải lại
          </button>
        </div>
      )}

      {notice && (
        <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-[13px] font-medium text-rose-600">
          {notice}
        </p>
      )}

      {readyLink && (
        <a
          href={readyLink}
          target="_blank"
          rel="opener"
          onClick={() => setTimeout(() => setReadyLink(null), 800)}
          className="block rounded-md border border-[#3ecf8e]/60 bg-[#006239] py-2.5 text-center text-[13px] font-medium text-white hover:bg-[#00734a]"
        >
          Trình duyệt đã chặn tab mới — bấm để mở nhiệm vụ
        </a>
      )}

      {!error && offers.length === 0 && (
        <p className="rounded-lg border border-dashed border-[#e6e6e6] py-8 text-center text-sm text-[#8a8a8a]">
          Hiện chưa có nhiệm vụ Offerwall nào.
        </p>
      )}

      {open.length > 0 && (
        <>
          <SectionDivider>Nhiệm vụ Offerwall</SectionDivider>
          {open.map((o) => (
            <OfferRow
              key={o.msvn_offer || o.name}
              offer={o}
              busy={openingId === o.msvn_offer}
              locked={locked}
              onOpen={openOffer}
            />
          ))}
        </>
      )}

      {closed.length > 0 && (
        <>
          <SectionDivider>Đã hết lượt hôm nay</SectionDivider>
          {closed.map((o) => (
            <OfferRow
              key={o.msvn_offer || o.name}
              offer={o}
              busy={false}
              locked
              onOpen={openOffer}
            />
          ))}
        </>
      )}
    </div>
  );
}
