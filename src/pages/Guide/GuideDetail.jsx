import React, { useEffect, useMemo, useState } from "react";
import { Link, useParams, Navigate } from "react-router-dom";
import {
  ArrowLeft,
  ChevronRight,
  ShieldCheck,
  CalendarDays,
  Clock,
  Copy,
  Check,
  FileText,
} from "lucide-react";
import { GUIDE_CONTENT } from "./guideData.js";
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
import { AUTHOR, UPDATED_AT, getArticles } from "./guideMeta.js";

export default function GuideDetail() {
  const { id } = useParams();
  const articles = useMemo(() => getArticles(), []);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0 });
    setCopied(false);
  }, [id]);

  const a = articles.find((x) => x.id === id);
  const content = GUIDE_CONTENT[id];
  if (!a || !content) return <Navigate to="/guide" replace />;

  const related = [
    ...articles.filter((x) => x.id !== id && x.group.id === a.group.id),
    ...articles.filter((x) => x.id !== id && x.group.id !== a.group.id),
  ].slice(0, 3);

  const share = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* trình duyệt chặn clipboard: bỏ qua */
    }
  };

  const metaRow = "flex items-center gap-2.5 text-[16px] text-zinc-400";

  return (
    <GuideShell>
      <div className="mx-auto max-w-3xl">
        <Link
          to="/guide"
          className="inline-flex items-center gap-3 rounded-2xl border border-white/15 bg-[#111114] px-6 py-4 text-[18px] font-bold text-white"
        >
          <ArrowLeft size={20} />
          Tất Cả Bài Viết
        </Link>

        {/* BREADCRUMB */}
        <div className="mt-6 flex flex-wrap items-center gap-x-2 gap-y-1 text-[16px] text-zinc-500">
          <Link to="/" className="hover:text-zinc-300">
            Trang chủ
          </Link>
          <ChevronRight size={14} />
          <Link to="/guide" className="hover:text-zinc-300">
            Hướng dẫn
          </Link>
          <ChevronRight size={14} />
          <span>{a.group.label}</span>
          <ChevronRight size={14} />
          <span className="text-zinc-200">{a.title}</span>
        </div>

        {/* BÀI VIẾT */}
        <article className="mt-6 rounded-3xl border border-white/10 bg-[#111114]/95 p-5">
          <div className="flex flex-wrap gap-3">
            <TagPill>{a.group.label}</TagPill>
            {a.pinned && <PinBadge text="Bài viết ghim" />}
          </div>

          <h2 className="mt-5 text-[30px] font-extrabold leading-tight tracking-tight text-white">
            {a.title}
          </h2>

          <div className="mt-5 space-y-3">
            <div className={metaRow}>
              <ShieldCheck size={20} />
              <span>
                Đăng bởi: <b className="text-white">{AUTHOR}</b>
              </span>
            </div>
            <div className={metaRow}>
              <CalendarDays size={20} />
              <span>
                Cập nhật: <b className="text-white">{UPDATED_AT}</b>
              </span>
            </div>
            <div className={metaRow}>
              <Clock size={20} />
              <span>
                Ước tính: <b className="text-white">{a.minutes} phút đọc</b>
              </span>
            </div>
          </div>

          <div className="my-5 h-px bg-white/10" />

          <div className="overflow-hidden rounded-2xl border border-white/10">
            <Cover a={a} tall />
          </div>

          {/* TÓM TẮT */}
          <div
            className="mt-5 rounded-2xl border border-white/10 bg-[#17171a] px-5 py-4 text-[17px] leading-8 text-zinc-100"
            style={{ borderLeft: `4px solid ${YELLOW}` }}
          >
            {content.description}
          </div>

          {/* NỘI DUNG */}
          <div className="mt-6 space-y-7">
            {content.sections.map((sec, idx) => (
              <section key={idx} id={`sec-${idx}`} className="scroll-mt-24">
                <div className="flex items-start gap-3">
                  <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#FFD90F] text-[14px] font-extrabold text-black">
                    {idx + 1}
                  </div>
                  <h3 className="flex-1 text-[20px] font-extrabold leading-snug text-white">
                    {sec.heading}
                  </h3>
                </div>
                <div className="mt-2">{renderBody(sec.body)}</div>
              </section>
            ))}
          </div>

          <div className="my-6 h-px bg-white/10" />

          <div className="flex flex-col items-start gap-3">
            <Link
              to="/guide"
              className="inline-flex items-center gap-3 rounded-2xl border border-white/15 px-6 py-4 text-[17px] font-bold text-white"
            >
              <ArrowLeft size={19} />
              Quay Lại Danh Sách
            </Link>
            <button
              onClick={share}
              className="inline-flex items-center gap-3 rounded-2xl px-6 py-4 text-[17px] font-extrabold text-black"
              style={{ backgroundColor: YELLOW }}
            >
              {copied ? <Check size={20} /> : <Copy size={20} />}
              {copied ? "Đã Sao Chép Link" : "Chia Sẻ Bài Viết"}
            </button>
          </div>
        </article>

        <div className="mt-6">
          <SupportCTA />
        </div>

        {/* LIÊN QUAN */}
        {related.length > 0 && (
          <div className="pt-10">
            <SectionTitle icon={<FileText size={22} />}>
              Bài viết hướng dẫn liên quan
            </SectionTitle>
            <div className="grid gap-5">
              {related.map((r) => (
                <ArticleCard key={r.id} a={r} />
              ))}
            </div>
          </div>
        )}
      </div>
    </GuideShell>
  );
}
