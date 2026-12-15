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

// Thanh bên kiểu GitHub: mục đang chọn nền xám nhạt + vạch cam bên trái,
// các nhóm cách nhau bằng đường kẻ mảnh, số đếm dạng "Counter"
export function NavList({ activeTab, onSelect, badges = {} }) {
  return (
    <div>
      {MENU_GROUPS.map((group, gi) => (
        <div key={group.id} className={gi > 0 ? "mt-2 border-t border-[#d1d9e0] pt-2" : ""}>
          {group.label && (
            <p className="px-3 pb-1 pt-1 text-[12px] font-semibold text-[#59636e]">{group.label}</p>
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
                  className={`relative flex w-full items-center gap-2 rounded-md px-3 py-[7px] text-left text-[14px] transition ${
                    active
                      ? "bg-[#818b9826] font-semibold text-[#1f2328]"
                      : "font-normal text-[#1f2328] hover:bg-[#818b981a]"
                  }`}
                >
                  {active && (
                    <span className="absolute -left-1 top-1/2 h-5 w-1 -translate-y-1/2 rounded-full bg-[#fd8c73]" />
                  )}
                  <Icon size={16} strokeWidth={1.8} className="text-[#59636e]" />
                  <span className="flex-1">{item.label}</span>
                  {n > 0 && (
                    <span className="min-w-[20px] rounded-full bg-[#818b981f] px-1.5 py-px text-center text-[12px] font-medium leading-[18px] text-[#1f2328]">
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
