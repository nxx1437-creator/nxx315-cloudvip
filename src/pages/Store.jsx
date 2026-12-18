import React, { lazy, Suspense, useMemo, useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Search, Banknote, ChevronRight } from "lucide-react";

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
import SaleBanner from "../components/store/SaleBanner.jsx";

import useProfile from "../hooks/useProfile.js";
import useStoreRanking, {
  gameKeyOf,
  trackStoreGameView,
} from "../hooks/useStoreRanking.js";
import { trackGameView, getImageUrl } from "../lib/storeData.js";
import { saleActive } from "../lib/pricing.js";
import { useI18n } from "../i18n/index.js";

// Khung Rút tiền chỉ tải khi người dùng bấm mở
const WithdrawModal = lazy(() => import("../components/withdraw/WithdrawModal.jsx"));

// Tắt hiệu ứng làm mờ nền (backdrop-filter) trên trang Store cho đỡ giật khi cuộn.
// Vì bỏ làm mờ nên thanh đầu và thanh dưới phải đặc (không để trong suốt),
// nếu không chữ phía sau sẽ lộ xuyên qua.
// Giao diện đen (html.dark) cần màu đặc riêng, nếu không thanh đầu/thanh dưới vẫn trắng
// và chữ "Nxx315", biểu tượng bị chìm.
const FAST_CSS = `.store-fast header,.store-fast nav,.store-fast [class*="backdrop-blur"]{-webkit-backdrop-filter:none!important;backdrop-filter:none!important}
.store-fast header.sticky{background-color:#eefaf7!important}
.store-fast nav.fixed.bottom-3>div{background-color:#fff!important}
html.dark .store-fast header.sticky{background-color:#0b1120!important}
html.dark .store-fast nav.fixed.bottom-3>div{background-color:#111827!important;border-color:rgba(255,255,255,.12)!important}`;

// Các khối nằm dưới màn hình: trình duyệt bỏ qua vẽ cho tới khi cuộn đến gần
const LAZY_SECTION =
  "[content-visibility:auto] [contain-intrinsic-size:auto_640px]";

// Từ khóa phụ để tìm được theo tên gói (gõ "robux", "kim cuong"... vẫn ra đúng game)
const KEYWORDS = {
  "/store/roblox": "roblox robux game pass",
  "/store/play-together": "play together thoi vang",
  "/store/lien-quan": "lien quan quan huy qh",
  "/store/free-fire": "free fire kim cuong kc",
  "/store/fc-mobile": "fc mobile fc points",
  "/store/valorant": "valorant vp points",
  "/store/pubg-mobile": "pubg uc",
};

// Bỏ dấu tiếng Việt + chữ thường để so khớp
const norm = (s) =>
  String(s || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase();

export default function Store() {
  const { t, lang } = useI18n();
  const en = lang === "en";
  const navigate = useNavigate();
  const { profile } = useProfile();
  const [activeTab, setActiveTab] = useState("all");
  const [query, setQuery] = useState("");
  const [showWithdraw, setShowWithdraw] = useState(false);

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

  const filteredGames = useMemo(
    () =>
      games.filter((game) =>
        activeTab === "all"
          ? true
          : activeTab === "hot"
          ? game.hot
          : game.category === activeTab
      ),
    [games, activeTab]
  );

  // Khi gõ vào ô tìm kiếm: hiện kết quả ngay dưới ô tìm kiếm
  const q = norm(query.trim());
  const searching = q.length > 0;
  const searchResults = useMemo(() => {
    if (!q) return [];
    return games.filter((g) =>
      norm(`${g.name} ${g.path} ${KEYWORDS[g.path] || ""}`).includes(q)
    );
  }, [games, q]);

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
      {/* Đang khuyến mãi Giáng Sinh: ẩn con mèo, hiện banner đếm ngược.
          Hết khuyến mãi (xem SALE_END_MS trong lib/pricing.js) thì con mèo hiện lại. */}
      {saleActive() ? (
        <SaleBanner />
      ) : (
        <StoreHero value={query} onChange={setQuery} />
      )}

      <main className="mx-auto max-w-5xl space-y-8 px-4 py-4">
        {searching ? (
          <section>
            <p className="mb-3 text-sm text-slate-500">
              {searchResults.length} kết quả cho{" "}
              <span className="font-bold text-slate-900">“{query.trim()}”</span>
            </p>
            {searchResults.length > 0 ? (
              <GameListGrid games={searchResults} onSelect={handleGameClick} />
            ) : (
              <div className="rounded-2xl border border-slate-200 bg-white py-12 text-center">
                <Search size={30} className="mx-auto mb-2 text-slate-300" />
                <p className="font-bold text-slate-700">{t("st.noGame")}</p>
              </div>
            )}
          </section>
        ) : (
          <>
            {/* Rút xu thành tiền: mở khung trượt ngay trên trang Cửa hàng */}
            <button
              type="button"
              onClick={() => setShowWithdraw(true)}
              className="-mb-2 flex w-full items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 text-left shadow-sm transition active:scale-[0.99]"
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <Banknote size={22} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-extrabold">Rút xu thành tiền</span>
                <span className="block truncate text-[12.5px] text-slate-500">
                  MoMo, ZaloPay hoặc ngân hàng · duyệt trong 24 giờ
                </span>
              </span>
              <ChevronRight size={20} className="shrink-0 text-slate-400" />
            </button>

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
                      <span className="ml-1 text-xs text-slate-400">
                        {tab.count}
                      </span>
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
          </>
        )}
      </main>

      <BottomNav />

      {showWithdraw && (
        <Suspense fallback={null}>
          <WithdrawModal onClose={() => setShowWithdraw(false)} />
        </Suspense>
      )}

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
