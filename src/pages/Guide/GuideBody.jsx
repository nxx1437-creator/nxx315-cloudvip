import React from "react";
import { Link } from "react-router-dom";

const LINK_CLS =
  "font-semibold text-emerald-600 underline underline-offset-2 dark:text-emerald-300";
const IMG_RE = /^!\[([^\]]*)\]\(([^)]+)\)$/;
const VIDEO_RE = /^video:\s*(\S+)$/i;
const YT_RE = /(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([\w-]{11})/;
const TEXT = "text-[14px] leading-6 text-slate-600 dark:text-slate-300";

// Markdown inline: **đậm** và [chữ](link)
function renderInline(text) {
  if (!text) return null;

  const regex = /(\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))/g;
  const parts = [];
  let lastIndex = 0;
  let match;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) parts.push(text.slice(lastIndex, match.index));

    const token = match[0];
    const key = `inline-${parts.length}`;

    if (token.startsWith("**")) {
      parts.push(
        <strong key={key} className="font-bold text-slate-900 dark:text-white">
          {token.slice(2, -2)}
        </strong>
      );
    } else {
      const m = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (m) {
        const [, label, url] = m;
        parts.push(
          url.startsWith("http") ? (
            <a key={key} href={url} target="_blank" rel="noopener noreferrer" className={LINK_CLS}>
              {label}
            </a>
          ) : (
            <Link key={key} to={url} className={LINK_CLS}>
              {label}
            </Link>
          )
        );
      } else {
        parts.push(token);
      }
    }
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < text.length) parts.push(text.slice(lastIndex));
  return parts.length > 0 ? parts : text;
}

// Video: link YouTube -> khung nhúng, còn lại (.mp4...) -> thẻ video có nút phát
function VideoBlock({ src }) {
  const yt = src.match(YT_RE);
  if (yt) {
    return (
      <div className="my-3 aspect-video w-full overflow-hidden rounded-2xl border border-slate-200 bg-black dark:border-slate-800">
        <iframe
          src={`https://www.youtube.com/embed/${yt[1]}`}
          title="Video hướng dẫn"
          className="h-full w-full"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      </div>
    );
  }
  return (
    <video
      src={src}
      controls
      playsInline
      preload="metadata"
      className="my-3 block w-full rounded-2xl border border-slate-200 bg-black dark:border-slate-800"
    />
  );
}

// Render phần thân mỗi mục: đoạn văn, danh sách -, danh sách 1., ảnh ![mô tả](link), video: link
export function renderBody(body) {
  if (!body) return null;

  const blocks = [];
  let list = null;
  const flush = () => {
    if (list) {
      blocks.push(list);
      list = null;
    }
  };

  body.split("\n").forEach((line) => {
    const t = line.trim();

    const vid = t.match(VIDEO_RE);
    if (vid) {
      flush();
      blocks.push({ type: "video", src: vid[1] });
      return;
    }
    const img = t.match(IMG_RE);
    if (img) {
      flush();
      blocks.push({ type: "img", alt: img[1], src: img[2] });
      return;
    }
    if (/^[-•]\s+/.test(t)) {
      if (!list || list.type !== "bullet") {
        flush();
        list = { type: "bullet", items: [] };
      }
      list.items.push(t.replace(/^[-•]\s+/, ""));
      return;
    }
    if (/^\d+\.\s+/.test(t)) {
      if (!list || list.type !== "number") {
        flush();
        list = { type: "number", items: [] };
      }
      list.items.push(t.replace(/^\d+\.\s+/, ""));
      return;
    }

    flush();
    blocks.push(t === "" ? { type: "br" } : { type: "text", content: line });
  });
  flush();

  return blocks.map((b, idx) => {
    if (b.type === "br") return <div key={idx} className="h-1.5" />;

    if (b.type === "video") return <VideoBlock key={idx} src={b.src} />;

    if (b.type === "img") {
      return (
        <img
          key={idx}
          src={b.src}
          alt={b.alt}
          loading="lazy"
          className="my-3 block w-full rounded-2xl border border-slate-200 dark:border-slate-800"
        />
      );
    }

    if (b.type === "bullet") {
      return (
        <ul key={idx} className="my-2.5 space-y-1.5">
          {b.items.map((it, i) => (
            <li key={i} className={`flex gap-2.5 ${TEXT}`}>
              <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
              <span className="flex-1">{renderInline(it)}</span>
            </li>
          ))}
        </ul>
      );
    }

    if (b.type === "number") {
      return (
        <ol key={idx} className="my-2.5 space-y-2">
          {b.items.map((it, i) => (
            <li key={i} className={`flex gap-2.5 ${TEXT}`}>
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-emerald-200 bg-emerald-50 font-mono text-[11px] font-bold text-emerald-700 dark:border-emerald-400/30 dark:bg-emerald-400/10 dark:text-emerald-300">
                {i + 1}
              </span>
              <span className="flex-1">{renderInline(it)}</span>
            </li>
          ))}
        </ol>
      );
    }

    return (
      <p key={idx} className={`my-1.5 whitespace-pre-wrap ${TEXT}`}>
        {renderInline(b.content)}
      </p>
    );
  });
}
