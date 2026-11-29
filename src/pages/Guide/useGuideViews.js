import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabaseClient.js";

/* Lấy lượt xem của tất cả bài: { [articleId]: số } */
export function useGuideViews() {
  const [views, setViews] = useState({});

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const { data, error } = await supabase.rpc("get_guide_views");
        if (error || !alive || !data) return;
        const m = {};
        data.forEach((r) => {
          m[r.article_id] = Number(r.views || 0);
        });
        setViews(m);
      } catch {
        /* lỗi mạng: bỏ qua, hiện 0 */
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  return views;
}

/* Cộng 1 lượt xem (mỗi phiên chỉ tính 1 lần cho mỗi bài). Trả về số mới hoặc null */
export async function bumpGuideView(id) {
  const key = `guide_viewed_${id}`;
  try {
    if (sessionStorage.getItem(key)) return null;
    sessionStorage.setItem(key, "1");
  } catch {
    /* sessionStorage bị chặn: vẫn đếm */
  }
  try {
    const { data, error } = await supabase.rpc("bump_guide_view", { p_id: id });
    if (error) return null;
    return Number(data || 0);
  } catch {
    return null;
  }
}
