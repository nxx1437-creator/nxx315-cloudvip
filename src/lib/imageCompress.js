// Nén / thu nhỏ ảnh ngay trên máy người dùng TRƯỚC khi tải lên Supabase Storage.
// Mục đích: ảnh nhẹ (vài chục KB thay vì vài MB) để không đốt băng thông "Cached Egress" của Supabase.
// - maxSide: cạnh dài nhất sau khi thu nhỏ (px)
// - quality: chất lượng 0..1
// - square: true = cắt giữa thành hình vuông (dùng cho avatar)
// - type: "image/jpeg" (mặc định, nền trắng) hoặc "image/webp" (giữ nền trong suốt, dùng cho logo/vật phẩm)

function loadImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Không thể đọc ảnh."));
    };
    img.src = url;
  });
}

export async function compressImage(
  file,
  { maxSide = 1280, quality = 0.82, square = false, type = "image/jpeg" } = {}
) {
  const img = await loadImage(file);
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;

  let sx = 0;
  let sy = 0;
  let sw = iw;
  let sh = ih;
  if (square) {
    const s = Math.min(iw, ih);
    sx = (iw - s) / 2;
    sy = (ih - s) / 2;
    sw = s;
    sh = s;
  }

  const k = Math.min(1, maxSide / Math.max(sw, sh));
  const w = Math.max(1, Math.round(sw * k));
  const h = Math.max(1, Math.round(sh * k));

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (type === "image/jpeg") {
    ctx.fillStyle = "#fff"; // ảnh PNG trong suốt → nền trắng khi chuyển sang JPEG
    ctx.fillRect(0, 0, w, h);
  }
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);

  const blob = await new Promise((r) => canvas.toBlob(r, type, quality));
  if (!blob) throw new Error("Không thể xử lý ảnh.");

  // Ảnh JPEG gốc đã nhỏ hơn bản nén (và không cần cắt vuông) thì giữ nguyên
  if (!square && type === "image/jpeg" && file.type === "image/jpeg" && file.size <= blob.size) return file;
  return blob;
}
