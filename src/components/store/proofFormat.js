// Mã giao dịch hiển thị gọn trong bảng "Bằng chứng thanh toán".
// - Mã đã gọn (vd WD000629, GP1234) thì giữ nguyên.
// - Mã dài / lộn xộn (uuid, chuỗi hex...) thì đổi thành mã 6 số ổn định
//   (cùng 1 đơn luôn ra cùng 1 mã), có tiền tố theo loại đơn.
const PREFIX = { pass: "GP", game: "NG", card: "TC" };

export function fmtCode(code, kind) {
  const raw = String(code ?? "").replace(/^#/, "").trim();
  const p = PREFIX[kind] || "GD";
  if (!raw) return `#${p}000000`;

  if (/^[A-Za-z]{1,4}-?\d{3,10}$/.test(raw)) {
    return "#" + raw.replace("-", "").toUpperCase();
  }
  if (/^\d{1,8}$/.test(raw)) {
    return `#${p}${raw.padStart(6, "0")}`;
  }

  let h = 2166136261;
  for (let i = 0; i < raw.length; i++) {
    h ^= raw.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return `#${p}${String(h % 1000000).padStart(6, "0")}`;
}
