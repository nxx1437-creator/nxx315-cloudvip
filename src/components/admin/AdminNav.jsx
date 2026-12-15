import React from "react";
import {
  CreditCard, Crosshair, FileText, Flame, Gamepad2, Gift, HardDrive, LayoutDashboard,
  MessageCircle, Bell, Megaphone, Package, Trophy, Users, Wallet,
} from "lucide-react";

// color: màu icon của cả nhóm (nhiều màu như trang GitHub)
export const MENU_GROUPS = [
  {
    id: "main", label: "", color: "#0a8a2a",
    items: [{ id: "home", label: "Tổng quan", icon: LayoutDashboard }],
  },
  {
    id: "todo", label: "Cần xử lý", color: "#006bff",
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
    id: "game", label: "Lịch sử đơn game", color: "#9b5de5",
    items: [
      { id: "roblox-orders", label: "Roblox", icon: Gift },
      { id: "lienquan-orders", label: "Liên Quân", icon: Trophy },
      { id: "playtogether-orders", label: "Play Together", icon: Gamepad2 },
      { id: "pubg-orders", label: "PUBG Mobile", icon: Crosshair },
      { id: "freefire-orders", label: "Free Fire", icon: Flame },
    ],
  },
  {
    id: "manage", label: "Quản lý", color: "#f0489e",
    items: [
      { id: "users", label: "Tài khoản", icon: Users },
      { id: "notify", label: "Gửi thông báo", icon: Bell },
      { id: "page-notices", label: "Thông báo theo trang", icon: Megaphone },
      { id: "storage-cleanup", label: "Dọn ảnh Storage", icon: HardDrive },
    ],
  },
];

export function NavList({ activeTab, onSelect, badges = {} }) {
  return (
    <div className="space-y-4">
      {MENU_GROUPS.map((group) => (
        <div key={group.id}>
          {group.label && (
            <p className="flex items-center gap-2 px-3 pb-1.5 text-[12px] font-semibold uppercase tracking-wide text-[#59636e]">
              <span className="h-2.5 w-2.5" style={{ background: group.color }} />
              {group.label}
            </p>
          )}
          <div className="space-y-1">
            {group.items.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              const n = badges[item.id];
              return (
                <button
                  key={item.id}
                  onClick={() => onSelect(item.id)}
                  className={`flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-left text-[15px] transition ${
                    active
                      ? "bg-[#dfe8e1] font-semibold text-[#0d1117]"
                      : "font-medium text-[#1f2328] hover:bg-[#eef1ee]"
                  }`}
                >
                  <Icon size={18} strokeWidth={1.9} style={{ color: group.color }} />
                  <span className="flex-1">{item.label}</span>
                  {n > 0 && (
                    <span className="min-w-[22px] rounded-md bg-[#0a8a2a] px-1.5 py-0.5 text-center text-[12px] font-semibold leading-4 text-white">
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
