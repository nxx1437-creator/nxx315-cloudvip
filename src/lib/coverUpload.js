import { supabase } from "./supabaseClient.js";
import { openCoverCropper } from "../components/profile/CoverCropModal.jsx";
import { canUploadGif, GIF_DENIED_MSG } from "./gifAccess.js";

export const COVER_ACCEPT = "image/jpeg,image/png,image/webp,image/gif";
const ALLOWED = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const MAX_INPUT = 10 * 1024 * 1024; // ảnh tĩnh: được cắt + nén lại nên cho phép lớn
const MAX_GIF = 3 * 1024 * 1024; // file GIF gốc tối đa 3MB (bản đã cắt cũng ≤ 3MB theo bucket)

const loadImage = (file) =>
  new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("Không thể đọc ảnh.")); };
    img.src = url;
  });

// Trả về URL ảnh bìa mới, hoặc null nếu người dùng bấm Hủy ở khung căn chỉnh.
export async function uploadCover(userId, file) {
  if (!file) throw new Error("Vui lòng chọn ảnh.");
  if (!ALLOWED.includes(file.type)) throw new Error("Chỉ chấp nhận ảnh JPG, PNG, WEBP hoặc GIF.");

  const isGif = file.type === "image/gif";
  // GIF chỉ dành cho admin / tài khoản được cấp quyền (server cũng chặn lại lần nữa)
  if (isGif && !(await canUploadGif())) throw new Error(GIF_DENIED_MSG);
  if (isGif && file.size > MAX_GIF) throw new Error("Ảnh GIF bìa không được vượt quá 3MB.");
  if (!isGif && file.size > MAX_INPUT) throw new Error("Ảnh không được vượt quá 10MB.");

  // Ảnh tĩnh giữ giới hạn kích thước tối thiểu; GIF thì không giới hạn chiều rộng / cao
  if (!isGif) {
    const img = await loadImage(file);
    if (img.width < 600 || img.height < 200) throw new Error("Ảnh bìa tối thiểu 600×200.");
  }

  // mở khung cho người dùng căn chỉnh (ảnh tĩnh → JPEG 1200×400, GIF → GIF 900×300 vẫn chuyển động)
  const cropped = await openCoverCropper(file);
  if (!cropped) return null;

  const ext = isGif ? "gif" : "jpg";
  const contentType = isGif ? "image/gif" : "image/jpeg";

  const path = `${userId}/cover.${ext}`;
  const { error: upErr } = await supabase.storage
    .from("covers")
    .upload(path, cropped, { upsert: true, contentType, cacheControl: "3600" });
  if (upErr) throw new Error("Tải ảnh bìa thất bại: " + upErr.message);

  // dọn file bìa cũ khác đuôi (đổi từ jpg sang gif và ngược lại), lỗi thì bỏ qua
  try {
    await supabase.storage.from("covers").remove([`${userId}/cover.${ext === "gif" ? "jpg" : "gif"}`]);
  } catch {}

  const { data } = supabase.storage.from("covers").getPublicUrl(path);
  const url = `${data.publicUrl}?v=${Date.now()}`;
  const { error: dbErr } = await supabase.from("profiles").update({ cover_url: url }).eq("id", userId);
  if (dbErr) throw new Error(dbErr.message);
  return url;
}
