// Đồng bộ danh sách nhạc nền + cài đặt hình nền/hiệu ứng theo tài khoản (bảng public.user_prefs).
// Đổi trình duyệt/thiết bị, đăng nhập cùng tài khoản là thấy lại đủ.
import { supabase } from "./supabaseClient.js";
import { bgMusic } from "./bgMusic.js";
import { getAppearance, setAppearance, subscribe as subAppearance } from "./appearance.js";

function snapshot() {
  const m = bgMusic.getState();
  const a = getAppearance();
  return {
    bgm_list: m.list.map((s) => ({ id: s.id, title: s.title, thumb: s.thumb })),
    bgm_enabled: !!m.enabled,
    appearance: { bg_url: a.bg_url, click_sound: a.click_sound, fx: a.fx },
  };
}

export function startPrefsSync(userId) {
  let alive = true;
  let ready = false;
  let applying = false;
  let timer = null;
  let last = "";
  const syncedKey = `prefs_synced_${userId}`;

  const push = () => {
    if (!alive || !ready || applying) return;
    clearTimeout(timer);
    timer = setTimeout(async () => {
      const s = snapshot();
      const j = JSON.stringify(s);
      if (j === last) return;
      last = j;
      try {
        const { error } = await supabase
          .from("user_prefs")
          .upsert({ user_id: userId, ...s, updated_at: new Date().toISOString() }, { onConflict: "user_id" });
        if (error) last = "";
      } catch {
        last = "";
      }
    }, 1500);
  };

  const u1 = bgMusic.subscribe(push);
  const u2 = subAppearance(push);

  (async () => {
    try {
      const { data } = await supabase
        .from("user_prefs")
        .select("bgm_list,bgm_enabled,appearance")
        .eq("user_id", userId)
        .maybeSingle();
      if (!alive) return;
      applying = true;

      if (data) {
        // Lần đầu trên thiết bị này: gộp nhạc của máy + tài khoản. Những lần sau: tài khoản là bản chính.
        const firstOnDevice = localStorage.getItem(syncedKey) !== "1";
        const remote = Array.isArray(data.bgm_list) ? data.bgm_list.filter((s) => s && s.id) : [];
        let list = remote;
        if (firstOnDevice) {
          const ids = new Set(remote.map((s) => s.id));
          list = [...remote, ...bgMusic.getState().list.filter((s) => !ids.has(s.id))];
        }
        const enableFromAccount = localStorage.getItem("bgm_enabled") === null && !!data.bgm_enabled;
        bgMusic.replaceList(list, { enable: enableFromAccount });

        const ap = data.appearance || {};
        const cur = getAppearance();
        const localEmpty = !cur.bg_url && !Object.values(cur.fx).some(Boolean);
        if ((!firstOnDevice || localEmpty) && (ap.bg_url !== undefined || ap.fx)) {
          setAppearance({
            bg_url: ap.bg_url || "",
            fx: { sakura: false, leaf: false, maple: false, snow: false, ...(ap.fx || {}) },
            click_sound: ap.click_sound === undefined ? cur.click_sound : ap.click_sound,
          });
        }
      }

      try {
        localStorage.setItem(syncedKey, "1");
      } catch {}
      applying = false;
      ready = true;
      last = "";
      push(); // đẩy bản đã gộp lên (kể cả lần đầu chưa có dòng nào)
    } catch {
      applying = false;
      ready = true;
    }
  })();

  return () => {
    alive = false;
    clearTimeout(timer);
    u1();
    u2();
  };
}
