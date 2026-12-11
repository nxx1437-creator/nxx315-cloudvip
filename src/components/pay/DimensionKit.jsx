import React, { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { AlertTriangle, ArrowLeft, Coins } from "lucide-react";
import RecentTopups from "../store/RecentTopups.jsx";
import { gameFromPath, rowMatchesGame } from "../store/gameFilters.js";

// Bộ giao diện dùng chung cho các trang nạp (nền trắng, viền xám nhạt, nút viên thuốc đen)
const FONT = "'DM Sans','Be Vietnam Pro',ui-sans-serif,system-ui,sans-serif";
const VIOLET =
  "linear-gradient(90deg,rgba(0,0,0,0),rgba(0,0,0,0) 40%,rgba(107,98,242,.565) 50%,rgba(0,0,0,0) 60%,rgba(0,0,0,0))";

export const formatCoin = (n) => Number(n || 0).toLocaleString("vi-VN");

export function DimensionFont() {
  useEffect(() => {
    if (document.getElementById("dimension-font")) return;
    const link = document.createElement("link");
    link.id = "dimension-font";
    link.rel = "stylesheet";
    link.href =
      "https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500&display=swap";
    document.head.appendChild(link);
  }, []);
  return null;
}

// Dải "vừa nạp" tự hiện ở mọi trang /store/<game>. Chỉ hiện đơn hôm nay của đúng game đó.
function GameTopups() {
  const { pathname } = useLocation();
  const game = gameFromPath(pathname);
  if (!game) return null;
  return (
    <div className="mb-3">
      <RecentTopups
        key={game}
        filter={(r) => rowMatchesGame(game, r)}
      />
    </div>
  );
}

export function PageShell({ children }) {
  const kids = React.Children.toArray(children);
  const main = kids[1];

  // Chèn dải "vừa nạp" ngay dưới tiêu đề / banner game (phần tử đầu trong <main>),
  // để vào trang là thấy liền nhưng không nằm trên cùng.
  let content = kids.slice(1);
  if (main && main.type === "main") {
    const inner = React.Children.toArray(main.props.children);
    content = [
      React.cloneElement(
        main,
        undefined,
        inner[0],
        <GameTopups key="game-topups" />,
        ...inner.slice(1)
      ),
      ...kids.slice(2),
    ];
  } else {
    content = [kids[1], <GameTopups key="game-topups" />, ...kids.slice(2)];
  }

  return (
    <div
      className="min-h-screen bg-white pb-36 text-gray-900 antialiased"
      style={{ fontFamily: FONT, fontWeight: 500 }}
    >
      <DimensionFont />
      {kids[0]}
      {content}
    </div>
  );
}

export function Glass({ className = "", children }) {
  return (
    <div
      className={`rounded-2xl border border-gray-200 bg-white ${className}`}
    >
      {children}
    </div>
  );
}

export function Panel({ className = "", children }) {
  return (
    <div
      className={`rounded-2xl border border-gray-200 bg-white ${className}`}
    >
      {children}
    </div>
  );
}

export function PillButton({ className = "", children, ...props }) {
  return (
    <button
      type="button"
      {...props}
      className={`inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-gray-900 px-5 text-[14px] text-white transition hover:bg-gray-700 disabled:cursor-not-allowed disabled:opacity-40 ${className}`}
    >
      {children}
    </button>
  );
}

export function GhostButton({ className = "", children, ...props }) {
  return (
    <button
      type="button"
      {...props}
      className={`inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-gray-300 bg-white px-5 text-[14px] text-gray-800 transition hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-40 ${className}`}
    >
      {children}
    </button>
  );
}

export function Caption({ children }) {
  return (
    <label className="mb-1.5 block text-[12px] text-gray-600">
      {children}
    </label>
  );
}

export function TextField({ icon: Icon, className = "", ...props }) {
  return (
    <div className="relative">
      {Icon && (
        <Icon
          size={16}
          className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
        />
      )}
      <input
        {...props}
        className={`h-11 w-full rounded-xl border border-gray-300 bg-white pr-4 text-[14px] text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-gray-900 ${
          Icon ? "pl-11" : "pl-4"
        } ${className}`}
      />
    </div>
  );
}

export function IconBox({ icon: Icon }) {
  return (
    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gray-100">
      <Icon size={17} className="text-gray-900" />
    </div>
  );
}

export function SectionHeader({ icon, title, sub, right }) {
  return (
    <div className="flex items-center justify-between gap-3 px-0.5">
      <div className="flex items-center gap-2.5">
        <IconBox icon={icon} />
        <div>
          <h2 className="text-[16px] leading-tight text-gray-900">{title}</h2>
          {sub && <p className="text-[12px] text-gray-500">{sub}</p>}
        </div>
      </div>
      {right}
    </div>
  );
}

export function Notice({ icon: Icon = AlertTriangle, title, children }) {
  return (
    <Panel className="flex items-start gap-2.5 bg-gray-50 px-3.5 py-3">
      <Icon size={16} className="mt-0.5 shrink-0 text-gray-700" />
      <div className="min-w-0">
        <p className="text-[14px] text-gray-900">{title}</p>
        <p className="mt-0.5 text-[12px] leading-5 text-gray-600">{children}</p>
      </div>
    </Panel>
  );
}

// Khung đặt quanh ô đồng ý điều khoản (giữ nguyên TermsCheckbox gốc)
export function TermsPanel({ children }) {
  return (
    <div className="mb-3 rounded-2xl border border-gray-200 bg-gray-50 p-3.5 text-gray-900">
      {children}
    </div>
  );
}

export function HeroPanel({
  banner,
  logo,
  eyebrow,
  title,
  subtitle,
  badge,
  perks = [],
  onBack,
}) {
  const hide = (e) => {
    e.currentTarget.style.display = "none";
  };
  return (
    <section className="relative overflow-hidden rounded-2xl border border-gray-200 bg-white">
      <div className="relative h-28 bg-gray-100 sm:h-40">
        {banner && (
          <img
            src={banner}
            alt=""
            className="h-full w-full object-cover"
            onError={hide}
          />
        )}
        <button
          type="button"
          onClick={onBack}
          aria-label="Quay lại"
          className="absolute left-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-gray-900 transition hover:bg-white"
        >
          <ArrowLeft size={16} />
        </button>
        {badge && (
          <div className="absolute right-3 top-3 flex items-center gap-1 rounded-full bg-white/90 px-2.5 py-1 text-[12px] text-gray-900">
            {badge}
          </div>
        )}
      </div>

      <div className="relative px-4 pb-4">
        <div className="-mt-7 flex items-end gap-3">
          <div className="h-16 w-16 shrink-0 overflow-hidden rounded-2xl border-2 border-white bg-white shadow-sm">
            {logo && (
              <img
                src={logo}
                alt=""
                className="h-full w-full object-cover"
                onError={hide}
              />
            )}
          </div>
          <div className="min-w-0 flex-1 pb-0.5 pt-8">
            {eyebrow && (
              <p className="text-[11px] text-gray-500">{eyebrow}</p>
            )}
            <h1 className="text-[22px] leading-tight text-gray-900">{title}</h1>
          </div>
        </div>

        {subtitle && (
          <p className="mt-2 text-[13px] text-gray-600">{subtitle}</p>
        )}

        {perks.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {perks.map(({ icon: Icon, label }) => (
              <span
                key={label}
                className="inline-flex items-center gap-1 rounded-lg bg-gray-100 px-2.5 py-1 text-[12px] text-gray-700"
              >
                <Icon size={12} />
                {label}
              </span>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

function KV({ label, value }) {
  return (
    <div className="flex items-center justify-between gap-4 text-[14px]">
      <span className="text-gray-500">{label}</span>
      <span className="text-right text-gray-900">{value}</span>
    </div>
  );
}

// Thanh toán bằng Coin (phương thức duy nhất). Dùng lại cho mọi trang nạp.
export function CoinPayPanel({
  amount,
  orderCode,
  rows = [],
  balance,
  loading,
  paying,
  onPay,
  onBack,
  onEarn,
}) {
  const need = Number(amount || 0);
  const have = Number(balance || 0);
  const enough = have >= need;

  return (
    <div className="space-y-3">
      <Panel className="overflow-hidden">
        <div className="h-px w-full" style={{ background: VIOLET }} />
        <div className="p-5">
          <p className="text-[12px] text-gray-500">Tổng thanh toán</p>
          <p className="mt-1.5 flex items-baseline gap-2 text-[34px] leading-none text-gray-900">
            {formatCoin(need)}
            <span className="text-[16px] text-gray-500">Coin</span>
          </p>
          {orderCode && (
            <span className="mt-3 inline-flex items-center rounded-lg bg-gray-100 px-2.5 py-1 text-[12px] text-gray-500">
              Mã đơn
              <span className="ml-2 font-mono text-gray-900">{orderCode}</span>
            </span>
          )}
        </div>
        {rows.length > 0 && (
          <div className="space-y-2.5 border-t border-gray-100 px-5 py-4">
            {rows.map((r) => (
              <KV key={r.label} label={r.label} value={r.value} />
            ))}
          </div>
        )}
      </Panel>

      <Glass className="space-y-2.5 bg-gray-50 p-4">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-2 text-[14px] text-gray-600">
            <Coins size={15} /> Số dư Coin
          </span>
          <span className="text-[16px] text-gray-900">
            {loading ? "..." : formatCoin(have)}
          </span>
        </div>
        <div className="flex items-center justify-between border-t border-gray-200 pt-2.5">
          <span className="text-[14px] text-gray-600">Sau thanh toán</span>
          <span className="text-[16px] text-gray-900">
            {formatCoin(Math.max(have - need, 0))}
          </span>
        </div>
      </Glass>

      {!loading && !enough && (
        <Notice title={`Bạn còn thiếu ${formatCoin(need - have)} Coin`}>
          Làm nhiệm vụ để kiếm thêm Coin rồi quay lại thanh toán đơn này.
        </Notice>
      )}

      {enough || loading ? (
        <PillButton onClick={onPay} disabled={loading || paying}>
          {paying
            ? "Đang thanh toán..."
            : `Thanh toán ${formatCoin(need)} Coin`}
        </PillButton>
      ) : (
        <PillButton onClick={onEarn}>Làm nhiệm vụ kiếm Coin</PillButton>
      )}
      <GhostButton onClick={onBack} disabled={paying}>
        Quay lại
      </GhostButton>
    </div>
  );
}
