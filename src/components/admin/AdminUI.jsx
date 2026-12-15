import React, { useCallback, useEffect, useState } from "react";
import { Package, RefreshCw, Search, X } from "lucide-react";

export const fmtNum = (n) => Number(n || 0).toLocaleString("vi-VN");
export const fmtDate = (d) => (d ? new Date(d).toLocaleString("vi-VN") : "-");
export const fmtTime = (d) =>
  d
    ? new Date(d).toLocaleString("vi-VN", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })
    : "-";

// Tải danh sách từ Supabase. `build` phải là hàm cố định, khai báo ngoài component.
export function useAdminList(build) {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    const { data: rows, error: err } = await build();
    if (err) setError(err.message);
    else setData(rows || []);
    setLoading(false);
  }, [build]);

  useEffect(() => {
    reload();
  }, [reload]);

  return { data, setData, loading, error, reload };
}

// ===== Phong cách GitHub (Primer): khung viền xám mảnh, bo 6px, không đổ bóng =====
const BORDER = "border border-[#d1d9e0]";

export function Card({ className = "", children, ...rest }) {
  return (
    <div className={`rounded-md bg-white ${BORDER} ${className}`} {...rest}>
      {children}
    </div>
  );
}

// Nút kiểu GitHub: primary (xanh lá) hoặc ghost (xám nhạt, viền)
export function Btn({ variant = "primary", className = "", ...props }) {
  const base =
    "inline-flex items-center justify-center gap-1.5 rounded-md px-4 py-[5px] text-[14px] font-medium leading-5 transition disabled:cursor-not-allowed disabled:opacity-60";
  const styles =
    variant === "primary"
      ? "border border-[#1f232626] bg-[#1f883d] text-white shadow-[0_1px_0_rgba(31,35,40,0.1)] hover:bg-[#1a7f37]"
      : "border border-[#d1d9e0] bg-[#f6f8fa] text-[#25292e] shadow-[0_1px_0_rgba(31,35,40,0.04)] hover:bg-[#eff2f5]";
  return <button className={`${base} ${styles} ${className}`} {...props} />;
}

