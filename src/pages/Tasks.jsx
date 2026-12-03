import React, { useMemo, useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  Search,
  Flame,
  ListChecks,
  History,
  Globe,
  CheckCircle2,
  XCircle,
  Loader2,
  TrendingUp,
  LayoutGrid,
} from "lucide-react";
import useSession from "../hooks/useSession.js";
import useProfile from "../hooks/useProfile.js";
import useTasks from "../hooks/useTasks.js";
import BottomNav from "../components/BottomNav.jsx";
import TopHeader from "../components/TopHeader.jsx";
import IpBlockedScreen from "../components/tasks/IpBlockedScreen.jsx";
import TaskvnFrame from "../components/tasks/TaskvnFrame.jsx";
import { EmptyState } from "../components/tasks/TaskParts.jsx";
import {
  TCard,
  Pill,
  SectionTitle,
  FilterChip,
  MainTaskCard,
  TaskSkeleton,
  NO_SCROLLBAR,
} from "../components/tasks/TaskUi.jsx";
import { supabase } from "../lib/supabaseClient.js";
import {
  SUPABASE_URL,
  SUPABASE_ANON_KEY,
  generateFingerprint,
} from "../lib/taskHelpers.js";
import { useI18n } from "../i18n/index.js";

// Nhà cung cấp luôn nằm cuối danh sách, theo đúng thứ tự trong mảng này (bỏ khỏi mảng để xếp lại theo thưởng)
const PIN_LAST = ["LAYMA", "TASKDAILY"];

// Nhà cung cấp được ghim lên đầu danh sách, theo đúng thứ tự trong mảng này
const PIN_FIRST = ["LINK4M", "TRAFFICHUB"];

const SLOW_MS = 6000; // sau 6s báo "đang chậm"
const TIMEOUT_MS = 25000; // sau 25s báo không lấy được link

// Nhà cung cấp tự báo lượt về máy chủ (callback): trang này chỉ theo dõi rồi đưa người dùng quay lại
const SERVER_CREDIT_PROVIDERS = ["TRAFFICHUB"];
const WATCH_INTERVAL_MS = 3000;
const WATCH_MAX_MS = 30 * 60 * 1000;

const PIN_KEY = "tasks_pinned";

