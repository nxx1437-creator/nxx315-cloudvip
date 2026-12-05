import React, { lazy, Suspense, useEffect } from "react";
import { BrowserRouter, Routes, Route, useLocation, useNavigationType } from "react-router-dom";

/* =========================================================
 * STATIC IMPORTS
 * =======================================================*/
import GuideWelcomeModal from "./components/GuideWelcomeModal.jsx";
import AppearanceLayer from "./components/AppearanceLayer.jsx";
import PageNoticePopup from "./components/PageNoticePopup.jsx";

import CloudVIPLanding from "./CloudVIPLanding.jsx";
import Login from "./pages/Login.jsx";
import Register from "./pages/Register.jsx";
import AuthCallback from "./pages/AuthCallback.jsx";

import ProtectedRoute from "./components/ProtectedRoute.jsx";
import AdminRoute from "./components/AdminRoute.jsx";
import BanGate from "./components/BanGate";
import DeviceChecker from "./components/DeviceChecker.jsx";
import VersionChecker from "./components/VersionChecker.jsx";
import SessionGuard from "./components/SessionGuard.jsx";
import SessionValidator from "./components/SessionValidator.jsx";
import PageLoader from "./components/PageLoader.jsx";
import ErrorBoundary from "./components/ErrorBoundary.jsx";
import MaintenanceGate from "./components/MaintenanceGate.jsx";

/* =========================================================
 * LAZY IMPORTS
 * =======================================================*/
const Dashboard = lazy(() => import("./pages/Dashboard.jsx"));
const Checkin = lazy(() => import("./pages/Checkin.jsx"));
const Tasks = lazy(() => import("./pages/Tasks.jsx"));
const TaskHistory = lazy(() => import("./pages/TaskHistory.jsx"));
const Milestones = lazy(() => import("./pages/Milestones.jsx"));
const Store = lazy(() => import("./pages/Store.jsx"));
const ProfilePage = lazy(() => import("./pages/Profile.jsx"));
const Invite = lazy(() => import("./pages/Invite.jsx"));
const Level = lazy(() => import("./pages/Level.jsx"));
const Wallet = lazy(() => import("./pages/Wallet.jsx"));
const Withdraw = lazy(() => import("./pages/Withdraw.jsx"));
const WithdrawBank = lazy(() => import("./pages/WithdrawBank.jsx"));
const WithdrawHistory = lazy(() => import("./pages/WithdrawHistory.jsx"));
const HistoryPage = lazy(() => import("./pages/History.jsx"));
const HistoryDetail = lazy(() => import("./pages/HistoryDetail.jsx"));
const OrderNotReceived = lazy(() => import("./pages/OrderNotReceived.jsx"));
const Leaderboard = lazy(() => import("./pages/Leaderboard.jsx"));
const PublicProfile = lazy(() => import("./pages/PublicProfile.jsx"));
const MiniGames = lazy(() => import("./pages/MiniGames.jsx"));
const WheelGame = lazy(() => import("./pages/games/WheelGame.jsx"));
const ScratchGame = lazy(() => import("./pages/games/ScratchGame.jsx"));
const DiceGame = lazy(() => import("./pages/games/DiceGame.jsx"));
const Notifications = lazy(() => import("./pages/Notifications.jsx"));
const TaskCallback = lazy(() => import("./pages/TaskCallback.jsx"));
const Feed = lazy(() => import("./pages/Feed.jsx"));
const Videos = lazy(() => import("./pages/Videos.jsx"));
const CosmeticsShop = lazy(() => import("./pages/CosmeticsShop.jsx"));

/* Shop vật phẩm */
const ShopHome = lazy(() => import("./pages/Shop/ShopHome.jsx"));
const ShopItem = lazy(() => import("./pages/Shop/ShopItem.jsx"));
const ShopHistory = lazy(() => import("./pages/Shop/ShopHistory.jsx"));

