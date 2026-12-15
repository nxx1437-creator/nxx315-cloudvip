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

// ===== Phong cách trang chủ github.com: lưới giấy, dải cầu vồng, ô pixel nhiều màu, khung xanh lá =====
export const PALETTE = ["#006bff", "#1ac24a", "#c797ff", "#ff80d5", "#ff9d2e", "#0a8a2a"];
const RAINBOW = ["#006bff", "#1ac24a", "#006bff", "#c797ff", "#ff80d5", "#0a8a2a"];

export const GRID_BG = {
  backgroundColor: "#f4f6f4",
  backgroundImage:
    "linear-gradient(rgba(31,35,40,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(31,35,40,0.05) 1px, transparent 1px)",
  backgroundSize: "24px 24px",
};

// Dải 6 màu như thanh phân cách của GitHub
export function Rainbow({ className = "" }) {
  return (
    <div className={`flex h-[5px] w-full ${className}`}>
      {RAINBOW.map((c, i) => (
        <span key={i} className="flex-1" style={{ background: c }} />
      ))}
    </div>
  );
}

// Cụm ô vuông pixel trang trí
export function Pixels({ className = "" }) {
  return (
    <div className={`relative h-[30px] w-[24px] shrink-0 ${className}`} aria-hidden="true">
      <span className="absolute left-0 top-0 h-[12px] w-[12px]" style={{ background: "#c797ff" }} />
      <span className="absolute left-[12px] top-[12px] h-[12px] w-[12px]" style={{ background: "#ff9d2e" }} />
      <span className="absolute left-0 top-[18px] h-[12px] w-[12px]" style={{ background: "#0a8a2a" }} />
    </div>
  );
}

// Con mèo thò đầu lên trên dải cầu vồng
export function PeekCat() {
  return (
    <div className="mt-8 flex flex-col items-center">
      <div className="relative flex items-end gap-10">
        <span className="mb-6 h-3 w-3" style={{ background: "#c797ff" }} />
        <div className="h-[56px] overflow-hidden">
          <svg width="96" height="72" viewBox="0 0 120 90" aria-hidden="true">
            <polygon points="26,40 28,8 54,26" fill="#1a1326" />
            <polygon points="94,40 92,8 66,26" fill="#1a1326" />
            <ellipse cx="60" cy="58" rx="40" ry="34" fill="#1a1326" />
            <defs>
              <linearGradient id="catface" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#ffb9a8" />
                <stop offset="1" stopColor="#ff7fb0" />
              </linearGradient>
            </defs>
            <ellipse cx="60" cy="60" rx="33" ry="28" fill="url(#catface)" />
            <ellipse cx="46" cy="54" rx="7" ry="8.5" fill="#2b1a4a" />
            <ellipse cx="74" cy="54" rx="7" ry="8.5" fill="#2b1a4a" />
            <circle cx="44" cy="51" r="2.6" fill="#fff" />
            <circle cx="72" cy="51" r="2.6" fill="#fff" />
            <circle cx="37" cy="66" r="5" fill="#ff6a9a" opacity="0.55" />
            <circle cx="83" cy="66" r="5" fill="#ff6a9a" opacity="0.55" />
            <ellipse cx="60" cy="62" rx="3" ry="2" fill="#c2476f" />
            <path d="M55 68 Q60 73 65 68" stroke="#2b1a4a" strokeWidth="2" fill="none" strokeLinecap="round" />
            <path d="M14 62 L2 58 M14 70 L2 72 M106 62 L118 58 M106 70 L118 72" stroke="#1a1326" strokeWidth="2.5" strokeLinecap="round" />
          </svg>
        </div>
        <span className="mb-8 h-3 w-3" style={{ background: "#ff80d5" }} />
      </div>
      <Rainbow className="max-w-md" />
    </div>
  );
}

const FRAME = "border border-[#d6dad6] border-b-[5px] border-l-[5px] border-b-[#0a8a2a] border-l-[#0a8a2a]";

export function Card({ className = "", children, ...rest }) {
  return (
    <div className={`rounded-[10px] bg-white ${FRAME} ${className}`} {...rest}>
      {children}
    </div>
  );
}

// Nút to, chữ đậm, có viền ngoài như nút "Sign up for GitHub"
export function Btn({ variant = "primary", className = "", ...props }) {
  const base =
    "inline-flex items-center justify-center gap-1.5 rounded-md px-5 py-2 text-[15px] font-semibold leading-6 transition active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60";
  const styles =
    variant === "primary"
      ? "bg-[#0a8a2a] text-white shadow-[0_0_0_3px_#dfe5df] hover:bg-[#08741f]"
      : "border border-[#d0d4d0] bg-[#efefef] text-[#111] shadow-[0_0_0_3px_#e6eae6] hover:bg-[#e6e6e6]";
  return <button className={`${base} ${styles} ${className}`} {...props} />;
}

