import React from "react";
import { CheckCircle2, ChevronRight, Info } from "lucide-react";
import { Btn, Card, SectionHeader } from "../components/admin/AdminUI";

const TODO = [
  { key: "redeem", label: "Đơn đổi thưởng chờ duyệt", go: "orders" },
  { key: "game", label: "Đơn game đã thanh toán, chờ giao", go: "game-orders" },
  { key: "cards", label: "Thẻ cào chờ gửi", go: "card-orders" },
  { key: "withdrawals", label: "Yêu cầu rút tiền", go: "withdrawals" },
  { key: "tickets", label: "Yêu cầu hỗ trợ chưa trả lời", go: "support" },
  { key: "posts", label: "Bài viết chờ duyệt", go: "posts" },
];

const QUICK = [
  { label: "Gửi thẻ cào", go: "card-orders" },
  { label: "Trả lời hỗ trợ", go: "support" },
  { label: "Duyệt rút tiền", go: "withdrawals" },
  { label: "Gửi thông báo", go: "notify" },
  { label: "Tài khoản", go: "users" },
];

export default function AdminHome({ counts, onGo, onRefresh }) {
  const total = TODO.reduce((sum, t) => sum + (counts[t.key] || 0), 0);
  const rows = TODO.filter((t) => counts[t.key] !== null && counts[t.key] !== undefined);

  return (
    <div className="space-y-4">
      <SectionHeader title="Tổng quan" description="Việc cần xử lý hôm nay" onRefresh={onRefresh} />

      {/* Thông báo kiểu "Flash" của GitHub */}
      {total > 0 ? (
        <div className="flex items-center gap-2 rounded-md border border-[#54aeff66] bg-[#ddf4ff] px-4 py-3 text-[14px] text-[#0550ae]">
          <Info size={16} className="shrink-0 text-[#0969da]" />
          Bạn có {total} việc cần xử lý
        </div>
      ) : (
        <div className="flex items-center gap-2 rounded-md border border-[#4ac26b66] bg-[#dafbe1] px-4 py-3 text-[14px] text-[#116329]">
          <CheckCircle2 size={16} className="shrink-0 text-[#1a7f37]" />
          Không có việc nào cần xử lý
        </div>
      )}

      {/* Danh sách kiểu bảng Issues: đầu bảng xám, từng dòng có đường kẻ */}
      <Card className="overflow-hidden">
        <div className="border-b border-[#d1d9e0] bg-[#f6f8fa] px-4 py-3 text-[14px] font-semibold text-[#1f2328]">
          Cần xử lý
          <span className="ml-2 rounded-full bg-[#818b981f] px-2 py-px text-[12px] font-medium">{total}</span>
        </div>
        {rows.map((t, i) => {
          const n = counts[t.key];
          return (
            <button
              key={t.key}
              onClick={() => onGo(t.go)}
              className={`flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-[#f6f8fa] ${
                i > 0 ? "border-t border-[#d1d9e0]" : ""
              }`}
            >
              <span
                className={`h-2 w-2 shrink-0 rounded-full ${n > 0 ? "bg-[#1f883d]" : "bg-[#d1d9e0]"}`}
              />
              <span className="flex-1 text-[14px] font-semibold text-[#1f2328]">{t.label}</span>
              <span
                className={`rounded-full px-2 py-px text-[12px] font-medium ${
                  n > 0 ? "bg-[#dafbe1] text-[#1a7f37]" : "bg-[#818b981f] text-[#59636e]"
                }`}
              >
                {n}
              </span>
              <ChevronRight size={16} className="text-[#59636e]" />
            </button>
          );
        })}
      </Card>

      <div>
        <h3 className="mb-2 text-[14px] font-semibold text-[#1f2328]">Thao tác nhanh</h3>
        <div className="flex flex-wrap gap-2">
          {QUICK.map((q) => (
            <Btn key={q.label} variant="ghost" onClick={() => onGo(q.go)}>
              {q.label}
            </Btn>
          ))}
        </div>
      </div>
    </div>
  );
}
