// src/components/profile/ProfileDetailScreen.jsx — "Trang cá nhân" của chính mình (TopHeader + hàng tab có nút quay lại)
// Tab Tổng quan dùng CHUNG ProfileCard với trang người khác xem (/u/:userId) nên hai bên luôn giống nhau;
// chỉ khác là ở đây có thêm nút đổi ảnh bìa, đổi avatar, Sửa thông tin, Khung avatar / Hiệu ứng hồ sơ.
// Số dư: nếu bạn đã tắt hiển thị số dư (Quyền riêng tư) thì hồ sơ của mình cũng hiện "Đã ẩn" giống người khác thấy.
import React, { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, ChevronRight, Lock, Settings } from "lucide-react";
import TopHeader from "../TopHeader.jsx";
import { BadgeList, GH_BTN, GH_INK, GH_LINE, GH_MUTED, GhTabs, StatList, statItems } from "./GhProfile.jsx";
import ProfileCard, { InfoRow, ProfileInfoRows } from "./ProfileCard.jsx";
import { FollowCounts } from "./FollowList.jsx";
import CosmeticPicker from "./CosmeticPicker.jsx";
import useProfileExtras from "../../hooks/useProfileExtras.js";
import { supabase } from "../../lib/supabaseClient.js";

export default function ProfileDetailScreen({
  onClose, session, profile, userLevel, onAvatarClick, onEdit, onOpenSettings, onOpenLevel,
}) {
  const x = useProfileExtras(session, profile, userLevel);
  const navigate = useNavigate();
  const [tab, setTab] = useState("overview");
  const uid = session?.user?.id;
  const [fc, setFc] = useState(null); // số người theo dõi / đang theo dõi của chính mình
  const [picker, setPicker] = useState(null); // null | "frame" | "effect"
  const [cos, setCos] = useState({ frame: null, effect: null }); // tên khung / hiệu ứng đang dùng
  const [pub, setPub] = useState(null); // hồ sơ công khai của mình (đúng dữ liệu người khác thấy)

  useEffect(() => {
    if (!uid) return undefined;
    let alive = true;
    supabase.rpc("get_follow_info", { p_user_id: uid }).then(({ data, error }) => {
      if (alive && !error && data) setFc(data);
    });
    return () => {
      alive = false;
    };
  }, [uid]);

  // dữ liệu hồ sơ công khai: tên hiển thị, vai trò, tích xanh, tiêu đề, xếp hạng... (tải lại khi vừa sửa xong)
  useEffect(() => {
    if (!uid) return undefined;
    let alive = true;
    const load = () =>
      supabase.rpc("get_public_profile", { p_user_id: uid }).then(({ data, error }) => {
        if (alive && !error && data) setPub(data);
      });
    load();
    window.addEventListener("profile-headline-changed", load);
    return () => {
      alive = false;
      window.removeEventListener("profile-headline-changed", load);
    };
  }, [uid, profile.username, profile.show_balance]);

  const loadCos = useCallback(async () => {
    if (!uid) return;
    const { data: eq } = await supabase
      .from("user_cosmetic_equip")
      .select("frame_id,effect_id")
      .eq("user_id", uid)
      .maybeSingle();
    const ids = [eq?.frame_id, eq?.effect_id].filter(Boolean);
    const names = {};
    if (ids.length) {
      const { data } = await supabase.from("cosmetic_items").select("id,name").in("id", ids);
      (data || []).forEach((i) => {
        names[i.id] = i.name;
      });
    }
    setCos({ frame: names[eq?.frame_id] || null, effect: names[eq?.effect_id] || null });
  }, [uid]);

  useEffect(() => {
    loadCos();
  }, [loadCos]);

  // khung/hiệu ứng vừa đổi từ màn "Sửa thông tin"
  useEffect(() => {
    window.addEventListener("profile-cosmetics-changed", loadCos);
    return () => window.removeEventListener("profile-cosmetics-changed", loadCos);
  }, [loadCos]);

  // số dư đang bị ẩn với người khác (Cài đặt → Quyền riêng tư) thì hồ sơ của mình cũng hiện "Đã ẩn"
  const balanceHidden = profile.show_balance === false || pub?.balance_hidden === true;

  // dữ liệu đưa vào thẻ: ưu tiên dữ liệu vừa sửa ở máy (avatar, tên, tiêu đề), còn lại lấy từ hồ sơ công khai
  const d = {
    ...(pub || {}),
    name: pub?.name || profile.username || "Thành viên",
    username: pub?.username || profile.username || "",
    avatar_url: profile.avatar_url || pub?.avatar_url || null,
    is_verified: pub?.is_verified ?? profile.is_verified,
    headline: profile.headline !== undefined ? profile.headline : pub?.headline,
    balance_hidden: balanceHidden,
    balance: balanceHidden ? null : pub?.balance,
  };

  const tabs = [
    { id: "overview", label: "Tổng quan" },
    { id: "badges", label: "Huy hiệu", count: x.badges.length },
    { id: "stats", label: "Thống kê" },
  ];

  const statSrc = {
    ...(x.stats || {}),
    level: profile.level ?? x.stats?.level,
    streak_days: profile.streak_days ?? x.stats?.streak_days,
    streak_record: profile.streak_record ?? x.stats?.streak_record,
    lifetime_coins: userLevel?.lifetime_coins ?? x.stats?.lifetime_coins,
  };

  const cosRows = [
    { k: "frame", label: "Khung avatar", val: cos.frame },
    { k: "effect", label: "Hiệu ứng hồ sơ", val: cos.effect },
  ];

  const levelRow = userLevel ? (
    <InfoRow label="Cấp độ">
      <button type="button" onClick={onOpenLevel} className="font-semibold hover:underline">
        Cấp {userLevel.level} · {userLevel.label}
      </button>
    </InfoRow>
  ) : null;

  return (
    <div className="min-h-screen bg-[#f6f8fa] pb-10 font-[Be_Vietnam_Pro] dark:bg-[#08090c]">
      <TopHeader variant="gh" />

      {/* hàng tab dính ngay dưới TopHeader (cao 64px), nút quay lại nằm đầu hàng */}
      <div className="sticky top-[64px] z-20 bg-[#f6f8fa]/95 dark:bg-[#08090c]/95">
        <GhTabs
          tabs={tabs}
          value={tab}
          onChange={setTab}
          leading={
            <button
              onClick={onClose}
              aria-label="Quay lại"
              className={`flex w-12 shrink-0 items-center justify-center ${GH_INK}`}
            >
              <ArrowLeft size={20} />
            </button>
          }
        />
      </div>

      <main className="mx-auto max-w-md md:max-w-3xl">
        {tab === "overview" && (
          <div className="px-4 pt-4">
            <ProfileCard
              userId={uid}
              d={d}
              cover={x.cover || pub?.cover_url || null}
              onPickCover={x.pickCover}
              coverBusy={x.coverBusy}
              coverErr={x.coverErr}
              onAvatar={onAvatarClick}
            >
              <div className="mt-3.5 space-y-3">
                {fc && (
                  <FollowCounts
                    followers={fc.followers}
                    following={fc.following}
                    onOpen={(kind) => navigate(`/u/${uid}?list=${kind}`)}
                  />
                )}
                <div className="flex gap-2">
                  <button type="button" onClick={onEdit} className={`${GH_BTN} flex-1`}>
                    Sửa thông tin
                  </button>
                  {/* ổ khóa: mở thẳng cài đặt "Quyền riêng tư" (ẩn danh sách đang theo dõi) */}
                  <button
                    type="button"
                    onClick={() => navigate("/profile", { state: { screen: "privacy" } })}
                    aria-label="Quyền riêng tư"
                    className={`${GH_BTN} w-9 !px-0`}
                  >
                    <Lock size={16} />
                  </button>
                  <button type="button" onClick={onOpenSettings} aria-label="Cài đặt tài khoản" className={`${GH_BTN} w-9 !px-0`}>
                    <Settings size={16} />
                  </button>
                </div>

                {/* Trang trí hồ sơ (mua bằng xu) — bấm để mở bảng chọn kiểu Discord */}
                <div className={`overflow-hidden rounded-md border ${GH_LINE}`}>
                  {cosRows.map((r) => (
                    <button
                      key={r.k}
                      type="button"
                      onClick={() => setPicker(r.k)}
                      className={`flex w-full items-center justify-between gap-3 border-b px-3 py-3 text-left last:border-b-0 ${GH_LINE}`}
                    >
                      <span className="min-w-0">
                        <b className={`block text-[14px] font-semibold ${GH_INK}`}>{r.label}</b>
                        <span className={`block truncate text-[13px] ${GH_MUTED}`}>{r.val || "Chưa dùng · Mua bằng xu"}</span>
                      </span>
                      <ChevronRight size={18} className={`shrink-0 ${GH_MUTED}`} />
                    </button>
                  ))}
                </div>
              </div>

              {/* cùng các dòng thông tin như trang người khác xem; số dư hiện "Đã ẩn" khi bạn đã tắt hiển thị */}
              <ProfileInfoRows
                d={d}
                ownBalance={balanceHidden ? undefined : Number(profile.coins || 0)}
                extra={levelRow}
              />
            </ProfileCard>
          </div>
        )}
        {tab === "badges" && <BadgeList badges={x.badges} />}
        {tab === "stats" && <StatList items={statItems(statSrc)} />}
      </main>

      {picker && <CosmeticPicker kind={picker} onClose={() => setPicker(null)} onChanged={loadCos} />}
    </div>
  );
}
