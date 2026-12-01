import { useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient.js";

export default function useHomeStats(userId) {
  const [stats, setStats] = useState(null);
  useEffect(() => {
    if (!userId) return;
    let alive = true;
    supabase.rpc("get_home_stats").then(({ data }) => {
      if (alive && data) setStats(data);
    });
    return () => {
      alive = false;
    };
  }, [userId]);
  return stats;
}
