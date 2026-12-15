import React, { useMemo, useState, useEffect, useRef } from "react";
import {
  Search,
  Zap,
  Trophy,
  Coins,
  Clock,
  Flame,
  ListChecks,
  History,
  CheckCircle2,
  XCircle,
  Loader2,
  TrendingUp,
  Wrench,
} from "lucide-react";
import useSession from "../hooks/useSession.js";
import useProfile from "../hooks/useProfile.js";
import useTasks from "../hooks/useTasks.js";
import BottomNav from "../components/BottomNav.jsx";
import TopHeader from "../components/TopHeader.jsx";
import IpBlockedScreen from "../components/tasks/IpBlockedScreen.jsx";
import TaskvnTab from "../components/tasks/TaskvnTab.jsx";
import {
  StatPill,
  TaskCard,
  TaskCardSkeleton,
  EmptyState,
  HistoryList,
  HistorySkeleton,
} from "../components/tasks/TaskParts.jsx";
import { supabase } from "../lib/supabaseClient.js";
import {
  SUPABASE_URL,
  SUPABASE_ANON_KEY,
  hoursUntilMidnight,
  generateFingerprint,
} from "../lib/taskHelpers.js";
import { loadTaskPlace, saveTaskPlace } from "../lib/taskPlace.js";
import { useI18n } from "../i18n/index.js";

// BẢO TRÌ ĐỊNH KỲ: đổi true -> false để mở lại toàn bộ nhiệm vụ link rút gọn (và ngược lại để ẩn)
const LINKS_MAINTENANCE = true;

// Nhà cung cấp luôn nằm cuối danh sách, theo đúng thứ tự trong mảng này (bỏ khỏi mảng để xếp lại theo thưởng)
const PIN_LAST = ["LAYMA", "TASKDAILY"];

// Nhà cung cấp được ghim lên đầu danh sách, theo đúng thứ tự trong mảng này
const PIN_FIRST = ["LINK4M", "TRAFFICHUB", "AZLINK"];

const SLOW_MS = 6000; // sau 6s báo "đang chậm"
const TIMEOUT_MS = 25000; // sau 25s báo không lấy được link

// Nhà cung cấp tự báo lượt về máy chủ (callback): trang này chỉ theo dõi rồi đưa người dùng quay lại
const SERVER_CREDIT_PROVIDERS = ["TRAFFICHUB"];
const WATCH_INTERVAL_MS = 3000;
const WATCH_MAX_MS = 30 * 60 * 1000;

