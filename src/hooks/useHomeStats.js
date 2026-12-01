import { useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient.js";

export default function useHomeStats(userId) {
  const [stats, setStats] = useState(null);
  useEffect(() => {
    if (!userId) return;
    let alive = true;
    Promise.all([supabase.rpc("get_home_stats"), supabase.rpc("get_home_extra")]).then(
      ([a, b]) => {
        if (alive && a.data) setStats({ ...a.data, ...(b.data || {}) });
      }
    );
    return () => {
      alive = false;
    };
  }, [userId]);
  return stats;
}
