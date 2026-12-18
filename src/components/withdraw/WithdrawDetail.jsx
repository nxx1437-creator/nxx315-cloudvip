import React, { useState } from "react";
import { Check, Clock3, X, Copy } from "lucide-react";
import { BANKS, WALLETS, formatMoney } from "../../lib/withdrawData.js";

// Dùng chung cho: màn hình "gửi yêu cầu thành công" và "chi tiết giao dịch" trong lịch sử.
// Bố cục theo trang thanh toán thành công của cửa hàng (OrderSuccess), màu dùng mã cố định.

const HEAD = {
  success: {
    Icon: Check,
    color: "#16a34a",
    title: "Gửi yêu cầu thành công",
    sub: "Yêu cầu rút tiền đang chờ admin duyệt trong 24 giờ, bạn có thể theo dõi trong lịch sử.",
  },
  pending: {
    Icon: Clock3,
    color: "#d97706",
    title: "Đang chờ duyệt",
    sub: "Admin sẽ duyệt và chuyển tiền cho bạn trong vòng 24 giờ.",
  },
  processing: {
    Icon: Clock3,
    color: "#0284c7",
    title: "Đang xử lý",
    sub: "Yêu cầu của bạn đang được chuyển tiền.",
  },
  completed: {
    Icon: Check,
    color: "#16a34a",
    title: "Đã chuyển tiền",
    sub: "Tiền đã được chuyển về tài khoản bạn đăng ký.",
  },
  rejected: {
    Icon: X,
    color: "#e11d48",
    title: "Yêu cầu bị từ chối",
    sub: "Xem lý do bên dưới hoặc liên hệ hỗ trợ nếu cần.",
  },
  cancelled: {
    Icon: X,
    color: "#64748b",
    title: "Đã hủy",
    sub: "Yêu cầu rút tiền này đã được hủy.",
  },
};

const STATUS_LABEL = {
  pending: "Chờ duyệt",
  processing: "Đang xử lý",
  completed: "Đã chuyển",
  rejected: "Từ chối",
  cancelled: "Đã hủy",
};

const fmtTime = (value) => {
  const d = value ? new Date(value) : new Date();
  const time = d.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
  const date = d.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" });
  return `${time} - ${date}`;
};

const methodName = (w) =>
  w.method === "bank"
    ? BANKS.find((b) => b.code === w.bank_code)?.name || w.bank_code || "Ngân hàng"
    : WALLETS.find((x) => x.id === w.method)?.name || w.method;

// Hàng: nhãn xám bên trái, giá trị đen bên phải
function Row({ label, children }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-slate-200 py-[11px] last:border-b-0">
      <span className="shrink-0 text-[13.5px] text-slate-500">{label}</span>
      <span className="min-w-0 break-all text-right text-[13.5px] text-slate-900">{children}</span>
    </div>
  );
}

// Mục: nhãn mono viết hoa phía trên, giá trị bên dưới
function Block({ label, children, color }) {
  return (
    <div className="border-b border-slate-200 py-3 last:border-b-0">
      <p className="font-mono text-[11.5px] uppercase tracking-[0.05em] text-slate-500">{label}</p>
      <p className="mt-1 text-[13.5px] leading-snug text-slate-900" style={color ? { color } : undefined}>
        {children}
      </p>
    </div>
  );
}

export default function WithdrawDetail({
  w,
  variant, // "success" | "detail"
  primaryLabel,
  onPrimary,
  secondaryLabel,
  onSecondary,
}) {
  const [copied, setCopied] = useState(false);

  const key = variant === "success" ? "success" : w.status;
  const head = HEAD[key] || HEAD.pending;
  const Icon = head.Icon;

  const code = `#${String(w.id || "").slice(0, 8).toUpperCase()}`;
  const total = Number(w.amount || 0) + Number(w.fee || 0);
  const hasRemaining = w.remaining !== undefined && w.remaining !== null;

  const copyCode = async () => {
    try {
      await navigator.clipboard?.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {}
  };

  return (
    <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3.5 pb-4 pt-4">
      {/* Biểu tượng */}
      <div className="mx-auto mt-2 flex h-12 w-12 items-center justify-center rounded-[14px] border border-slate-200 bg-slate-50">
        <Icon size={22} strokeWidth={2.5} style={{ color: head.color }} />
      </div>

      {/* Tiêu đề */}
      <h2 className="mt-4 text-center text-[21px] font-semibold leading-tight tracking-[-0.02em] text-slate-900">
        {head.title}
      </h2>
      <p className="mx-auto mt-1.5 max-w-[290px] text-center text-[13px] leading-5 text-slate-500">
        {key === "rejected" && w.rejected_reason ? w.rejected_reason : head.sub}
      </p>

      {/* Thông tin yêu cầu */}
      <div className="mt-5 rounded-xl border border-slate-200 px-3.5">
        <Row label="Phương thức">{methodName(w)}</Row>
        {w.account && (
          <Row label={w.method === "bank" ? "Số tài khoản" : "Tài khoản ví"}>
            <span className="font-mono">{w.account}</span>
          </Row>
        )}
        {w.accountName && <Row label="Chủ tài khoản">{w.accountName}</Row>}
        <Row label="Mã yêu cầu">
          <span className="inline-flex items-center gap-1.5">
            <span className="font-mono">{code}</span>
            <button
              type="button"
              onClick={copyCode}
              aria-label="Sao chép mã yêu cầu"
              className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-100 text-slate-600"
            >
              {copied ? <Check size={12} /> : <Copy size={12} />}
            </button>
          </span>
        </Row>
        <Row label="Thời gian">{fmtTime(w.created_at)}</Row>
      </div>

      {/* Chi tiết giao dịch */}
      <p className="mb-2 mt-6 text-[13.5px] text-slate-900">Chi tiết giao dịch</p>
      <div className="rounded-xl border border-slate-200 px-3.5">
        <Block label="Số tiền rút">{formatMoney(w.amount)}</Block>
        <Block label="Phí rút">{formatMoney(w.fee)}</Block>
        <Block label="Tổng trừ khỏi ví">{formatMoney(total)}</Block>
        {hasRemaining && <Block label="Xu còn lại">{Number(w.remaining).toLocaleString("vi-VN")} xu</Block>}
        <Block label="Trạng thái" color={HEAD[w.status || "pending"]?.color}>
          {STATUS_LABEL[w.status] || STATUS_LABEL.pending}
        </Block>
        {w.rejected_reason && <Block label="Lý do từ chối">{w.rejected_reason}</Block>}
      </div>

      {/* Nút dạng chữ */}
      <div className="mt-3 pb-1 text-center">
        <button
          type="button"
          onClick={onPrimary}
          className="w-full py-2.5 text-[14px] font-semibold text-slate-900 transition active:opacity-60"
        >
          {primaryLabel}
        </button>
        {secondaryLabel && (
          <button
            type="button"
            onClick={onSecondary}
            className="w-full py-1.5 text-[13px] text-slate-500 underline underline-offset-4 transition active:opacity-60"
          >
            {secondaryLabel}
          </button>
        )}
      </div>
    </div>
  );
}
