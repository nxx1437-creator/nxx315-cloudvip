import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import {
  BookOpen,
  Bell,
  ClipboardList,
  Flame,
  HelpCircle,
  Loader2,
  Mail,
  Megaphone,
  Sparkles,
  Trophy,
  X,
} from "lucide-react";
import { supabase } from "../lib/supabaseClient.js";
import { useI18n } from "../i18n/index.js";

// Trung tâm thông tin: 2 tab
//  - Giới thiệu: thông báo type = "announcement" (banner ảnh, tiêu đề, mô tả, nút xem ngay)
//  - Thông báo: các thông báo còn lại gom theo ngày
// Phía trên hộp: nút Hướng dẫn (/guide), Trung tâm hỗ trợ (/support) bên trái, nút X bên phải.
// Giao diện trắng / đen theo class "dark" trên <html> (Tailwind dark:)

const TEXT = {
  vi: {
    title: "Trung tâm thông tin",
    intro: "Giới thiệu",
    notif: "Thông báo",
    markAll: "Đọc hết",
    more: "Xem thêm",
    less: "Thu gọn",
    cta: "Xem ngay",
    noOld: "Không còn thông báo cũ nào.",
    noIntro: "Chưa có thông báo giới thiệu nào.",
    noNotif: "Chưa có thông báo nào",
    noNotifSub: "Làm nhiệm vụ để nhận thông báo nhé!",
    close: "Đóng",
    guide: "Hướng dẫn",
    support: "Trung tâm hỗ trợ",
  },
  en: {
    title: "Information Center",
    intro: "Announcements",
    notif: "Notifications",
    markAll: "Mark all read",
    more: "Read more",
    less: "Show less",
    cta: "Try it now",
    noOld: "No additional historical notifications are available at this time.",
    noIntro: "No announcements yet.",
    noNotif: "No notifications yet",
    noNotifSub: "Complete tasks to get notified!",
    close: "Close",
    guide: "Guide",
    support: "Support center",
  },
};

const ICONS = {
  bell: Bell,
  flame: Flame,
  trophy: Trophy,
  sparkles: Sparkles,
  system: Megaphone,
};

const TYPE_COLORS = {
  task_reminder: "bg-rose-100 text-rose-500 dark:bg-rose-500/15 dark:text-rose-300",
  streak_complete: "bg-amber-100 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300",
  top_rank: "bg-purple-100 text-purple-600 dark:bg-purple-500/15 dark:text-purple-300",
  system: "bg-sky-100 text-sky-600 dark:bg-sky-500/15 dark:text-sky-300",
};
const DEFAULT_COLOR = "bg-slate-100 text-slate-500 dark:bg-white/10 dark:text-slate-300";

const isIntro = (n) => n.type === "announcement";
const MAX_SLIDES = 5;

// Hiệu ứng mở: nền tối dần + hộp hiện lên (mờ → rõ, trượt nhẹ từ dưới), ~0.2 giây
const ANIM_CSS = `
@keyframes icFade{from{opacity:0}to{opacity:1}}
@keyframes icPop{from{opacity:0;transform:translateY(14px) scale(.985)}to{opacity:1;transform:none}}
.ic-overlay{animation:icFade .18s ease-out both}
.ic-pop{animation:icPop .24s cubic-bezier(.2,.8,.2,1) both}
@media (prefers-reduced-motion:reduce){.ic-overlay,.ic-pop{animation:none}}
`;

const roundBtn =
  "flex h-9 w-9 items-center justify-center rounded-full bg-white text-slate-700 shadow-lg ring-1 ring-black/10 transition active:scale-95 dark:bg-[#2a2b30] dark:text-white dark:ring-white/10";

