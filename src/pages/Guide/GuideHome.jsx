import React, { useMemo, useRef, useState } from "react";
import { Search, Star, Tag, FileText } from "lucide-react";
import GuideShell from "./GuideShell.jsx";
import { ArticleCard, SectionTitle, YELLOW } from "./GuideParts.jsx";
import { getArticles, getCategories, normalize } from "./guideMeta.js";

export default function GuideHome() {
  const articles = useMemo(() => getArticles(), []);
  const categories = useMemo(() => getCategories(articles), [articles]);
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
    `inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[13px] font-bold transition ${
      active
        ? "border-[#b8860b] bg-[#2b2508] text-[#FFD90F]"
        : "border-white/10 bg-[#1b1b1f] text-zinc-200"
    }`;

  return (
    <GuideShell>
      <div className="rounded-2xl border border-white/10 bg-[#111114]/95 p-3.5">
        <form onSubmit={submit}>
          <div className="flex items-center gap-2.5 rounded-xl border border-white/15 bg-[#17171a] px-3.5 py-2.5">
            <Search size={17} className="shrink-0 text-zinc-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm bài viết hướng dẫn, mẹo kiếm xu..."
              className="w-full bg-transparent text-[14px] text-zinc-100 outline-none placeholder:text-zinc-500"
            />
          </div>

          <button
            type="submit"
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-[15px] font-extrabold text-black transition active:scale-[0.99]"
            style={{
              backgroundColor: YELLOW,
              boxShadow: "0 8px 24px -10px rgba(255,217,15,.55)",
            }}
          >
            <Search size={16} strokeWidth={2.8} />
            Tìm Kiếm
          </button>
        </form>

        <div className="my-3.5 h-px bg-white/10" />

        <div className="flex flex-wrap gap-2">
          <button onClick={() => setCat("all")} className={chipCls(cat === "all")}>
            <Star size={14} fill="currentColor" />
            Tất cả
          </button>

          {categories.map((c) => (
            <button
              key={c.label}
              onClick={() => setCat(c.label)}
              className={chipCls(cat === c.label)}
            >
              <Tag size={13} fill="currentColor" />
              {c.label}
              <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full border border-white/15 bg-black/30 px-1.5 text-[11px] text-zinc-100">
                {c.count}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div ref={resultsRef} className="scroll-mt-20 pt-6">
        {articles.length === 0 && (
          <div className="rounded-2xl border border-white/10 bg-[#131316] p-8 text-center text-[14px] text-zinc-400">
            Chưa có bài hướng dẫn nào. Quay lại sau nhé!
          </div>
        )}

        {articles.length > 0 && filtered.length === 0 && (
          <div className="rounded-2xl border border-white/10 bg-[#131316] p-8 text-center text-[14px] text-zinc-400">
            Không tìm thấy bài viết phù hợp.
          </div>
        )}

        {filtering && filtered.length > 0 && (
          <>
            <SectionTitle icon={<FileText size={18} />}>
              Kết quả ({filtered.length})
            </SectionTitle>
            <div className="grid gap-4 md:grid-cols-2">
              {filtered.map((a) => (
                <ArticleCard key={a.id} a={a} />
              ))}
            </div>
          </>
        )}

        {!filtering && (
          <>
            {pinned.length > 0 && (
              <>
                <SectionTitle
                  color="#F59E0B"
                  icon={<Star size={18} fill="currentColor" />}
                >
                  Hướng dẫn nổi bật / ghim
                </SectionTitle>
                <div className="grid gap-4 md:grid-cols-2">
                  {pinned.map((a) => (
                    <ArticleCard key={a.id} a={a} />
                  ))}
                </div>
              </>
            )}

            {rest.length > 0 && (
              <div className={pinned.length > 0 ? "pt-8" : ""}>
                <SectionTitle icon={<FileText size={18} />}>
                  Tất cả hướng dẫn
                </SectionTitle>
                <div className="grid gap-4 md:grid-cols-2">
                  {rest.map((a) => (
                    <ArticleCard key={a.id} a={a} />
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </GuideShell>
  );
}
