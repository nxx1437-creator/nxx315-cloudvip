import { supabase } from "./supabaseClient.js";
import { compressImage } from "./imageCompress.js";
import { canUploadGif, GIF_DENIED_MSG } from "./gifAccess.js";

const MAX_SIZE = 2 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp", "image/gif"];
const DAILY_LIMIT = 2; 

export async function validateAvatarFile(file) {
  if (!file) throw new Error("Vui lòng chọn ảnh.");
  if (!ALLOWED_TYPES.includes(file.type)) {
    throw new Error("Chỉ chấp nhận ảnh JPG, PNG, WEBP hoặc GIF.");
  }
  const isGif = file.type === "image/gif";
  // GIF chỉ dành cho admin / tài khoản được cấp quyền (server cũng chặn lại lần nữa)
  if (isGif && !(await canUploadGif())) {
    throw new Error(GIF_DENIED_MSG);
  }
  if (file.size > MAX_SIZE) {
    throw new Error("Ảnh không được vượt quá 2MB.");
  }
  // Ảnh tĩnh giữ giới hạn kích thước tối thiểu; GIF thì không giới hạn chiều rộng / cao
  if (!isGif) {
    const dims = await getImageDimensions(file);
    if (dims.width < 200 || dims.height < 200) {
      throw new Error("Ảnh phải có kích thước tối thiểu 200×200.");
    }
  }
  return true;
}

function getImageDimensions(file) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve({ width: img.width, height: img.height });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Không thể đọc ảnh."));
    };
    img.src = url;
  });
}

/**
 * Kiểm tra user còn lượt upload avatar hôm nay không
 * @returns { allowed: boolean, used: number, remaining: number }
 */
export async function checkAvatarUploadLimit(userId) {
  const today = new Date().toISOString().slice(0, 10);

  const { data: profile } = await supabase
    .from("profiles")
    .select("avatar_uploads_today, avatar_upload_date")
    .eq("id", userId)
    .single();

  let used = profile?.avatar_uploads_today || 0;

  // Nếu ngày khác → reset về 0
  if (profile?.avatar_upload_date !== today) {
    used = 0;
    await supabase
      .from("profiles")
      .update({ avatar_uploads_today: 0, avatar_upload_date: today })
      .eq("id", userId);
  }

  return {
    allowed: used < DAILY_LIMIT,
    used,
    remaining: Math.max(0, DAILY_LIMIT - used),
    limit: DAILY_LIMIT,
  };
}

/**
 * Tự động xóa các avatar CŨ của user trong bucket "avatars" (giữ lại file mới vừa tải lên).
 * - Chỉ xóa file có tên bắt đầu bằng "avatar" (avatar-123.jpg, avatar.png...).
 *   KHÔNG đụng tới ảnh nền trang chủ (home-bg-*) vì chúng dùng chung bucket + thư mục của user.
 * - Chỉ được gọi SAU KHI file mới đã tải lên xong và hồ sơ đã trỏ sang ảnh mới,
 *   nên lỗi giữa chừng không bao giờ làm user mất avatar.
 * - Không ném lỗi: xóa thất bại chỉ ghi cảnh báo, không ảnh hưởng việc đổi avatar.
 */
async function removeOldAvatars(userId, keepFileName) {
  try {
    const { data: existing, error: listError } = await supabase.storage
      .from("avatars")
      .list(userId, { limit: 1000 });
    if (listError) throw listError;

    const oldPaths = (existing || [])
      .filter((f) => f.name && f.name !== keepFileName && /^avatar([-_.]|$)/i.test(f.name))
      .map((f) => `${userId}/${f.name}`);
    if (!oldPaths.length) return;

    const { data: removed, error: removeError } = await supabase.storage
      .from("avatars")
      .remove(oldPaths);
    if (removeError) throw removeError;

    // Supabase không báo lỗi khi bị chặn bởi policy, chỉ trả về danh sách rỗng
    if ((removed?.length || 0) < oldPaths.length) {
      console.warn(
        `Chỉ xóa được ${removed?.length || 0}/${oldPaths.length} avatar cũ — kiểm tra policy DELETE trên storage.objects (bucket avatars).`
      );
    }
  } catch (err) {
    console.warn("Không xóa được avatar cũ:", err);
  }
}

/**
 * Upload avatar — có giới hạn 2 lần/ngày
 * Ảnh tĩnh được thu nhỏ còn 400×400 (cắt vuông giữa) trước khi tải lên → chỉ vài chục KB,
 * mỗi lần đổi ảnh dùng tên file mới nên cache trình duyệt giữ được 1 năm mà không bị ảnh cũ.
 * Ảnh GIF (chỉ admin / tài khoản được cấp quyền) đã được cắt sẵn ở AvatarUploader (lib/gifCrop.js) nên tải nguyên file lên
 * để giữ chuyển động, không nén lại bằng canvas.
 * Thứ tự: tải ảnh mới → cập nhật hồ sơ → xóa avatar cũ (xóa sau cùng để lỗi giữa chừng không mất ảnh).
 */
export async function uploadAvatar(userId, file) {
  // 1. Check limit
  const limit = await checkAvatarUploadLimit(userId);
  if (!limit.allowed) {
    throw new Error(
      `Bạn đã dùng hết ${DAILY_LIMIT} lượt đổi avatar hôm nay. Quay lại vào ngày mai nhé!`
    );
  }

  // 2. Ảnh tĩnh: nén; GIF: giữ nguyên file. Upload file mới (tên mới mỗi lần)
  const isGif = file.type === "image/gif";
  const body = isGif ? file : await compressImage(file, { maxSide: 400, quality: 0.85, square: true });
  const ext = isGif ? "gif" : "jpg";
  const newFileName = `avatar-${Date.now()}.${ext}`;
  const fileName = `${userId}/${newFileName}`;

  const { error: uploadError } = await supabase.storage
    .from("avatars")
    .upload(fileName, body, {
      cacheControl: "31536000",
      upsert: true,
      contentType: isGif ? "image/gif" : "image/jpeg",
    });

  if (uploadError) {
    throw new Error("Upload thất bại: " + uploadError.message);
  }

  // 3. URL public
  const { data: urlData } = supabase.storage
    .from("avatars")
    .getPublicUrl(fileName);
  const publicUrl = `${urlData.publicUrl}?v=${Date.now()}`;

  // 4. Tăng counter + trỏ hồ sơ sang ảnh mới
  const { error: profileError } = await supabase
    .from("profiles")
    .update({
      avatar_uploads_today: limit.used + 1,
      avatar_upload_date: new Date().toISOString().slice(0, 10),
      avatar_url: publicUrl,
    })
    .eq("id", userId);

  // 5. Hồ sơ đã trỏ sang ảnh mới → mới dọn avatar cũ (chạy nền, không làm chậm việc lưu)
  if (!profileError) {
    removeOldAvatars(userId, newFileName);
  } else {
    console.warn("Chưa cập nhật được hồ sơ, giữ nguyên avatar cũ:", profileError);
  }

  return publicUrl;
}
