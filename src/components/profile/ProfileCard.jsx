// src/components/profile/ProfileCard.jsx — THẺ HỒ SƠ DÙNG CHUNG
// Dùng ở 2 nơi để hồ sơ của mình và hồ sơ người khác xem được LUÔN GIỐNG NHAU:
//   - PublicProfile.jsx (/u/:userId): hồ sơ người khác xem
//   - ProfileDetailScreen.jsx (tab Tổng quan): hồ sơ của chính mình
// Muốn đổi giao diện thẻ hồ sơ thì chỉ sửa file này.
// Bố cục: ảnh bìa mờ dần về màu thẻ → avatar 80px đè lên bìa, tên + @username cạnh avatar, nhãn vai trò dưới tên
//         → (children: nút / theo dõi / ...) → hiệu ứng hồ sơ phủ lên thẻ.
// NHÂN VẬT 3D (profiles.avatar_config, lấy qua RPC get_avatar_config) có 2 loại:
//   - model thật: có model_url (file .glb/.vrm) → ModelAvatar
//   - nhân vật chibi toon tự dựng bằng code (skin/hair/hairStyle/...) → ToonAvatar, người dùng tự tạo bằng bảng AvatarEditorSheet
//   Có nhân vật thì phần bìa cao hơn (h-72), nhân vật đứng giữa, ẢNH BÌA làm nền phía sau. Chưa có thì giữ bìa thường (h-28).
//   Cả hai tải lười (lazy) nên thư viện three chỉ tải khi thật sự có nhân vật; chỉ 1 canvas 3D cho mỗi trang hồ sơ.
// Chỉ khi xem hồ sơ của mình mới truyền onAvatar (bấm avatar để đổi ảnh) và onPickCover (nút "Đổi ảnh bìa" + nút "Tạo/Sửa nhân vật").
// Hiệu năng: KHÔNG dùng backdrop-blur / bóng đổ lớn (rất nặng trên điện thoại).
import React, { lazy, Suspense, useEffect, useRef, useState } from "react";
import { BadgeCheck, Camera, Loader2, Sparkles } from "lucide-react";
import { LbAvatar } from "../../pages/Leaderboard.jsx";
import { CosmeticEffect } from "../cosmetics/Cosmetics.jsx";
import { supabase } from "../../lib/supabaseClient.js";
import { hasToonConfig, safeModelUrl } from "../avatar3d/avatarUtils.js";

const ModelAvatar = lazy(() => import("../avatar3d/ModelAvatar.jsx"));
const ToonAvatar = lazy(() => import("../avatar3d/ToonAvatar.jsx"));
const AvatarEditorSheet = lazy(() => import("../avatar3d/AvatarEditorSheet.jsx"));

export const fmt = (n) => Number(n || 0).toLocaleString("vi-VN");
export const compact = (n) => {
  const v = Number(n || 0);
  if (v >= 1e6) return `${(v / 1e6).toFixed(1).replace(/\.0$/, "")}M`;
  if (v >= 1e3) return `${(v / 1e3).toFixed(1).replace(/\.0$/, "")}k`;
  return fmt(v);
};

// Bảng màu: tối = thẻ gần đen, viền trắng 10%, vàng #fde047; sáng = thẻ trắng, viền xám nhạt, vàng đậm hơn cho dễ đọc
export const CARD = "rounded-2xl border border-slate-200 bg-white dark:border-white/10 dark:bg-[#101216]";
export const MUTED = "text-slate-500 dark:text-zinc-400";
export const INK = "text-slate-900 dark:text-white";
export const GOLD = "text-amber-600 dark:text-yellow-300";
export const MONO = "font-mono tabular-nums";
export const ICON_BOX =
  "flex shrink-0 items-center justify-center rounded-xl border border-amber-400/40 bg-amber-50 text-amber-600 dark:border-yellow-400/30 dark:bg-yellow-400/[0.06] dark:text-yellow-300";
export const OUTLINE_BTN =
  "border border-slate-200 bg-slate-50 text-slate-800 dark:border-white/10 dark:bg-white/[0.03] dark:text-white";

export function roleLabel(d) {
  if (d?.role === "admin") return "Quản trị viên";
  if (d?.role === "moderator") return "Điều hành viên";
  if (d?.is_official) return "Chính thức";
  return "Thành viên";
}

export function InfoRow({ label, children }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 dark:border-white/10 dark:bg-white/[0.02]">
      <span className={`text-[13.5px] ${MUTED}`}>{label}</span>
      <span className={`min-w-0 truncate text-right text-[14px] font-semibold ${INK}`}>{children}</span>
    </div>
  );
}

