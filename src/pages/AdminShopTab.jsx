import React, { useCallback, useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient.js";
import { fmt, fmtDate, STATUS } from "../lib/shopApi.js";

const BTN = "rounded-full bg-[#101010] px-4 py-2 text-[13px] font-medium text-white disabled:opacity-50";
const BTN2 = "rounded-full border border-[#e5e7eb] bg-white px-4 py-2 text-[13px] font-medium text-[#242424] disabled:opacity-50";
const BOX = "rounded-xl bg-white p-4 shadow-[0_1px_5px_-4px_rgba(36,36,36,0.7),0_4px_8px_rgba(36,36,36,0.05)]";
const INPUT = "w-full rounded-xl border border-[#e5e7eb] bg-white px-3 py-2 text-[14px] outline-none focus:border-[#101010]";
const LABEL = "mb-1 block text-[12px] font-medium text-[#6b7280]";

/* ============================ ĐƠN HÀNG ============================ */
function Orders() {
  const [rows, setRows] = useState([]);
  const [f, setF] = useState("pending");
  const [open, setOpen] = useState(null);
  const [delivery, setDelivery] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    let q = supabase.from("shop_orders").select("*, profiles(username)").order("created_at", { ascending: false }).limit(100);
    if (f !== "all") q = q.eq("status", f);
    const { data } = await q;
    setRows(data || []);
  }, [f]);
  useEffect(() => { load(); }, [load]);

  const act = async (o, status) => {
    if (status === "cancelled" && !window.confirm("Huỷ đơn và hoàn xu cho khách?")) return;
    setBusy(true);
    const { error } = await supabase.rpc("admin_shop_update_order", {
      p_order_id: o.id, p_status: status, p_note: note.trim() || null, p_delivery: delivery.trim() || null,
    });
    setBusy(false);
    if (error) return alert("Lỗi: " + error.message);
    setOpen(null); setDelivery(""); setNote("");
    load();
  };

  const FS = [["pending", "Chờ duyệt"], ["processing", "Đang xử lý"], ["success", "Thành công"], ["cancelled", "Đã huỷ"], ["all", "Tất cả"]];

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {FS.map(([k, l]) => (
          <button key={k} onClick={() => setF(k)} className={f === k ? BTN : BTN2}>{l}</button>
        ))}
      </div>
      {rows.length === 0 && <div className={`${BOX} text-center text-[14px] text-[#6b7280]`}>Không có đơn nào.</div>}
      {rows.map((o) => (
        <div key={o.id} className={`${BOX} space-y-2`}>
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="font-semibold">{o.item_name} <span className="text-[#6b7280]">× {o.quantity}</span></p>
              <p className="text-[13px] text-[#6b7280]">
                {o.profiles?.username || o.user_id.slice(0, 8)} · {fmtDate(o.created_at)} · {fmt(o.total)} xu
              </p>
            </div>
            <span className={`shrink-0 rounded-full border px-2.5 py-1 text-[12px] font-semibold ${STATUS[o.status].cls}`}>
              {STATUS[o.status].label}
            </span>
          </div>
          {o.delivery && <p className="break-all rounded-lg bg-[#f4f4f4] p-2 font-mono text-[12px]">{o.delivery.length > 120 ? o.delivery.slice(0, 120) + "..." : o.delivery}</p>}
          {o.admin_note && <p className="text-[13px] text-[#6b7280]">Ghi chú: {o.admin_note}</p>}

          {(o.status === "pending" || o.status === "processing") && (
            open === o.id ? (
              <div className="space-y-2 border-t border-[#e5e7eb] pt-3">
                <div>
                  <label className={LABEL}>Thông tin giao cho khách (tài khoản, mã... mỗi dòng một cái)</label>
                  <textarea value={delivery} onChange={(e) => setDelivery(e.target.value)} rows={3} className={INPUT} />
                </div>
                <div>
                  <label className={LABEL}>Ghi chú cho khách (không bắt buộc)</label>
                  <input value={note} onChange={(e) => setNote(e.target.value)} className={INPUT} />
                </div>
                <div className="flex flex-wrap gap-2">
                  <button disabled={busy} onClick={() => act(o, "success")} className={BTN}>Hoàn tất</button>
                  {o.status === "pending" && <button disabled={busy} onClick={() => act(o, "processing")} className={BTN2}>Đang xử lý</button>}
                  <button disabled={busy} onClick={() => act(o, "cancelled")} className={`${BTN2} !text-rose-600`}>Huỷ & hoàn xu</button>
                  <button disabled={busy} onClick={() => setOpen(null)} className={BTN2}>Đóng</button>
                </div>
              </div>
            ) : (
              <button onClick={() => { setOpen(o.id); setDelivery(o.delivery || ""); setNote(o.admin_note || ""); }} className={BTN}>Xử lý đơn</button>
            )
          )}
        </div>
      ))}
    </div>
  );
}

