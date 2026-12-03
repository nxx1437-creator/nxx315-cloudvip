// src/components/admin/PageNoticesTab.jsx — Admin: viết / sửa / bật tắt thông báo popup cho từng trang
// Bảng page_notices (RLS: ai cũng đọc được thông báo đang bật, chỉ admin mới thêm/sửa/xóa). Popup hiển thị ở components/PageNoticePopup.jsx.
import React, { useCallback, useEffect, useState } from "react";
import { Megaphone, Pencil, Plus, Trash2 } from "lucide-react";
import { supabase } from "../../lib/supabaseClient.js";
import { NOTICE_PAGES, pageLabel } from "../../lib/noticePages.js";

const CARD =
  "rounded-xl bg-white p-4 shadow-[0_1px_5px_-4px_rgba(36,36,36,0.7),0_4px_8px_rgba(36,36,36,0.05)]";
const INPUT =
  "w-full rounded-lg border border-[#e5e7eb] bg-white px-3 py-2.5 text-[14px] outline-none focus:border-[#101010]";
const EMPTY = { id: null, page_key: "all", title: "Thông báo", body: "", active: true };

export default function PageNoticesTab() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(null); // null = đang đóng form
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null); // { ok, text }

  const load = useCallback(async () => {
    const { data, error } = await supabase
      .from("page_notices")
      .select("*")
      .order("updated_at", { ascending: false })
      .limit(200);
    if (!error) setRows(data || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const flash = (ok, text) => {
    setMsg({ ok, text });
    setTimeout(() => setMsg(null), 2500);
  };

  const save = async () => {
    if (!form || busy) return;
    const body = form.body.trim();
    if (!body) return flash(false, "Nhập nội dung thông báo");
    const payload = {
      page_key: form.page_key,
      title: form.title.trim() || "Thông báo",
      body,
      active: form.active,
      updated_at: new Date().toISOString(),
    };
    setBusy(true);
    const res = form.id
      ? await supabase.from("page_notices").update(payload).eq("id", form.id)
      : await supabase.from("page_notices").insert(payload);
    setBusy(false);
    if (res.error) return flash(false, "Không lưu được: " + res.error.message);
    flash(true, form.id ? "Đã cập nhật thông báo" : "Đã thêm thông báo");
    setForm(null);
    load();
  };

  const toggle = async (n) => {
    const { error } = await supabase
      .from("page_notices")
      .update({ active: !n.active })
      .eq("id", n.id);
    if (error) return flash(false, "Không đổi được trạng thái");
    setRows((r) => r.map((x) => (x.id === n.id ? { ...x, active: !n.active } : x)));
  };

  const remove = async (n) => {
    if (!window.confirm(`Xóa thông báo "${n.title}" (${pageLabel(n.page_key)})?`)) return;
    const { error } = await supabase.from("page_notices").delete().eq("id", n.id);
    if (error) return flash(false, "Không xóa được");
    setRows((r) => r.filter((x) => x.id !== n.id));
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="flex items-center gap-2 text-[20px] font-semibold">
            <Megaphone size={20} /> Thông báo theo trang
          </h1>
          <p className="text-[13px] text-[#6b7280]">
            Popup hiện cho người dùng khi vào đúng trang đã chọn.
          </p>
        </div>
        {!form && (
          <button
            type="button"
            onClick={() => setForm({ ...EMPTY })}
            className="flex shrink-0 items-center gap-1.5 rounded-full bg-[#101010] px-4 py-2 text-[14px] font-semibold text-white active:scale-95"
          >
            <Plus size={16} /> Thêm
          </button>
        )}
      </div>

      {msg && (
        <p
          className={`rounded-lg px-3 py-2 text-[13.5px] font-medium ${
            msg.ok ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"
          }`}
        >
          {msg.text}
        </p>
      )}

      {form && (
        <div className={`${CARD} space-y-3`}>
          <h2 className="text-[16px] font-semibold">{form.id ? "Sửa thông báo" : "Thông báo mới"}</h2>

          <label className="block">
            <span className="mb-1 block text-[13px] font-medium text-[#6b7280]">Hiện ở trang</span>
            <select
              value={form.page_key}
              onChange={(e) => setForm({ ...form, page_key: e.target.value })}
              className={INPUT}
            >
              {NOTICE_PAGES.map((p) => (
                <option key={p.key} value={p.key}>
                  {p.label}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="mb-1 block text-[13px] font-medium text-[#6b7280]">Tiêu đề</span>
            <input
              value={form.title}
              maxLength={100}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="Ví dụ: Thông Báo Đua Top"
              className={INPUT}
            />
          </label>

          <label className="block">
            <span className="mb-1 block text-[13px] font-medium text-[#6b7280]">Nội dung</span>
            <textarea
              value={form.body}
              maxLength={2000}
              rows={5}
              onChange={(e) => setForm({ ...form, body: e.target.value })}
              placeholder="Ví dụ: Quà sẽ được trao vào sáng thứ 2 hàng tuần."
              className={`${INPUT} resize-y`}
            />
            <span className="mt-1 block text-right text-[12px] text-[#898989]">{form.body.length}/2000</span>
          </label>

          <label className="flex items-center gap-2 text-[14px]">
            <input
              type="checkbox"
              checked={form.active}
              onChange={(e) => setForm({ ...form, active: e.target.checked })}
              className="h-4 w-4"
            />
            Đang bật (hiện cho người dùng)
          </label>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={save}
              disabled={busy}
              className="flex-1 rounded-full bg-[#101010] py-2.5 text-[14px] font-semibold text-white disabled:opacity-60"
            >
              {busy ? "Đang lưu..." : "Lưu"}
            </button>
            <button
              type="button"
              onClick={() => setForm(null)}
              className="rounded-full border border-[#e5e7eb] bg-white px-5 py-2.5 text-[14px] font-semibold"
            >
              Hủy
            </button>
          </div>
        </div>
      )}

      {loading ? (
        <p className="py-8 text-center text-[14px] text-[#6b7280]">Đang tải...</p>
      ) : rows.length === 0 ? (
        <p className={`${CARD} text-center text-[14px] text-[#6b7280]`}>Chưa có thông báo nào.</p>
      ) : (
        <div className="space-y-3">
          {rows.map((n) => (
            <div key={n.id} className={CARD}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <span className="inline-block rounded-full bg-[#f4f4f4] px-2.5 py-0.5 text-[12px] font-semibold">
                    {pageLabel(n.page_key)}
                  </span>
                  <p className="mt-1.5 break-words text-[15px] font-semibold">{n.title}</p>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-0.5 text-[12px] font-semibold ${
                    n.active ? "bg-emerald-50 text-emerald-700" : "bg-[#f4f4f4] text-[#6b7280]"
                  }`}
                >
                  {n.active ? "Đang bật" : "Đang tắt"}
                </span>
              </div>
              <p className="mt-2 whitespace-pre-line break-words text-[14px] leading-6 text-[#4b5563]">{n.body}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => toggle(n)}
                  className="rounded-full border border-[#e5e7eb] px-3.5 py-1.5 text-[13px] font-semibold"
                >
                  {n.active ? "Tắt" : "Bật"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setForm({ id: n.id, page_key: n.page_key, title: n.title, body: n.body, active: n.active });
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  className="flex items-center gap-1.5 rounded-full border border-[#e5e7eb] px-3.5 py-1.5 text-[13px] font-semibold"
                >
                  <Pencil size={13} /> Sửa
                </button>
                <button
                  type="button"
                  onClick={() => remove(n)}
                  className="flex items-center gap-1.5 rounded-full border border-rose-200 px-3.5 py-1.5 text-[13px] font-semibold text-rose-600"
                >
                  <Trash2 size={13} /> Xóa
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