export default function Tasks() {
  const { t, lang } = useI18n();
  const en = lang === "en";
  const L = (vi, e) => (en ? e : vi);
  const navigate = useNavigate();
  const { session } = useSession();
  const user = session?.user;
  const { profile } = useProfile();
  const { tasks, loading, reload } = useTasks(user?.id);

  // all = cả hai mục, main = nhiệm vụ chính, hot = chỉ nhiệm vụ hot, offer = Offerwall (Taskvn)
  const [filter, setFilter] = useState("all");
  const [sort, setSort] = useState("default");
  const [query, setQuery] = useState("");
  const [offerOpen, setOfferOpen] = useState(false);
  const [startingTaskId, setStartingTaskId] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [slowNotice, setSlowNotice] = useState(false);
  const [toast, setToast] = useState(null);
  const [ipBlocked, setIpBlocked] = useState(null);
  const [checkingIp, setCheckingIp] = useState(true);
  const [userLevel, setUserLevel] = useState(null);
  const [readyLink, setReadyLink] = useState(null); // { url, task } khi trình duyệt chặn tự mở tab
  const [pinned, setPinned] = useState(() => {
    try {
      const v = JSON.parse(localStorage.getItem(PIN_KEY) || "[]");
      return Array.isArray(v) ? v : [];
    } catch {
      return [];
    }
  });

  const toastTimer = useRef(null);
  const lastReloadRef = useRef(0);
  const popupRef = useRef(null);
  const runIdRef = useRef(0);
  const watchRef = useRef(null);

  const showToast = (message, type = "success") => {
    setToast({ message, type });
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(
      () => setToast(null),
      type === "error" ? 6000 : 3500
    );
  };

  useEffect(() => () => clearTimeout(toastTimer.current), []);

  const togglePin = (id) => {
    setPinned((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      try {
        localStorage.setItem(PIN_KEY, JSON.stringify(next));
      } catch {
        /* bỏ qua */
      }
      return next;
    });
  };

  const stopWatch = () => {
    if (watchRef.current) {
      clearInterval(watchRef.current);
      watchRef.current = null;
    }
  };

  // Dừng theo dõi khi rời trang
  useEffect(() => () => stopWatch(), []);

  // Kiểm tra IP + fingerprint chạy NGẦM (không chặn danh sách)
  useEffect(() => {
    if (!user?.id) return;
    let alive = true;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);

    const checkIp = async () => {
      setCheckingIp(true);
      try {
        const {
          data: { session: s },
        } = await supabase.auth.getSession();
        if (!s?.access_token) return;

        let fingerprint = localStorage.getItem("device_fingerprint");
        if (!fingerprint) {
          fingerprint = generateFingerprint();
          localStorage.setItem("device_fingerprint", fingerprint);
        }

        const res = await fetch(`${SUPABASE_URL}/functions/v1/log-ip`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${s.access_token}`,
            apikey: SUPABASE_ANON_KEY,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ fingerprint }),
          signal: controller.signal,
        });
        const data = await res.json();
        if (!alive) return;

        if (data.allowed === false) {
          setIpBlocked({ reason: data.reason, can_appeal: data.can_appeal });
        } else {
          setIpBlocked(null);
        }
      } catch (err) {
        console.error("Check IP error:", err);
      } finally {
        clearTimeout(timeout);
        if (alive) setCheckingIp(false);
      }
    };

    checkIp();
    return () => {
      alive = false;
      clearTimeout(timeout);
      controller.abort();
    };
  }, [user?.id]);

  // Level + ưu đãi
  useEffect(() => {
    if (!user?.id) return;
    (async () => {
      try {
        const { data, error } = await supabase.rpc("get_user_level", {
          p_user_id: user.id,
        });
        if (error) throw error;
        if (data) setUserLevel(data);
      } catch (err) {
        console.error("Load level error:", err);
      }
    })();
  }, [user?.id]);

  // Tải lại khi quay về tab (tối đa 1 lần / 3 giây)
  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState !== "visible") return;
      const now = Date.now();
      if (now - lastReloadRef.current < 3000) return;
      lastReloadRef.current = now;
      reload();
    };
    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("focus", handleVisibility);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("focus", handleVisibility);
    };
  }, [reload]);

  // Tự làm mới mỗi 30s khi đang xem, để trình duyệt/thiết bị khác không bị lệch lượt
  useEffect(() => {
    if (!user?.id) return;
    const id = setInterval(() => {
      if (document.visibilityState === "visible" && !isLoading) reload();
    }, 30000);
    return () => clearInterval(id);
  }, [user?.id, isLoading, reload]);

  const isAdmin = profile.is_admin;
  const isBlocked = profile.is_flagged && !isAdmin;

  const getBoostedReward = (baseReward) => {
    const bonusPct = userLevel?.task_bonus || 0;
    const finalReward = Math.floor(baseReward * (1 + bonusPct / 100));
    return { finalReward, bonusAmount: finalReward - baseReward, bonusPct };
  };

  const filteredTasks = useMemo(() => {
    let list = [...tasks];
    if (filter === "hot") list = list.filter((x) => x.is_hot);
    const kw = query.trim().toLowerCase();
    if (kw) list = list.filter((x) => x.provider.toLowerCase().includes(kw));
    // Nhà cung cấp được ghim lên đầu (theo thứ tự PIN_FIRST), ghim xuống cuối (theo thứ tự PIN_LAST),
    // phần còn lại: còn lượt lên trước, thưởng cao lên trước
    list.sort((a, b) => {
      const ai = PIN_FIRST.indexOf(String(a.provider || "").toUpperCase());
      const bi = PIN_FIRST.indexOf(String(b.provider || "").toUpperCase());
      if (ai !== bi) {
        if (ai === -1) return 1;
        if (bi === -1) return -1;
        return ai - bi;
      }
      const al = PIN_LAST.indexOf(String(a.provider || "").toUpperCase());
      const bl = PIN_LAST.indexOf(String(b.provider || "").toUpperCase());
      if (al !== bl) {
        if (al === -1) return -1;
        if (bl === -1) return 1;
        return al - bl;
      }
      const ad = a.remainingToday <= 0;
      const bd = b.remainingToday <= 0;
      if (ad !== bd) return ad ? 1 : -1;
      return (b.reward_coins || 0) - (a.reward_coins || 0);
    });
    if (sort === "reward") {
      list.sort((a, b) => (b.reward_coins || 0) - (a.reward_coins || 0));
    } else if (sort === "left") {
      list.sort((a, b) => (b.remainingToday || 0) - (a.remainingToday || 0));
    }
    // Nhiệm vụ người dùng ghim luôn lên đầu
    return [
      ...list.filter((x) => pinned.includes(x.id)),
      ...list.filter((x) => !pinned.includes(x.id)),
    ];
  }, [tasks, query, filter, sort, pinned]);

  const potentialCoins = tasks.reduce(
    (s, x) => s + x.remainingToday * getBoostedReward(x.reward_coins || 0).finalReward,
    0
  );
  const runsLeft = tasks.reduce((s, x) => s + (x.remainingToday || 0), 0);
  const hotCount = tasks.filter((x) => x.is_hot).length;
  const fmt = (n) => Number(n || 0).toLocaleString(en ? "en-US" : "vi-VN");
  const levelBonus = userLevel?.task_bonus || 0;

  // Nhà cung cấp tính lượt xong (máy chủ đã cộng xu) -> đóng tab nhiệm vụ, báo xu và làm mới trang này
  const watchTokenResult = (token, task, popup) => {
    stopWatch();
    const startedAt = Date.now();
    watchRef.current = setInterval(async () => {
      if (Date.now() - startedAt > WATCH_MAX_MS) {
        stopWatch();
        return;
      }
      try {
        const { data } = await supabase
          .from("task_tokens")
          .select("status, reward_coins")
          .eq("token", token)
          .maybeSingle();
        if (data?.status === "verified") {
          stopWatch();
          showToast(
            `Đã cộng ${data.reward_coins || task.reward_coins} xu từ ${task.provider}!`
          );
          reload();
          setTimeout(() => {
            try {
              if (popup && !popup.closed) popup.close();
            } catch {
              /* bỏ qua */
            }
            try {
              window.focus();
            } catch {
              /* bỏ qua */
            }
          }, 1200);
        } else if (
          data &&
          ["cancelled", "expired", "pending_review"].includes(data.status)
        ) {
          stopWatch();
        }
      } catch {
        /* bỏ qua, lần sau thử lại */
      }
    }, WATCH_INTERVAL_MS);
  };

  const handleStart = (task) => {
    if (isLoading || checkingIp) return;
    if (!user?.id) {
      showToast(t("tk.t.login"), "error");
      return;
    }
    if (isBlocked) {
      showToast(t("tk.t.restricted"), "error");
      return;
    }
    startTaskApi(task); // vào thẳng nhiệm vụ, không còn cảnh báo
  };

  const handleCancelStart = () => {
    runIdRef.current += 1; // bỏ qua kết quả trả về muộn
    try {
      if (popupRef.current && !popupRef.current.closed) {
        popupRef.current.close();
      }
    } catch {
      /* bỏ qua */
    }
    setIsLoading(false);
    setSlowNotice(false);
    setStartingTaskId(null);
    setTimeout(() => reload(), 1500);
  };

  const startTaskApi = async (task) => {
    // Mở sẵn tab trống NGAY bây giờ (còn trong thao tác bấm của người dùng).
    // Nếu đợi gọi API xong mới window.open thì trình duyệt coi là cửa sổ bật lên và chặn.
    let popup = null;
    try {
      // Mở trang chờ tĩnh (public/task-loading.html) để hiển thị đúng cỡ trên điện thoại
      popup = window.open("/task-loading.html", "_blank");
    } catch {
      popup = null;
    }
    popupRef.current = popup;
    const closePopup = () => {
      try {
        if (popup && !popup.closed) popup.close();
      } catch {
        /* bỏ qua */
      }
    };

    const runId = ++runIdRef.current;
    const isStale = () => runIdRef.current !== runId;

    setIsLoading(true);
    setSlowNotice(false);
    setStartingTaskId(task.id);

    const slowTimer = setTimeout(() => {
      if (!isStale()) setSlowNotice(true);
    }, SLOW_MS);

    let hardTimer;
    const timeoutPromise = new Promise((_, reject) => {
      hardTimer = setTimeout(() => reject(new Error("TIMEOUT")), TIMEOUT_MS);
    });

    try {
      const { data, error } = await Promise.race([
        supabase.functions.invoke(task.kind === "direct" ? "start-direct-task" : "start-task", {
          body: { task_id: task.id },
        }),
        timeoutPromise,
      ]);
      if (isStale()) return;
      setStartingTaskId(null);

      if (error) {
        closePopup();
        if (
          error.message?.includes("Quá nhiều request") ||
          error.status === 429
        ) {
          showToast(t("tk.t.tooFast"), "error");
        } else {
          showToast(t("tk.t.err", { msg: error.message }), "error");
        }
        reload();
        return;
      }

      if (data?.error) {
        closePopup();
        showToast(data.error, "error");
        reload(); // vd: hết lượt ở thiết bị khác -> thẻ cập nhật ngay
        return;
      }

      if (data?.shortUrl && data?.token) {
        localStorage.setItem("pending_task_token", data.token);
        localStorage.setItem("pending_task_time", Date.now().toString());
        localStorage.setItem("pending_task_id", task.id);
        localStorage.setItem("pending_task_provider", task.provider || "");

        let opened = false;
        if (popup && !popup.closed) {
          try {
            popup.location.href = data.shortUrl;
            opened = true;
          } catch {
            opened = false;
          }
        }

        if (opened) {
          const { finalReward, bonusPct } = getBoostedReward(task.reward_coins);
          showToast(
            t(bonusPct > 0 ? "tk.t.openedBonus" : "tk.t.opened", {
              provider: task.provider,
              reward: finalReward,
              pct: bonusPct,
            })
          );
        } else {
          // Trình duyệt vẫn chặn -> hiện nút để người dùng tự bấm mở
          setReadyLink({ url: data.shortUrl, task });
        }

        // Nhà cung cấp tự báo lượt: theo dõi để báo xu và đóng tab nhiệm vụ khi xong
        if (SERVER_CREDIT_PROVIDERS.includes(String(task.provider || "").toUpperCase())) {
          watchTokenResult(data.token, task, opened ? popup : null);
        }

        setTimeout(() => {
          reload();
        }, 2000);
      } else {
        closePopup();
        showToast(t("tk.t.noLink"), "error");
      }
    } catch (err) {
      if (isStale()) return;
      closePopup();
      setStartingTaskId(null);
      if (err?.message === "TIMEOUT") {
        showToast(
          "Không lấy được link sau 25 giây. Nhà cung cấp đang chậm, bạn thử lại sau ít phút nhé.",
          "error"
        );
        setTimeout(() => reload(), 3000); // phòng server đã tạo phiên muộn
      } else {
        showToast(t("tk.t.err", { msg: err.message }), "error");
      }
    } finally {
      clearTimeout(slowTimer);
      clearTimeout(hardTimer);
      if (!isStale()) {
        setIsLoading(false);
        setSlowNotice(false);
      }
    }
  };

  if (ipBlocked) return <IpBlockedScreen reason={ipBlocked.reason} />;

  const showMain = filter !== "offer";
  const showOffer = (filter === "all" && !query.trim()) || filter === "offer";
  const offerShown = offerOpen || filter === "offer";

  return (
    <div className="relative min-h-screen bg-[#f8fafc] pb-32 font-['Be_Vietnam_Pro',sans-serif] text-slate-900 dark:bg-[#0b1120] dark:text-white">
      {/* Vầng sáng mềm ở đầu trang (chỉ hiện ở giao diện Đen) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 hidden h-[440px] dark:block"
        style={{
          background:
            "radial-gradient(420px 260px at 12% 0, rgba(16,185,129,0.16), transparent 70%), radial-gradient(380px 240px at 92% 120px, rgba(245,158,11,0.10), transparent 70%)",
        }}
      />

      {toast && (
        <div
          className={`fixed left-1/2 top-4 z-50 flex w-[calc(100%-32px)] max-w-md -translate-x-1/2 items-center gap-3 rounded-2xl border px-4 py-3 shadow-xl ${
            toast.type === "error"
              ? "border-rose-200 bg-white text-rose-700 dark:border-rose-500/40 dark:bg-[#12161d] dark:text-rose-300"
              : "border-emerald-200 bg-white text-emerald-700 dark:border-emerald-500/40 dark:bg-[#12161d] dark:text-emerald-300"
          }`}
        >
          {toast.type === "error" ? <XCircle size={19} /> : <CheckCircle2 size={19} />}
          <p className="text-sm font-semibold">{toast.message}</p>
        </div>
      )}

      {readyLink && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 px-4 pb-6 backdrop-blur-sm sm:items-center">
          <div className="w-full max-w-sm rounded-3xl bg-white p-6 text-center shadow-2xl dark:bg-[#0d1117] dark:text-white">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 dark:bg-emerald-500/10">
              <CheckCircle2 size={28} className="text-emerald-500" />
            </div>
            <h3 className="mt-4 text-lg font-bold">Nhiệm vụ đã sẵn sàng</h3>
            <p className="mt-2 text-sm leading-6 text-slate-500 dark:text-slate-400">
              Trình duyệt đã chặn tự mở tab mới. Bấm nút bên dưới để mở nhiệm vụ{" "}
              {readyLink.task?.provider || ""}.
            </p>
            <a
              href={readyLink.url}
              target="_blank"
              rel="opener"
              onClick={() => {
                setTimeout(() => {
                  setReadyLink(null);
                  reload();
                }, 800);
              }}
              className="mt-5 block rounded-xl bg-emerald-600 py-3 text-[15px] font-bold text-white"
            >
              Mở nhiệm vụ
            </a>
            <button
              onClick={() => setReadyLink(null)}
              className="mt-2 w-full rounded-full py-3 text-[14px] font-semibold text-slate-500 dark:text-slate-400"
            >
              Đóng
            </button>
          </div>
        </div>
      )}

      {isLoading && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/30 px-6 backdrop-blur-sm">
          <div className="w-full max-w-xs rounded-3xl bg-white p-6 text-center shadow-2xl dark:bg-[#0d1117] dark:text-white">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 dark:bg-emerald-500/10">
              <Loader2 size={26} className="animate-spin text-emerald-600" />
            </div>
            <h3 className="mt-4 text-base font-bold">
              {slowNotice ? "Đang chậm hơn bình thường…" : t("tk.m.creating")}
            </h3>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              {slowNotice
                ? "Nhà cung cấp đang tạo link hơi lâu, bạn đợi thêm chút nhé. Quá 25 giây mình sẽ báo để bạn thử lại."
                : t("tk.m.creatingSub")}
            </p>
            {slowNotice && (
              <button
                onClick={handleCancelStart}
                className="mt-4 w-full rounded-full border border-slate-200 py-2.5 text-sm font-semibold text-slate-600 dark:border-white/15 dark:text-slate-300"
              >
                Hủy
              </button>
            )}
          </div>
        </div>
      )}

      <TopHeader />

      <main className="relative mx-auto max-w-md space-y-3 px-3.5 py-3 md:max-w-3xl">
        {/* ===== Đầu trang ===== */}
        <div>
          <h1 className="text-[26px] font-black leading-[1.15] tracking-tight text-slate-900">
            {L("Nhiệm vụ hàng ngày", "Daily tasks")}
          </h1>
          <div className="mt-2.5 inline-flex rounded-full border border-amber-200 bg-amber-50 px-3.5 py-1.5 text-[15px] font-extrabold text-amber-700">
            {L("Tổng", "Total")}: {tasks.length} {L("nhiệm vụ", "tasks")}
          </div>
          <p className="mt-2 text-[14px] text-slate-500">
            {L("Hoàn thành nhiệm vụ và nhận xu", "Complete tasks and earn coins")}
          </p>
        </div>

        <Pill tone="gold">
          {L("Tổng có thể kiếm", "You can still earn")}:{" "}
          <b className="text-amber-600">{fmt(potentialCoins)} xu</b>{" "}
          <span className="text-[13px] text-slate-500">(≈ {fmt(potentialCoins)}đ)</span>
        </Pill>
        <div className="grid grid-cols-2 gap-2.5">
          <Pill>
            {L("Hôm nay", "Today")}:{" "}
            <b className="text-emerald-600">+{fmt(profile.coins_earned_today || 0)} xu</b>
          </Pill>
          <Pill>
            {L("Còn lại", "Left")}:{" "}
            <b className="text-sky-600">{fmt(runsLeft)}</b>{" "}
            <span className="text-[13px] text-slate-500">{L("lượt", "runs")}</span>
          </Pill>
        </div>

        <button
          type="button"
          onClick={() => navigate("/tasks/history")}
          className="flex h-12 w-full items-center justify-center gap-2.5 rounded-2xl border border-slate-200 bg-white text-[16px] font-bold text-slate-900 shadow-sm transition active:scale-[0.98]"
        >
          <History size={18} />
          {L("Lịch sử vượt link", "Task history")}
        </button>

        {(isAdmin || profile.risk_score > 0) && (
          <div
            className={`rounded-xl px-3 py-2 text-xs font-semibold ${
              isAdmin
                ? "bg-purple-100 text-purple-700"
                : isBlocked
                ? "bg-rose-100 text-rose-700"
                : "bg-amber-100 text-amber-700"
            }`}
          >
            {isAdmin
              ? t("tk.adminBadge")
              : isBlocked
              ? t("tk.riskBlocked", { n: profile.risk_score })
              : t("tk.risk", { n: profile.risk_score })}
          </div>
        )}

        {isBlocked && (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-center">
            <p className="text-sm font-semibold text-rose-700">{t("tk.lockedTitle")}</p>
            <p className="mt-1 text-xs text-rose-600">{t("tk.lockedSub")}</p>
          </div>
        )}

        {/* ===== Ưu đãi Level (thay cho ưu đãi Discord Booster của web mẫu) ===== */}
        {userLevel && (
          <TCard className="flex items-center gap-3 p-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-600">
              <TrendingUp size={21} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[15px] font-extrabold leading-tight text-slate-900">
                {L("Ưu đãi Level", "Level bonus")}
                {levelBonus > 0 ? ` +${levelBonus}% xu` : ""}
              </p>
              <p className="mt-0.5 text-[12.5px] leading-snug text-slate-500">
                {levelBonus > 0
                  ? `${L("Đang áp dụng · Cấp", "Active · Level")} ${userLevel.level}`
                  : L("Lên cấp để nhận thêm xu mỗi nhiệm vụ", "Level up for extra coins per task")}
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate("/level")}
              className="h-9 shrink-0 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 text-[13px] font-bold text-emerald-700 transition active:scale-95"
            >
              {levelBonus > 0 ? L("Xem", "View") : L("Lên cấp", "Level up")}
            </button>
          </TCard>
        )}

        <TCard className="px-4 py-3 text-[13.5px] leading-6 text-slate-600">
          <b className="text-amber-600">{L("Lưu ý", "Note")}:</b>{" "}
          {L(
            'Nhấn "Nhận link" → Mở link và hoàn thành → Hệ thống sẽ ghi nhận xu tự động. (Tỷ giá: 1 xu = 1đ)',
            'Tap "Get link" → open the link and finish → coins are credited automatically. (Rate: 1 coin = 1 VND)'
          )}
        </TCard>

        {/* ===== Bộ lọc ===== */}
        <div className={`-mx-3.5 flex gap-2 overflow-x-auto px-3.5 pb-1 ${NO_SCROLLBAR}`}>
          <FilterChip
            active={filter === "all"}
            onClick={() => setFilter("all")}
            icon={LayoutGrid}
            count={tasks.length}
          >
            {L("Tất cả", "All")}
          </FilterChip>
          <FilterChip
            active={filter === "main"}
            onClick={() => setFilter("main")}
            icon={ListChecks}
            count={tasks.length}
          >
            {L("Nhiệm vụ chính", "Main tasks")}
          </FilterChip>
          <FilterChip
            active={filter === "hot"}
            onClick={() => setFilter("hot")}
            icon={Flame}
            count={hotCount}
          >
            Hot
          </FilterChip>
          <FilterChip
            active={filter === "offer"}
            onClick={() => setFilter("offer")}
            icon={Globe}
          >
            Offerwall
          </FilterChip>
        </div>

        {showMain && (
          <>
            <div className="flex h-11 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 shadow-sm">
              <Search size={17} className="shrink-0 text-slate-400" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={L("Tìm kiếm nhiệm vụ...", "Search tasks...")}
                className="w-full bg-transparent text-[15px] text-slate-900 outline-none placeholder:text-slate-400"
              />
            </div>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-[15px] font-semibold text-slate-900 shadow-sm outline-none"
            >
              <option value="default">{L("Mặc định", "Default")}</option>
              <option value="reward">{L("Thưởng cao nhất", "Highest reward")}</option>
              <option value="left">{L("Còn nhiều lượt nhất", "Most runs left")}</option>
            </select>

            {checkingIp && (
              <p className="flex items-center gap-1.5 text-[12px] text-slate-400">
                <Loader2 size={12} className="animate-spin" /> {t("tk.checking")}
              </p>
            )}

            <SectionTitle>{L("Nhiệm vụ chính", "Main tasks")}</SectionTitle>

            {loading && (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {Array.from({ length: 4 }).map((_, i) => (
                  <TaskSkeleton key={i} />
                ))}
              </div>
            )}

            {!loading && filteredTasks.length === 0 && (
              <EmptyState title={t("tk.emptyTitle")} sub={t("tk.emptySub")} />
            )}

            {!loading && filteredTasks.length > 0 && (
              <div className="grid grid-cols-1 gap-x-3 gap-y-1 md:grid-cols-2">
                {filteredTasks.map((task) => (
                  <MainTaskCard
                    key={task.id}
                    task={task}
                    boosted={getBoostedReward(task.reward_coins)}
                    starting={startingTaskId === task.id}
                    blocked={isBlocked}
                    busy={isLoading || checkingIp}
                    onStart={handleStart}
                    pinned={pinned.includes(task.id)}
                    onPin={togglePin}
                  />
                ))}
              </div>
            )}

            {/* Link rút gọn Layma (phục vụ xác minh nguồn) — xóa khối này khi Layma đã duyệt xong */}
            <p className="px-2 pt-2 text-center text-[12px] text-slate-400">
              Link rút gọn Layma:{" "}
              <a
                href="https://layma.net/9jaKc8473"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-accent-600 underline dark:text-accent-400"
              >
                layma.net/9jaKc8473
              </a>
            </p>
          </>
        )}

        {/* ===== Offerwall (Taskvn): xu được cộng tự động qua Postback ===== */}
        {showOffer && (
          <>
            <SectionTitle>{L("Nhiệm vụ Offerwall", "Offerwall tasks")}</SectionTitle>
            {user?.id && !isBlocked && (
              <TCard className="p-3">
                {offerShown ? (
                  <TaskvnFrame userId={user.id} />
                ) : (
                  <div className="px-2 py-3 text-center">
                    <p className="text-[14px] text-slate-500">
                      {L(
                        "Nhiệm vụ vượt link và quảng cáo từ Taskvn. Xu được cộng tự động.",
                        "Link and ad tasks from Taskvn. Coins are credited automatically."
                      )}
                    </p>
                    <button
                      type="button"
                      onClick={() => setOfferOpen(true)}
                      className="mt-3 h-12 w-full rounded-xl bg-amber-400 text-[16px] font-extrabold text-slate-900 transition active:scale-[0.98]"
                    >
                      {L("Xem nhiệm vụ Offerwall", "View offerwall tasks")}
                    </button>
                  </div>
                )}
              </TCard>
            )}
          </>
        )}
      </main>

      <BottomNav />
    </div>
  );
}
