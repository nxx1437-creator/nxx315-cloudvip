import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  Link2,
  Loader2,
  Search,
  User,
} from "lucide-react";

import { supabase } from "../lib/supabaseClient.js";
import PaymentSection from "./RobloxPayment.jsx";
import TermsCheckbox from "./TermsCheckbox.jsx";
import {
  Caption,
  IconBox,
  Panel,
  PillButton,
  TermsPanel,
  TextField,
} from "./pay/DimensionKit.jsx";
import {
  LAST_USERNAME_KEY,
  PLUS_COIN_PER_ROBUX,
  PLUS_ID,
  PLUS_MAX,
  PLUS_MIN,
  PLUS_NET_RATE,
  formatCoin,
} from "../lib/robloxData.js";

const PASS_RE =
  /^(?:https?:\/\/)?(?:www\.)?roblox\.com\/(?:[a-z]{2}(?:-[a-z]{2})?\/)?game-pass\/(\d{4,15})(?:[\/?#].*)?$/i;
const ID_RE = /^\d{4,15}$/;

// Nhận ID game pass (chỉ số) hoặc link đầy đủ, tự tạo link chuẩn
function parsePassLink(value) {
  const v = String(value || "").trim();
  const id = ID_RE.test(v) ? v : v.match(PASS_RE)?.[1];
  if (!id) return null;
  return { id, url: `https://www.roblox.com/game-pass/${id}` };
}

function lastUsername() {
  try {
    return localStorage.getItem(LAST_USERNAME_KEY) || "";
  } catch {
    return "";
  }
}

const num = (n) => new Intl.NumberFormat("vi-VN").format(n);

// Robux Plus: tự nhập số Robux, tự tạo game pass đúng giá rồi dán ID
export default function RobloxPlusFlow({ coins = 0, onEarn }) {
  const [view, setView] = useState("form"); // form | payment
  const [username, setUsername] = useState(lastUsername);
  const [robloxUser, setRobloxUser] = useState(null);
  const [robuxText, setRobuxText] = useState("");
  const [link, setLink] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [checking, setChecking] = useState(false);
  const [creating, setCreating] = useState(false);
  const [order, setOrder] = useState(null);
  const [error, setError] = useState("");

  const robux = /^\d+$/.test(robuxText.trim()) ? Number(robuxText.trim()) : 0;
  const robuxOk = robux >= PLUS_MIN && robux <= PLUS_MAX;
  const price = robuxOk ? robux * PLUS_COIN_PER_ROBUX : 0;
  const net = robuxOk ? Math.floor(robux * PLUS_NET_RATE) : 0;
  const parsed = parsePassLink(link);

  const checkUser = async () => {
    const value = username.trim();
    if (!value) return setError("Vui lòng nhập username Roblox.");
    setChecking(true);
    setError("");
    setRobloxUser(null);
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session?.access_token)
        throw new Error("Phiên đăng nhập hết hạn, hãy đăng nhập lại.");
      const res = await fetch(
        `/api/roblox-user?username=${encodeURIComponent(value)}`,
        { headers: { Authorization: `Bearer ${session.access_token}` } }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Không kiểm tra được tài khoản.");
      setRobloxUser(data);
      try {
        localStorage.setItem(LAST_USERNAME_KEY, value);
      } catch {}
    } catch (e) {
      setError(e.message || "Không kiểm tra được tài khoản.");
    } finally {
      setChecking(false);
    }
  };

  useEffect(() => {
    if (username.trim() && !robloxUser) checkUser();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const missing = [];
  if (!robloxUser) missing.push("tìm và chọn tài khoản Roblox");
  if (!robuxOk) missing.push(`số Robux từ ${PLUS_MIN} đến ${num(PLUS_MAX)}`);
  if (!parsed) missing.push("ID game pass hợp lệ");
  if (!agreed) missing.push("đồng ý điều khoản");

  const createOrder = async () => {
    setError("");
    if (missing.length) return setError("Bạn còn thiếu: " + missing.join(" · "));

    // Quay lại từ bước thanh toán mà không đổi gì -> dùng lại đơn cũ
    if (
      order &&
      order.status === "pending" &&
      order.package_id === PLUS_ID &&
      Number(order.robux) === robux &&
      Number(order.roblox_user_id) === Number(robloxUser.id) &&
      order.contact_value === parsed.url
    ) {
      setView("payment");
      return;
    }

    setCreating(true);
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session?.access_token)
        throw new Error("Phiên đăng nhập hết hạn, hãy đăng nhập lại.");

      const response = await fetch(
        "https://rwglwovohbyqmbbzdvdj.supabase.co/functions/v1/create-roblox-order",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session.access_token}`,
            apikey: import.meta.env.VITE_SUPABASE_ANON_KEY,
          },
          body: JSON.stringify({
            roblox_user_id: robloxUser.id,
            roblox_username: robloxUser.username,
            roblox_display_name: robloxUser.displayName,
            package_id: PLUS_ID,
            robux,
            receive_method: "gamepass",
            contact_value: parsed.url,
          }),
        }
      );
      const data = await response.json();
      if (!response.ok) throw new Error(data?.error || "Không thể tạo đơn.");

      setOrder(data.order);
      setView("payment");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e) {
      setError(e.message || "Không thể tạo đơn.");
    } finally {
      setCreating(false);
    }
  };

  if (view === "payment") {
    return (
      <PaymentSection
        order={order}
        onBack={() => setView("form")}
        onPaid={(updated) => setOrder(updated)}
        onEarn={onEarn}
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="px-1">
        <h2 className="text-[22px] font-semibold leading-tight tracking-[-0.035em] text-gray-900">
          Roblox (Robux Plus)
        </h2>
        <p className="mt-0.5 text-[13px] text-gray-500">
          Nhập số Robux muốn nhận, tạo game pass đúng giá rồi dán ID vào bên dưới.
        </p>
      </div>

      {error && (
        <div className="flex items-start gap-2.5 rounded-[20px] border border-red-200 bg-red-50 p-4">
          <AlertTriangle size={16} className="mt-0.5 shrink-0 text-red-600" />
          <p className="text-[14px] text-red-700">{error}</p>
        </div>
      )}

      {/* Lưu ý bắt buộc */}
      <div className="rounded-[24px] border border-amber-200 bg-amber-50 p-5">
        <p className="flex items-center gap-2 text-[14px] font-semibold uppercase tracking-wide text-amber-800">
          <AlertTriangle size={16} /> Lưu ý bắt buộc trước khi tạo đơn
        </p>
        <p className="mt-2 text-[13px] leading-6 text-amber-900">
          Vui lòng <b>tắt định giá khu vực (Regional Pricing)</b> cho game pass trước khi
          tạo đơn, và đặt giá game pass <b>đúng bằng số Robux</b> hiện ở mục &quot;Giá
          game pass cần đặt&quot; bên dưới (trước thuế).
        </p>
      </div>

      {/* Tài khoản */}
      <Panel className="p-5 shadow-sm">
        <div className="mb-5 flex items-center gap-3">
          <IconBox icon={User} />
          <div>
            <h2 className="text-[20px] font-semibold leading-tight tracking-[-0.035em] text-gray-900">
              Username Roblox
            </h2>
            <p className="text-[13px] text-gray-500">
              Nhập username rồi bấm Tìm kiếm để chọn đúng tài khoản
            </p>
          </div>
        </div>

        <div className="flex gap-2">
          <div className="min-w-0 flex-1">
            <TextField
              icon={User}
              value={username}
              onChange={(e) => {
                setUsername(e.target.value);
                if (robloxUser) setRobloxUser(null);
              }}
              onKeyDown={(e) => e.key === "Enter" && checkUser()}
              placeholder="Nhập username Roblox"
              autoComplete="off"
              autoCapitalize="none"
            />
          </div>
          <button
            type="button"
            onClick={checkUser}
            disabled={checking || !username.trim()}
            className="flex h-14 shrink-0 items-center justify-center gap-2 rounded-full bg-gray-900 px-5 text-[14px] text-white transition hover:bg-gray-700 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {checking ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <Search size={16} />
            )}
            <span className="hidden sm:inline">
              {checking ? "Đang tìm" : "Tìm kiếm"}
            </span>
          </button>
        </div>

        {robloxUser && (
          <div className="mt-4 flex items-center gap-3 rounded-[16px] border border-gray-200 bg-gray-50 p-3">
            {robloxUser.avatar ? (
              <img
                src={robloxUser.avatar}
                alt=""
                className="h-12 w-12 rounded-[12px] object-cover"
              />
            ) : (
              <span className="flex h-12 w-12 items-center justify-center rounded-[12px] bg-gray-200 text-gray-600">
                <User size={20} />
              </span>
            )}
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-1.5 text-[13px] text-gray-900">
                <CheckCircle2 size={14} /> Đã xác nhận tài khoản
              </p>
              <p className="truncate text-[15px] font-semibold text-gray-900">
                {robloxUser.displayName || robloxUser.username}
              </p>
              <p className="truncate text-[12px] text-gray-500">
                @{robloxUser.username} · ID: {robloxUser.id}
              </p>
            </div>
          </div>
        )}
      </Panel>

      {/* Số Robux + quy đổi */}
      <Panel className="p-5 shadow-sm">
        <Caption>Số Robux muốn nhận</Caption>
        <TextField
          value={robuxText}
          onChange={(e) => setRobuxText(e.target.value.replace(/[^\d]/g, ""))}
          placeholder={`Tối thiểu ${PLUS_MIN} Robux`}
          inputMode="numeric"
          autoComplete="off"
        />
        {robuxText && !robuxOk && (
          <p className="mt-2 text-[12px] text-red-600">
            Số Robux phải từ {PLUS_MIN} đến {num(PLUS_MAX)}.
          </p>
        )}

        <div className="mt-5 overflow-hidden rounded-[20px] border border-gray-200">
          <div className="flex items-center justify-between border-b border-gray-200 bg-gray-50 px-4 py-3">
            <span className="text-[13px] text-gray-600">Số Coin thanh toán</span>
            <span className="text-[16px] font-semibold text-gray-900">
              {robuxOk ? formatCoin(price) : "—"}
            </span>
          </div>
          <div className="space-y-2.5 px-4 py-3 text-[13px]">
            <div className="flex items-center justify-between">
              <span className="text-gray-600">Giá game pass cần đặt</span>
              <span className="font-semibold text-gray-900">
                {robuxOk ? `${num(robux)} Robux` : "0 Robux"}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-600">Tỉ giá</span>
              <span className="text-gray-900">
                1 Robux = {PLUS_COIN_PER_ROBUX} Coin
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-600">Thực nhận sau thuế (70%)</span>
              <span className="font-semibold text-gray-900">
                {robuxOk ? `${num(net)} Robux` : "0 Robux"}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-600">Coin của bạn</span>
              <span
                className={robuxOk && coins < price ? "text-red-600" : "text-gray-900"}
              >
                {num(coins)} Coin
              </span>
            </div>
          </div>
        </div>
        <p className="mt-3 rounded-[14px] bg-gray-50 p-3 text-[12px] leading-5 text-gray-500">
          Roblox đánh thuế 30% qua game pass nên bạn chỉ thực nhận 70% số Robux về tài
          khoản. Robux về sau khoảng 120 giờ vì Roblox giữ lại để chống gian lận.
        </p>
      </Panel>

      {/* ID game pass */}
      <Panel className="p-5 shadow-sm">
        <Caption>ID game pass</Caption>
        <TextField
          icon={Link2}
          value={link}
          onChange={(e) => setLink(e.target.value)}
          placeholder="Dán ID game pass, ví dụ 123456789"
          inputMode="numeric"
          autoComplete="off"
          autoCapitalize="none"
        />
        <p className="mt-2 text-[12px] leading-5 text-gray-500">
          Game pass phải do chính tài khoản trên tạo trong game cá nhân (không dùng game
          của nhóm), đang bật bán và đặt đúng giá. ID là dãy số trong link
          roblox.com/game-pass/<b>số ID</b>/tên.
        </p>
        {link.trim() && !parsed && (
          <p className="mt-2 text-[12px] text-red-600">
            ID chưa đúng. ID game pass là dãy số (4 đến 15 chữ số).
          </p>
        )}
        {parsed && (
          <p className="mt-2 break-all text-[12px] text-gray-600">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 size={13} /> Link game pass tự tạo:
            </span>
            <span className="mt-0.5 block text-gray-500">{parsed.url}</span>
          </p>
        )}
      </Panel>

      {/* Điều khoản + tạo đơn */}
      <Panel className="p-5 shadow-sm">
        <TermsPanel>
          <TermsCheckbox checked={agreed} onChange={setAgreed} accentColor="gray" />
        </TermsPanel>

        {missing.length > 0 && (
          <p className="mt-3 text-[13px] text-gray-500">
            Còn thiếu: {missing.join(" · ")}
          </p>
        )}

        <div className="mt-4">
          <PillButton onClick={createOrder} disabled={missing.length > 0 || creating}>
            {creating ? (
              <>
                <Loader2 size={16} className="animate-spin" /> Đang kiểm tra và tạo đơn...
              </>
            ) : (
              <>
                Tạo đơn {robuxOk ? `· ${formatCoin(price)}` : ""}
                <ChevronRight size={17} />
              </>
            )}
          </PillButton>
        </div>
      </Panel>
    </div>
  );
}