export default function InfoCenter({ open, onClose, userId, onUnreadChange }) {
  const navigate = useNavigate();
  const { lang } = useI18n();
  const L = TEXT[lang === "en" ? "en" : "vi"];
  const locale = lang === "en" ? "en-US" : "vi-VN";

  const [tab, setTab] = useState("intro");
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [slide, setSlide] = useState(0);
  const [expanded, setExpanded] = useState({});
  const doneRef = useRef(new Set());

  // Tải thông báo mỗi lần mở
  useEffect(() => {
    if (!open || !userId) return;
    let alive = true;
    (async () => {
      setLoading(true);
      try {
        const { data } = await supabase
          .from("notifications")
          .select("*")
          .eq("user_id", userId)
          .order("created_at", { ascending: false })
          .limit(60);
        if (!alive) return;
        const list = data || [];
        doneRef.current = new Set();
        setItems(list);
        setSlide(0);
        setExpanded({});
        setTab(list.some(isIntro) ? "intro" : "notif");
      } catch (e) {
        console.error("InfoCenter load error:", e);
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [open, userId]);

  // Khóa cuộn trang + phím Esc
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e) => e.key === "Escape" && onClose?.();
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  const intros = useMemo(() => items.filter(isIntro), [items]);
  const normals = useMemo(() => items.filter((n) => !isIntro(n)), [items]);
  const slides = intros.slice(0, MAX_SLIDES);
  const history = intros.slice(MAX_SLIDES);

  const unreadAll = items.filter((n) => !n.is_read).length;
  const unreadIntro = intros.filter((n) => !n.is_read).length;
  const unreadNormal = normals.filter((n) => !n.is_read).length;

  const markRead = async (id) => {
    if (doneRef.current.has(id)) return;
    doneRef.current.add(id);
    setItems((p) => p.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
    onUnreadChange?.((c) => Math.max(0, c - 1));
    try {
      await supabase.from("notifications").update({ is_read: true }).eq("id", id);
    } catch {
      /* bỏ qua */
    }
  };

  const markAll = async () => {
    setItems((p) => p.map((n) => ({ ...n, is_read: true })));
    onUnreadChange?.(0);
    try {
      await supabase
        .from("notifications")
        .update({ is_read: true })
        .eq("user_id", userId)
        .eq("is_read", false);
    } catch {
      /* bỏ qua */
    }
  };

  // Banner đang hiện thì coi như đã đọc
  const current = slides[slide];
  useEffect(() => {
    if (open && tab === "intro" && current && !current.is_read) markRead(current.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, tab, current?.id]);

  const go = (n) => {
    if (!n.is_read) markRead(n.id);
    if (n.action_url) {
      onClose?.();
      navigate(n.action_url);
    }
  };

  const goTo = (path) => {
    onClose?.();
    navigate(path);
  };

  const onScroll = (e) => {
    const el = e.currentTarget;
    const i = Math.round(el.scrollLeft / (el.clientWidth || 1));
    if (i !== slide) setSlide(i);
  };

  const timeOf = (s) =>
    new Date(s).toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit", hour12: false });

  const groups = useMemo(() => {
    const m = new Map();
    for (const n of normals) {
      const d = new Date(n.created_at);
      const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
      if (!m.has(key)) {
        m.set(key, {
          key,
          label: d.toLocaleDateString(locale, { year: "numeric", month: "2-digit", day: "2-digit" }),
          list: [],
        });
      }
      m.get(key).list.push(n);
    }
    return [...m.values()];
  }, [normals, locale]);

  if (!open || typeof document === "undefined") return null;

  const tabBtn = (id, Icon, label, dot) => {
    const active = tab === id;
    return (
      <button
        key={id}
        onClick={() => setTab(id)}
        className={`relative flex flex-1 flex-col items-center justify-center gap-0.5 py-2.5 text-[11.5px] font-semibold transition ${
          active
            ? "bg-white text-slate-900 dark:bg-[#1c1d22] dark:text-white"
            : "text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
        }`}
      >
        <span className="relative">
          <Icon size={17} />
          {dot > 0 && (
            <span className="absolute -right-1.5 -top-1 h-2 w-2 rounded-full bg-rose-500 ring-2 ring-slate-50 dark:ring-[#141519]" />
          )}
        </span>
        {active ? label : <span className="h-[15px]" />}
      </button>
    );
  };

  const cardCls =
    "flex w-full items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-3 text-left transition active:scale-[0.99] dark:border-white/5 dark:bg-[#141519]";

  const Thumb = ({ n }) => {
    const Icon = ICONS[n.icon] || Bell;
    return n.image_url ? (
      <img
        src={n.image_url}
        alt=""
        loading="lazy"
        className="h-11 w-11 shrink-0 rounded-lg bg-slate-200 object-cover dark:bg-white/5"
      />
    ) : (
      <div
        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg ${
          TYPE_COLORS[n.type] || DEFAULT_COLOR
        }`}
      >
        <Icon size={18} strokeWidth={2.2} />
      </div>
    );
  };

  const NotifCard = ({ n }) => (
    <button onClick={() => go(n)} className={cardCls}>
      <Thumb n={n} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <span className="text-[10.5px] text-slate-400 dark:text-slate-500">{timeOf(n.created_at)}</span>
          {!n.is_read && <span className="h-1.5 w-1.5 rounded-full bg-sky-500" />}
        </div>
        <p
          className={`text-[13px] leading-[18px] ${
            n.is_read
              ? "font-semibold text-slate-700 dark:text-slate-200"
              : "font-bold text-slate-900 dark:text-white"
          }`}
        >
          {n.title}
        </p>
        {n.body && (
          <p className="mt-px whitespace-pre-line break-words text-[11.5px] leading-4 text-slate-500 dark:text-slate-400">
            {n.body}
          </p>
        )}
      </div>
    </button>
  );

  const clamp = { display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" };

  return createPortal(
    <div
      className="ic-overlay fixed inset-0 z-[100] flex items-end justify-center bg-black/70 sm:items-center sm:p-4"
      onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}
    >
      <style>{ANIM_CSS}</style>
      <div className="ic-pop w-full max-w-md px-3 sm:px-0">
        {/* Hàng nút phía trên hộp: Hướng dẫn, Trung tâm hỗ trợ (trái) | X (phải) */}
        <div className="mb-2 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <button onClick={() => goTo("/guide")} aria-label={L.guide} title={L.guide} className={roundBtn}>
              <BookOpen size={16} />
            </button>
            <button onClick={() => goTo("/support")} aria-label={L.support} title={L.support} className={roundBtn}>
              <HelpCircle size={17} />
            </button>
          </div>
          <button onClick={onClose} aria-label={L.close} title={L.close} className={roundBtn}>
            <X size={18} />
          </button>
        </div>

        <div
          role="dialog"
          aria-label={L.title}
          className="relative flex h-[72vh] w-full flex-col overflow-hidden rounded-t-[20px] bg-white text-slate-900 shadow-2xl dark:bg-[#1c1d22] dark:text-white sm:h-[560px] sm:rounded-[20px]"
          style={{ maxHeight: "80dvh" }}
        >
          {/* Đầu bảng */}
          <div className="flex items-center justify-between gap-3 px-4 pb-2.5 pt-4">
            <h2 className="text-[12.5px] font-semibold text-slate-500 dark:text-slate-300">{L.title}</h2>
            {unreadAll > 0 && (
              <button
                onClick={markAll}
                className="rounded-full bg-sky-50 px-2.5 py-1 text-[10.5px] font-bold text-sky-600 transition hover:bg-sky-100 dark:bg-sky-500/15 dark:text-sky-300"
              >
                {L.markAll}
              </button>
            )}
          </div>

          {/* Tab */}
          <div className="flex bg-slate-50 dark:bg-[#141519]">
            {tabBtn("intro", Mail, L.intro, unreadIntro)}
            {tabBtn("notif", ClipboardList, L.notif, unreadNormal)}
          </div>

          {/* Nội dung */}
          <div
            className="min-h-0 flex-1 overflow-y-auto px-3.5 pt-3.5"
            style={{ paddingBottom: "max(1.25rem, env(safe-area-inset-bottom))" }}
          >
            {loading ? (
              <div className="flex justify-center py-14">
                <Loader2 size={20} className="animate-spin text-slate-400" />
              </div>
            ) : tab === "intro" ? (
              <>
                {slides.length === 0 ? (
                  <div className="rounded-2xl bg-slate-50 px-4 py-8 text-center text-[12.5px] text-slate-500 dark:bg-[#141519] dark:text-slate-400">
                    {L.noIntro}
                  </div>
                ) : (
                  <>
                    <div
                      onScroll={onScroll}
                      className="flex snap-x snap-mandatory overflow-x-auto [&::-webkit-scrollbar]:hidden"
                      style={{ scrollbarWidth: "none" }}
                    >
                      {slides.map((n) => (
                        <div key={n.id} className="w-full shrink-0 snap-center">
                          <div className="relative aspect-[16/10] overflow-hidden rounded-2xl bg-slate-200 dark:bg-[#0f1013]">
                            {n.image_url ? (
                              <img src={n.image_url} alt="" loading="lazy" className="h-full w-full object-cover" />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-emerald-400 to-sky-500">
                                <Megaphone size={36} className="text-white/90" />
                              </div>
                            )}
                            {n.action_url && (
                              <button
                                onClick={() => go(n)}
                                className="absolute bottom-2.5 right-2.5 rounded-full bg-yellow-400 px-3.5 py-1.5 text-[12px] font-extrabold text-black shadow-lg transition active:scale-95"
                              >
                                {L.cta}
                              </button>
                            )}
                          </div>
                          <h3 className="mt-2.5 text-[14px] font-bold leading-5 text-slate-900 dark:text-white">
                            {n.title}
                          </h3>
                          {n.body && (
                            <>
                              <p
                                className="mt-0.5 whitespace-pre-line break-words text-[12px] leading-[18px] text-slate-500 dark:text-slate-400"
                                style={expanded[n.id] ? undefined : clamp}
                              >
                                {n.body}
                              </p>
                              {n.body.length > 70 && (
                                <button
                                  onClick={() => setExpanded((p) => ({ ...p, [n.id]: !p[n.id] }))}
                                  className="text-[12px] font-medium text-slate-700 underline dark:text-slate-200"
                                >
                                  {expanded[n.id] ? L.less : L.more}
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      ))}
                    </div>

                    {slides.length > 1 && (
                      <div className="mt-3 flex justify-center gap-1.5">
                        {slides.map((n, i) => (
                          <span
                            key={n.id}
                            className={`h-1.5 w-1.5 rounded-full transition ${
                              i === slide ? "bg-slate-800 dark:bg-white" : "bg-slate-300 dark:bg-white/25"
                            }`}
                          />
                        ))}
                      </div>
                    )}
                  </>
                )}

                {history.length > 0 && (
                  <div className="mt-4 space-y-2">
                    {history.map((n) => (
                      <NotifCard key={n.id} n={n} />
                    ))}
                  </div>
                )}

                {slides.length > 0 && (
                  <div className="mt-4 rounded-2xl bg-slate-50 px-4 py-3.5 text-center text-[12px] leading-5 text-slate-500 dark:bg-[#141519] dark:text-slate-400">
                    {L.noOld}
                  </div>
                )}
              </>
            ) : groups.length === 0 ? (
              <div className="rounded-2xl bg-slate-50 px-4 py-10 text-center dark:bg-[#141519]">
                <Bell size={28} className="mx-auto mb-2 text-slate-300 dark:text-slate-600" />
                <p className="text-[12.5px] font-bold text-slate-600 dark:text-slate-300">{L.noNotif}</p>
                <p className="mt-0.5 text-[11.5px] text-slate-400 dark:text-slate-500">{L.noNotifSub}</p>
              </div>
            ) : (
              <div className="space-y-4">
                {groups.map((g) => (
                  <div key={g.key}>
                    <p className="mb-1.5 text-[12px] font-medium text-slate-500 dark:text-slate-400">{g.label}</p>
                    <div className="space-y-2">
                      {g.list.map((n) => (
                        <NotifCard key={n.id} n={n} />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
