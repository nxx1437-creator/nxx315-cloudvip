// src/lib/siteAccent.js
// "Màu giao diện" (Xanh dương / Tím / Xanh lá) đổi màu CHỦ ĐẠO của toàn web, không chỉ trang Hồ sơ.
// Web hiện dùng màu xanh lá (emerald/green/teal, #3ECF8E...) viết cứng trong từng trang, nên khi người dùng chọn
// Xanh dương hoặc Tím thì file này tạo 1 bảng CSS đè các màu đó. Xanh lá = giữ nguyên như cũ (không đè gì).
// Chỉ áp dụng khi người dùng đã CHỦ ĐỘNG bấm chọn (cờ accent_picked), để người chưa chọn vẫn thấy xanh lá.

const KEY_ACCENT = "accent_color";
const KEY_PICKED = "accent_picked";

const PALETTES = {
  blue: {
    50: "239 246 255", 100: "219 234 254", 200: "191 219 254", 300: "147 197 253", 400: "96 165 250",
    500: "59 130 246", 600: "37 99 235", 700: "29 78 216", 800: "30 64 175", 900: "30 58 138",
  },
  purple: {
    50: "250 245 255", 100: "243 232 255", 200: "233 213 255", 300: "216 180 254", 400: "192 132 252",
    500: "168 85 247", 600: "147 51 234", 700: "126 34 206", 800: "107 33 168", 900: "88 28 135",
  },
};

const FAMILIES = ["emerald", "green", "teal"];
const SHADES = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900];
// màu viết dạng bg-[#3ECF8E] ... → bậc tương ứng trong bảng màu
const HEX = [["3ECF8E", 500], ["24B47E", 600], ["0F7A4D", 700], ["10b981", 500], ["059669", 600], ["34d399", 400]];
const OPS = [10, 15, 20, 30, 40, 50];

function build(name) {
  const p = PALETTES[name];
  const P = `[data-site-accent="${name}"]`;
  const rules = [];
  const rgb = (s, a) => (a == null ? `rgb(${p[s]})` : `rgb(${p[s]} / ${a})`);
  const L = (sel, decl) => rules.push(`html${P} ${sel}{${decl}}`);
  const D = (sel, decl) => rules.push(`html.dark${P} ${sel}{${decl}}`);
  const from = (c, z) => `--tw-gradient-from:${c} var(--tw-gradient-from-position);--tw-gradient-to:${z} var(--tw-gradient-to-position);--tw-gradient-stops:var(--tw-gradient-from),var(--tw-gradient-to)`;

  const DARK_BG = { 50: 0.14, 100: 0.2, 200: 0.3 };
  const DARK_BORDER = { 50: 0.18, 100: 0.22, 200: 0.32, 300: 0.42 };

  for (const fam of FAMILIES) {
    for (const s of SHADES) {
      const c = rgb(s);
      L(`.bg-${fam}-${s}`, `background-color:${c}`);
      L(`.text-${fam}-${s}`, `color:${c}`);
      L(`.border-${fam}-${s}`, `border-color:${c}`);
      L(`.ring-${fam}-${s}`, `--tw-ring-color:${c}`);
      L(`.from-${fam}-${s}`, from(c, rgb(s, 0)));
      L(`.via-${fam}-${s}`, `--tw-gradient-stops:var(--tw-gradient-from),${c} var(--tw-gradient-via-position),var(--tw-gradient-to)`);
      L(`.to-${fam}-${s}`, `--tw-gradient-to:${c} var(--tw-gradient-to-position)`);
      L(`[class~="hover:bg-${fam}-${s}"]:hover`, `background-color:${c}`);
      L(`[class~="hover:text-${fam}-${s}"]:hover`, `color:${c}`);
      L(`[class~="hover:border-${fam}-${s}"]:hover`, `border-color:${c}`);

      if (s >= 400 && s <= 700) {
        for (const op of OPS) {
          const a = op / 100;
          L(`[class~="bg-${fam}-${s}/${op}"]`, `background-color:${rgb(s, a)}`);
          L(`[class~="border-${fam}-${s}/${op}"]`, `border-color:${rgb(s, a)}`);
        }
      }
      if (s === 500 || s === 600) {
        for (const op of [20, 25, 30, 40]) {
          L(`[class~="shadow-${fam}-${s}/${op}"]`, `--tw-shadow-color:${rgb(s, op / 100)};--tw-shadow:var(--tw-shadow-colored)`);
        }
      }

      // ----- giao diện ĐEN: nền nhạt thành nền trong suốt, chữ đậm thành chữ sáng -----
      if (DARK_BG[s]) D(`.bg-${fam}-${s}`, `background-color:${rgb(500, DARK_BG[s])}`);
      if (DARK_BORDER[s]) D(`.border-${fam}-${s}`, `border-color:${rgb(500, DARK_BORDER[s])}`);
      if (s >= 500) D(`.text-${fam}-${s}`, `color:${rgb(s >= 700 ? 300 : 400)}`);
    }
  }

  for (const [hex, shade] of HEX) {
    const c = rgb(shade);
    const q = `#${hex}`;
    L(`[class~="bg-[${q}]" i]`, `background-color:${c}`);
    L(`[class~="border-[${q}]" i]`, `border-color:${c}`);
    L(`[class~="text-[${q}]" i]`, `color:${c}`);
    L(`[class~="from-[${q}]" i]`, from(c, rgb(shade, 0)));
    L(`[class~="to-[${q}]" i]`, `--tw-gradient-to:${c} var(--tw-gradient-to-position)`);
    L(`[class~="hover:bg-[${q}]" i]:hover`, `background-color:${c}`);
    for (const op of OPS) {
      L(`[class~="bg-[${q}]/${op}" i]`, `background-color:${rgb(shade, op / 100)}`);
      L(`[class~="border-[${q}]/${op}" i]`, `border-color:${rgb(shade, op / 100)}`);
    }
    // chữ xanh đậm trên nền tối phải sáng lên
    if (shade >= 500) D(`[class~="text-[${q}]" i]`, `color:${rgb(shade >= 700 ? 300 : 400)}`);
  }

  return rules.join("\n");
}

let styleEl = null;

// profileAccent: màu lưu trong hồ sơ (nếu là "purple" thì coi như đã chọn Tím trên máy khác)
export function applySiteAccent(profileAccent) {
  if (typeof document === "undefined") return;
  let name = "";
  try {
    if (localStorage.getItem(KEY_PICKED) === "1") {
      const a = localStorage.getItem(KEY_ACCENT);
      if (PALETTES[a]) name = a;
    } else if (profileAccent === "purple") {
      name = "purple";
    }
  } catch {
    /* bỏ qua */
  }

  const root = document.documentElement;
  if (!name) {
    delete root.dataset.siteAccent;
    if (styleEl) {
      styleEl.remove();
      styleEl = null;
    }
    return;
  }
  if (root.dataset.siteAccent === name && styleEl) return;

  root.dataset.siteAccent = name;
  if (!styleEl) {
    styleEl = document.createElement("style");
    styleEl.id = "site-accent-css";
    document.head.appendChild(styleEl);
  }
  styleEl.textContent = build(name);
}

export function markAccentPicked(color) {
  try {
    localStorage.setItem(KEY_ACCENT, color);
    localStorage.setItem(KEY_PICKED, "1");
  } catch {
    /* bỏ qua */
  }
}

export function isAccentPicked() {
  try {
    return localStorage.getItem(KEY_PICKED) === "1";
  } catch {
    return false;
  }
}
