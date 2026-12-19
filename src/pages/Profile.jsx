// src/pages/Profile.jsx — trang Hồ sơ (đã tách nhỏ, các phần nằm trong src/components/profile/)
import React, { useEffect, useState } from "react";
import { ShieldAlert } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";

import useSession from "../hooks/useSession.js";
import useProfile from "../hooks/useProfile.js";
import useTheme from "../hooks/useTheme.js";
import useProfileSecurity from "../hooks/useProfileSecurity.js";
import { supabase } from "../lib/supabaseClient.js";
import { checkUsernameChangeAllowed } from "../lib/usernameUtils.js";

import BottomNav from "../components/BottomNav.jsx";
import TopHeader from "../components/TopHeader.jsx";
import ProfileSkeleton from "../components/ProfileSkeleton.jsx";
import ProfileHeader from "../components/profile/ProfileHeader.jsx";
import HelpCenterCard from "../components/profile/HelpCenterCard.jsx";
import AppSettingsCard from "../components/profile/AppSettingsCard.jsx";
import QuickActions from "../components/profile/QuickActions.jsx";
import AvatarModal from "../components/profile/AvatarModal.jsx";
import AccountSettingsScreen from "../components/profile/AccountSettingsScreen.jsx";
import ProfileDetailScreen from "../components/profile/ProfileDetailScreen.jsx";
import EditProfileModal from "../components/profile/EditProfileModal.jsx";
import ChangePasswordModal from "../components/profile/ChangePasswordModal.jsx";
import DeleteAccountModal from "../components/profile/DeleteAccountModal.jsx";
import {
  MfaSetupModal,
  RecoveryCodesModal,
  LogoutModal,
} from "../components/profile/ProfileDialogs.jsx";

const PAGE_STYLE = `
  @import url('https://fonts.googleapis.com/css2?family=Baloo+2:wght@600;700;800&family=Be+Vietnam+Pro:wght@400;500;600;700&display=swap');
  .font-display { font-family: 'Baloo 2', sans-serif; }
  @keyframes shimmer {
    0% { background-position: 200% 0; }
    100% { background-position: -200% 0; }
  }
  .skeleton-shimmer {
    background-image: linear-gradient(90deg, #f1f5f9 0%, #e2e8f0 50%, #f1f5f9 100%);
    background-size: 200% 100%;
    animation: shimmer 1.5s infinite linear;
  }
  .dark .skeleton-shimmer {
    background-image: linear-gradient(90deg, #1e293b 0%, #334155 50%, #1e293b 100%);
  }
  @keyframes fadeIn {
    from { opacity: 0; transform: translateY(6px); }
    to { opacity: 1; transform: translateY(0); }
  }
  .fade-in { animation: fadeIn 0.5s ease-out; }
`;

