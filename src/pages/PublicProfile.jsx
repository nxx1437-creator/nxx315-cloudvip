// src/pages/PublicProfile.jsx — hồ sơ của người khác: /u/:userId
// Giao diện "Hồ sơ thành tích" (bản mỏng): tiêu đề + tìm người dùng → thẻ hồ sơ →
// Chỉ số hoạt động → Phân bổ thu nhập → Bộ sưu tập huy hiệu.
// Nền có 2 chế độ TRẮNG / ĐEN theo chế độ giao diện của web (useTheme); có nút mặt trời/mặt trăng ngay trên trang để đổi nhanh.
// ID của người dùng = @username (vd @DucPhuc), không phải UUID. Tìm kiếm hiện danh sách thả xuống ngay dưới ô tìm.
// Nút "Tìm" luôn giữ nguyên chữ "Tìm" (không đổi thành "…" khi đang tìm) và dùng màu chủ đạo của web (accent).
// Thông báo "Đã copy ID" / "Đã copy liên kết" là thẻ nổi ở trên đầu (icon tick xanh + nội dung + nút X), giống web mẫu.
// Đầu trang dùng TopHeader bản mặc định (thanh xanh mint), không dùng bản "gh".
// Thẻ hồ sơ giống web mẫu: avatar to đè lên ảnh bìa, BÊN CẠNH avatar là tên + @username cùng một hàng, nhãn vai trò (Thành viên) ngay dưới tên.
// Ảnh bìa mờ dần về đúng màu nền thẻ ở mép dưới nên tên không bị ảnh bìa che.
// Hiệu năng: KHÔNG dùng backdrop-blur / blur toàn màn hình / bóng đổ lớn (rất nặng trên điện thoại).
// Riêng tư: hiện "Số dư hiện tại" (balance) trừ khi người dùng tắt ở Cài đặt → Quyền riêng tư (profiles.show_balance,
// server trả balance = null + balance_hidden = true); KHÔNG hiện lịch sử rút tiền.
// Danh sách theo dõi vẫn mở bằng /u/:userId?list=followers | following.
import React, { useEffect, useRef, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  Award,
  BadgeCheck,
  BarChart3,
  CalendarCheck,
  Check,
  CheckCircle2,
  Coins,
  Copy,
  Link2,
  Moon,
  Share2,
  Sun,
  Users,
  X,
} from "lucide-react";

import useSession from "../hooks/useSession.js";
import useTheme from "../hooks/useTheme.js";
import { supabase } from "../lib/supabaseClient.js";
import { getBadges } from "../lib/profileBadges.js";
import TopHeader from "../components/TopHeader.jsx";
import FollowList, { FollowCounts } from "../components/profile/FollowList.jsx";
import { GH_BTN, GH_INK, GH_LINE, GhTabs } from "../components/profile/GhProfile.jsx";
import { LbAvatar } from "./Leaderboard.jsx";
import { CosmeticEffect } from "../components/cosmetics/Cosmetics.jsx";

const fmt = (n) => Number(n || 0).toLocaleString("vi-VN");
const compact = (n) => {
  const v = Number(n || 0);
  if (v >= 1e6) return `${(v / 1e6).toFixed(1).replace(/\.0$/, "")}M`;
  if (v >= 1e3) return `${(v / 1e3).toFixed(1).replace(/\.0$/, "")}k`;
  return fmt(v);
};

// Bảng màu: tối = theo ảnh mẫu (thẻ gần đen, viền trắng 10%, vàng #fde047); sáng = thẻ trắng, viền xám nhạt, vàng đậm hơn cho dễ đọc
const CARD = "rounded-2xl border border-slate-200 bg-white dark:border-white/10 dark:bg-[#101216]";
const MUTED = "text-slate-500 dark:text-zinc-400";
const INK = "text-slate-900 dark:text-white";
const GOLD = "text-amber-600 dark:text-yellow-300";
const MONO = "font-mono tabular-nums";
const ICON_BOX =
  "flex shrink-0 items-center justify-center rounded-xl border border-amber-400/40 bg-amber-50 text-amber-600 dark:border-yellow-400/30 dark:bg-yellow-400/[0.06] dark:text-yellow-300";