// Tiêu đề mục kiểu "Subhead" của GitHub: chữ 20px + gạch chân mảnh
export function SectionHeader({ title, description, onRefresh, loading }) {
  return (
    <div className="flex items-end justify-between gap-4 border-b border-[#d1d9e0] pb-3">
      <div className="min-w-0">
        <h2 className="text-[20px] font-semibold leading-[1.25] text-[#1f2328]">{title}</h2>
        {description && <p className="mt-1 text-[14px] text-[#59636e]">{description}</p>}
      </div>
      {onRefresh && (
        <button
          onClick={onRefresh}
          disabled={loading}
          aria-label="Làm mới"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[#d1d9e0] bg-[#f6f8fa] text-[#59636e] hover:bg-[#eff2f5] disabled:opacity-60"
        >
          <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
        </button>
      )}
    </div>
  );
}

export function SearchBox({ value, onChange, placeholder }) {
  return (
    <div className="relative">
      <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#59636e]" />
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-md border border-[#d1d9e0] bg-white py-[7px] pl-9 pr-3 text-[14px] text-[#1f2328] shadow-[inset_0_1px_0_rgba(208,215,222,0.2)] outline-none placeholder:text-[#59636e] focus:border-[#0969da] focus:shadow-[inset_0_0_0_1px_#0969da]"
      />
    </div>
  );
}

// Nhóm nút lọc (giống bộ lọc Open/Closed của GitHub)
export function FilterPills({ options, value, onChange }) {
  return (
    <div className="flex gap-2 overflow-x-auto">
      {options.map((o) => (
        <button
          key={o.id}
          onClick={() => onChange(o.id)}
          className={`shrink-0 rounded-md border px-3 py-[5px] text-[13px] font-medium transition ${
            value === o.id
              ? "border-[#0969da] bg-[#ddf4ff] text-[#0969da]"
              : "border-[#d1d9e0] bg-[#f6f8fa] text-[#25292e] hover:bg-[#eff2f5]"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Loading() {
  return (
    <div className="space-y-3">
      {[1, 2, 3].map((i) => (
        <Card key={i} className="animate-pulse p-4">
          <div className="h-4 w-1/2 rounded bg-[#eff2f5]" />
          <div className="mt-3 h-3 w-3/4 rounded bg-[#f6f8fa]" />
          <div className="mt-2 h-3 w-1/3 rounded bg-[#f6f8fa]" />
        </Card>
      ))}
    </div>
  );
}

export function GridSkeleton({ count = 4, className = "" }) {
  return (
    <div className={className}>
      {Array.from({ length: count }, (_, i) => (
        <Card key={i} className="animate-pulse p-5">
          <div className="mb-4 h-5 w-32 rounded bg-[#eff2f5]" />
          <div className="mb-2 h-4 w-full rounded bg-[#f6f8fa]" />
          <div className="h-4 w-2/3 rounded bg-[#f6f8fa]" />
        </Card>
      ))}
    </div>
  );
}

// Màn hình trống kiểu "Blankslate" của GitHub
export function EmptyState({ text }) {
  return (
    <Card className="px-6 py-12 text-center">
      <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center text-[#59636e]">
        <Package size={32} strokeWidth={1.5} />
      </div>
      <p className="text-[16px] font-semibold text-[#1f2328]">{text}</p>
    </Card>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="rounded-md border border-[#ff818266] bg-[#ffebe9] px-4 py-4 text-center">
      <p className="text-[14px] text-[#d1242f]">{message || "Có lỗi xảy ra khi tải dữ liệu"}</p>
      {onRetry && (
        <Btn variant="ghost" onClick={onRetry} className="mt-3">
          Thử lại
        </Btn>
      )}
    </div>
  );
}

const LABELS = {
  pending: "Chờ xử lý", paid: "Chờ giao", processing: "Đang xử lý", needs_review: "Cần kiểm tra",
  delivered: "Đã giao", completed: "Hoàn thành", approved: "Đã duyệt", answered: "Đã trả lời",
  rejected: "Từ chối", cancelled: "Đã hủy", failed: "Từ chối",
};
const NEEDS_ACTION = ["pending", "paid", "processing", "needs_review"];
const FINISHED = ["delivered", "completed", "approved", "answered"];
const REJECTED = ["rejected", "failed"];

// Nhãn trạng thái kiểu GitHub: vàng = chờ, xanh = xong, đỏ = từ chối, xám = khác
export function StatusBadge({ status }) {
  const tone = NEEDS_ACTION.includes(status)
    ? "border-[#d4a72c66] bg-[#fff8c5] text-[#9a6700]"
    : FINISHED.includes(status)
    ? "border-[#4ac26b66] bg-[#dafbe1] text-[#1a7f37]"
    : REJECTED.includes(status)
    ? "border-[#ff818266] bg-[#ffebe9] text-[#d1242f]"
    : "border-[#d1d9e0] bg-[#f6f8fa] text-[#59636e]";
  return (
    <span className={`inline-flex shrink-0 items-center rounded-full border px-2.5 py-0.5 text-[12px] font-medium ${tone}`}>
      {LABELS[status] || status || "Không rõ"}
    </span>
  );
}

export function InfoBox({ label, value }) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-md border border-[#d1d9e0] bg-[#f6f8fa] px-3 py-2.5">
      <span className="shrink-0 text-[12px] font-medium text-[#59636e]">{label}</span>
      <span className="min-w-0 break-words text-right text-[14px] text-[#1f2328]">{value}</span>
    </div>
  );
}

export function Modal({ title, children, onClose }) {
  return (
    <div onClick={onClose} className="fixed inset-0 z-50 flex items-end justify-center bg-[#1f232866] sm:items-center sm:p-4">
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-xl border border-[#d1d9e0] bg-white shadow-[0_8px_24px_rgba(140,149,159,0.2)] sm:rounded-xl"
      >
        <div className="flex items-center justify-between border-b border-[#d1d9e0] bg-[#f6f8fa] px-4 py-3">
          <h3 className="text-[14px] font-semibold text-[#1f2328]">{title}</h3>
          <button
            onClick={onClose}
            aria-label="Đóng"
            className="flex h-8 w-8 items-center justify-center rounded-md text-[#59636e] hover:bg-[#818b981f]"
          >
            <X size={16} />
          </button>
        </div>
        <div className="p-4">{children}</div>
      </div>
    </div>
  );
}
