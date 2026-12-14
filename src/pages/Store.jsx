import React, { useMemo, useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Search } from "lucide-react";

import TopHeader from "../components/TopHeader.jsx";
import BottomNav from "../components/BottomNav.jsx";
import {
  SectionTitle,
  FeaturedRow,
} from "../components/store/StoreCards.jsx";
import GameListGrid from "../components/store/GameListGrid.jsx";
import { StoreHistoryPreview } from "../components/store/StoreExtras.jsx";
import CardBanner from "../components/store/CardBanner.jsx";
import ForYouPackages from "../components/store/ForYouPackages.jsx";
import PaymentProof from "../components/store/PaymentProof.jsx";
import ScanAIIntroModal from "../components/store/ScanAIIntroModal.jsx";
import StoreHero from "../components/store/StoreHero.jsx";

import useProfile from "../hooks/useProfile.js";
import useStoreRanking, {
  gameKeyOf,
  trackStoreGameView,
} from "../hooks/useStoreRanking.js";
import { trackGameView, getImageUrl } from "../lib/storeData.js";
import { useI18n } from "../i18n/index.js";

// Tắt hiệu ứng làm mờ nền (backdrop-filter) trên trang Store cho đỡ giật khi cuộn.
// Vì bỏ làm mờ nên thanh đầu và thanh dưới phải đặc (không để trong suốt),
// nếu không chữ phía sau sẽ lộ xuyên qua.
const FAST_CSS = `.store-fast header,.store-fast nav,.store-fast [class*="backdrop-blur"]{-webkit-backdrop-filter:none!important;backdrop-filter:none!important}
.store-fast header.sticky{background-color:#eefaf7!important}
.store-fast nav.fixed.bottom-3>div{background-color:#fff!important}`;

// Các khối nằm dưới màn hình: trình duyệt bỏ qua vẽ cho tới khi cuộn đến gần
const LAZY_SECTION =
  "[content-visibility:auto] [contain-intrinsic-size:auto_640px]";

export default function Store() {
  const { t, lang } = useI18n();
  const en = lang === "en";
  const navigate = useNavigate();
  const { profile } = useProfile();
  const [activeTab, setActiveTab] = useState("all");
  const [query, setQuery] = useState("");

  // Game đã xếp theo lượt bấm xem + đơn hoàn thành, kèm cờ hot theo điểm
  const games = useStoreRanking();

  const [showScanAI, setShowScanAI] = useState(false);

  // Chỉ hiển thị Modal 1 lần duy nhất
  useEffect(() => {
    const hasSeenScanAI = localStorage.getItem("hasSeenScanAI");
    if (!hasSeenScanAI) {
      const timer = setTimeout(() => setShowScanAI(true), 1000);
      return () => clearTimeout(timer);
    }
  }, []);

  const handleCloseScanAI = () => {
    setShowScanAI(false);
    localStorage.setItem("hasSeenScanAI", "true");
  };

  const tabs = useMemo(
    () => [
      { id: "all", key: "st.tabAll", count: games.length },
      { id: "hot", key: "st.tabHot", count: games.filter((g) => g.hot).length },
      {
        id: "mobile",
        key: "st.tabMobile",
        count: games.filter((g) => g.category === "mobile").length,
      },
      {
        id: "pc",
        key: "st.tabPc",
        count: games.filter((g) => g.category === "pc").length,
      },
    ],
    [games]
  );

  const filteredGames = useMemo(() => {
    const q = query.trim().toLowerCase();
    return games.filter((game) => {
      const okTab =
        activeTab === "all"
          ? true
          : activeTab === "hot"
          ? game.hot
          : game.category === activeTab;
      const okSearch = !q || (game.name || "").toLowerCase().includes(q);
      return okTab && okSearch;
    });
  }, [games, activeTab, query]);

  // 1 lượt bấm xem: local (gợi ý "Dành cho bạn") + Supabase (xếp hạng chung)
  const recordView = (game) => {
    trackGameView(game.id);
    trackStoreGameView(gameKeyOf(game));
  };

  const handleGameClick = (game) => {
    recordView(game);
    navigate(game.path);
  };

  // Bấm thẻ "Nổi bật" cũng tính 1 lượt xem
  const handleFeaturedNavigate = (path) => {
    const game = games.find((g) => g.path === path);
    if (game) recordView(game);
    navigate(path);
  };

  return (
    <div className="store-fast min-h-screen bg-white pb-28 font-['Be_Vietnam_Pro',sans-serif] text-slate-900">
      <style>{FAST_CSS}</style>
      <TopHeader />
      <StoreHero value={query} onChange={setQuery} />

      <main className="mx-auto max-w-5xl space-y-8 px-4 py-4">
        {/* Gói đề xuất (Game Pass trước) */}
        <ForYouPackages
          coins={profile?.coins}
          games={games}
          navigate={navigate}
        />

        <FeaturedRow
          games={games}
          navigate={handleFeaturedNavigate}
          onTitleClick={() =>
            document
              .getElementById("store-list")
              ?.scrollIntoView({ behavior: "smooth" })
          }
        />

        <div className={LAZY_SECTION}>
          <PaymentProof navigate={navigate} />
        </div>

        <section id="store-list" className={LAZY_SECTION}>
          <SectionTitle
            accent={en ? "Game" : "Danh sách"}
            rest={en ? "categories" : "game"}
            right={
              <span className="pb-0.5 font-mono text-[11px] text-slate-400">
                {t("st.count", { n: filteredGames.length })}
              </span>
            }
          />

          <div className="mb-4 flex gap-6 overflow-x-auto border-b border-slate-200 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {tabs.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`-mb-px shrink-0 border-b-2 px-0.5 pb-3 pt-1 text-[15px] transition ${
                    active
                      ? "border-orange-400 font-bold text-slate-900"
                      : "border-transparent font-medium text-slate-500"
                  }`}
                >
                  {t(tab.key)}
                  <span className="ml-1 text-xs text-slate-400">{tab.count}</span>
                </button>
              );
            })}
          </div>

          {filteredGames.length > 0 ? (
            <GameListGrid games={filteredGames} onSelect={handleGameClick} />
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-white py-12 text-center">
              <Search size={30} className="mx-auto mb-2 text-slate-300" />
              <p className="font-bold text-slate-700">{t("st.noGame")}</p>
            </div>
          )}
        </section>

        <div className={LAZY_SECTION}>
          <CardBanner navigate={navigate} />
        </div>

        <div className={LAZY_SECTION}>
          <StoreHistoryPreview />
        </div>
      </main>

      <BottomNav />

      <ScanAIIntroModal
        isOpen={showScanAI}
        onClose={handleCloseScanAI}
        description="Nxx315 Studio chính thức ra mắt giao diện Store mới. Tối ưu hóa nạp thẻ, thêm danh sách đề xuất các gói, hỗ trợ rút tiền qua Ngân hàng/MoMo/ZaloPay và theo dõi lịch sử giao dịch minh bạch theo thời gian thực."
        imageSrc={getImageUrl("store-preview.png")}
        buttonText="Đã hiểu"
      />
    </div>
  );
}