const OUTLINE_BTN =
  "border border-slate-200 bg-slate-50 text-slate-800 dark:border-white/10 dark:bg-white/[0.03] dark:text-white";

const INCOME = [
  { key: "tasks", label: "Vượt link", color: "bg-yellow-400" },
  { key: "bonus", label: "Thưởng mốc & sự kiện", color: "bg-sky-400" },
  { key: "checkin", label: "Điểm danh", color: "bg-emerald-500" },
  { key: "minigame", label: "Mini game", color: "bg-violet-400" },
  { key: "other", label: "Khác", color: "bg-orange-500" },
];

function roleLabel(d) {
  if (d.role === "admin") return "Quản trị viên";
  if (d.role === "moderator") return "Điều hành viên";
  if (d.is_official) return "Chính thức";
  return "Thành viên";
}

function InfoRow({ label, children }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 dark:border-white/10 dark:bg-white/[0.02]">
      <span className={`text-[13.5px] ${MUTED}`}>{label}</span>
      <span className={`min-w-0 truncate text-right text-[14px] font-semibold ${INK}`}>{children}</span>
    </div>
  );
}

function SectionTitle({ icon: Icon, children, hint }) {
  return (
    <div className="mb-2.5 flex items-center justify-between gap-2 px-0.5">
      <h2 className={`flex items-center gap-2 text-[18px] font-bold ${INK}`}>
        <Icon size={18} className="text-amber-500 dark:text-yellow-300" />
        {children}
      </h2>
      {hint && <span className={`text-[12px] ${MUTED}`}>{hint}</span>}
    </div>
  );
}

function StatCard({ title, value, unit, icon: Icon, children }) {
  return (
    <div className={`${CARD} relative px-4 py-3.5`}>
      <span className={`${ICON_BOX} absolute right-3.5 top-3.5 h-10 w-10`}>
        <Icon size={18} />
      </span>
      <p className={`text-[13px] ${MUTED}`}>{title}</p>
      <p className={`mt-1.5 flex items-baseline gap-1.5 ${INK}`}>
        <span className={`text-[28px] font-semibold leading-none ${MONO}`}>{value}</span>
        <span className={`text-[12.5px] ${MONO} ${MUTED}`}>{unit}</span>
      </p>
      <p className={`mt-2 text-[12.5px] ${MUTED}`}>{children}</p>
    </div>
  );
}

const B = ({ children }) => <b className={`font-semibold ${INK}`}>{children}</b>;