/* Creator */
const CreatorLayout = lazy(() => import("./pages/creator/CreatorLayout.jsx"));
const CreatorOverview = lazy(() => import("./pages/creator/CreatorOverview.jsx"));
const CreatorRanking = lazy(() => import("./pages/creator/CreatorRanking.jsx"));
const CreatorVideos = lazy(() => import("./pages/creator/CreatorVideos.jsx"));
const CreatorRewards = lazy(() => import("./pages/creator/CreatorRewards.jsx"));
const CreatorSettings = lazy(() => import("./pages/creator/CreatorSettings.jsx"));

/* Guide */
const GuideHome = lazy(() => import("./pages/Guide/GuideHome.jsx"));
const GuideDetail = lazy(() => import("./pages/Guide/GuideDetail.jsx"));
const About = lazy(() => import("./pages/About.jsx"));

/* Store games */
const Roblox = lazy(() => import("./pages/Roblox.jsx"));
const PlayTogether = lazy(() => import("./pages/PlayTogether.jsx"));
const LienQuan = lazy(() => import("./pages/LienQuan.jsx"));
const FreeFire = lazy(() => import("./pages/FreeFire.jsx"));
const FcMobile = lazy(() => import("./pages/FcMobile.jsx"));
const Valorant = lazy(() => import("./pages/Valorant.jsx"));
import OrderSuccess from "./pages/OrderSuccess.jsx";

/* Khác */
const ShopEarn = lazy(() => import("./pages/ShopEarn.jsx"));
const LinkHistory = lazy(() => import("./pages/LinkHistory.jsx"));
const RefundHistoryPage = lazy(() => import("./pages/RefundHistoryPage.jsx"));
const NapThanhCong = lazy(() => import("./pages/NapThanhCong.jsx"));
const AccountReview = lazy(() => import("./pages/AccountReview.jsx"));
const Banned = lazy(() => import("./pages/Banned.jsx"));
const Onboarding = lazy(() => import("./pages/Onboarding.jsx"));
const VerifyEmail = lazy(() => import("./pages/VerifyEmail.jsx"));
const ForgotPassword = lazy(() => import("./pages/ForgotPassword.jsx"));
const Contact = lazy(() => import("./pages/Contact.jsx"));
const HelpCenter = lazy(() => import("./pages/HelpCenter.jsx"));
const Support = lazy(() => import("./pages/Support/index.jsx"));
const Community = lazy(() => import("./pages/Community.jsx"));
const Terms = lazy(() => import("./pages/Terms.jsx"));
const Privacy = lazy(() => import("./pages/Privacy.jsx"));
const Fraud = lazy(() => import("./pages/Fraud.jsx"));
const RedemptionPolicy = lazy(() => import("./pages/RedemptionPolicy.jsx"));
const MarketingVideo = lazy(() => import("./pages/MarketingVideo.jsx"));
const MarketingWallet = lazy(() => import("./pages/MarketingWallet.jsx"));
const Admin = lazy(() => import("./pages/Admin.jsx"));
const AdminNotifications = lazy(() => import("./pages/AdminNotifications.jsx"));
const AdminChat = lazy(() => import("./pages/AdminChat.jsx"));

/* CardExchange — giữ eager như code gốc */
import CardExchange from "./pages/CardExchange.jsx";

/* 404 */
const NotFound = lazy(() => import("./pages/NotFoundPage.jsx"));

/* =========================================================
 * Chuyển sang trang mới (bấm menu / liên kết) thì cuộn về đầu trang,
 * để thấy thanh thông báo trên cùng. Bấm nút Quay lại của trình duyệt
 * thì vẫn giữ nguyên vị trí cuộn cũ. Đổi query (?tab=...) không làm cuộn.
 * =======================================================*/
function ScrollToTop() {
  const { pathname } = useLocation();
  const navType = useNavigationType();
  useEffect(() => {
    if (navType !== "POP") window.scrollTo(0, 0);
  }, [pathname, navType]);
  return null;
}