/* ============================ SẢN PHẨM ============================ */
const EMPTY = { name: "", description: "", image_url: "", price: "", kind: "auto", stock: "", max_per_order: 10, sort_order: 0, active: true };

function Products() {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const { data } = await supabase.from("shop_items").select("*").order("sort_order").order("created_at", { ascending: false });
    setItems(data || []);
  }, []);
  useEffect(() => { load(); }, [load]);

  const set = (k, v) => setForm((p) => ({ ...p, [k]: v }));

  const save = async () => {
    if (!form.name.trim() || form.price === "") return alert("Cần nhập tên và giá.");
    setBusy(true);
    const payload = {
      name: form.name.trim(),
      description: form.description?.trim() || null,
      image_url: form.image_url?.trim() || null,
      price: Number(form.price),
      kind: form.kind,
      stock: form.kind === "preorder" && form.stock !== "" && form.stock !== null ? Number(form.stock) : null,
      max_per_order: Number(form.max_per_order) || 10,
      sort_order: Number(form.sort_order) || 0,
      active: !!form.active,
    };
    const { error } = form.id
      ? await supabase.from("shop_items").update(payload).eq("id", form.id)
      : await supabase.from("shop_items").insert(payload);
    setBusy(false);
    if (error) return alert("Lỗi: " + error.message);
    setForm(null);
    load();
  };

  const toggle = async (it) => {
    await supabase.from("shop_items").update({ active: !it.active }).eq("id", it.id);
    load();
  };

  if (form) {
    return (
      <div className={`${BOX} space-y-3`}>
        <h3 className="font-semibold">{form.id ? "Sửa sản phẩm" : "Thêm sản phẩm"}</h3>
        <div><label className={LABEL}>Tên sản phẩm</label><input value={form.name} onChange={(e) => set("name", e.target.value)} className={INPUT} /></div>
        <div><label className={LABEL}>Mô tả</label><textarea rows={3} value={form.description || ""} onChange={(e) => set("description", e.target.value)} className={INPUT} /></div>
        <div><label className={LABEL}>Ảnh (tên file trong bucket game_logos, hoặc link đầy đủ)</label><input value={form.image_url || ""} onChange={(e) => set("image_url", e.target.value)} className={INPUT} /></div>
        <div className="grid grid-cols-2 gap-3">
          <div><label className={LABEL}>Giá (xu)</label><input type="number" value={form.price} onChange={(e) => set("price", e.target.value)} className={INPUT} /></div>
          <div>
            <label className={LABEL}>Loại</label>
            <select value={form.kind} onChange={(e) => set("kind", e.target.value)} className={INPUT}>
              <option value="auto">Auto (giao từ kho code)</option>
              <option value="preorder">Đặt trước (admin duyệt)</option>
            </select>
          </div>
          {form.kind === "preorder" && (
            <div><label className={LABEL}>Số lượng tồn (để trống = không giới hạn)</label><input type="number" value={form.stock ?? ""} onChange={(e) => set("stock", e.target.value)} className={INPUT} /></div>
          )}
          <div><label className={LABEL}>Tối đa mỗi lần mua</label><input type="number" value={form.max_per_order} onChange={(e) => set("max_per_order", e.target.value)} className={INPUT} /></div>
          <div><label className={LABEL}>Thứ tự hiển thị (nhỏ lên trước)</label><input type="number" value={form.sort_order} onChange={(e) => set("sort_order", e.target.value)} className={INPUT} /></div>
        </div>
        <label className="flex items-center gap-2 text-[14px]"><input type="checkbox" checked={!!form.active} onChange={(e) => set("active", e.target.checked)} /> Đang bán</label>
        <div className="flex gap-2">
          <button disabled={busy} onClick={save} className={BTN}>{busy ? "Đang lưu..." : "Lưu"}</button>
          <button disabled={busy} onClick={() => setForm(null)} className={BTN2}>Huỷ</button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <button onClick={() => setForm({ ...EMPTY })} className={BTN}>+ Thêm sản phẩm</button>
      {items.length === 0 && <div className={`${BOX} text-center text-[14px] text-[#6b7280]`}>Chưa có sản phẩm.</div>}
      {items.map((it) => (
        <div key={it.id} className={`${BOX} flex items-center justify-between gap-3`}>
          <div className="min-w-0">
            <p className="truncate font-semibold">{it.name}</p>
            <p className="text-[13px] text-[#6b7280]">
              {fmt(it.price)} xu · {it.kind === "auto" ? "Auto" : "Đặt trước"} · đã bán {it.sold_count} · {it.active ? "Đang bán" : "Đã ẩn"}
            </p>
          </div>
          <div className="flex shrink-0 gap-2">
            <button onClick={() => setForm({ ...it })} className={BTN2}>Sửa</button>
            <button onClick={() => toggle(it)} className={BTN2}>{it.active ? "Ẩn" : "Hiện"}</button>
          </div>
        </div>
      ))}
    </div>
  );
}