export function SectionHeader({ title, description, onRefresh, loading }) {
  return (
    <div>
      <div className="flex items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <Pixels />
          <div className="min-w-0">
            <h2 className="text-[28px] font-semibold leading-[1.15] tracking-tight text-[#0d1117]">{title}</h2>
            {description && <p className="mt-1 text-[15px] text-[#59636e]">{description}</p>}
          </div>
        </div>
        {onRefresh && (
          <button
            onClick={onRefresh}
            disabled={loading}
            aria-label="Làm mới"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-[#d0d4d0] bg-[#efefef] text-[#111] shadow-[0_0_0_3px_#e6eae6] hover:bg-[#e6e6e6] disabled:opacity-60"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          </button>
        )}
      </div>
      <Rainbow className="mt-4" />
    </div>
  );
}

export function SearchBox({ value, onChange, placeholder }) {
  return (
    <div className="relative">
      <Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#59636e]" />
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-md border border-[#c9cec9] bg-white py-2.5 pl-10 pr-3 text-[15px] text-[#111] outline-none placeholder:text-[#59636e] focus:border-[#0a8a2a] focus:shadow-[0_0_0_3px_#cdeed6]"
      />
    </div>
  );
}

// Nhóm nút lọc: mục chọn tô xanh lá đậm
export function FilterPills({ options, value, onChange }) {
  return (
    <div className="flex gap-2 overflow-x-auto px-[3px] py-[3px]">
      {options.map((o) => (
        <button
          key={o.id}
          onClick={() => onChange(o.id)}
          className={`shrink-0 rounded-md px-4 py-2 text-[14px] font-semibold transition ${
            value === o.id
              ? "bg-[#0a8a2a] text-white shadow-[0_0_0_3px_#dfe5df]"
              : "border border-[#d0d4d0] bg-[#efefef] text-[#111] hover:bg-[#e6e6e6]"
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
          <div className="h-4 w-1/2 rounded bg-[#e6eae6]" />
          <div className="mt-3 h-3 w-3/4 rounded bg-[#f1f3f1]" />
          <div className="mt-2 h-3 w-1/3 rounded bg-[#f1f3f1]" />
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
          <div className="mb-4 h-5 w-32 rounded bg-[#e6eae6]" />
          <div className="mb-2 h-4 w-full rounded bg-[#f1f3f1]" />
          <div className="h-4 w-2/3 rounded bg-[#f1f3f1]" />
        </Card>
      ))}
    </div>
  );
}

export function EmptyState({ text }) {
  return (
    <Card className="px-6 py-10 text-center">
      <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-md bg-[#e8f6ec] text-[#0a8a2a]">
        <Package size={26} />
      </div>
      <p className="text-[16px] font-semibold text-[#111]">{text}</p>
    </Card>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="rounded-[10px] border border-[#ff818266] border-b-[5px] border-l-[5px] border-b-[#d1242f] border-l-[#d1242f] bg-[#ffebe9] px-4 py-5 text-center">
      <p className="text-[15px] font-medium text-[#d1242f]">{message || "Có lỗi xảy ra khi tải dữ liệu"}</p>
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

export function StatusBadge({ status }) {
  const tone = NEEDS_ACTION.includes(status)
    ? "bg-[#ffe9c7] text-[#9a5a00]"
    : FINISHED.includes(status)
    ? "bg-[#d4f5dd] text-[#0a6b21]"
    : REJECTED.includes(status)
    ? "bg-[#ffdce0] text-[#c4162a]"
    : "bg-[#e8e8e8] text-[#59636e]";
  return (
    <span className={`inline-flex shrink-0 items-center rounded-md px-2.5 py-1 text-[12px] font-semibold ${tone}`}>
      {LABELS[status] || status || "Không rõ"}
    </span>
  );
}

export function InfoBox({ label, value }) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-md bg-[#f1f3f1] px-3.5 py-3">
      <span className="shrink-0 text-[12px] font-semibold text-[#59636e]">{label}</span>
      <span className="min-w-0 break-words text-right text-[14px] text-[#111]">{value}</span>
    </div>
  );
}

export function Modal({ title, children, onClose }) {
  return (
    <div onClick={onClose} className="fixed inset-0 z-50 flex items-end justify-center bg-[#0d111780] sm:items-center sm:p-4">
      <div
        onClick={(e) => e.stopPropagation()}
        className={`max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-[14px] bg-white sm:rounded-[14px] ${FRAME}`}
      >
        <Rainbow />
        <div className="flex items-center justify-between px-5 pb-1 pt-4">
          <h3 className="text-[20px] font-semibold text-[#0d1117]">{title}</h3>
          <button
            onClick={onClose}
            aria-label="Đóng"
            className="flex h-9 w-9 items-center justify-center rounded-md text-[#59636e] hover:bg-[#efefef]"
          >
            <X size={18} />
          </button>
        </div>
        <div className="p-5 pt-3">{children}</div>
      </div>
    </div>
  );
}
