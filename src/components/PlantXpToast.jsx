import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Sprout } from "lucide-react";

import { supabase } from "../lib/supabaseClient.js";
import useSession from "../hooks/useSession.js";

// Thông báo nổi "Cây nhận +20 XP" mỗi khi hoàn thành 1 nhiệm vụ (điểm danh nuôi cây).
// Database (hàm notify_plant_xp) chèn 1 dòng notifications type = 'plant_xp' khi nhiệm vụ được tính;
// component này nghe realtime dòng đó rồi hiện thẻ nhỏ vài giây. Bấm vào thẻ để mở trang Điểm danh.
// Dòng đó cũng nằm trong chuông thông báo như bình thường.
const SHOW_MS = 4500;

export default function PlantXpToast() {
  const navigate = useNavigate();
  const { session } = useSession();
  const uid = session?.user?.id;
  const [toast, setToast] = useState(null);
  const timer = useRef(null);
  const instanceId = useRef(Math.random().toString(36).slice(2, 10));

  useEffect(() => {
    if (!uid) return;

    const channel = supabase
      .channel(`plant-xp-${uid}-${instanceId.current}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${uid}`,
        },
        (payload) => {
          const n = payload.new;
          if (!n || n.type !== "plant_xp") return;
          setToast({ id: n.id, title: n.title, body: n.body });
          clearTimeout(timer.current);
          timer.current = setTimeout(() => setToast(null), SHOW_MS);
        }
      )
      .subscribe();

    return () => {
      clearTimeout(timer.current);
      supabase.removeChannel(channel);
    };
  }, [uid]);

  if (!toast) return null;

  return (
    <button
      key={toast.id}
      type="button"
      onClick={() => {
        clearTimeout(timer.current);
        setToast(null);
        navigate("/checkin");
      }}
      className="fixed left-3 right-3 top-[70px] z-[70] mx-auto flex max-w-sm items-center gap-3 rounded-2xl border border-emerald-300 bg-white px-3.5 py-3 text-left shadow-xl animate-[plantToastIn_.25s_ease-out]"
    >
      <style>{`@keyframes plantToastIn{from{opacity:0;transform:translateY(-8px)}to{opacity:1;transform:none}}`}</style>
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-white">
        <Sprout size={22} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-extrabold leading-tight text-emerald-800">
          {toast.title}
        </span>
        <span className="mt-0.5 block text-[13px] leading-snug text-slate-600">
          {toast.body}
        </span>
      </span>
    </button>
  );
}
