import React from "react";
import { ChevronRight } from "lucide-react";
import { Btn, Card, PALETTE, PeekCat, SectionHeader } from "../components/admin/AdminUI";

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
  const rows = TODO.map((t, i) => ({ ...t, color: PALETTE[i % PALETTE.length] })).filter(
    (t) => counts[t.key] !== null && counts[t.key] !== undefined
  );

  return (
    <div className="space-y-5">
      <SectionHeader title="Tổng quan" description="Việc cần xử lý hôm nay" onRefresh={onRefresh} />

      {/* Khối chào to như hero của GitHub */}
      <Card className="px-5 py-6">
        <p className="text-[26px] font-semibold leading-tight tracking-tight text-[#0d1117]">
          {total > 0 ? `Bạn có ${total} việc cần xử lý` : "Không có việc nào cần xử lý"}
        </p>
        <p className="mt-1 text-[15px] text-[#59636e]">
          {total > 0 ? "Chọn một mục bên dưới để bắt đầu." : "Mọi thứ đã xong, nghỉ chút nhé."}
        </p>
      </Card>

      <Card className="overflow-hidden">
        {rows.map((t, i) => {
          const n = counts[t.key];
          return (
            <button
              key={t.key}
              onClick={() => onGo(t.go)}
              className={`flex w-full items-center gap-3 px-4 py-4 text-left transition hover:bg-[#f4f6f4] ${
                i > 0 ? "border-t border-[#e3e6e3]" : ""
              }`}
            >
              <span className="h-3.5 w-3.5 shrink-0" style={{ background: t.color }} />
              <span className="flex-1 text-[16px] font-medium text-[#0d1117]">{t.label}</span>
              <span
                className={`rounded-md px-2.5 py-1 text-[13px] font-semibold ${
                  n > 0 ? "bg-[#0a8a2a] text-white" : "bg-[#ececec] text-[#7a828a]"
                }`}
              >
                {n}
              </span>
              <ChevronRight size={18} className="text-[#59636e]" />
            </button>
          );
        })}
      </Card>

      <div>
        <h3 className="mb-3 text-[20px] font-semibold text-[#0d1117]">Thao tác nhanh</h3>
        <div className="flex flex-wrap gap-3 px-[3px]">
          {QUICK.map((q, i) => (
            <Btn key={q.label} variant={i === 0 ? "primary" : "ghost"} onClick={() => onGo(q.go)}>
              {q.label}
            </Btn>
          ))}
        </div>
      </div>

      <PeekCat />
    </div>
  );
}
