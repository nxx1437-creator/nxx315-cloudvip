import React from "react";
import { ArrowUpRight } from "lucide-react";
import { Btn, SectionHeader } from "../components/admin/AdminUI";

const TODO = [
  { key: "redeem", label: "Đơn đổi thưởng chờ duyệt", go: "orders" },
  { key: "game", label: "Đơn game chờ giao", go: "game-orders" },
  { key: "cards", label: "Thẻ cào chờ gửi", go: "card-orders" },
  { key: "withdrawals", label: "Yêu cầu rút tiền", go: "withdrawals" },
  { key: "tickets", label: "Hỗ trợ chưa trả lời", go: "support" },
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
    <div className="space-y-6">
      <SectionHeader
        title="Tổng quan"
        description={total > 0 ? `${total} việc cần xử lý hôm nay` : "Không có việc nào cần xử lý"}
        onRefresh={onRefresh}
      />

      {/* Thẻ số liệu kiểu trang Project của Supabase */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        {rows.map((t) => {
          const n = counts[t.key];
          return (
            <button
              key={t.key}
              onClick={() => onGo(t.go)}
              className="group rounded-md border border-[#2e2e2e] bg-[#1f1f1f] p-4 text-left transition hover:border-[#3ecf8e66] hover:bg-[#232323]"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="text-[12px] leading-4 text-[#a0a0a0]">{t.label}</span>
                <ArrowUpRight size={14} className="shrink-0 text-[#898989] group-hover:text-[#3ecf8e]" />
              </div>
              <p className={`mt-3 text-[28px] font-medium leading-none ${n > 0 ? "text-[#3ecf8e]" : "text-[#ededed]"}`}>
                {n}
              </p>
            </button>
          );
        })}
      </div>

      <div>
        <h3 className="mb-3 text-[13px] font-medium text-[#ededed]">Thao tác nhanh</h3>
        <div className="flex flex-wrap gap-2">
          {QUICK.map((q, i) => (
            <Btn key={q.label} variant={i === 0 ? "primary" : "ghost"} onClick={() => onGo(q.go)}>
              {q.label}
            </Btn>
          ))}
        </div>
      </div>
    </div>
  );
}
