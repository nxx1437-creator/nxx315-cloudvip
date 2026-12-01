import { useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient.js";

const REFRESH_MS = 30000;

export default function useHomeStats(userId) {
  const [stats, setStats] = useState(null);
  useEffect(() => {
    if (!userId) return;
    let alive = true;

    const load = () =>
      Promise.all([supabase.rpc("get_home_stats"), supabase.rpc("get_home_extra")]).then(
        ([a, b]) => {
          if (alive && a.data) setStats({ ...a.data, ...(b.data || {}) });
        }
      );

    load();

    // Tự lấy số liệu mới: mỗi 30 giây, và ngay khi quay lại tab/ứng dụng
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") load();
    }, REFRESH_MS);
    const onVisible = () => {
      if (document.visibilityState === "visible") load();
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onVisible);

    return () => {
      alive = false;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onVisible);
    };
  }, [userId]);
  return stats;
}