/* ============================ KHO CODE ============================ */
function Codes() {
  const [items, setItems] = useState([]);
  const [stats, setStats] = useState({});
  const [sel, setSel] = useState("");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    const { data } = await supabase.from("shop_items").select("id,name").eq("kind", "auto").order("sort_order");
    const list = data || [];
    setItems(list);
    setSel((s) => s || list[0]?.id || "");
    const st = {};
    await Promise.all(list.map(async (it) => {
      const [a, b] = await Promise.all([
        supabase.from("shop_item_codes").select("id", { count: "exact", head: true }).eq("item_id", it.id).eq("used", false),
        supabase.from("shop_item_codes").select("id", { count: "exact", head: true }).eq("item_id", it.id).eq("used", true),
      ]);
      st[it.id] = { left: a.count || 0, used: b.count || 0 };
    }));
    setStats(st);
  }, []);
  useEffect(() => { load(); }, [load]);

  const lines = [...new Set(text.split("\n").map((l) => l.trim()).filter(Boolean))];

  const upload = async () => {
    if (!sel || lines.length === 0) return;
    setBusy(true); setMsg("");
    let added = 0;
    for (let i = 0; i < lines.length; i += 25) {
      const chunk = lines.slice(i, i + 25).map((code) => ({ item_id: sel, code }));
      const { error } = await supabase.from("shop_item_codes").insert(chunk);
      if (error) { setMsg(`Lỗi sau khi nạp ${added} mã: ${error.message}`); setBusy(false); load(); return; }
      added += chunk.length;
    }
    setBusy(false);
    setText("");
    setMsg(`Đã nạp ${added} mã vào kho.`);
    load();
  };

  const clearUnused = async () => {
    if (!sel || !window.confirm("Xoá TOÀN BỘ mã chưa bán của sản phẩm này?")) return;
    const { error } = await supabase.from("shop_item_codes").delete().eq("item_id", sel).eq("used", false);
    if (error) return alert("Lỗi: " + error.message);
    setMsg("Đã xoá các mã chưa bán.");
    load();
  };

  if (items.length === 0) {
    return <div className={`${BOX} text-center text-[14px] text-[#6b7280]`}>Chưa có sản phẩm loại Auto. Thêm sản phẩm ở tab "Sản phẩm" trước.</div>;
  }

  return (
    <div className="space-y-3">
      <div className={`${BOX} space-y-2`}>
        {items.map((it) => (
          <div key={it.id} className="flex items-center justify-between gap-3 text-[14px]">
            <span className="min-w-0 truncate font-medium">{it.name}</span>
            <span className="shrink-0 text-[#6b7280]">còn <b className="text-[#101010]">{stats[it.id]?.left ?? "…"}</b> · đã bán {stats[it.id]?.used ?? "…"}</span>
          </div>
        ))}
      </div>

      <div className={`${BOX} space-y-3`}>
        <h3 className="font-semibold">Nạp mã vào kho</h3>
        <div>
          <label className={LABEL}>Sản phẩm</label>
          <select value={sel} onChange={(e) => setSel(e.target.value)} className={INPUT}>
            {items.map((it) => <option key={it.id} value={it.id}>{it.name}</option>)}
          </select>
        </div>
        <div>
          <label className={LABEL}>Mỗi dòng một mã / tài khoản (một mã tuyệt đối không xuống dòng giữa chừng)</label>
          <textarea value={text} onChange={(e) => setText(e.target.value)} rows={8} className={`${INPUT} font-mono text-[12px]`} placeholder="Dán các mã vào đây..." />
          <p className="mt-1 text-[12px] text-[#6b7280]">{lines.length} mã hợp lệ (đã bỏ dòng trống và trùng)</p>
        </div>
        {msg && <p className="text-[13px] font-medium text-emerald-700">{msg}</p>}
        <div className="flex flex-wrap gap-2">
          <button disabled={busy || lines.length === 0} onClick={upload} className={BTN}>{busy ? "Đang nạp..." : `Nạp ${lines.length} mã`}</button>
          <button disabled={busy} onClick={clearUnused} className={`${BTN2} !text-rose-600`}>Xoá mã chưa bán</button>
        </div>
      </div>
    </div>
  );
}

/* ============================ TAB CHÍNH ============================ */
export default function AdminShopTab() {
  const [tab, setTab] = useState("orders");
  const T = [["orders", "Đơn hàng"], ["products", "Sản phẩm"], ["codes", "Kho code"]];
  return (
    <div className="space-y-4">
      <h2 className="text-[20px] font-semibold">Cửa hàng vật phẩm</h2>
      <div className="flex gap-2">
        {T.map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)} className={tab === k ? BTN : BTN2}>{l}</button>
        ))}
      </div>
      {tab === "orders" && <Orders />}
      {tab === "products" && <Products />}
      {tab === "codes" && <Codes />}
    </div>
  );
}
