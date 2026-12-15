import React from "react";
import {
  CreditCard, Crosshair, FileText, Flame, Gamepad2, Gift, HardDrive, LayoutDashboard,
  MessageCircle, Bell, Megaphone, Package, Trophy, Users, Wallet,
} from "lucide-react";

export const MENU_GROUPS = [
  {
    id: "main", label: "",
    items: [{ id: "home", label: "Tổng quan", icon: LayoutDashboard }],
  },
  {
    id: "todo", label: "Cần xử lý",
    items: [
      { id: "orders", label: "Đổi thưởng", icon: Gift },
      { id: "game-orders", label: "Đơn game chờ giao", icon: Package },
      { id: "card-orders", label: "Thẻ cào", icon: CreditCard },
      { id: "withdrawals", label: "Rút tiền", icon: Wallet },
      { id: "support", label: "Hỗ trợ", icon: MessageCircle },
      { id: "posts", label: "Bài viết", icon: FileText },
    ],
  },
  {
    id: "game", label: "Lịch sử đơn game",
    items: [
      { id: "roblox-orders", label: "Roblox", icon: Gift },
      { id: "lienquan-orders", label: "Liên Quân", icon: Trophy },
      { id: "playtogether-orders", label: "Play Together", icon: Gamepad2 },
      { id: "pubg-orders", label: "PUBG Mobile", icon: Crosshair },
      { id: "freefire-orders", label: "Free Fire", icon: Flame },
    ],
  },
  {
    id: "manage", label: "Quản lý",
    items: [
      { id: "users", label: "Tài khoản", icon: Users },
      { id: "notify", label: "Gửi thông báo", icon: Bell },
      { id: "page-notices", label: "Thông báo theo trang", icon: Megaphone },
      { id: "storage-cleanup", label: "Dọn ảnh Storage", icon: HardDrive },
    ],
  },
];

// Thanh bên kiểu Supabase Studio: icon xám, mục chọn nền #2e2e2e, nhãn nhóm in hoa nhỏ
export function NavList({ activeTab, onSelect, badges = {} }) {
  return (
    <div className="space-y-5">
      {MENU_GROUPS.map((group) => (
        <div key={group.id}>
          {group.label && (
            <p className="px-3 pb-1.5 text-[11px] font-medium uppercase tracking-wider text-[#898989]">
              {group.label}
            </p>
          )}
          <div className="space-y-0.5">
            {group.items.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              const n = badges[item.id];
              return (
                <button
                  key={item.id}
                  onClick={() => onSelect(item.id)}
                  className={`flex w-full items-center gap-2.5 rounded-md px-3 py-1.5 text-left text-[13px] transition ${
                    active
                      ? "bg-[#2e2e2e] text-[#ededed]"
                      : "text-[#a0a0a0] hover:bg-[#262626] hover:text-[#ededed]"
                  }`}
                >
                  <Icon size={15} strokeWidth={1.8} className={active ? "text-[#3ecf8e]" : ""} />
                  <span className="flex-1">{item.label}</span>
                  {n > 0 && (
                    <span className="min-w-[20px] rounded-full border border-[#3ecf8e33] bg-[#3ecf8e1a] px-1.5 text-center text-[11px] font-medium leading-[18px] text-[#3ecf8e]">
                      {n}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