// Các dòng thông tin dưới thẻ: Số dư, Tổng coin, Tham tia, Top.
// ownBalance: chỉ truyền khi xem hồ sơ của mình (luôn hiện số dư thật). Người khác: server trả balance = null nếu họ đã tắt hiển thị.
export function ProfileInfoRows({ d = {}, ownBalance, extra = null }) {
  const lifetime = Number(d.lifetime_coins || 0);
  const hasOwn = ownBalance !== undefined && ownBalance !== null;
  const balanceHidden = !hasOwn && (d.balance_hidden === true || d.balance === null || d.balance === undefined);
  const balance = hasOwn ? ownBalance : d.balance;
  const joinedDays = d.joined_at
    ? Math.max(0, Math.floor((Date.now() - new Date(d.joined_at).getTime()) / 864e5))
    : 0;

  return (
    <div className="mt-3.5 space-y-2">
      <InfoRow label="Số dư hiện tại">
        {balanceHidden ? (
          <span className={`text-[13px] font-medium ${MUTED}`}>Đã ẩn</span>
        ) : (
          <span className={`${MONO} ${GOLD}`}>{fmt(balance)} Coin</span>
        )}
      </InfoRow>
      <InfoRow label="Tổng coin đã kiếm">
        <span className={`${MONO} ${GOLD}`}>{fmt(lifetime)} Coin</span>
      </InfoRow>
      <InfoRow label="Tham gia">
        <span className={MONO}>
          {d.joined_at ? new Date(d.joined_at).toLocaleDateString("vi-VN") : "—"} ({fmt(joinedDays)} ngày)
        </span>
      </InfoRow>
      <InfoRow label="Top Kiếm Coin">
        <span className={GOLD}>{d.rank_coins ? `#${fmt(d.rank_coins)} toàn server` : "—"}</span>
      </InfoRow>
      <InfoRow label="Top Vượt Link">
        <span className="text-sky-600 dark:text-sky-400">
          {d.rank_tasks ? `#${fmt(d.rank_tasks)} toàn server` : "—"}
        </span>
      </InfoRow>
      {extra}
    </div>
  );
}

