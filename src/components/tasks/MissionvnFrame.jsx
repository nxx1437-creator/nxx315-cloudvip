import React, { useEffect, useRef } from "react";

// Khung Offerwall MissionVN (mã nhúng chính thức).
// userId = ID thành viên đang đăng nhập (Supabase auth user id, UUID 36 ký tự,
// hợp lệ với giới hạn 64 ký tự của MissionVN). Giá trị này được trả ngược về Postback.
const MSVN_SRC = "https://offerwall.missionvn.online/embed.js";
const MSVN_APP = "msvn_app_8d621fd3139a0013c55373c1"; // khoá công khai, được phép để trong code

export default function MissionvnFrame({ userId, height = 720, mode = "light" }) {
  const boxRef = useRef(null);

  useEffect(() => {
    const box = boxRef.current;
    if (!box || !userId) return undefined;

    const s = document.createElement("script");
    s.src = MSVN_SRC;
    s.async = true;
    s.setAttribute("data-msvn-app", MSVN_APP);
    s.setAttribute("data-msvn-uid", String(userId));
    s.setAttribute("data-msvn-mode", mode);
    s.setAttribute("data-msvn-height", String(Number(height) || 720));
    box.appendChild(s);

    return () => {
      box.innerHTML = "";
    };
  }, [userId, height, mode]);

  if (!userId) return null;
  return <div ref={boxRef} className="w-full overflow-hidden rounded-[2rem]" />;
}