/* =========================================================
 * APP
 * =======================================================*/
export default function App() {
  return (
    <BanGate>
      <BrowserRouter>
        <ScrollToTop />
        <ErrorBoundary>
          <MaintenanceGate>
            <Suspense fallback={<PageLoader />}>
              <Routes>
                {/* ===================== PUBLIC ===================== */}
                <Route path="/" element={<CloudVIPLanding />} />
                <Route path="/about" element={<About />} />
                <Route path="/guide" element={<GuideHome />} />
                <Route path="/guide/:id" element={<GuideDetail />} />

                {/* ===================== AUTH ===================== */}
                <Route path="/login" element={<Login />} />
                <Route path="/auth/callback" element={<AuthCallback />} />
                <Route path="/register" element={<Register />} />
                <Route path="/verify-email" element={<VerifyEmail />} />
                <Route path="/forgot-password" element={<ForgotPassword />} />
                <Route path="/banned" element={<Banned />} />
                <Route path="/account-review" element={<AccountReview />} />
                <Route path="/onboarding" element={<Onboarding />} />

                {/* ===================== PROTECTED ===================== */}
                <Route path="/invite" element={<ProtectedRoute><Invite /></ProtectedRoute>} />
                <Route path="/level" element={<ProtectedRoute><Level /></ProtectedRoute>} />
                <Route path="/notifications" element={<ProtectedRoute><Notifications /></ProtectedRoute>} />
                <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
                <Route path="/checkin" element={<ProtectedRoute><Checkin /></ProtectedRoute>} />
                <Route path="/tasks" element={<ProtectedRoute><Tasks /></ProtectedRoute>} />
                <Route path="/tasks/history" element={<ProtectedRoute><TaskHistory /></ProtectedRoute>} />
                <Route path="/milestones" element={<ProtectedRoute><Milestones /></ProtectedRoute>} />
                <Route path="/store" element={<ProtectedRoute><Store /></ProtectedRoute>} />
                <Route path="/videos" element={<ProtectedRoute><Videos /></ProtectedRoute>} />
                <Route path="/cosmetics" element={<ProtectedRoute><CosmeticsShop /></ProtectedRoute>} />

                {/* Shop vật phẩm */}
                <Route path="/shop" element={<ProtectedRoute><ShopHome /></ProtectedRoute>} />
                <Route path="/shop/history" element={<ProtectedRoute><ShopHistory /></ProtectedRoute>} />
                <Route path="/shop/:id" element={<ProtectedRoute><ShopItem /></ProtectedRoute>} />

                {/* Creator */}
                <Route
                  path="/creator"
                  element={
                    <ProtectedRoute>
                      <CreatorLayout />
                    </ProtectedRoute>
                  }
                >
                  <Route index element={<CreatorOverview />} />
                  <Route path="ranking" element={<CreatorRanking />} />
                  <Route path="videos" element={<CreatorVideos />} />
                  <Route path="rewards" element={<CreatorRewards />} />
                  <Route path="settings" element={<CreatorSettings />} />
                </Route>

                <Route path="/leaderboard" element={<ProtectedRoute><Leaderboard /></ProtectedRoute>} />
                <Route path="/u/:userId" element={<ProtectedRoute><PublicProfile /></ProtectedRoute>} />
                <Route path="/history" element={<ProtectedRoute><HistoryPage /></ProtectedRoute>} />
                <Route path="/history/order/:id" element={<ProtectedRoute><HistoryDetail /></ProtectedRoute>} />
                <Route path="/history/order/:id/not-received" element={<ProtectedRoute><OrderNotReceived /></ProtectedRoute>} />
                <Route path="/shop-earn" element={<ProtectedRoute><ShopEarn /></ProtectedRoute>} />

                {/* Store games */}
                <Route path="/store/roblox" element={<ProtectedRoute><Roblox /></ProtectedRoute>} />
                <Route path="/store/play-together" element={<ProtectedRoute><PlayTogether /></ProtectedRoute>} />
                <Route path="/store/lien-quan" element={<ProtectedRoute><LienQuan /></ProtectedRoute>} />
                <Route path="/store/free-fire" element={<ProtectedRoute><FreeFire /></ProtectedRoute>} />
                <Route path="/store/fc-mobile" element={<ProtectedRoute><FcMobile /></ProtectedRoute>} />
                <Route path="/store/valorant" element={<ProtectedRoute><Valorant /></ProtectedRoute>} />
                <Route path="/thanh-toan-thanh-cong/:orderId" element={<OrderSuccess />} />

                {/* History */}
                <Route path="/nap-thanh-cong/:orderId" element={<ProtectedRoute><NapThanhCong /></ProtectedRoute>} />
                <Route path="/link-history" element={<ProtectedRoute><LinkHistory /></ProtectedRoute>} />
                <Route path="/refund-history" element={<ProtectedRoute><RefundHistoryPage /></ProtectedRoute>} />

                {/* Minigames */}
                <Route path="/minigames" element={<ProtectedRoute><MiniGames /></ProtectedRoute>} />
                <Route path="/minigames/wheel" element={<ProtectedRoute><WheelGame /></ProtectedRoute>} />
                <Route path="/minigames/scratch" element={<ProtectedRoute><ScratchGame /></ProtectedRoute>} />
                <Route path="/minigames/dice" element={<ProtectedRoute><DiceGame /></ProtectedRoute>} />

                {/* ===================== ADMIN ===================== */}
                <Route path="/admin" element={<AdminRoute><Admin /></AdminRoute>} />
                <Route path="/admin/notifications" element={<AdminRoute><AdminNotifications /></AdminRoute>} />
                <Route path="/admin/chat/:conversationId" element={<AdminRoute><AdminChat /></AdminRoute>} />

                {/* ===================== INFO PUBLIC ===================== */}
                <Route path="/contact" element={<Contact />} />
                <Route path="/help" element={<HelpCenter />} />
                <Route path="/support" element={<Support />} />
                <Route path="/community" element={<ProtectedRoute><Community /></ProtectedRoute>} />
                <Route path="/terms" element={<Terms />} />
                <Route path="/privacy" element={<Privacy />} />
                <Route path="/fraud" element={<Fraud />} />
                <Route path="/redemption-policy" element={<RedemptionPolicy />} />

                {/* ===================== WALLET ===================== */}
                <Route path="/wallet" element={<ProtectedRoute><Wallet /></ProtectedRoute>} />
                <Route path="/withdraw" element={<ProtectedRoute><Withdraw /></ProtectedRoute>} />
                <Route path="/withdraw/bank" element={<ProtectedRoute><WithdrawBank /></ProtectedRoute>} />
                <Route path="/cards" element={<CardExchange />} />
                <Route path="/withdraw/history" element={<ProtectedRoute><WithdrawHistory /></ProtectedRoute>} />

                {/* ===================== MARKETING ===================== */}
                <Route path="/marketing-video" element={<ProtectedRoute><MarketingVideo /></ProtectedRoute>} />
                <Route path="/marketing-wallet" element={<ProtectedRoute><MarketingWallet /></ProtectedRoute>} />

                {/* ===================== KHÁC ===================== */}
                <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
                <Route path="/task/callback" element={<TaskCallback />} />
                <Route path="/feed" element={<ProtectedRoute><Feed /></ProtectedRoute>} />

                {/* ===================== 404 ===================== */}
                <Route path="*" element={<NotFound />} />
              </Routes>
            </Suspense>
          </MaintenanceGate>
        </ErrorBoundary>

        {/* Overlays — giữ nguyên vị trí như code gốc của bạn */}
        <VersionChecker />
        <GuideWelcomeModal />
        <PageNoticePopup />
        <AppearanceLayer />
        <DeviceChecker />
        <SessionGuard />
        <SessionValidator />
      </BrowserRouter>
    </BanGate>
  );
}
