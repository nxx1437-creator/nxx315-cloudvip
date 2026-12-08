import React, { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { Check, Copy, Loader2 } from "lucide-react";

import { supabase } from "../lib/supabaseClient.js";
import TopHeader from "../components/TopHeader.jsx";
import { PageShell } from "../components/pay/DimensionKit.jsx";

const fmt = (n) => Number(n || 0).toLocaleString("vi-VN");

function formatTime(value) {
  const d = value ? new Date(value) : new Date();
  const time = d.toLocaleTimeString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
  });
  const date = d.toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
  return `${time} - ${date}`;
}

// Hàng: nhãn xám bên trái, giá trị đen bên phải, ngăn cách bằng vạch mảnh
function Row({ label, children }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-gray-200 py-[11px] last:border-b-0">
      <span className="shrink-0 text-[13.5px] text-gray-500">{label}</span>
      <span className="min-w-0 break-all text-right text-[13.5px] text-gray-900">
        {children}
      </span>
    </div>
  );
}

// Mục: nhãn chữ mono viết hoa phía trên, giá trị bên dưới
function Block({ label, children }) {
  return (
    <div className="border-b border-gray-200 py-3 last:border-b-0">
      <p className="font-mono text-[11.5px] uppercase tracking-[0.05em] text-gray-500">
        {label}
      </p>
      <p className="mt-1 text-[13.5px] leading-snug text-gray-900">{children}</p>
    </div>
  );
}

export default function OrderSuccess() {
  const navigate = useNavigate();
  const { orderId } = useParams();
  const { state } = useLocation();

  const [info, setInfo] = useState(state || null);
  const [loading, setLoading] = useState(!state);
  const [copied, setCopied] = useState(false);

  // Đã xem rồi thì không cho xem lại (đọc 1 lần lúc mở trang)
  const seenKey = `order_success_seen_${orderId}`;
  const [alreadySeen] = useState(() => {
    try {
      return localStorage.getItem(seenKey) === "1";
    } catch {
      return false;
    }
  });

  // Đã xem -> chuyển sang chi tiết đơn, thay thế luôn mục trong lịch sử
  useEffect(() => {
    if (alreadySeen) {
      navigate(`/history/order/${orderId}`, { replace: true });
    }
  }, [alreadySeen, navigate, orderId]);

  // Nội dung hiển thị xong thì đánh dấu đã xem
  useEffect(() => {
    if (alreadySeen || loading || !info) return;
    try {
      localStorage.setItem(seenKey, "1");
    } catch {}
  }, [alreadySeen, loading, info, seenKey]);

  // Tải lại trang (mất state) -> lấy đơn từ database
  useEffect(() => {
    if (state || alreadySeen) return;
    let cancelled = false;

    (async () => {
      try {
        const { data, error } = await supabase
          .from("orders")
          .select("*")
          .eq("id", orderId)
          .single();
        if (error) throw error;
        if (cancelled) return;
        setInfo({
          game: "Đơn hàng",
          orderCode: data.order_code,
          amount: data.amount,
          paidAt: data.paid_at || data.updated_at || data.created_at,
        });
      } catch (e) {
        console.error("Load order error:", e);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [orderId, state, alreadySeen]);

  const copyCode = async () => {
    try {
      await navigator.clipboard?.writeText(info?.orderCode || "");
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {}
  };

  // Đã xem rồi: không vẽ gì, đang chuyển sang trang chi tiết đơn
  if (alreadySeen) return null;

  const hasRemaining =
    info?.remainingCoins !== undefined && info?.remainingCoins !== null;

  return (
    <div className="min-h-screen bg-white">
      <PageShell>
        <TopHeader />

        <main className="mx-auto w-full max-w-[420px] px-2.5 pb-10 pt-4">
          {loading ? (
            <div className="flex w-full justify-center py-20">
              <Loader2 className="animate-spin text-gray-400" size={26} />
            </div>
          ) : (
            <div className="w-full rounded-[22px] border border-gray-200 bg-white p-3.5">
              {/* Biểu tượng */}
              <div className="mx-auto mt-5 flex h-12 w-12 items-center justify-center rounded-[14px] border border-gray-200 bg-gray-50">
                <Check size={22} strokeWidth={2.5} className="text-emerald-500" />
              </div>

              {/* Tiêu đề */}
              <h1 className="mt-5 whitespace-nowrap text-center text-[21px] font-semibold leading-tight tracking-[-0.02em] text-gray-900">
                Thanh toán thành công
              </h1>
              <p className="mx-auto mt-1.5 max-w-[280px] text-center text-[13px] leading-5 text-gray-500">
                Đơn hàng đang được xử lý, bạn có thể theo dõi trong lịch sử
                đơn hàng.
              </p>

              {/* Thông tin đơn */}
              <div className="mt-5 rounded-xl border border-gray-200 px-3.5">
                <Row label="Game">
                  <span className="inline-flex items-center gap-1.5">
                    {info?.logo && (
                      <img
                        src={info.logo}
                        alt=""
                        className="h-[18px] w-[18px] rounded object-cover"
                        onError={(e) => (e.currentTarget.style.display = "none")}
                      />
                    )}
                    {info?.game || "Đơn hàng"}
                  </span>
                </Row>

                {info?.packageLabel && (
                  <Row label="Gói">{info.packageLabel}</Row>
                )}

                {info?.accountValue && (
                  <Row label={info.accountLabel || "ID game"}>
                    {info.accountValue}
                  </Row>
                )}

                {info?.orderCode && (
                  <Row label="Mã đơn">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="font-mono">{info.orderCode}</span>
                      <button
                        type="button"
                        onClick={copyCode}
                        aria-label="Sao chép mã đơn"
                        className="flex h-6 w-6 items-center justify-center rounded-full bg-gray-100 text-gray-600 transition hover:bg-gray-200"
                      >
                        {copied ? <Check size={12} /> : <Copy size={12} />}
                      </button>
                    </span>
                  </Row>
                )}

                <Row label="Thời gian">{formatTime(info?.paidAt)}</Row>
              </div>

              {/* Chi tiết thanh toán */}
              <p className="mb-2 mt-6 text-[13.5px] text-gray-900">
                Chi tiết thanh toán
              </p>
              <div className="rounded-xl border border-gray-200 px-3.5">
                <Block label="Số tiền">{fmt(info?.amount)} Coin</Block>
                <Block label="Phương thức">Coin trong ví</Block>
                {hasRemaining && (
                  <Block label="Coin còn lại">{fmt(info.remainingCoins)} Coin</Block>
                )}
              </div>

              {/* Nút dạng chữ, giống "Return to Claude" */}
              <div className="mt-3 pb-1 text-center">
                <button
                  type="button"
                  onClick={() => navigate("/store")}
                  className="w-full py-2.5 text-[14px] text-gray-900 transition active:opacity-60"
                >
                  Quay lại cửa hàng
                </button>
                <button
                  type="button"
                  onClick={() => navigate(`/history/order/${orderId}`)}
                  className="w-full py-1.5 text-[13px] text-gray-500 underline underline-offset-4 transition active:opacity-60"
                >
                  Xem lịch sử đơn hàng
                </button>
              </div>
            </div>
          )}
        </main>
      </PageShell>
    </div>
  );
}
