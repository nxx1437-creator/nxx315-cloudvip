import React from "react";
import { Link } from "react-router-dom";

const Y = "#FFD90F";
const LINK_CLS = "font-semibold underline underline-offset-2";
const IMG_RE = /^!\[([^\]]*)\]\(([^)]+)\)$/;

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
        <strong key={key} className="font-bold text-white">
          {token.slice(2, -2)}
        </strong>
      );
    } else {
      const m = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (m) {
        const [, label, url] = m;
        parts.push(
          url.startsWith("http") ? (
            <a
              key={key}
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className={LINK_CLS}
              style={{ color: Y }}
            >
              {label}
            </a>
          ) : (
            <Link key={key} to={url} className={LINK_CLS} style={{ color: Y }}>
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

// Render phần thân của mỗi mục: đoạn văn, danh sách -, danh sách 1., ảnh ![mô tả](link)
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

    if (b.type === "img") {
      return (
        <img
          key={idx}
          src={b.src}
          alt={b.alt}
          loading="lazy"
          className="my-3 block w-full rounded-xl border border-white/10"
        />
      );
    }

    if (b.type === "bullet") {
      return (
        <ul key={idx} className="my-2.5 space-y-1.5">
          {b.items.map((it, i) => (
            <li key={i} className="flex gap-2.5 text-[14px] leading-6 text-zinc-300">
              <span
                className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full"
                style={{ backgroundColor: Y }}
              />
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
            <li key={i} className="flex gap-2.5 text-[14px] leading-6 text-zinc-300">
              <span
                className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[11px] font-bold"
                style={{
                  color: Y,
                  borderColor: "rgba(255,217,15,.45)",
                  backgroundColor: "rgba(255,217,15,.12)",
                }}
              >
                {i + 1}
              </span>
              <span className="flex-1">{renderInline(it)}</span>
            </li>
          ))}
        </ol>
      );
    }

    return (
      <p
        key={idx}
        className="my-1.5 whitespace-pre-wrap text-[14px] leading-6 text-zinc-300"
      >
        {renderInline(b.content)}
      </p>
    );
  });
}