export default function ProfileCard({
  userId,
  d = {},
  cover, // undefined = dùng d.cover_url; truyền giá trị (kể cả null) để ghi đè
  onAvatar,
  onPickCover,
  coverBusy = false,
  coverErr = "",
  children,
}) {
  const fileRef = useRef(null);
  const coverUrl = cover === undefined ? d.cover_url : cover;
  const handle = d.username ? `@${d.username}` : "";
  const isOwn = !!onPickCover; // chỉ hồ sơ của mình mới có nút đổi bìa / tạo nhân vật

  // nhân vật 3D của chủ hồ sơ: null = chưa có / chưa tải được; { kind: "model", url } hoặc { kind: "toon", cfg }
  const [avatar, setAvatar] = useState(null);
  const [editing, setEditing] = useState(false);
  useEffect(() => {
    if (!userId) return undefined;
    let alive = true;
    setAvatar(null);
    supabase
      .rpc("get_avatar_config", { p_user_id: userId })
      .then(({ data, error }) => {
        if (!alive || error || !data || typeof data !== "object") return;
        const u = safeModelUrl(data.model_url);
        if (u) setAvatar({ kind: "model", url: u });
        else if (hasToonConfig(data)) setAvatar({ kind: "toon", cfg: data });
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [userId]);
  const has3d = !!avatar;

  const avatarImg = (
    <LbAvatar
      src={d.avatar_url}
      name={d.name}
      size="h-[80px] w-[80px]"
      text="text-2xl"
      ring="ring-[3px] ring-white dark:ring-[#101216]"
      userId={userId}
      frameW={4}
    />
  );

  return (
    <>
      <section className={`${CARD} relative overflow-hidden`}>
        {/* ảnh bìa mờ dần xuống đúng màu nền của thẻ nên liền mạch, không có mép cứng; có nhân vật 3D thì bìa cao hơn và là nền của nhân vật */}
        <div className={`relative bg-slate-200 dark:bg-zinc-800 ${has3d ? "h-72" : "h-28"}`}>
          {coverUrl && (
            <img
              src={coverUrl}
              alt=""
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              onError={(e) => {
                e.currentTarget.style.display = "none";
              }}
              className="h-full w-full object-cover"
            />
          )}

          {has3d && (
            <div className="absolute inset-x-0 top-0 z-[1] h-64">
              <Suspense fallback={null}>
                {avatar.kind === "model" ? (
                  <ModelAvatar url={avatar.url} height={256} />
                ) : (
                  <ToonAvatar config={avatar.cfg} height={256} />
                )}
              </Suspense>
            </div>
          )}

          <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-white dark:to-[#101216]" />
          {/* lớp mờ thêm ở mép dưới: về đúng màu thẻ để tên đứng cạnh avatar luôn dễ đọc */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-white to-transparent dark:from-[#101216]" />

          {/* chỉ hồ sơ của mình mới có nút đổi ảnh bìa và tạo / sửa nhân vật */}
          {isOwn && (
            <>
              <button
                type="button"
                onClick={() => setEditing(true)}
                className="absolute left-2.5 top-2.5 z-10 flex items-center gap-1.5 rounded-lg bg-black/55 px-2.5 py-1.5 text-[12.5px] font-semibold text-white active:scale-95"
              >
                <Sparkles size={14} />
                {has3d ? "Sửa nhân vật" : "Tạo nhân vật"}
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = "";
                  if (f) onPickCover(f);
                }}
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                disabled={coverBusy}
                className="absolute right-2.5 top-2.5 z-10 flex items-center gap-1.5 rounded-lg bg-black/55 px-2.5 py-1.5 text-[12.5px] font-semibold text-white active:scale-95 disabled:opacity-60"
              >
                {coverBusy ? <Loader2 size={14} className="animate-spin" /> : <Camera size={14} />}
                {coverBusy ? "Đang tải..." : "Đổi ảnh bìa"}
              </button>
            </>
          )}
          {coverErr && (
            <p className="absolute inset-x-3 bottom-2 z-10 rounded-md bg-rose-600/90 px-3 py-1.5 text-[12px] font-medium text-white">
              {coverErr}
            </p>
          )}
        </div>

        <div className="px-4 pb-4">
          {/* avatar đè lên ảnh bìa, BÊN CẠNH là tên + @username cùng hàng, nhãn vai trò ngay dưới (relative z-10 để nổi trên ảnh bìa) */}
          <div className="relative z-10 -mt-10 flex items-start gap-3.5">
            {onAvatar ? (
              <button
                type="button"
                onClick={onAvatar}
                aria-label="Đổi ảnh đại diện"
                className="relative shrink-0 rounded-full active:scale-95"
              >
                {avatarImg}
                <span className="absolute -bottom-0.5 -right-0.5 z-10 flex h-6 w-6 items-center justify-center rounded-full border border-slate-200 bg-slate-50 text-slate-500 dark:border-white/10 dark:bg-zinc-800 dark:text-zinc-300">
                  <Camera size={12} />
                </span>
              </button>
            ) : (
              avatarImg
            )}
            <div className="min-w-0 flex-1 pt-[30px]">
              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0">
                <h2 className={`flex min-w-0 max-w-full items-center gap-1.5 text-[21px] font-bold leading-tight ${INK}`}>
                  <span className="truncate">{d.name}</span>
                  {d.is_verified === true && <BadgeCheck size={18} className="shrink-0 text-sky-500" />}
                </h2>
                {handle && (
                  <span className={`min-w-0 max-w-full truncate text-[13px] ${MONO} ${MUTED}`}>{handle}</span>
                )}
              </div>
              <span className="mt-1.5 inline-block rounded-full border border-sky-300 bg-sky-50 px-3 py-0.5 text-[12.5px] font-semibold text-sky-700 dark:border-sky-400/40 dark:bg-sky-400/10 dark:text-sky-300">
                {roleLabel(d)}
              </span>
            </div>
          </div>

          {d.headline && <p className="mt-2.5 text-[13.5px] text-slate-600 dark:text-zinc-300">{d.headline}</p>}

          {children}
        </div>

        {/* hiệu ứng hồ sơ đang dùng: giống hệt phần "Xem trước" ở trang Tùy chỉnh hồ sơ */}
        <CosmeticEffect userId={userId} count={16} />
      </section>

      {/* bảng tạo / sửa nhân vật (chỉ hồ sơ của mình) */}
      {editing && isOwn && (
        <Suspense fallback={null}>
          <AvatarEditorSheet
            initial={avatar?.kind === "toon" ? avatar.cfg : null}
            onClose={() => setEditing(false)}
            onSaved={(cfg) => setAvatar({ kind: "toon", cfg })}
          />
        </Suspense>
      )}
    </>
  );
}
