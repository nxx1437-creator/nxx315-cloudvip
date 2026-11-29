import React, { useEffect, useMemo, useState } from "react";
import { Link, useParams, Navigate } from "react-router-dom";
import {
  ArrowLeft,
  ChevronRight,
  ShieldCheck,
  CalendarDays,
  Clock,
  Eye,
  Copy,
  Check,
  FileText,
} from "lucide-react";
import GuideShell from "./GuideShell.jsx";
import {
  ArticleCard,
  CARD,
  Cover,
  PinBadge,
  SectionTitle,
  SupportCTA,
  TagPill,
} from "./GuideParts.jsx";
import { renderBody } from "./GuideBody.jsx";
import { AUTHOR, getArticles } from "./guideMeta.js";
import { bumpGuideView, useGuideViews } from "./useGuideViews.js";

export default function GuideDetail() {
  const { id } = useParams();
  const articles = useMemo(() => getArticles(), []);
  const views = useGuideViews();
  const [bumped, setBumped] = useState(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0 });
    setCopied(false);
    setBumped(null);
    let alive = true;
    bumpGuideView(id).then((n) => {
      if (alive && n != null) setBumped(n);
    });
    return () => {
      alive = false;
    };
  }, [id]);

  const a = articles.find((x) => x.id === id);
  if (!a) return <Navigate to="/guide" replace />;

  const related = [
    ...articles.filter((x) => x.id !== id && x.category === a.category),
    ...articles.filter((x) => x.id !== id && x.category !== a.category),
  ].slice(0, 3);

  const viewCount = Number(bumped ?? views[id] ?? 0);

  const share = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* trình duyệt chặn clipboard: bỏ qua */
    }
  };

  const metaRow = "flex items-center gap-2 text-[13px] text-slate-500 dark:text-slate-400";
  const strong = "font-bold text-slate-800 dark:text-white";
  const ghostBtn =
    "inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2.5 text-[13.5px] font-bold text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200";
  let stepNo = 0;

  return (
    <GuideShell>
      <Link to="/guide" className={ghostBtn}>
        <ArrowLeft size={15} />
        Tất cả bài viết
      </Link>

      <div className="mt-4 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[12.5px] text-slate-400">
        <Link to="/" className="hover:text-emerald-600">
          Trang chủ
        </Link>
        <ChevronRight size={12} />
        <Link to="/guide" className="hover:text-emerald-600">
          Hướng dẫn
        </Link>
        <ChevronRight size={12} />
        <span>{a.category}</span>
      </div>

      <article className={`mt-4 ${CARD} p-5`}>
        <div className="flex flex-wrap gap-2">
          <TagPill>{a.category}</TagPill>
          {a.pinned && <PinBadge text="Ghim" />}
        </div>

        <h2 className="mt-4 text-[22px] font-extrabold leading-tight tracking-tight text-slate-900 dark:text-white">
          {a.title}
        </h2>

        <div className="mt-3 space-y-1.5">
          <div className={metaRow}>
            <ShieldCheck size={15} />
            <span>
              Đăng bởi: <b className={strong}>{AUTHOR}</b>
            </span>
          </div>
          <div className={metaRow}>
            <CalendarDays size={15} />
            <span>
              Cập nhật: <b className={strong}>{a.date}</b>
            </span>
          </div>
          <div className={`${metaRow} flex-wrap gap-x-5`}>
            <span className="inline-flex items-center gap-2">
              <Clock size={15} />
              <b className={strong}>{a.minutes} phút đọc</b>
            </span>
            <span className="inline-flex items-center gap-2">
              <Eye size={15} />
              <b className={strong}>{viewCount.toLocaleString("vi-VN")}</b> lượt xem
            </span>
          </div>
        </div>

        <div className="my-4 h-px bg-slate-100 dark:bg-slate-800" />

        {a.cover && (
          <div className="mb-4 overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800">
            <Cover a={a} natural />
          </div>
        )}

        {a.description && (
          <div className="rounded-2xl border-l-4 border-emerald-500 bg-emerald-50 px-4 py-3 text-[14px] leading-6 text-slate-700 dark:bg-emerald-400/10 dark:text-slate-200">
            {a.description}
          </div>
        )}

        <div className="mt-5 space-y-5">
          {a.sections.map((sec, idx) => {
            if (sec.heading) stepNo += 1;
            return (
              <section key={idx}>
                {sec.heading && (
                  <div className="flex items-start gap-2.5">
                    <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-500 font-mono text-[13px] font-bold text-white">
                      {stepNo}
                    </div>
                    <h3 className="flex-1 text-[16.5px] font-bold leading-snug text-slate-900 dark:text-white">
                      {sec.heading}
                    </h3>
                  </div>
                )}
                <div className="mt-1.5">{renderBody(sec.body)}</div>
              </section>
            );
          })}
        </div>

        <div className="my-5 h-px bg-slate-100 dark:bg-slate-800" />

        <div className="flex flex-wrap items-center gap-2.5">
          <Link to="/guide" className={ghostBtn}>
            <ArrowLeft size={15} />
            Quay lại
          </Link>
          <button
            onClick={share}
            className="inline-flex items-center gap-2 rounded-full bg-emerald-500 px-4 py-2.5 text-[13.5px] font-bold text-white"
          >
            {copied ? <Check size={15} /> : <Copy size={15} />}
            {copied ? "Đã sao chép link" : "Chia sẻ bài viết"}
          </button>
        </div>
      </article>

      <div className="mt-4">
        <SupportCTA />
      </div>

      {related.length > 0 && (
        <div className="pt-8">
          <SectionTitle icon={<FileText size={16} />}>Bài liên quan</SectionTitle>
          <div className="grid gap-4">
            {related.map((r) => (
              <ArticleCard key={r.id} a={r} views={views[r.id]} showDate />
            ))}
          </div>
        </div>
      )}
    </GuideShell>
  );
}