function Chip({ active, onClick, icon: Icon, children, count }) {
  return (
    <button
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold transition ${
        active
          ? "bg-gradient-to-r from-emerald-500 to-emerald-400 text-white"
          : "border border-emerald-100 bg-white text-slate-600 hover:bg-emerald-50"
      }`}
    >
      <Icon size={13} />
      {children}
      {count !== undefined && (
        <span
          className={`rounded-full px-1.5 text-[10px] ${
            active ? "bg-white/20" : "bg-slate-100"
          }`}
        >
          {count}
        </span>
      )}
    </button>
  );
}

export default function Tasks() {
  const { t } = useI18n();
  const { session } = useSession();
  const user = session?.user;
  const { profile } = useProfile();
  const { tasks, loading, reload } = useTasks(user?.id);

  // Hai loại nhiệm vụ: "links" (link rút gọn của nhà cung cấp) và "taskvn"
  // (nội dung tab Taskvn nằm trong TaskvnTab, có 2 nút con: Taskvn và Offerwall MissionVN)
  // Nhớ chỗ người dùng đang làm (taskPlace.js) để nhà cung cấp cho quay về thì đứng đúng chỗ đó
  // Đang bảo trì link rút gọn thì mở sẵn tab Taskvn
  const [category, setCategory] = useState(() =>
    LINKS_MAINTENANCE ? "taskvn" : loadTaskPlace().category
  );
  const [query, setQuery] = useState("");
  const [activeTab, setActiveTab] = useState("all");
  const [onlyAvail, setOnlyAvail] = useState(false);
  const [startingTaskId, setStartingTaskId] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [slowNotice, setSlowNotice] = useState(false);
  const [toast, setToast] = useState(null);
  const [ipBlocked, setIpBlocked] = useState(null);
  const [checkingIp, setCheckingIp] = useState(true);
  const [userLevel, setUserLevel] = useState(null);
  const [readyLink, setReadyLink] = useState(null); // { url, task } khi trình duyệt chặn tự mở tab

  const [history, setHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyLoaded, setHistoryLoaded] = useState(false);

  // Nhiệm vụ do chính người dùng ghim lên đầu (lưu theo tài khoản trên trình duyệt, ghim sau nằm trên cùng)
  const [pinnedIds, setPinnedIds] = useState([]);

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

  // Nạp danh sách đã ghim của người dùng
  useEffect(() => {
    if (!user?.id) {
      setPinnedIds([]);
      return;
    }
    try {
      const raw = localStorage.getItem(`pinned_tasks:${user.id}`);
      const arr = raw ? JSON.parse(raw) : [];
      setPinnedIds(Array.isArray(arr) ? arr : []);
    } catch {
      setPinnedIds([]);
    }
  }, [user?.id]);

  const togglePin = (task) => {
    if (!user?.id) {
      showToast(t("tk.t.login"), "error");
      return;
    }
    const wasPinned = pinnedIds.includes(task.id);
    const next = wasPinned
      ? pinnedIds.filter((id) => id !== task.id)
      : [task.id, ...pinnedIds];
    setPinnedIds(next);
    try {
      localStorage.setItem(`pinned_tasks:${user.id}`, JSON.stringify(next));
    } catch {
      /* bỏ qua */
    }
    showToast(wasPinned ? "Đã bỏ ghim" : "Đã ghim lên đầu");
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
      setHistoryLoaded(false);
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
    if (!user?.id || activeTab === "history") return;
    const id = setInterval(() => {
      if (document.visibilityState === "visible" && !isLoading) reload();
    }, 30000);
    return () => clearInterval(id);
  }, [user?.id, activeTab, isLoading, reload]);

  const isAdmin = profile.is_admin;
  const isBlocked = profile.is_flagged && !isAdmin;

  const filteredTasks = useMemo(() => {
    let list = [...tasks];
    if (activeTab === "hot") list = list.filter((x) => x.is_hot);
    if (onlyAvail) list = list.filter((x) => x.remainingToday > 0);
    const kw = query.trim().toLowerCase();
    if (kw) list = list.filter((x) => x.provider.toLowerCase().includes(kw));
    // Người dùng tự ghim lên trên cùng (ghim sau nằm trước), rồi đến nhà cung cấp ghim sẵn (PIN_FIRST),
    // ghim xuống cuối (PIN_LAST), phần còn lại: còn lượt lên trước, thưởng cao lên trước
    list.sort((a, b) => {
      const ap = pinnedIds.indexOf(a.id);
      const bp = pinnedIds.indexOf(b.id);
      if (ap !== bp) {
        if (ap === -1) return 1;
        if (bp === -1) return -1;
        return ap - bp;
      }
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
    return list;
  }, [tasks, query, activeTab, onlyAvail, pinnedIds]);

  const totalRemaining = tasks.reduce((s, x) => s + x.remainingToday, 0);
  const totalDone = tasks.reduce((s, x) => s + (x.completedToday || 0), 0);
  const totalLimit = tasks.reduce((s, x) => s + (x.daily_limit || 0), 0);
  const overallPct = totalLimit
    ? Math.min(100, Math.round((totalDone / totalLimit) * 100))
    : 0;
  const availableCount = tasks.filter((x) => x.remainingToday > 0).length;
  const hotCount = tasks.filter((x) => x.is_hot).length;

  const getBoostedReward = (baseReward) => {
    const bonusPct = userLevel?.task_bonus || 0;
    const finalReward = Math.floor(baseReward * (1 + bonusPct / 100));
    return { finalReward, bonusAmount: finalReward - baseReward, bonusPct };
  };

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
          setHistoryLoaded(false);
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

    // Lịch sử
  useEffect(() => {
    if (activeTab !== "history" || historyLoaded || !user?.id) return;

    (async () => {
      setHistoryLoading(true);
      try {
        const { data: tokens, error: tokensErr } = await supabase
          .from("task_tokens")
          .select("*")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false })
          .limit(50);
        if (tokensErr) throw tokensErr;

        if (!tokens || tokens.length === 0) {
          setHistory([]);
          setHistoryLoaded(true);
          return;
        }

        const taskIds = [
          ...new Set(tokens.map((x) => x.task_id).filter(Boolean)),
        ];
        const { data: tasksList } = await supabase
          .from("tasks")
          .select("id, provider, reward_coins")
          .in("id", taskIds);

        const taskMap = {};
        (tasksList || []).forEach((x) => {
          taskMap[x.id] = x;
        });

        setHistory(
          tokens.map((x) => ({
            ...x,
            provider: taskMap[x.task_id]?.provider || "—",
            reward_coins:
              x.reward_coins || taskMap[x.task_id]?.reward_coins || 0,
          }))
        );
        setHistoryLoaded(true);
      } catch (err) {
        console.error("Fetch history error:", err);
      } finally {
        setHistoryLoading(false);
      }
    })();
  }, [activeTab, user?.id, historyLoaded]);

  const handleStart = (task) => {
    if (isLoading || checkingIp) return;
    if (LINKS_MAINTENANCE) {
      showToast("Link rút gọn đang bảo trì, bạn quay lại sau nhé.", "error");
      return;
    }
    if (!user?.id) {
      showToast(t("tk.t.login"), "error");
      return;
    }
    if (isBlocked) {
      showToast(t("tk.t.restricted"), "error");
      return;
    }
    saveTaskPlace({ category: "links" }); // nhớ chỗ đang làm để quay về đúng Link rút gọn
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
          setHistoryLoaded(false);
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
    return (
    <div className="relative min-h-screen overflow-hidden bg-[#eefaf7] pb-32 font-[Be_Vietnam_Pro]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[520px]"
        style={{
          background:
            "radial-gradient(420px 320px at 85% 40px,rgba(255,255,255,.7),transparent 70%),linear-gradient(180deg,#d6f0e9 0,#e6f6f2 50%,#eefaf7 100%)",
        }}
      />
      {toast && (
        <div
          className={`fixed left-1/2 top-4 z-50 flex w-[calc(100%-32px)] max-w-md -translate-x-1/2 items-center gap-3 rounded-2xl border px-4 py-3 shadow-xl ${
            toast.type === "error"
              ? "border-rose-200 bg-white text-rose-700"
              : "border-emerald-200 bg-white text-emerald-700"
          }`}
        >
          {toast.type === "error" ? (
            <XCircle size={19} />
          ) : (
            <CheckCircle2 size={19} />
          )}
          <p className="text-sm font-semibold">{toast.message}</p>
        </div>
      )}

      {readyLink && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 px-4 pb-6 backdrop-blur-sm sm:items-center">
          <div className="w-full max-w-sm rounded-[2rem] bg-white p-6 text-center shadow-2xl">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50">
              <CheckCircle2 size={28} className="text-emerald-500" />
            </div>
            <h3 className="mt-4 text-lg font-bold text-slate-900">
              Nhiệm vụ đã sẵn sàng
            </h3>
            <p className="mt-2 text-sm leading-6 text-slate-500">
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
                  setHistoryLoaded(false);
                }, 800);
              }}
              className="mt-5 block rounded-full bg-gradient-to-r from-emerald-500 to-emerald-400 py-3 text-[15px] font-bold text-white"
            >
              Mở nhiệm vụ
            </a>
            <button
              onClick={() => setReadyLink(null)}
              className="mt-2 w-full rounded-full py-3 text-[14px] font-semibold text-slate-500"
            >
              Đóng
            </button>
          </div>
        </div>
      )}

      {isLoading && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-white/20 px-6 backdrop-blur-sm">
          <div className="w-full max-w-xs rounded-[2rem] bg-white p-6 text-center shadow-2xl">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50">
              <Loader2 size={26} className="animate-spin text-emerald-500" />
            </div>
            <h3 className="mt-4 text-base font-bold text-slate-900">
              {slowNotice ? "Đang chậm hơn bình thường…" : t("tk.m.creating")}
            </h3>
            <p className="mt-2 text-sm text-slate-500">
              {slowNotice
                ? "Nhà cung cấp đang tạo link hơi lâu, bạn đợi thêm chút nhé. Quá 25 giây mình sẽ báo để bạn thử lại."
                : t("tk.m.creatingSub")}
            </p>
            {slowNotice && (
              <button
                onClick={handleCancelStart}
                className="mt-4 w-full rounded-full border border-slate-200 py-2.5 text-sm font-semibold text-slate-600"
              >
                Hủy
              </button>
            )}
          </div>
        </div>
      )}

      <TopHeader />

      <main className="relative mx-auto max-w-md space-y-4 px-4 py-3 md:max-w-5xl">
        {/* Đầu trang gọn */}
        <div className="rounded-[2rem] border border-emerald-100 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.05),0_2px_8px_-2px_rgba(15,23,42,0.07)]">
          <h1 className="text-[26px] font-extrabold leading-tight tracking-tight text-slate-900">
            {t("tk.title")}
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            {t("tk.sub", { n: tasks.length, m: totalRemaining })}
          </p>

          <div className="mt-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-600">
                {t("tk.todayProgress")}
              </span>
              <span className="text-slate-400">
                {t("tk.plays", { done: totalDone, total: totalLimit })}
              </span>
            </div>
            <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all"
                style={{ width: `${overallPct}%` }}
              />
            </div>
          </div>

          {(isAdmin || profile.risk_score > 0) && (
            <div
              className={`mt-3 rounded-xl px-3 py-2 text-xs font-semibold ${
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

          {userLevel && userLevel.task_bonus > 0 && (
            <div className="mt-3 flex items-center gap-2 rounded-xl border border-amber-200 bg-gradient-to-r from-amber-50 to-orange-50 px-3 py-2">
              <TrendingUp size={14} className="shrink-0 text-amber-600" />
              <p className="text-[11px] font-semibold leading-snug text-amber-700">
                {t("tk.levelBonus", {
                  level: userLevel.level,
                  pct: userLevel.task_bonus,
                })}
              </p>
            </div>
          )}

          <div className="mt-4 grid grid-cols-3 gap-2">
            <StatPill
              value={availableCount}
              label={t("tk.stAvail")}
              icon={Zap}
              bg="bg-emerald-50"
              valueColor="text-emerald-700"
              iconColor="text-emerald-500"
            />
            <StatPill
              value={profile.tasks_completed_today || 0}
              label={t("tk.stDone")}
              icon={Trophy}
              bg="bg-cyan-50"
              valueColor="text-cyan-700"
              iconColor="text-cyan-500"
            />
            <StatPill
              value={profile.coins_earned_today || 0}
              label={t("tk.stCoin")}
              icon={Coins}
              bg="bg-amber-50"
              valueColor="text-amber-700"
              iconColor="text-amber-500"
            />
          </div>
        </div>

        {isBlocked && (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-center">
            <p className="text-sm font-semibold text-rose-700">
              {t("tk.lockedTitle")}
            </p>
            <p className="mt-1 text-xs text-rose-600">{t("tk.lockedSub")}</p>
          </div>
        )}

        {/* Chọn loại nhiệm vụ: Link rút gọn / Taskvn (trong tab Taskvn có thêm Offerwall) */}
        <div className="flex snap-x gap-1.5 overflow-x-auto rounded-full border border-emerald-100 bg-white p-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {[
            { id: "links", label: "Link rút gọn", I: ListChecks },
            { id: "taskvn", label: "Taskvn", I: Zap },
          ].map(({ id, label, I }) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setCategory(id);
                saveTaskPlace({ category: id });
              }}
              className={`inline-flex flex-1 shrink-0 snap-start items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-4 py-2.5 text-[13px] font-bold transition ${
                category === id
                  ? "bg-gradient-to-r from-emerald-500 to-emerald-400 text-white"
                  : "text-slate-600 hover:bg-emerald-50"
              }`}
            >
              <I size={14} />
              {label}
            </button>
          ))}
        </div>

        {/* ===== Đang bảo trì định kỳ: ẩn toàn bộ nhiệm vụ link rút gọn ===== */}
        {category === "links" && LINKS_MAINTENANCE && (
          <>
            <div className="rounded-[2rem] border border-amber-200 bg-white p-6 text-center shadow-[0_1px_2px_rgba(15,23,42,0.05),0_2px_8px_-2px_rgba(15,23,42,0.07)]">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-amber-50">
                <Wrench size={26} className="text-amber-500" />
              </div>
              <h3 className="mt-4 text-lg font-bold text-slate-900">
                Link rút gọn đang bảo trì định kỳ
              </h3>
              <p className="mt-2 text-sm leading-6 text-slate-500">
                Các nhiệm vụ link rút gọn tạm ẩn để bảo trì. Bạn vẫn làm được nhiệm vụ ở
                mục Taskvn, link rút gọn sẽ mở lại ngay khi bảo trì xong.
              </p>
              <button
                type="button"
                onClick={() => {
                  setCategory("taskvn");
                  saveTaskPlace({ category: "taskvn" });
                }}
                className="mt-5 rounded-full bg-gradient-to-r from-emerald-500 to-emerald-400 px-6 py-3 text-[14px] font-bold text-white"
              >
                Sang nhiệm vụ Taskvn
              </button>
            </div>

            {/* Link rút gọn Layma (phục vụ xác minh nguồn) — xóa khối này khi Layma đã duyệt xong */}
            <p className="px-2 pt-2 text-center text-[12px] text-slate-400">
              Link rút gọn Layma:{" "}
              <a
                href="https://layma.net/9jaKc8473"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-emerald-600 underline"
              >
                layma.net/9jaKc8473
              </a>
            </p>
          </>
        )}

        {/* ===== Loại 1: Link rút gọn của nhà cung cấp ===== */}
        {category === "links" && !LINKS_MAINTENANCE && (
          <>
            {/* Tìm kiếm + Tab */}
            <div className="space-y-3">
              <div className="flex items-center gap-2 rounded-full border border-emerald-100 bg-white px-4 py-3">
                <Search size={16} className="shrink-0 text-slate-400" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={t("tk.searchPh")}
                  className="w-full bg-transparent text-sm text-slate-700 outline-none placeholder:text-slate-400"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Chip
                  active={activeTab === "hot"}
                  onClick={() => setActiveTab("hot")}
                  icon={Flame}
                  count={hotCount}
                >
                  {t("tk.tabHot")}
                </Chip>
                <Chip
                  active={activeTab === "all"}
                  onClick={() => setActiveTab("all")}
                  icon={ListChecks}
                  count={tasks.length}
                >
                  {t("tk.tabAll")}
                </Chip>
                <Chip
                  active={activeTab === "history"}
                  onClick={() => setActiveTab("history")}
                  icon={History}
                >
                  {t("tk.tabHistory")}
                </Chip>
                {activeTab !== "history" && (
                  <button
                    onClick={() => setOnlyAvail((v) => !v)}
                    className={`rounded-full border px-3 py-2 text-xs font-semibold transition ${
                      onlyAvail
                        ? "border-emerald-300 bg-emerald-50 text-emerald-700"
                        : "border-emerald-100 bg-white text-slate-500"
                    }`}
                  >
                    {t("tk.onlyAvail")}
                  </button>
                )}
              </div>

              {checkingIp && activeTab !== "history" && (
                <p className="flex items-center gap-1.5 text-[12px] text-slate-400">
                  <Loader2 size={12} className="animate-spin" /> {t("tk.checking")}
                </p>
              )}
            </div>

            {/* Tab Hot / Tất cả */}
            {activeTab !== "history" && (
              <>
                {loading && (
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {Array.from({ length: 6 }).map((_, i) => (
                      <TaskCardSkeleton key={i} />
                    ))}
                  </div>
                )}

                {!loading && filteredTasks.length === 0 && (
                  <EmptyState
                    title={t("tk.emptyTitle")}
                    sub={t("tk.emptySub")}
                  />
                )}

                {!loading && filteredTasks.length > 0 && (
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {filteredTasks.map((task) => (
                      <TaskCard
                        key={task.id}
                        task={task}
                        boosted={getBoostedReward(task.reward_coins)}
                        isThisStarting={startingTaskId === task.id}
                        isBlocked={isBlocked}
                        busy={isLoading || checkingIp}
                        onStart={handleStart}
                        pinned={pinnedIds.includes(task.id)}
                        onTogglePin={togglePin}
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
                    className="font-semibold text-emerald-600 underline"
                  >
                    layma.net/9jaKc8473
                  </a>
                </p>
              </>
            )}

            {/* Tab Lịch sử */}
            {activeTab === "history" &&
              (historyLoading ? (
                <HistorySkeleton />
              ) : (
                <HistoryList history={history} />
              ))}
          </>
        )}

        {/* ===== Loại 2: Taskvn và Offerwall MissionVN (2 nút con, không khung bọc). Xu cộng tự động qua Postback ===== */}
        {category === "taskvn" && user?.id && !isBlocked && (
          <TaskvnTab userId={user.id} />
        )}
      </main>

      <BottomNav />
    </div>
  );
                }
