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

// ===== Phong cách Supabase Studio: nền tối, viền mảnh, chữ nhỏ, xanh #3ecf8e =====
export const Card = React.forwardRef(function Card({ className = "", children, ...rest }, ref) {
  return (
    <div ref={ref} className={`rounded-md border border-[#2e2e2e] bg-[#1f1f1f] ${className}`} {...rest}>
      {children}
    </div>
  );
});

export function Btn({ variant = "primary", className = "", ...props }) {
  const base =
    "inline-flex items-center justify-center gap-1.5 rounded-md px-3.5 py-1.5 text-[13px] font-medium leading-5 transition disabled:cursor-not-allowed disabled:opacity-50";
  const styles =
    variant === "primary"
      ? "border border-[#3ecf8e66] bg-[#006239] text-white hover:bg-[#00714a]"
      : "border border-[#363636] bg-[#262626] text-[#ededed] hover:border-[#4d4d4d] hover:bg-[#2e2e2e]";
  return <button className={`${base} ${styles} ${className}`} {...props} />;
}

export function SectionHeader({ title, description, onRefresh, loading }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-[#2e2e2e] pb-5">
      <div className="min-w-0">
        <h2 className="text-[22px] font-medium leading-tight text-[#ededed]">{title}</h2>
        {description && <p className="mt-1 text-[13px] text-[#a0a0a0]">{description}</p>}
      </div>
      {onRefresh && (
        <button
          onClick={onRefresh}
          disabled={loading}
          aria-label="Làm mới"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[#363636] bg-[#262626] text-[#a0a0a0] hover:border-[#4d4d4d] hover:text-[#ededed] disabled:opacity-50"
        >
          <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
        </button>
      )}
    </div>
  );
}

export function SearchBox({ value, onChange, placeholder }) {
  return (
    <div className="relative">
      <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#898989]" />
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-md border border-[#363636] bg-[#262626] py-1.5 pl-9 pr-3 text-[13px] text-[#ededed] outline-none placeholder:text-[#898989] focus:border-[#3ecf8e]"
      />
    </div>
  );
}

// Nhóm nút lọc dạng tab nhỏ
export function FilterPills({ options, value, onChange }) {
  return (
    <div className="flex gap-1.5 overflow-x-auto">
      {options.map((o) => (
        <button
          key={o.id}
          onClick={() => onChange(o.id)}
          className={`shrink-0 rounded-md border px-3 py-1 text-[12px] font-medium transition ${
            value === o.id
              ? "border-[#4d4d4d] bg-[#2e2e2e] text-[#ededed]"
              : "border-transparent text-[#a0a0a0] hover:bg-[#262626] hover:text-[#ededed]"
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
          <div className="h-4 w-1/2 rounded bg-[#2e2e2e]" />
          <div className="mt-3 h-3 w-3/4 rounded bg-[#262626]" />
          <div className="mt-2 h-3 w-1/3 rounded bg-[#262626]" />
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
          <div className="mb-4 h-5 w-32 rounded bg-[#2e2e2e]" />
          <div className="mb-2 h-4 w-full rounded bg-[#262626]" />
          <div className="h-4 w-2/3 rounded bg-[#262626]" />
        </Card>
      ))}
    </div>
  );
}

export function EmptyState({ text }) {
  return (
    <div className="rounded-md border border-dashed border-[#363636] px-6 py-12 text-center">
      <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-md border border-[#363636] bg-[#262626] text-[#a0a0a0]">
        <Package size={18} />
      </div>
      <p className="text-[13px] text-[#a0a0a0]">{text}</p>
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="rounded-md border border-[#ef444433] bg-[#ef44441a] px-4 py-6 text-center">
      <p className="text-[13px] text-[#f87171]">{message || "Có lỗi xảy ra khi tải dữ liệu"}</p>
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

// Huy hiệu kiểu Supabase: nền mờ + viền + chữ cùng tông
export function StatusBadge({ status }) {
  const tone = NEEDS_ACTION.includes(status)
    ? "border-[#fbbf2433] bg-[#fbbf241a] text-[#fbbf24]"
    : FINISHED.includes(status)
    ? "border-[#3ecf8e33] bg-[#3ecf8e1a] text-[#3ecf8e]"
    : REJECTED.includes(status)
    ? "border-[#ef444433] bg-[#ef44441a] text-[#f87171]"
    : "border-[#363636] bg-[#262626] text-[#a0a0a0]";
  return (
    <span className={`inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-[11px] font-medium ${tone}`}>
      {LABELS[status] || status || "Không rõ"}
    </span>
  );
}

export function InfoBox({ label, value }) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-md border border-[#2e2e2e] bg-[#262626] px-3 py-2.5">
      <span className="shrink-0 text-[12px] text-[#a0a0a0]">{label}</span>
      <span className="min-w-0 break-words text-right text-[13px] text-[#ededed]">{value}</span>
    </div>
  );
}

export function Modal({ title, children, onClose }) {
  return (
    <div onClick={onClose} className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 sm:items-center sm:p-4">
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-lg border border-[#2e2e2e] bg-[#1f1f1f] sm:rounded-lg"
      >
        <div className="flex items-center justify-between border-b border-[#2e2e2e] px-5 py-3.5">
          <h3 className="text-[15px] font-medium text-[#ededed]">{title}</h3>
          <button
            onClick={onClose}
            aria-label="Đóng"
            className="flex h-7 w-7 items-center justify-center rounded-md text-[#a0a0a0] hover:bg-[#2e2e2e] hover:text-[#ededed]"
          >
            <X size={16} />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}