export default function ProfilePage() {
  const navigate = useNavigate();
  const location = useLocation();
  // Màn con (trang cá nhân / cài đặt) lưu trong history state -> nút Back của điện thoại quay lại đúng trang
  const screen = location.state?.screen || null; // null | "profile" | "security" | "notif" | "theme"
  const openScreen = (key) => navigate("/profile", { state: { screen: key } });
  const closeScreen = () => navigate(-1);
  const { session } = useSession();
  const { profile: rawProfile, loading: profileHookLoading, setProfile } = useProfile();
  const profile = rawProfile || {}; // tránh crash trắng trang khi profile chưa có
  const { themeMode, accentColor, setThemeMode, setAccentColor } = useTheme();
  const sec = useProfileSecurity(session);

  const [showAvatar, setShowAvatar] = useState(false);
  const [showEditProfile, setShowEditProfile] = useState(false);
  const [showChangePassword, setShowChangePassword] = useState(false);
  const [showDeleteAccount, setShowDeleteAccount] = useState(false);
  const [showLogout, setShowLogout] = useState(false);
  const [userLevel, setUserLevel] = useState(null);
  const [usernameCooldown, setUsernameCooldown] = useState({
    canChange: true,
    remainingText: "",
  });

  const uid = session?.user?.id;

  useEffect(() => {
    if (!uid) return;
    (async () => {
      try {
        const { data, error } = await supabase
          .from("profiles")
          .select("*, last_username_change")
          .eq("id", uid)
          .single();
        if (error) throw error;
        if (data) {
          setProfile(data);
          setUsernameCooldown(checkUsernameChangeAllowed(data.last_username_change));
        }
      } catch (err) {
        console.error("Load profile error:", err);
      }
      try {
        const { data, error } = await supabase.rpc("get_user_level", { p_user_id: uid });
        if (error) throw error;
        if (data) setUserLevel(data);
      } catch (err) {
        console.error("Load level error:", err);
      }
    })();
  }, [uid]);

  useEffect(() => {
    if (screen) window.scrollTo(0, 0);
  }, [screen]);

  const handleQuick = (key) => openScreen(key);

  const updateNotifPref = async (field, value) => {
    setProfile((prev) => ({ ...prev, [field]: value }));
    if (profile?.id) {
      await supabase.from("profiles").update({ [field]: value }).eq("id", profile.id);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate("/");
  };

  // chat AI nằm ở /support; còn lại đi thẳng tới đúng chỗ trong /help
  const openHelp = (open) => {
    if (open === "chat") return navigate("/support");
    if (open === "idea") return navigate("/help?r=new"); // form gửi yêu cầu hỗ trợ
    if (open === "topics") return navigate("/help?s=topics"); // cuộn xuống các chủ đề
    if (open === "history") return navigate("/help?r=history"); // lịch sử yêu cầu
    navigate("/help");
  };

  const dialogs = (
    <>
      {showAvatar && (
        <AvatarModal
          userId={uid}
          currentUrl={profile?.avatar_url}
          initial={(profile.username || "T").charAt(0).toUpperCase()}
          onUploaded={(url) => setProfile((prev) => ({ ...prev, avatar_url: url }))}
          onClose={() => setShowAvatar(false)}
        />
      )}

      {showEditProfile && (
        <EditProfileModal
          profile={profile}
          cooldown={usernameCooldown}
          onClose={() => setShowEditProfile(false)}
          onAvatar={() => setShowAvatar(true)}
          onSaved={(patch) => {
            // patch: các trường vừa lưu (username, last_username_change, headline)
            setProfile((prev) => ({ ...prev, ...patch }));
            if (patch.last_username_change) {
              setUsernameCooldown(checkUsernameChangeAllowed(patch.last_username_change));
            }
            setShowEditProfile(false);
          }}
        />
      )}

      {showChangePassword && (
        <ChangePasswordModal
          onClose={() => setShowChangePassword(false)}
          isMFAEnabled={sec.isMFAEnabled}
        />
      )}

      {showDeleteAccount && (
        <DeleteAccountModal
          onClose={() => setShowDeleteAccount(false)}
          isMFAEnabled={sec.isMFAEnabled}
        />
      )}

      {sec.showMFA && (
        <MfaSetupModal
          secret={sec.secret}
          isCopied={sec.isCopied}
          onCopy={sec.handleCopySecret}
          verifyCode={sec.verifyCode}
          setVerifyCode={sec.setVerifyCode}
          onSubmit={sec.handleVerifyMFA}
          error={sec.mfaError}
          success={sec.mfaSuccess}
          onClose={() => sec.setShowMFA(false)}
        />
      )}

      {sec.showRecovery && (
        <RecoveryCodesModal
          recoveryCodes={sec.recoveryCodes}
          onClose={() => sec.setShowRecovery(false)}
        />
      )}

      {showLogout && (
        <LogoutModal onCancel={() => setShowLogout(false)} onConfirm={handleLogout} />
      )}
    </>
  );

  if (screen === "profile") {
    return (
      <>
        <style>{PAGE_STYLE}</style>
        <ProfileDetailScreen
          onClose={closeScreen}
          session={session}
          profile={profile}
          userLevel={userLevel}
          onAvatarClick={() => setShowAvatar(true)}
          onEdit={() => setShowEditProfile(true)}
          onOpenSettings={() => openScreen("security")}
          onPrivacy={() => navigate("/privacy")}
          onOpenLevel={() => navigate("/level")}
        />
        {dialogs}
      </>
    );
  }

  if (screen) {
    return (
      <>
        <style>{PAGE_STYLE}</style>
        <AccountSettingsScreen
          onClose={closeScreen}
          initialGroup={screen}
          profile={profile}
          session={session}
          sec={sec}
          updateNotifPref={updateNotifPref}
          themeMode={themeMode}
          accentColor={accentColor}
          setThemeMode={setThemeMode}
          setAccentColor={setAccentColor}
          onEditProfile={() => setShowEditProfile(true)}
          onChangePassword={() => setShowChangePassword(true)}
          onAvatar={() => setShowAvatar(true)}
          onLogout={() => setShowLogout(true)}
        />
        {dialogs}
      </>
    );
  }

  return (
    <div className="min-h-screen bg-[#eef2f9] pb-28 font-[Be_Vietnam_Pro] dark:bg-slate-950">
      <style>{PAGE_STYLE}</style>
      <TopHeader />

      <main className="mx-auto max-w-md space-y-4 px-4 py-5 md:max-w-3xl">
        {profileHookLoading && !profile?.username ? (
          <ProfileSkeleton />
        ) : (
          <div className="fade-in space-y-4">
            <ProfileHeader
              session={session}
              profile={profile}
              userLevel={userLevel}
              onEdit={() => openScreen("profile")}
              onAvatarClick={() => setShowAvatar(true)}
              onOpenLevel={() => navigate("/level")}
            />

            {profile?.multi_account_flag && !profile?.is_banned && (
              <button
                type="button"
                onClick={() => navigate("/account-review")}
                className="w-full rounded-2xl border border-amber-200 bg-amber-50 p-4 text-left transition hover:bg-amber-100 dark:border-amber-500/30 dark:bg-amber-500/10"
              >
                <div className="flex items-start gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-600 dark:bg-amber-500/20">
                    <ShieldAlert size={16} />
                  </span>
                  <div>
                    <p className="text-sm font-bold text-amber-900 dark:text-amber-200">
                      Tài khoản đang được xem xét
                    </p>
                    <p className="mt-0.5 text-xs leading-5 text-amber-700 dark:text-amber-300/80">
                      Nhấn để xem chi tiết hoặc gửi giải trình nếu bạn cho rằng đây là nhầm lẫn.
                    </p>
                  </div>
                </div>
              </button>
            )}

            <QuickActions onSelect={handleQuick} />

            <HelpCenterCard userId={uid} onOpen={openHelp} />

            <AppSettingsCard
              onTerms={() => navigate("/terms")}
              onPrivacy={() => navigate("/privacy")}
              onLogout={() => setShowLogout(true)}
              onDelete={() => setShowDeleteAccount(true)}
            />
          </div>
        )}
      </main>

      {dialogs}

      <BottomNav />
    </div>
  );
}
