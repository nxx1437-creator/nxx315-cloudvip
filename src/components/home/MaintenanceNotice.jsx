import React from "react";
import { Wrench } from "lucide-react";

/* Thông báo lịch bảo trì định kỳ — hiện ở đầu trang chủ.
   Muốn tắt thì xóa <MaintenanceNotice /> trong Dashboard.jsx. */
export default function MaintenanceNotice({ en }) {
  return (
    <div className="flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-3.5 dark:border-amber-400/25 dark:bg-amber-400/[0.07]">
      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-400/15 dark:text-amber-300">
        <Wrench size={16} />
      </span>
      <div className="min-w-0">
        <p className="text-[14px] font-extrabold text-amber-800 dark:text-amber-200">
          {en ? "Scheduled maintenance" : "Lịch bảo trì định kỳ"}
        </p>
        {en ? (
          <p className="mt-1 text-[12.5px] leading-relaxed text-amber-900/80 dark:text-white/70">
            Every month, link-shortener tasks and Daily Check-in are temporarily hidden for
            maintenance. In the meantime, you can complete <b>Taskvn</b> and <b>Offerwall</b>{" "}
            tasks to keep earning coins. We will announce as soon as these features are back.
          </p>
        ) : (
          <p className="mt-1 text-[12.5px] leading-relaxed text-amber-900/80 dark:text-white/70">
            Hằng tháng, hệ thống sẽ tạm ẩn nhiệm vụ vượt link rút gọn và tính năng Điểm danh để
            bảo trì. Trong thời gian này, bạn có thể làm nhiệm vụ <b>Taskvn</b> và{" "}
            <b>Offerwall</b> để tiếp tục nhận xu. Chúng tôi sẽ thông báo ngay khi các tính năng
            hoạt động trở lại.
          </p>
        )}
      </div>
    </div>
  );
}
