import { useState } from "react";
import { Megaphone, Bell, Image as ImageIcon } from "lucide-react";
import { supabase } from "../../lib/supabaseClient";

// Gửi thông báo cho TẤT CẢ người dùng (gọi hàm admin_send_notification trong Supabase).
// - Giới thiệu  → hiện ở tab "Giới thiệu" của Trung tâm thông tin (banner ảnh lớn)
// - Thông thường → hiện ở tab "Thông báo" (ảnh nhỏ bên trái, nếu có)
const KINDS = [
  { value: "announcement", label: "Giới thiệu", hint: "Banner ảnh lớn, có mô tả và nút Xem ngay", icon: Megaphone },
  { value: "normal", label: "Thông thường", hint: "Thông báo ngắn, ảnh nhỏ (không bắt buộc)", icon: Bell },
];

const field =
  "w-full rounded-xl border border-slate-200 bg-white p-2.5 text-sm text-slate-900 outline-none focus:border-sky-400 dark:border-white/10 dark:bg-[#141519] dark:text-white";

export default function BroadcastForm() {
  const [kind, setKind] = useState("announcement");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [image, setImage] = useState("");
  const [url, setUrl] = useState("");
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState(null);

  const intro = kind === "announcement";

  const handleSend = async () => {
    if (!title.trim()) return;
    if (!window.confirm("Gửi thông báo này cho tất cả người dùng?")) return;
    setSending(true);
    setResult(null);
    try {
      const { data, error } = await supabase.rpc("admin_send_notification", {
        p_kind: kind,
        p_title: title.trim(),
        p_body: body.trim() || null,
        p_image_url: image.trim() || null,
        p_url: url.trim() || null,
        p_icon: null,
      });
      if (error) throw error;
      setResult(`✅ Đã gửi cho ${data} người.`);
      setTitle("");
      setBody("");
      setImage("");
      setUrl("");
    } catch (err) {
      setResult("Lỗi: " + (err?.message || "không gửi được"));
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-[#1c1d22]">
      <h3 className="mb-3 text-sm font-bold text-slate-800 dark:text-white">Gửi thông báo hàng loạt</h3>

      {/* Chọn loại */}
      <div className="mb-3 grid grid-cols-2 gap-2">
        {KINDS.map((k) => {
          const Icon = k.icon;
          const on = kind === k.value;
          return (
            <button
              key={k.value}
              type="button"
              onClick={() => setKind(k.value)}
              className={`rounded-xl border p-2.5 text-left transition ${
                on
                  ? "border-sky-400 bg-sky-50 dark:border-sky-400/60 dark:bg-sky-500/10"
                  : "border-slate-200 bg-white dark:border-white/10 dark:bg-[#141519]"
              }`}
            >
              <span className="flex items-center gap-1.5 text-[13px] font-bold text-slate-800 dark:text-white">
                <Icon size={14} /> {k.label}
              </span>
              <span className="mt-0.5 block text-[11px] leading-4 text-slate-500 dark:text-slate-400">{k.hint}</span>
            </button>
          );
        })}
      </div>

      <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Tiêu đề" className={`mb-2 ${field}`} />
      <textarea
        value={body}
        onChange={(e) => setBody(e.target.value)}
        placeholder={intro ? "Mô tả (hiện 2 dòng, bấm Xem thêm để đọc hết)" : "Nội dung (không bắt buộc)"}
        rows={intro ? 4 : 2}
        className={`mb-2 ${field}`}
      />
      <div className="mb-2 flex items-center gap-2">
        <ImageIcon size={16} className="shrink-0 text-slate-400" />
        <input
          value={image}
          onChange={(e) => setImage(e.target.value)}
          placeholder={intro ? "Link ảnh banner (nên ngang 16:10)" : "Link ảnh nhỏ (không bắt buộc)"}
          className={field}
        />
      </div>
      <input
        value={url}
        onChange={(e) => setUrl(e.target.value)}
        placeholder={intro ? "Link nút Xem ngay, ví dụ /store (không bắt buộc)" : "Link khi bấm vào (không bắt buộc)"}
        className={`mb-3 ${field}`}
      />

      {/* Xem trước */}
      {(title.trim() || image.trim()) && (
        <div className="mb-3 rounded-xl bg-slate-50 p-3 dark:bg-[#141519]">
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-slate-400">Xem trước</p>
          {intro ? (
            <>
              <div className="aspect-[16/10] overflow-hidden rounded-xl bg-slate-200 dark:bg-[#0f1013]">
                {image.trim() ? (
                  <img src={image.trim()} alt="" className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full items-center justify-center bg-gradient-to-br from-emerald-400 to-sky-500">
                    <Megaphone size={36} className="text-white/90" />
                  </div>
                )}
              </div>
              <p className="mt-2 text-[14px] font-bold text-slate-900 dark:text-white">{title}</p>
              <p className="line-clamp-2 text-[12.5px] text-slate-500 dark:text-slate-400">{body}</p>
            </>
          ) : (
            <div className="flex items-center gap-3">
              {image.trim() ? (
                <img src={image.trim()} alt="" className="h-12 w-12 rounded-xl object-cover" />
              ) : (
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-sky-100 text-sky-600 dark:bg-sky-500/15 dark:text-sky-300">
                  <Bell size={20} />
                </div>
              )}
              <div className="min-w-0">
                <p className="text-[14px] font-bold text-slate-900 dark:text-white">{title}</p>
                <p className="text-[12.5px] text-slate-500 dark:text-slate-400">{body}</p>
              </div>
            </div>
          )}
        </div>
      )}

      <button
        onClick={handleSend}
        disabled={sending || !title.trim()}
        className="w-full rounded-xl bg-sky-500 py-2.5 text-sm font-bold text-white disabled:opacity-50"
      >
        {sending ? "Đang gửi..." : "Gửi cho tất cả người dùng"}
      </button>

      {result && <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">{result}</p>}
    </div>
  );
}
