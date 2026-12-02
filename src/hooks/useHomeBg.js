import { useCallback, useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient.js";
import { applyRootBg, clearRootBg } from "../lib/rootBg.js";

async function compress(file) {
  const bmp = await createImageBitmap(file);
  const max = 1280;
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * k);
  c.height = Math.round(bmp.height * k);
  c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise((res, rej) =>
    c.toBlob((b) => (b ? res(b) : rej(new Error("compress"))), "image/jpeg", 0.82)
  );
}

function pathFromUrl(url) {
  const i = url ? url.indexOf("/avatars/") : -1;
  return i >= 0 ? url.slice(i + 9) : null;
}

export default function useHomeBg(userId) {
  const [bg, setBg] = useState(null);

  useEffect(() => {
    if (!userId) return;
    let alive = true;
    supabase
      .from("user_home_bg")
      .select("url, card_opacity")
      .eq("user_id", userId)
      .maybeSingle()
      .then(({ data }) => {
        if (!alive) return;
        setBg(data?.url ? { url: data.url, opacity: data.card_opacity ?? 75 } : null);
      });
    return () => {
      alive = false;
    };
  }, [userId]);

  // Vẽ thêm ảnh lên nền của cả trang để khi thanh công cụ trình duyệt điện thoại thu lại lúc cuộn
  // thì phần đáy vẫn là ảnh, không lòi dải đen/trắng.
  useEffect(() => {
    if (!bg?.url) return undefined;
    const dark = document.documentElement.classList.contains("dark");
    applyRootBg("home", bg.url, dark ? "rgba(0,0,0,.5)" : "rgba(0,0,0,.14)");
    return () => clearRootBg("home");
  }, [bg?.url]);

  const save = useCallback(
    async (file, opacity) => {
      let url = bg?.url || null;
      const oldPath = pathFromUrl(url);
      if (file) {
        const blob = await compress(file);
        const path = `${userId}/home-bg-${Date.now()}.jpg`;
        const { error: upErr } = await supabase.storage
          .from("avatars")
          .upload(path, blob, { contentType: "image/jpeg", upsert: false });
        if (upErr) throw upErr;
        url = supabase.storage.from("avatars").getPublicUrl(path).data.publicUrl;
      }
      const { error } = await supabase.from("user_home_bg").upsert({
        user_id: userId,
        url,
        card_opacity: opacity,
        updated_at: new Date().toISOString(),
      });
      if (error) throw error;
      if (file && oldPath) supabase.storage.from("avatars").remove([oldPath]).catch(() => {});
      setBg(url ? { url, opacity } : null);
    },
    [userId, bg]
  );

  const remove = useCallback(async () => {
    const oldPath = pathFromUrl(bg?.url);
    const { error } = await supabase.from("user_home_bg").delete().eq("user_id", userId);
    if (error) throw error;
    if (oldPath) supabase.storage.from("avatars").remove([oldPath]).catch(() => {});
    setBg(null);
  }, [userId, bg]);

  return { bg, save, remove };
}
