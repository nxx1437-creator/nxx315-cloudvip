import React, { useMemo, useRef, useState } from "react";
import { Search, Star, Tag, FileText } from "lucide-react";
import GuideShell from "./GuideShell.jsx";
import { ArticleCard, SectionTitle, YELLOW } from "./GuideParts.jsx";
import { GUIDE_GROUPS, getArticles, normalize } from "./guideMeta.js";

export default function GuideHome() {
  const articles = useMemo(() => getArticles(), []);
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState("all");
  const resultsRef = useRef(null);

  const kw = normalize(query.trim());
  const filtered = articles.filter(
    (a) =>
      (group === "all" || a.group.id === group) &&
      (!kw || a.search.includes(kw))
  );
  const filtering = Boolean(kw) || group !== "all";
  const pinned = filtered.filter((a) => a.pinned);
  const rest = filtered.filter((a) => !a.pinned);

  const submit = (e) => {
    e.preventDefault();
    document.activeElement?.blur?.();
    resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const chipCls = (active) =>
    `inline-flex items-center gap-2 rounded-full border px-5 py-3 text-[17px] font-bold transition ${
      active
        ? "border-[#b8860b] bg-[#2b2508] text-[#FFD90F]"
        : "border-white/10 bg-[#1b1b1f] text-zinc-200 hover:bg-[#222226]"
    }`;

  return (
    <GuideShell>
      {/* Ô TÌM KIẾM + CHIP NHÓM */}
      <div className="rounded-3xl border border-white/10 bg-[#111114]/95 p-5">
        <form onSubmit={submit}>
          <div className="flex items-center gap-3 rounded-2xl border border-white/15 bg-[#17171a] px-4 py-4">
            <Search size={22} className="shrink-0 text-zinc-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm bài viết hướng dẫn, mẹo kiếm xu..."
              className="w-full bg-transparent text-[16px] text-zinc-100 outline-none placeholder:text-zinc-500"
            />
          </div>

          <button
            type="submit"
            className="mt-4 flex w-full items-center justify-center gap-2.5 rounded-2xl py-4 text-[19px] font-extrabold text-black transition active:scale-[0.99]"
            style={{
              backgroundColor: YELLOW,
              boxShadow: "0 10px 30px -10px rgba(255,217,15,.55)",
            }}
          >
            <Search size={20} strokeWidth={2.8} />
            Tìm Kiếm
          </button>
        </form>

        <div className="my-5 h-px bg-white/10" />

        <div className="flex flex-wrap gap-3">
          <button
            onClick={() => setGroup("all")}
            className={chipCls(group === "all")}
          >
            <Star size={18} fill="currentColor" />
            Tất cả
          </button>

          {GUIDE_GROUPS.map((g) => (
            <button
              key={g.id}
              onClick={() => setGroup(g.id)}
              className={chipCls(group === g.id)}
            >
              <Tag size={17} fill="currentColor" />
              {g.label}
              <span className="flex h-7 min-w-[28px] items-center justify-center rounded-full border border-white/15 bg-black/30 px-2 text-[14px] text-zinc-100">
                {g.items.length}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div ref={resultsRef} className="scroll-mt-24 pt-8">
        {filtered.length === 0 && (
          <div className="rounded-3xl border border-white/10 bg-[#131316] p-8 text-center text-[15px] text-zinc-400">
            Không tìm thấy bài viết phù hợp.
          </div>
        )}

        {/* ĐANG LỌC / TÌM: một danh sách kết quả */}
        {filtering && filtered.length > 0 && (
          <>
            <SectionTitle icon={<FileText size={22} />}>
              Kết quả ({filtered.length})
            </SectionTitle>
            <div className="grid gap-5 sm:grid-cols-2">
              {filtered.map((a) => (
                <ArticleCard key={a.id} a={a} />
              ))}
            </div>
          </>
        )}

        {/* MẶC ĐỊNH: NỔI BẬT / GHIM + TẤT CẢ */}
        {!filtering && (
          <>
            {pinned.length > 0 && (
              <>
                <SectionTitle
                  color="#F59E0B"
                  icon={<Star size={22} fill="currentColor" />}
                >
                  Hướng dẫn nổi bật / ghim
                </SectionTitle>
                <div className="grid gap-5 sm:grid-cols-2">
                  {pinned.map((a) => (
                    <ArticleCard key={a.id} a={a} />
                  ))}
                </div>
              </>
            )}

            {rest.length > 0 && (
              <div className="pt-10">
                <SectionTitle icon={<FileText size={22} />}>
                  Tất cả hướng dẫn
                </SectionTitle>
                <div className="grid gap-5 sm:grid-cols-2">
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
