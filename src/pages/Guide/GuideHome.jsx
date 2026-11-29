import React, { useMemo, useRef, useState } from "react";
import { Search, Star, Tag, FileText } from "lucide-react";
import GuideShell from "./GuideShell.jsx";
import { ArticleCard, CARD, SectionTitle } from "./GuideParts.jsx";
import { getArticles, getCategories, normalize } from "./guideMeta.js";
import { useGuideViews } from "./useGuideViews.js";

export default function GuideHome() {
  const articles = useMemo(() => getArticles(), []);
  const categories = useMemo(() => getCategories(articles), [articles]);
  const views = useGuideViews();
  const [query, setQuery] = useState("");
  const [cat, setCat] = useState("all");
  const resultsRef = useRef(null);

  const kw = normalize(query.trim());
  const filtered = articles.filter(
    (a) => (cat === "all" || a.category === cat) && (!kw || a.search.includes(kw))
  );
  const filtering = Boolean(kw) || cat !== "all";
  const pinned = filtered.filter((a) => a.pinned);
  const rest = filtered.filter((a) => !a.pinned);

  const submit = (e) => {
    e.preventDefault();
    document.activeElement?.blur?.();
    resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const chipCls = (active) =>
    `inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 font-mono text-[12px] font-bold uppercase tracking-wider transition ${
      active
        ? "border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-400/40 dark:bg-emerald-400/10 dark:text-emerald-300"
        : "border-slate-200 bg-white text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400"
    }`;

  const card = (a) => <ArticleCard key={a.id} a={a} views={views[a.id]} />;
  const empty = "p-8 text-center text-[14px] text-slate-500 dark:text-slate-400";

  return (
    <GuideShell>
      <div className={`${CARD} p-4`}>
        <form onSubmit={submit} className="flex items-center gap-2">
          <div className="flex min-w-0 flex-1 items-center gap-2.5 rounded-full border border-slate-200 bg-slate-50 px-4 py-2.5 dark:border-slate-700 dark:bg-slate-800">
            <Search size={16} className="shrink-0 text-slate-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm bài hướng dẫn..."
              className="w-full bg-transparent text-[14px] text-slate-900 outline-none placeholder:text-slate-400 dark:text-white"
            />
          </div>
          <button
            type="submit"
            className="shrink-0 rounded-full bg-emerald-500 px-5 py-2.5 text-[14px] font-bold text-white transition active:scale-95"
          >
            Tìm
          </button>
        </form>

        {categories.length > 0 && (
          <div className="mt-3.5 flex flex-wrap gap-2 border-t border-slate-100 pt-3.5 dark:border-slate-800">
            <button onClick={() => setCat("all")} className={chipCls(cat === "all")}>
              <Star size={13} fill="currentColor" />
              Tất cả
            </button>

            {categories.map((c) => (
              <button
                key={c.label}
                onClick={() => setCat(c.label)}
                className={chipCls(cat === c.label)}
              >
                <Tag size={12} fill="currentColor" />
                {c.label}
                <span className="text-[11px] opacity-70">{c.count}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      <div ref={resultsRef} className="scroll-mt-20 pt-6">
        {articles.length === 0 && (
          <div className={`${CARD} ${empty}`}>Chưa có bài hướng dẫn nào. Quay lại sau nhé!</div>
        )}

        {articles.length > 0 && filtered.length === 0 && (
          <div className={`${CARD} ${empty}`}>Không tìm thấy bài viết phù hợp.</div>
        )}

        {filtering && filtered.length > 0 && (
          <>
            <SectionTitle icon={<FileText size={16} />}>Kết quả ({filtered.length})</SectionTitle>
            <div className="grid gap-4 md:grid-cols-2">{filtered.map(card)}</div>
          </>
        )}

        {!filtering && (
          <>
            {pinned.length > 0 && (
              <>
                <SectionTitle
                  color="text-amber-600 dark:text-amber-300"
                  icon={<Star size={16} fill="currentColor" />}
                >
                  Nổi bật
                </SectionTitle>
                <div className="grid gap-4 md:grid-cols-2">{pinned.map(card)}</div>
              </>
            )}

            {rest.length > 0 && (
              <div className={pinned.length > 0 ? "pt-8" : ""}>
                <SectionTitle icon={<FileText size={16} />}>Tất cả hướng dẫn</SectionTitle>
                <div className="grid gap-4 md:grid-cols-2">{rest.map(card)}</div>
              </div>
            )}
          </>
        )}
      </div>
    </GuideShell>
  );
}
