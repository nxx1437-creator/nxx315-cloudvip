// src/lib/gifCrop.js — cắt / căn chỉnh ảnh GIF NGẠI TUYẾN (trong trình duyệt) mà vẫn giữ chuyển động.
// Giải mã từng khung (gifuct-js) → vẽ vùng được chọn lên canvas nhỏ → mã hóa lại thành GIF (gifenc).
// Không giới hạn kích thước gốc; ảnh xuất ra nhỏ nên nhẹ. Nếu file kết quả vượt maxBytes thì tự thu nhỏ dần (tối đa 4 lần).
import { parseGIF, decompressFrames } from "gifuct-js";
import { GIFEncoder, quantize, applyPalette } from "gifenc";

const MAX_WORK = 150e6; // rào an toàn: rộng × cao × số khung hình của file gốc

const tick = () => new Promise((r) => setTimeout(r, 0));

async function encodeOnce(frames, W, H, region, ow, oh, bg) {
  const full = document.createElement("canvas");
  full.width = W;
  full.height = H;
  const fctx = full.getContext("2d", { willReadFrequently: true });

  const patch = document.createElement("canvas");
  const pctx = patch.getContext("2d");

  const out = document.createElement("canvas");
  out.width = ow;
  out.height = oh;
  const octx = out.getContext("2d", { willReadFrequently: true });
  octx.imageSmoothingQuality = "high";

  // vùng cần lấy (toạ độ ảnh gốc) → kích thước xuất ra; dùng phép dịch + phóng thay vì cắt nguồn để vùng lố ra ngoài ảnh vẫn đúng
  const k = ow / region.sw;
  const dx = -region.sx * k;
  const dy = -region.sy * k;
  const dw = W * k;
  const dh = H * k;

  const enc = GIFEncoder();
  let backup = null;

  for (let i = 0; i < frames.length; i++) {
    const f = frames[i];
    const { width, height, left, top } = f.dims;

    if (f.disposalType === 3) backup = fctx.getImageData(0, 0, W, H);

    patch.width = width;
    patch.height = height;
    pctx.putImageData(new ImageData(f.patch, width, height), 0, 0);
    fctx.drawImage(patch, left, top);

    octx.fillStyle = bg;
    octx.fillRect(0, 0, ow, oh);
    octx.drawImage(full, dx, dy, dw, dh);

    const { data } = octx.getImageData(0, 0, ow, oh);
    const palette = quantize(data, 256, { format: "rgb444" });
    const index = applyPalette(data, palette, "rgb444");
    enc.writeFrame(index, ow, oh, { palette, delay: Math.max(20, f.delay || 100) });

    if (f.disposalType === 2) fctx.clearRect(left, top, width, height);
    else if (f.disposalType === 3 && backup) fctx.putImageData(backup, 0, 0);

    if (i % 4 === 3) await tick(); // nhường luồng cho giao diện, không bị đơ
  }

  enc.finish();
  return new Blob([enc.bytes()], { type: "image/gif" });
}

/**
 * @param {File} file  file GIF gốc
 * @param {{region:{sx:number,sy:number,sw:number,sh:number}, outW:number, outH:number, maxBytes:number, bg?:string}} opts
 *   region: vùng cần giữ, tính theo toạ độ pixel của ảnh gốc (có thể lố ra ngoài ảnh)
 * @returns {Promise<Blob>} GIF đã cắt, vẫn có chuyển động
 */
export async function cropGif(file, { region, outW, outH, maxBytes, bg = "#000000" }) {
  let gif;
  let frames;
  try {
    gif = parseGIF(await file.arrayBuffer());
    frames = decompressFrames(gif, true);
  } catch {
    throw new Error("Không đọc được ảnh GIF này.");
  }
  if (!frames.length) throw new Error("Không đọc được ảnh GIF này.");

  const W = gif.lsd.width;
  const H = gif.lsd.height;
  if (W * H * frames.length > MAX_WORK) {
    throw new Error("Ảnh GIF quá lớn hoặc có quá nhiều khung hình để xử lý. Hãy chọn GIF nhẹ hơn.");
  }

  let scale = 1;
  for (let attempt = 0; attempt < 4; attempt++) {
    const ow = Math.max(16, Math.round(outW * scale));
    const oh = Math.max(16, Math.round(outH * scale));
    const blob = await encodeOnce(frames, W, H, region, ow, oh, bg);
    if (blob.size <= maxBytes) return blob;
    scale *= 0.75; // vẫn quá nặng → thu nhỏ rồi mã hóa lại
  }
  throw new Error("Ảnh GIF sau khi cắt vẫn quá nặng. Hãy chọn GIF có ít khung hình hơn.");
}
