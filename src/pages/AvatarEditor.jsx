// src/pages/AvatarEditor.jsx — tạo nhân vật 3D kiểu Roblox: /avatar (lưu vào profiles.avatar_config qua RPC set_avatar_config)
// Ảnh bìa của hồ sơ được dùng làm phông nền phía sau nhân vật (giống lúc hiển thị ở thẻ hồ sơ).
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { supabase } from "../lib/supabaseClient.js";
import useSession from "../hooks/useSession.js";
import TopHeader from "../components/TopHeader.jsx";
import Avatar3D, { DEFAULT_AVATAR } from "../components/avatar3d/Avatar3D.jsx";

const COLORS = [
  ["skin", "Da"],
  ["hair", "Tóc"],
  ["shirt", "Áo"],
  ["pants", "Quần"],
  ["shoes", "Giày"],
];
const SKIN_TONES = ["#ffe0c7", "#ffd7b5", "#f1c27d", "#d9a066", "#b97a4b", "#8d5524", "#5c3a21"];
const FACES = [
  ["smile", "Cười nhẹ"],
  ["happy", "Vui"],
  ["wink", "Nháy mắt"],
  ["cool", "Ngầu"],
];
const HAIRS = [
  ["short", "Ngắn"],
  ["long", "Dài"],
  ["twin", "Hai bún"],
  ["spiky", "Dựng"],
];
const HATS = [
  ["none", "Không"],
  ["cap", "Mũ lưỡi trai"],
  ["cat", "Tai mèo"],
  ["headphones", "Tai nghe"],
  ["crown", "Vương miện"],
];

function Chips({ list, value, onPick }) {
  return (
    <div className="flex flex-wrap gap-2">
      {list.map(([v, label]) => (
        <button
          key={v}
          type="button"
          onClick={() => onPick(v)}
          className={`rounded-full border px-3 py-1.5 text-[13px] ${
            value === v ? "border-[#1f2328] bg-[#1f2328] text-white" : "border-[#d0d7de] bg-white text-[#1f2328]"
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

export default function AvatarEditor() {
  const navigate = useNavigate();
  const { session } = useSession();
  const uid = session?.user?.id;
  const [cfg, setCfg] = useState(DEFAULT_AVATAR);
  const [cover, setCover] = useState(null);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState(null);

  useEffect(() => {
    if (!uid) return;
    supabase
      .from("profiles")
      .select("avatar_config,cover_url")
      .eq("id", uid)
      .maybeSingle()
      .then(({ data }) => {
        if (data?.avatar_config) setCfg({ ...DEFAULT_AVATAR, ...data.avatar_config });
        if (data?.cover_url) setCover(data.cover_url);
      });
  }, [uid]);

  const set = (k, v) => setCfg((c) => ({ ...c, [k]: v }));

  const save = async () => {
    if (saving) return;
    setSaving(true);
    const { data, error } = await supabase.rpc("set_avatar_config", { p_config: cfg });
    setSaving(false);
    const ok = !error && data?.success;
    setMsg({ ok, text: ok ? "Đã lưu nhân vật" : "Lưu thất bại, thử lại nhé" });
    setTimeout(() => setMsg(null), 2400);
  };

  const back = () => (window.history.length > 1 ? navigate(-1) : navigate("/profile"));

  return (
    <div className="min-h-screen bg-white text-[#1f2328]">
      <TopHeader variant="gh" />
      <div className="border-b border-[#d0d7de]">
        <div className="mx-auto flex max-w-3xl items-center gap-3 px-4 py-3">
          <button
            type="button"
            onClick={back}
            aria-label="Quay lại"
            className="flex h-8 w-8 items-center justify-center rounded-md border border-[#d0d7de] hover:bg-[#f3f4f6]"
          >
            <ArrowLeft size={16} />
          </button>
          <div>
            <h1 className="text-[16px] font-semibold">Nhân vật 3D</h1>
            <p className="text-[12px] text-[#656d76]">Kéo để xoay, chọn màu và phụ kiện. Ảnh bìa của bạn là nền phía sau.</p>
          </div>
        </div>
      </div>

      <div className="mx-auto grid max-w-3xl gap-4 px-4 pb-10 pt-4 md:grid-cols-2">
        <div className="relative overflow-hidden rounded-md border border-[#d0d7de] bg-gradient-to-b from-[#7d8794] to-[#2b313b]">
          {cover && (
            <img
              src={cover}
              alt=""
              referrerPolicy="no-referrer"
              onError={(e) => {
                e.currentTarget.style.display = "none";
              }}
              className="absolute inset-0 h-full w-full object-cover"
            />
          )}
          <div className="relative">
            <Avatar3D cfg={cfg} height={420} />
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <p className="mb-1.5 text-[13px] font-semibold">Màu da</p>
            <div className="flex flex-wrap gap-2">
              {SKIN_TONES.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-label={`Màu da ${c}`}
                  onClick={() => set("skin", c)}
                  className={`h-8 w-8 rounded-full border-2 ${cfg.skin === c ? "border-[#1f2328]" : "border-white ring-1 ring-[#d0d7de]"}`}
                  style={{ background: c }}
                />
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {COLORS.map(([k, label]) => (
              <label key={k} className="flex items-center gap-2 text-[14px]">
                <input
                  type="color"
                  value={cfg[k]}
                  onChange={(e) => set(k, e.target.value)}
                  className="h-9 w-9 cursor-pointer rounded border border-[#d0d7de] bg-white p-0.5"
                />
                {label}
              </label>
            ))}
          </div>
          <div>
            <p className="mb-1.5 text-[13px] font-semibold">Kiểu tóc</p>
            <Chips list={HAIRS} value={cfg.hairStyle} onPick={(v) => set("hairStyle", v)} />
          </div>
          <div>
            <p className="mb-1.5 text-[13px] font-semibold">Khuôn mặt</p>
            <Chips list={FACES} value={cfg.face} onPick={(v) => set("face", v)} />
          </div>
          <div>
            <p className="mb-1.5 text-[13px] font-semibold">Phụ kiện đầu</p>
            <Chips list={HATS} value={cfg.hat} onPick={(v) => set("hat", v)} />
          </div>
          <button
            type="button"
            onClick={save}
            disabled={saving || !uid}
            className="w-full rounded-md bg-[#1f2328] px-4 py-2.5 text-[14px] font-semibold text-white disabled:opacity-60"
          >
            {saving ? "Đang lưu..." : "Lưu nhân vật"}
          </button>
        </div>
      </div>

      {msg && (
        <div
          className={`fixed inset-x-4 bottom-6 z-50 mx-auto max-w-sm rounded-md border px-4 py-2.5 text-center text-[14px] font-semibold ${
            msg.ok ? "border-[#1a7f37] bg-[#dafbe1] text-[#1a7f37]" : "border-[#cf222e] bg-[#ffebe9] text-[#cf222e]"
          }`}
        >
          {msg.text}
        </div>
      )}
    </div>
  );
}
