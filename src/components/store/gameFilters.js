// Nhận biết trang game theo đường dẫn và lọc những đơn "vừa nạp" thuộc đúng game đó.
// Chỉ so khớp theo tên game / gói trong nhãn của đơn (bỏ dấu cách, dấu gạch).
const GAMES = {
  roblox: { path: /roblox/, row: /roblox|robux/ },
  freefire: { path: /freefire/, row: /freefire|kimcuong|diamond/ },
  lienquan: { path: /lienquan/, row: /lienquan|quanhuy/ },
  valorant: { path: /valorant/, row: /valorant|valorantpoint|\bvp\b/ },
  fcmobile: { path: /fcmobile/, row: /fcmobile|fcpoint|fifa/ },
  playtogether: { path: /playtogether/, row: /playtogether|ptg/ },
};

const norm = (s) =>
  String(s || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/[\s_-]+/g, "");

export function gameFromPath(pathname) {
  const p = norm(pathname);
  if (!p.startsWith("/store/")) return null;
  return Object.keys(GAMES).find((k) => GAMES[k].path.test(p)) || null;
}

export function rowMatchesGame(game, r) {
  if (game === "roblox" && r.kind === "pass") return true;
  const g = GAMES[game];
  if (!g) return false;
  const text = norm(
    `${r.label || ""} ${r.detail || ""} ${r.game || ""} ${r.game_key || ""}`
  );
  return g.row.test(text);
}