export default function PublicProfile() {
  const { userId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { session } = useSession();
  const { themeMode, setThemeMode } = useTheme();
  const rawList = searchParams.get("list");
  const list = rawList === "followers" || rawList === "following" ? rawList : null;
  const inList = !!list;
  const listRef = useRef(null);
  const searchRef = useRef(null);
  const toastTimer = useRef(null);

  // đang ở nền đen hay trắng (chế độ "theo hệ thống" thì hỏi trình duyệt)
  const isDark =
    themeMode === "dark" ||
    (themeMode === "system" &&
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-color-scheme: dark)").matches);

  const [data, setData] = useState(undefined); // undefined = đang tải, null = không có
  // null = chưa tải được / server chưa hỗ trợ theo dõi (khi đó ẩn nút, không làm hỏng trang)
  const [follow, setFollow] = useState(null);
  const [followBusy, setFollowBusy] = useState(false);
  const [badgeFilter, setBadgeFilter] = useState("all");
  const [toast, setToast] = useState(null); // { title, detail, ok } — thẻ thông báo nổi ở trên đầu

  // tìm người dùng
  const [q, setQ] = useState("");
  const [results, setResults] = useState(null); // null = chưa tìm
  const [searching, setSearching] = useState(false);
  const [openDrop, setOpenDrop] = useState(false);

  useEffect(() => {
    if (!userId) return;
    // trang của chính mình thì chuyển sang /profile; riêng danh sách theo dõi của mình thì vẫn mở ở đây
    if (session?.user?.id === userId && !inList) {
      navigate("/profile", { replace: true, state: { screen: "profile" } });
      return;
    }
    let alive = true;
    setData(undefined);
    setFollow(null);
    setBadgeFilter("all");
    setQ("");
    setResults(null);
    setOpenDrop(false);
    (async () => {
      const [prof, fol] = await Promise.all([
        supabase.rpc("get_public_profile", { p_user_id: userId }),
        supabase.rpc("get_follow_info", { p_user_id: userId }),
      ]);
      if (!alive) return;
      setData(prof.error ? null : prof.data);
      setFollow(fol.error || !fol.data ? null : fol.data);
    })();
    return () => {
      alive = false;
    };
  }, [userId, session?.user?.id]);

  // gợi ý khi gõ (chờ 300ms sau lần gõ cuối); gõ "@DucPhuc" hay "DucPhuc" đều được
  useEffect(() => {
    const term = q.trim().replace(/^@+/, "");
    if (term.length < 2) {
      setResults(null);
      setSearching(false);
      return undefined;
    }
    let alive = true;
    setSearching(true);
    const t = setTimeout(async () => {
      const { data: rows, error } = await supabase.rpc("search_public_profiles", { p_query: term });
      if (!alive) return;
      setResults(error ? [] : Array.isArray(rows) ? rows : []);
      setSearching(false);
    }, 300);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [q]);

  // bấm ra ngoài thì đóng danh sách thả xuống
  useEffect(() => {
    if (!openDrop) return undefined;
    const onDown = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) setOpenDrop(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [openDrop]);

  // dọn bộ đếm giờ của thông báo khi rời trang
  useEffect(() => () => clearTimeout(toastTimer.current), []);

  const goUser = (id) => {
    setQ("");
    setResults(null);
    setOpenDrop(false);
    navigate(`/u/${id}`);
  };
  const submitSearch = async (e) => {
    e.preventDefault();
    const term = q.trim().replace(/^@+/, "");
    if (term.length < 2) return;
    if (results && results.length) return goUser(results[0].id);
    setSearching(true);
    const { data: rows } = await supabase.rpc("search_public_profiles", { p_query: term });
    setSearching(false);
    const arr = Array.isArray(rows) ? rows : [];
    if (arr.length) goUser(arr[0].id);
    else {
      setResults([]);
      setOpenDrop(true);
    }
  };

  // mở danh sách (hoặc chuyển tab Người theo dõi / Đang theo dõi) thì tự cuộn thẳng xuống phần danh sách
  const hasData = !!data;
  useEffect(() => {
    if (!list || !hasData) return undefined;
    const id = requestAnimationFrame(() => listRef.current?.scrollIntoView({ block: "start" }));
    return () => cancelAnimationFrame(id);
  }, [list, hasData]);

  // Theo dõi / Bỏ theo dõi: đổi ngay, lỗi thì trả về như cũ.
  const applyFollow = async (want) => {
    if (!follow || followBusy || !!follow.is_following === want) return;
    const prev = follow;
    setFollowBusy(true);
    setFollow({
      ...prev,
      is_following: want,
      followers: Math.max(0, Number(prev.followers || 0) + (want ? 1 : -1)),
    });
    const { data: r, error } = await supabase.rpc("set_follow", { p_user_id: userId, p_follow: want });
    if (error || !r) setFollow(prev);
    else setFollow((cur) => ({ ...cur, is_following: r.is_following, followers: r.followers }));
    setFollowBusy(false);
  };

  const closeToast = () => {
    clearTimeout(toastTimer.current);
    setToast(null);
  };
  const flash = (title, detail = "", ok = true) => {
    clearTimeout(toastTimer.current);
    setToast({ title, detail, ok });
    toastTimer.current = setTimeout(() => setToast(null), 2500);
  };
  // title: dòng trên ("Đã copy ID:"), detail: nội dung vừa copy (hiện ở dòng dưới)
  const copyText = async (text, title, detail = text) => {
    try {
      await navigator.clipboard.writeText(text);
      flash(title, detail);
    } catch {
      flash("Không copy được", "", false);
    }
  };
  const share = async () => {
    const url = `${window.location.origin}/u/${userId}`;
    try {
      if (navigator.share) await navigator.share({ title: data?.name || "Hồ sơ", url });
      else await copyText(url, "Đã copy liên kết:", url);
    } catch {
      /* người dùng huỷ chia sẻ */
    }
  };

  const openList = (kind) => setSearchParams({ list: kind });
  const back = () => {
    if (inList) return navigate(`/u/${userId}`, { replace: true });
    return window.history.length > 1 ? navigate(-1) : navigate("/leaderboard");
  };

  const listTabs = [
    { id: "followers", label: "Người theo dõi" },
    { id: "following", label: "Đang theo dõi" },
  ];

  // ----- dữ liệu hiển thị -----
  const d = data || {};
  const handle = d.username ? `@${d.username}` : ""; // "ID" của người dùng
  const lifetime = Number(d.lifetime_coins || 0);
  // số dư hiện tại: server trả null khi người dùng đã tắt trong Quyền riêng tư
  const balanceHidden = d.balance_hidden === true || d.balance === null || d.balance === undefined;
  const joinedDays = d.joined_at ? Math.max(0, Math.floor((Date.now() - new Date(d.joined_at).getTime()) / 864e5)) : 0;
  const income = d.income || {};
  const incomeTotal = INCOME.reduce((s, x) => s + Number(income[x.key] || 0), 0);
  const allBadges = data ? getBadges(data) : [];
  const shownBadges = allBadges.filter((b) =>
    badgeFilter === "earned" ? b.earned : badgeFilter === "locked" ? !b.earned : true
  );
  const earnedCount = allBadges.filter((b) => b.earned).length;
  const filters = [
    { id: "all", label: `Tất cả (${allBadges.length})` },
    { id: "earned", label: `Đã mở (${earnedCount})` },
    { id: "locked", label: `Chưa mở (${allBadges.length - earnedCount})` },
  ];
  const dropVisible = openDrop && results !== null && q.trim().replace(/^@+/, "").length >= 2;

  /* ---------- Tiêu đề + thanh tìm kiếm ---------- */
  const searchBlock = (
    <div className="px-4 pt-4">
      <h1 className={`text-[24px] font-bold leading-tight tracking-tight ${INK}`}>Hồ Sơ Thành Tích</h1>
      <p className={`mt-1 text-[13.5px] leading-snug ${MUTED}`}>
        Khám phá chỉ số cày link và thành tích trên Nxx315 Studio.
      </p>

      <div className="mt-3 flex items-center justify-end gap-2">
        {/* đổi nhanh nền trắng / đen (lưu vào tài khoản như ở phần Giao diện) */}
        <button
          type="button"
          onClick={() => setThemeMode(isDark ? "light" : "dark")}
          aria-label={isDark ? "Chuyển sang nền trắng" : "Chuyển sang nền đen"}
          className={`flex h-9 w-9 items-center justify-center rounded-xl active:scale-95 ${OUTLINE_BTN}`}
        >
          {isDark ? <Sun size={16} /> : <Moon size={16} />}
        </button>
        <button
          type="button"
          onClick={() => navigate("/profile", { state: { screen: "profile" } })}
          className={`rounded-xl px-3.5 py-1.5 text-[13.5px] font-semibold active:scale-[0.98] ${OUTLINE_BTN}`}
        >
          Hồ sơ của tôi
        </button>
      </div>

      {/* thanh tìm kiếm mỏng + danh sách thả xuống đè lên nội dung bên dưới */}
      <div ref={searchRef} className="relative z-30 mt-2.5">
        <form
          onSubmit={submitSearch}
          className={`flex items-center gap-2 rounded-full border bg-white p-1 pl-4 dark:bg-[#101216] ${
            dropVisible || q ? "border-accent-500" : "border-slate-200 dark:border-white/10"
          }`}
        >
          <input
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setOpenDrop(true);
            }}
            onFocus={() => setOpenDrop(true)}
            placeholder="Tìm username…"
            aria-label="Tìm người dùng"
            autoComplete="off"
            autoCapitalize="none"
            className={`min-w-0 flex-1 bg-transparent py-1 text-[14px] outline-none placeholder:text-slate-400 dark:placeholder:text-zinc-500 ${INK}`}
          />
          {/* chữ luôn là "Tìm", không đổi khi đang tìm; màu theo màu chủ đạo của web; gõ chưa đủ 2 ký tự thì bấm không làm gì */}
          <button
            type="submit"
            className="shrink-0 rounded-full bg-accent-500 px-4 py-1.5 text-[13.5px] font-bold text-white active:scale-95"
          >
            Tìm
          </button>
        </form>

        {dropVisible && (
          <div className="absolute left-0 right-0 top-full mt-2 max-h-[26rem] overflow-y-auto rounded-2xl border border-accent-500/60 bg-white dark:bg-[#101216]">
            {results.length === 0 ? (
              !searching && <p className={`px-4 py-4 text-[13.5px] ${MUTED}`}>Không tìm thấy người dùng phù hợp.</p>
            ) : (
              results.map((u) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => goUser(u.id)}
                  className="flex w-full items-center gap-3 border-b border-slate-100 px-4 py-2.5 text-left last:border-b-0 active:bg-slate-50 dark:border-white/10 dark:active:bg-white/5"
                >
                  <LbAvatar src={u.avatar_url} name={u.name} size="h-10 w-10" />
                  <span className="min-w-0 flex-1">
                    <span className={`flex items-center gap-1.5 text-[15px] font-semibold leading-tight ${INK}`}>
                      <span className="truncate">{u.name}</span>
                      {u.is_verified && <BadgeCheck size={14} className="shrink-0 text-sky-500" />}
                    </span>
                    <span className={`block truncate text-[12.5px] ${MONO} ${MUTED}`}>@{u.username}</span>
                  </span>
                  <span className={`shrink-0 text-[13px] font-semibold ${MONO} ${GOLD}`}>
                    {compact(u.lifetime_coins)}
                  </span>
                </button>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );

  const overview = data && (
    <div className="space-y-5 px-4 pt-4">
      {/* ===== Thẻ hồ sơ ===== */}
      <section className={`${CARD} relative overflow-hidden`}>
        {/* ảnh bìa mờ dần xuống đúng màu nền của thẻ nên liền mạch, không có mép cứng */}
        <div className="relative h-28 bg-slate-200 dark:bg-zinc-800">
          {d.cover_url && (
            <img
              src={d.cover_url}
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
          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-white dark:to-[#101216]" />
          {/* lớp mờ thêm ở mép dưới: về đúng màu thẻ để tên đứng cạnh avatar luôn dễ đọc */}
          <div className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-white to-transparent dark:from-[#101216]" />
        </div>

        <div className="px-4 pb-4">
          {/* giống web mẫu: avatar đè lên ảnh bìa, BÊN CẠNH là tên + @username cùng hàng, nhãn vai trò ngay dưới (relative z-10 để nổi trên ảnh bìa) */}
          <div className="relative z-10 -mt-10 flex items-start gap-3.5">
            <LbAvatar
              src={d.avatar_url}
              name={d.name}
              size="h-[80px] w-[80px]"
              text="text-2xl"
              ring="ring-[3px] ring-white dark:ring-[#101216]"
              userId={userId}
              frameW={4}
            />
            <div className="min-w-0 flex-1 pt-[30px]">
              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0">
                <h2 className={`flex min-w-0 max-w-full items-center gap-1.5 text-[21px] font-bold leading-tight ${INK}`}>
                  <span className="truncate">{d.name}</span>
                  {d.is_verified === true && <BadgeCheck size={18} className="shrink-0 text-sky-500" />}
                </h2>
                {handle && <span className={`min-w-0 max-w-full truncate text-[13px] ${MONO} ${MUTED}`}>{handle}</span>}
              </div>
              <span className="mt-1.5 inline-block rounded-full border border-sky-300 bg-sky-50 px-3 py-0.5 text-[12.5px] font-semibold text-sky-700 dark:border-sky-400/40 dark:bg-sky-400/10 dark:text-sky-300">
                {roleLabel(d)}
              </span>
            </div>
          </div>

          {d.headline && <p className="mt-2.5 text-[13.5px] text-slate-600 dark:text-zinc-300">{d.headline}</p>}

          <div className="mt-3.5 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => copyText(handle || userId, "Đã copy ID:")}
              className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-[14px] font-semibold active:scale-[0.98] ${OUTLINE_BTN}`}
            >
              <Copy size={16} /> Copy ID
            </button>
            <button
              type="button"
              onClick={share}
              className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-[14px] font-semibold active:scale-[0.98] ${OUTLINE_BTN}`}
            >
              <Share2 size={16} /> Chia sẻ
            </button>
          </div>

          {follow && (
            <div className="mt-3 space-y-3">
              <FollowCounts followers={follow.followers} following={follow.following} onOpen={openList} />
              <button
                type="button"
                onClick={() => applyFollow(!follow.is_following)}
                disabled={followBusy}
                className={`${GH_BTN} w-full !transition-none active:!scale-100`}
              >
                {follow.is_following ? "Bỏ theo dõi" : "Theo dõi"}
              </button>
            </div>
          )}

          <div className="mt-3.5 space-y-2">
            <InfoRow label="Số dư hiện tại">
              {balanceHidden ? (
                <span className={`text-[13px] font-medium ${MUTED}`}>Đã ẩn</span>
              ) : (
                <span className={`${MONO} ${GOLD}`}>{fmt(d.balance)} Coin</span>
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
          </div>
        </div>
        {/* hiệu ứng hồ sơ đang dùng: giống hệt phần "Xem trước" ở trang Tùy chỉnh hồ sơ */}
        <CosmeticEffect userId={userId} count={16} />
      </section>

      {/* ===== Chỉ số hoạt động ===== */}
      <section>
        <SectionTitle icon={BarChart3} hint="1 Coin ≈ 1đ">
          Chỉ số hoạt động
        </SectionTitle>
        <div className="space-y-2.5">
          <div className="relative overflow-hidden rounded-2xl border border-amber-400/50 bg-amber-50 px-4 py-3.5 dark:border-yellow-400/30 dark:bg-yellow-400/[0.05]">
            <span className={`${ICON_BOX} absolute right-3.5 top-3.5 h-10 w-10 !bg-white dark:!bg-yellow-400/[0.06]`}>
              <Coins size={18} />
            </span>
            <p className={`text-[13px] ${MUTED}`}>Tổng Coin tích lũy</p>
            <p className="mt-1.5 flex items-baseline gap-1.5">
              <span className={`text-[34px] font-semibold leading-none ${MONO} ${GOLD}`}>{compact(lifetime)}</span>
              <span className={`text-[14px] font-semibold ${MONO} ${GOLD}`}>Coin</span>
            </p>
            <p className={`mt-2 text-[12.5px] ${MUTED}`}>
              ≈ {fmt(lifetime)}đ • {fmt(d.tasks_done)} lượt hoàn thành
            </p>
          </div>

          <StatCard title="Nhiệm vụ vượt link" value={fmt(d.tasks_done)} unit="link" icon={Link2}>
            Hôm nay: <B>{fmt(d.tasks_today)}</B> • Tuần: <B>{fmt(d.tasks_week)}</B> • Tháng: <B>{fmt(d.tasks_month)}</B>
          </StatCard>

          <StatCard title="Điểm danh hằng ngày" value={fmt(d.checkin_days)} unit="ngày" icon={CalendarCheck}>
            Chuỗi hiện tại: <B>{fmt(d.streak_days)}</B> • Kỷ lục: <B>{fmt(d.streak_record)}</B>
          </StatCard>

          <StatCard title="Mạng lưới bạn bè" value={fmt(d.referrals_count)} unit="người" icon={Users}>
            Kiếm <B>{fmt(d.earned_week)}</B> Coin trong 7 ngày • <B>{fmt(d.earned_month)}</B> Coin trong 30 ngày
          </StatCard>
        </div>
      </section>

      {/* ===== Phân bổ nguồn thu nhập ===== */}
      <section className={`${CARD} px-4 py-3.5`}>
        <div className="flex items-baseline justify-between gap-2">
          <h2 className={`text-[16px] font-bold ${INK}`}>Phân bổ nguồn thu nhập</h2>
          <span className={`text-[12px] ${MUTED}`}>
            Tổng: <b className={`font-semibold ${MONO} ${GOLD}`}>{fmt(incomeTotal)}</b>
          </span>
        </div>
        {incomeTotal > 0 ? (
          <>
            <div className="mt-3 flex h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-white/10">
              {INCOME.map((x) => {
                const v = Number(income[x.key] || 0);
                return v > 0 ? (
                  <span key={x.key} className={x.color} style={{ width: `${(v / incomeTotal) * 100}%` }} />
                ) : null;
              })}
            </div>
            <ul className="mt-3 space-y-2">
              {INCOME.filter((x) => Number(income[x.key] || 0) > 0).map((x) => {
                const v = Number(income[x.key] || 0);
                return (
                  <li key={x.key} className="flex flex-wrap items-center gap-x-2 text-[13.5px]">
                    <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${x.color}`} />
                    <span className={MUTED}>{x.label}:</span>
                    <b className={`font-semibold ${INK} ${MONO}`}>{compact(v)}</b>
                    <span className={`text-[12.5px] ${MUTED}`}>({((v / incomeTotal) * 100).toFixed(1)}%)</span>
                  </li>
                );
              })}
            </ul>
          </>
        ) : (
          <p className={`mt-3 text-[13.5px] ${MUTED}`}>Chưa có dữ liệu thu nhập.</p>
        )}
      </section>

      {/* ===== Bộ sưu tập huy hiệu ===== */}
      <section>
        <SectionTitle icon={Award}>Bộ sưu tập huy hiệu</SectionTitle>
        <div className="mb-2.5 flex flex-wrap gap-2">
          {filters.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setBadgeFilter(f.id)}
              className={`rounded-full border px-3 py-1 text-[13px] font-semibold ${
                badgeFilter === f.id
                  ? "border-yellow-400 bg-yellow-400/10 text-amber-700 dark:text-yellow-300"
                  : "border-slate-200 bg-white text-slate-600 dark:border-white/10 dark:bg-[#101216] dark:text-zinc-300"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="space-y-2.5">
          {shownBadges.map((b) => {
            const pct = Math.min(100, Math.round((Math.min(b.cur, b.goal) / b.goal) * 100));
            return (
              <div
                key={b.id}
                className={`flex gap-3 rounded-2xl border px-3.5 py-3 ${
                  b.earned
                    ? "border-amber-400/50 bg-amber-50/60 dark:border-yellow-400/30 dark:bg-yellow-400/[0.04]"
                    : "border-slate-200 bg-white dark:border-white/10 dark:bg-[#101216]"
                }`}
              >
                <span
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${
                    b.earned
                      ? "border-amber-400/40 bg-white text-amber-600 dark:border-yellow-400/30 dark:bg-yellow-400/[0.06] dark:text-yellow-300"
                      : "border-slate-200 bg-slate-50 text-slate-400 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-500"
                  }`}
                >
                  <b.Icon size={20} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className={`text-[15.5px] font-semibold leading-snug ${INK}`}>{b.name}</p>
                  <p className={`text-[12.5px] ${MUTED}`}>{b.desc}</p>
                  {b.earned ? (
                    <p className="mt-1.5 flex items-center gap-1.5 text-[13px] font-semibold text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 size={15} /> Đã mở khóa
                    </p>
                  ) : (
                    <div className="mt-2">
                      <div className="h-1 overflow-hidden rounded-full bg-slate-100 dark:bg-white/10">
                        <div className="h-full rounded-full bg-yellow-400" style={{ width: `${pct}%` }} />
                      </div>
                      <p className={`mt-1 text-[12px] ${MONO} ${MUTED}`}>
                        {fmt(Math.min(b.cur, b.goal))}/{fmt(b.goal)}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#f6f8fa] pb-12 dark:bg-[#08090c]">
      <TopHeader />

      {/* thẻ thông báo nổi giống web mẫu: icon tick xanh + nội dung 2 dòng + nút X; nằm đè lên đầu trang, tự tắt sau 2,5 giây */}
      {toast && (
        <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 top-3 z-[60] px-3">
          <div
            className={`pointer-events-auto mx-auto flex max-w-md items-center gap-3 rounded-2xl border px-3.5 py-3 ${CARD}`}
          >
            <span
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                toast.ok ? "bg-emerald-500/15" : "bg-rose-500/15"
              }`}
            >
              <span
                className={`flex h-6 w-6 items-center justify-center rounded-full ${
                  toast.ok ? "bg-emerald-500" : "bg-rose-500"
                }`}
              >
                {toast.ok ? (
                  <Check size={14} strokeWidth={3} className="text-white" />
                ) : (
                  <X size={14} strokeWidth={3} className="text-white" />
                )}
              </span>
            </span>
            <div className="min-w-0 flex-1">
              <p className={`text-[14.5px] font-semibold leading-snug ${INK}`}>{toast.title}</p>
              {toast.detail && (
                <p className={`break-all text-[14.5px] font-semibold leading-snug ${INK} ${MONO}`}>{toast.detail}</p>
              )}
            </div>
            <button
              type="button"
              onClick={closeToast}
              aria-label="Đóng thông báo"
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${MUTED}`}
            >
              <X size={18} />
            </button>
          </div>
        </div>
      )}

      {/* thanh quay lại chỉ có ở trang danh sách theo dõi; trang hồ sơ thường không thêm gì (đã có nút Back của máy) */}
      {inList && (
        <div className="sticky top-[64px] z-20 bg-[#f6f8fa] dark:bg-[#08090c]">
          <GhTabs
            tabs={data ? listTabs : []}
            value={list}
            onChange={(id) => setSearchParams({ list: id }, { replace: true })}
            leading={
              <button
                onClick={back}
                aria-label="Quay lại"
                className={`flex w-12 shrink-0 items-center justify-center py-3 ${GH_INK}`}
              >
                <ArrowLeft size={20} />
              </button>
            }
          />
        </div>
      )}

      <main className="mx-auto max-w-md md:max-w-3xl">
        {!inList && searchBlock}

        {data === undefined && <div className="m-4 h-80 animate-pulse rounded-2xl bg-slate-200 dark:bg-white/5" />}

        {data === null && (
          <div className="px-6 py-16 text-center">
            <p className={`text-[17px] font-semibold ${GH_INK}`}>Không tìm thấy người dùng</p>
            <p className="mt-1 text-[13.5px] text-slate-500">Tài khoản này không tồn tại hoặc không còn hiển thị.</p>
            <button onClick={back} className="mt-5 rounded-md bg-accent-500 px-6 py-2.5 text-[14px] font-semibold text-white">
              Quay lại
            </button>
          </div>
        )}

        {/* TRANG DANH SÁCH: hồ sơ ở trên, danh sách (hoặc thông báo trống) ở dưới; mở ra là tự cuộn xuống đây */}
        {inList && data && (
          <>
            {overview}
            {/* scroll-mt = chiều cao TopHeader (64px) + thanh trên (48px) để danh sách không bị che */}
            <div ref={listRef} className={`mt-6 scroll-mt-[116px] border-t ${GH_LINE}`}>
              <FollowList
                key={`${userId}-${list}`}
                userId={userId}
                kind={list}
                meId={session?.user?.id}
                ownerName={data.name}
              />
            </div>
          </>
        )}

        {!inList && data && overview}
      </main>
    </div>
  );
}
