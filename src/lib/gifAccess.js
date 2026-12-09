// src/lib/gifAccess.js — chỉ admin và vài tài khoản được cấp quyền mới được tải ảnh GIF (avatar + ảnh bìa)
// Quyền được kiểm tra ở SERVER (hàm can_upload_gif + policy trên storage.objects), đoạn này chỉ để báo lỗi sớm cho người dùng.
// Cấp quyền: thêm user vào bảng public.gif_uploaders (admin luôn được).
import { supabase } from "./supabaseClient.js";

export const GIF_DENIED_MSG =
  "Ảnh GIF chỉ dành cho một số tài khoản được cấp quyền. Bạn hãy dùng ảnh JPG, PNG hoặc WEBP nhé.";

export async function canUploadGif() {
  try {
    const { data, error } = await supabase.rpc("can_upload_gif");
    return !error && data === true;
  } catch {
    return false;
  }
}
