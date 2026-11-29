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
  Cover,
  PinBadge,
  SectionTitle,
  SupportCTA,
  TagPill,
  YELLOW,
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

  const metaRow = "flex items-center gap-2 text-[13.5px] text-zinc-400";
  let stepNo = 0;

  return (
    <GuideShell>
      <Link
        to="/guide"
        className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-[#111114] px-4 py-2.5 text-[14px] font-bold text-white"
      >
        <ArrowLeft size={16} />
        Tất Cả Bài Viết
      </Link>

      <div className="mt-4 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[13px] text-zinc-500">
        <Link to="/" className="hover:text-zinc-300">
          Trang chủ
        </Link>
        <ChevronRight size={12} />
        <Link to="/guide" className="hover:text-zinc-300">
          Hướng dẫn
        </Link>
        <ChevronRight size={12} />
        <span>{a.category}</span>
        <ChevronRight size={12} />
        <span className="text-zinc-200">{a.title}</span>
      </div>

      <article className="mt-4 rounded-2xl border border-white/10 bg-[#111114]/95 p-4">
        <div className="flex flex-wrap gap-2">
          <TagPill>{a.category}</TagPill>
          {a.pinned && <PinBadge text="Bài viết ghim" />}
        </div>

        <h2 className="mt-4 text-[22px] font-extrabold leading-tight tracking-tight text-white">
          {a.title}
        </h2>

        <div className="mt-3 space-y-2">
          <div className={metaRow}>
            <ShieldCheck size={16} />
            <span>
              Đăng bởi: <b className="text-white">{AUTHOR}</b>
            </span>
          </div>
          <div className={metaRow}>
            <CalendarDays size={16} />
            <span>
              Cập nhật: <b className="text-white">{a.date}</b>
            </span>
          </div>
          <div className={`${metaRow} flex-wrap gap-x-5`}>
            <span className="inline-flex items-center gap-2">
              <Clock size={16} />
              Ước tính: <b className="text-white">{a.minutes} phút đọc</b>
            </span>
            <span className="inline-flex items-center gap-2">
              <Eye size={16} />
              Lượt xem: <b className="text-white">{viewCount.toLocaleString("vi-VN")}</b>
            </span>
          </div>
        </div>

        <div className="my-4 h-px bg-white/10" />

        {a.cover && (
          <div className="mb-4 overflow-hidden rounded-xl border border-white/10">
            <Cover a={a} natural />
          </div>
        )}

        {a.description && (
          <div
            className="rounded-xl border border-white/10 bg-[#17171a] px-4 py-3 text-[14px] leading-6 text-zinc-100"
            style={{ borderLeft: `4px solid ${YELLOW}` }}
          >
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
                    <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#FFD90F] text-[13px] font-extrabold text-black">
                      {stepNo}
                    </div>
                    <h3 className="flex-1 text-[17px] font-bold leading-snug text-white">
                      {sec.heading}
                    </h3>
                  </div>
                )}
                <div className="mt-1.5">{renderBody(sec.body)}</div>
              </section>
            );
          })}
        </div>

        <div className="my-5 h-px bg-white/10" />

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/guide"
            className="inline-flex items-center gap-2 rounded-xl border border-white/15 px-4 py-2.5 text-[14px] font-bold text-white"
          >
            <ArrowLeft size={16} />
            Quay Lại Danh Sách
          </Link>
          <button
            onClick={share}
            className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-[14px] font-extrabold text-black"
            style={{ backgroundColor: YELLOW }}
          >
            {copied ? <Check size={16} /> : <Copy size={16} />}
            {copied ? "Đã Sao Chép Link" : "Chia Sẻ Bài Viết"}
          </button>
        </div>
      </article>

      <div className="mt-4">
        <SupportCTA />
      </div>

      {related.length > 0 && (
        <div className="pt-8">
          <SectionTitle icon={<FileText size={18} />}>
            Bài viết hướng dẫn liên quan
          </SectionTitle>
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
