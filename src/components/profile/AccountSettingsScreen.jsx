// src/components/profile/AccountSettingsScreen.jsx — trang "Quản lý" (kiểu Krea):
// thanh tiêu đề + nút X, ô chọn mục (Hồ sơ / Bảo mật / ...), mỗi mục là các thẻ bo góc có dòng chia mảnh.
// Màu theo chế độ sáng/tối của web (class "dark"); dùng màu [#hex] để darkMode.css không đổi lung tung.
import React, { useEffect, useState } from "react";
import {
  Bell,
  Check,
  ChevronDown,
  ChevronRight,
  Monitor,
  Moon,
  ShieldCheck,
  Sun,
  User,
  Users,
  X,
} from "lucide-react";
import { IconLogoutAll, IconSpinner2, IconCheck } from "./ProfileIcons.jsx";
import { Badge, PillButton, Switch } from "./SettingsParts.jsx";
import PayoutInfoCard from "./PayoutInfoCard.jsx";

const THEME_OPTIONS = [
  { key: "light", label: "Sáng", icon: Sun },
  { key: "dark", label: "Tối", icon: Moon },
  { key: "system", label: "Thiết bị", icon: Monitor },
];
const ACCENT_OPTIONS = [
  { key: "blue", label: "Xanh dương", dot: "bg-sky-500" },
  { key: "purple", label: "Tím", dot: "bg-purple-500" },
  { key: "green", label: "Xanh lá", dot: "bg-emerald-500" },
];
const NOTIFS = [
  { field: "notif_orders", title: "Thông báo đơn hàng", sub: "Trạng thái đơn nạp game" },
  { field: "notif_promo", title: "Thông báo khuyến mãi", sub: "Ưu đãi, sự kiện mới" },
  { field: "notif_rewards", title: "Thông báo phần thưởng", sub: "Khi nhận Coin, quà tặng" },
  { field: "notif_system", title: "Thông báo hệ thống", sub: "Cập nhật, bảo trì" },
];

const SECTIONS = [
  { key: "account", label: "Hồ sơ", icon: User, sub: "Cách bạn hiển thị với người khác trên Nxx315." },
  { key: "security", label: "Bảo mật", icon: ShieldCheck, sub: "Mật khẩu, xác thực 2 bước và thiết bị đăng nhập." },
  { key: "privacy", label: "Quyền riêng tư", icon: Users, sub: "Chọn những gì người khác được xem về bạn." },
  { key: "notif", label: "Thông báo", icon: Bell, sub: "Chọn loại thông báo bạn muốn nhận." },
  { key: "theme", label: "Giao diện", icon: Sun, sub: "Chế độ sáng / tối và màu chủ đạo của web." },
];

const startKey = (g) => (SECTIONS.some((s) => s.key === g) ? g : "account");

/* ---------- khối giao diện dùng riêng cho trang này ---------- */
const MUTED = "text-[#64748b] dark:text-white/50";
const LINE = "border-[#0f172a]/10 dark:border-white/10";

function Label({ children }) {
  return <h2 className="px-1 pb-3 pt-8 text-[17px] font-semibold">{children}</h2>;
}

function Card({ children }) {
  return (
    <div
      className={`divide-y overflow-hidden rounded-[28px] border bg-[#ffffff] divide-[#0f172a]/10 dark:bg-[#141414] dark:divide-white/10 ${LINE}`}
    >
      {children}
    </div>
  );
}

// Dòng trong thẻ: tiêu đề + mô tả bên trái, nút/công tắc bên phải; children (ô nhập, lựa chọn...) nằm bên dưới.
function KRow({ title, sub, right, onClick, danger, disabled, children }) {
  const Tag = onClick ? "button" : "div";
  return (
    <Tag
      type={onClick ? "button" : undefined}
      onClick={onClick}
      disabled={onClick ? disabled : undefined}
      className={`flex w-full items-center gap-4 px-5 py-5 text-left ${
        onClick ? "transition active:bg-[#0f172a]/5 dark:active:bg-white/5" : ""
      } ${disabled ? "opacity-60" : ""}`}
    >
      <span className="min-w-0 flex-1">
        <span
          className={`block text-[17px] font-semibold leading-6 ${
            danger ? "text-rose-600 dark:text-rose-400" : ""
          }`}
        >
          {title}
        </span>
        {sub && <span className={`mt-0.5 block text-[15px] leading-5 ${MUTED}`}>{sub}</span>}
        {children}
      </span>
      {right === undefined ? (
        onClick ? <ChevronRight size={20} className={`shrink-0 ${MUTED}`} /> : null
      ) : (
        right
      )}
    </Tag>
  );
}

// Ô giống ô nhập: hiện giá trị hiện tại; có onClick thì bấm để sửa
function Field({ value, placeholder }) {
  return (
    <span className="mt-4 flex w-full items-center rounded-2xl bg-[#f1f3f7] px-5 py-4 text-left text-[17px] dark:bg-[#0a0a0a]">
      <span className={`min-w-0 flex-1 truncate ${value ? "" : MUTED}`}>{value || placeholder}</span>
    </span>
  );
}

const choice = (on) =>
  `flex flex-col items-center gap-2 rounded-2xl border p-3 text-[14px] font-semibold transition ${
    on
      ? "border-accent-500 bg-accent-500/10 text-accent-600 dark:text-accent-400"
      : "border-[#0f172a]/10 text-[#475569] dark:border-white/10 dark:text-white/60"
  }`;

export default function AccountSettingsScreen({
  onClose, initialGroup, profile, session, sec, updateNotifPref,
  themeMode, accentColor, setThemeMode, setAccentColor,
  onEditProfile, onChangePassword, onAvatar, onLogout,
}) {
  const {
    isMFAEnabled, pushState, pushLoading, pushError, handleTogglePush, handleStartMFA,
    generateRecoveryCodes, recoveryCodes, handleLogoutAllDevices, loadingForceLogout, forceLogoutSuccess,
  } = sec;

  const [section, setSection] = useState(() => startKey(initialGroup));
  const [menu, setMenu] = useState(false);
  const cur = SECTIONS.find((s) => s.key === section) || SECTIONS[0];
  const CurIcon = cur.icon;

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [section]);

  const initial = (profile.username || "N").trim().charAt(0).toUpperCase();

  return (
    <div className="min-h-screen bg-[#f5f6f8] pb-12 font-[Be_Vietnam_Pro] text-[#0f172a] dark:bg-[#0a0a0a] dark:text-white">
      {/* Thanh trên: Quản lý + nút X, bên dưới là ô chọn mục */}
      <header className="sticky top-0 z-20">
        <div
          className={`flex items-center justify-between border-b bg-[#ffffff] px-6 py-5 dark:bg-[#141414] ${LINE}`}
        >
          <h1 className="text-[26px] font-bold tracking-tight">Quản lý</h1>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className={`flex h-12 w-12 items-center justify-center rounded-full border transition active:scale-95 ${LINE}`}
          >
            <X size={22} />
          </button>
        </div>

        <div className={`relative border-b bg-[#f5f6f8] px-4 py-3 dark:bg-[#0f0f0f] ${LINE}`}>
          <button
            type="button"
            onClick={() => setMenu((v) => !v)}
            aria-expanded={menu}
            className={`flex w-full items-center gap-3 rounded-2xl border bg-[#ffffff] px-4 py-3.5 dark:bg-[#1a1a1a] ${LINE}`}
          >
            <CurIcon size={22} className={MUTED} />
            <span className="flex-1 text-left text-[18px] font-semibold">{cur.label}</span>
            <ChevronDown size={20} className={`transition-transform ${MUTED} ${menu ? "rotate-180" : ""}`} />
          </button>

          {menu && (
            <>
              <div className="fixed inset-0 z-0" onClick={() => setMenu(false)} />
              <div
                className={`absolute left-4 right-4 top-full z-10 mt-1 overflow-hidden rounded-2xl border bg-[#ffffff] shadow-xl dark:bg-[#1a1a1a] ${LINE}`}
              >
                {SECTIONS.map((s) => {
                  const Icon = s.icon;
                  const on = s.key === section;
                  return (
                    <button
                      key={s.key}
                      type="button"
                      onClick={() => {
                        setSection(s.key);
                        setMenu(false);
                      }}
                      className={`flex w-full items-center gap-3 px-4 py-3.5 text-left transition active:bg-[#0f172a]/5 dark:active:bg-white/5 ${
                        on ? "bg-[#0f172a]/5 dark:bg-white/5" : ""
                      }`}
                    >
                      <Icon size={20} className={MUTED} />
                      <span className="flex-1 text-[17px] font-medium">{s.label}</span>
                      {on && <Check size={18} className="text-emerald-500" />}
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-md px-4 pt-8 md:max-w-3xl">
        <h2 className="px-1 text-[32px] font-bold leading-tight tracking-tight">{cur.label}</h2>
        <p className={`mt-1 px-1 text-[17px] leading-6 ${MUTED}`}>{cur.sub}</p>

        {/* ===================== HỒ SƠ ===================== */}
        {section === "account" && (
          <>
            <Label>Hồ sơ</Label>
            <Card>
              <KRow
                title="Ảnh đại diện"
                sub="Bấm để đổi ảnh mới"
                onClick={onAvatar}
                right={
                  profile.avatar_url ? (
                    <img
                      src={profile.avatar_url}
                      alt=""
                      className="h-20 w-20 shrink-0 rounded-full object-cover"
                    />
                  ) : (
                    <span className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-[#7c8db5] text-[28px] font-semibold text-white">
                      {initial}
                    </span>
                  )
                }
              />
              <KRow title="Tên hiển thị" sub="Hiện trên trang cá nhân của bạn" onClick={onEditProfile} right={null}>
                <Field value={profile.username} placeholder="Tên của bạn" />
              </KRow>
              <KRow title="Tiêu đề hồ sơ" sub="Một dòng giới thiệu ngắn về bạn" onClick={onEditProfile} right={null}>
                <Field value={profile.headline} placeholder="Giới thiệu về bạn" />
              </KRow>
              <KRow title="Email" sub="Email đăng nhập của bạn">
                <Field value={session?.user?.email} placeholder="—" />
              </KRow>
            </Card>

            {/* Thông tin nhận tiền (ngân hàng) — dùng tự điền ở trang Rút tiền */}
            <Label>Thông tin nhận tiền</Label>
            <PayoutInfoCard />

            <Label>Phiên đăng nhập</Label>
            <Card>
              <KRow
                title="Đăng xuất"
                sub="Kết thúc phiên đăng nhập hiện tại"
                right={
                  <button
                    type="button"
                    onClick={onLogout}
                    className="shrink-0 rounded-2xl bg-[#fee2e2] px-5 py-3 text-[16px] font-semibold text-[#b91c1c] transition active:scale-95 dark:bg-[#4a1212] dark:text-[#fca5a5]"
                  >
                    Đăng xuất
                  </button>
                }
              />
            </Card>
          </>
        )}

        {/* ===================== BẢO MẬT ===================== */}
        {section === "security" && (
          <>
            <Label>Đăng nhập và xác thực</Label>
            <Card>
              <KRow title="Đổi mật khẩu" sub="Cập nhật mật khẩu đăng nhập" onClick={onChangePassword} />
              <KRow
                title="Xác thực 2 bước"
                sub="Dùng Google Authenticator"
                onClick={handleStartMFA}
                right={<Badge on={isMFAEnabled} onText="Đã bật" offText="Chưa bật" />}
              />
              <KRow
                title="Thông báo đẩy"
                sub={pushState === "unsupported" ? "Thiết bị không hỗ trợ" : "Nhận thông báo khi đóng app"}
                right={
                  pushLoading ? (
                    <IconSpinner2 size={22} />
                  ) : (
                    <Switch
                      label="Thông báo đẩy"
                      checked={pushState === "granted"}
                      disabled={pushState === "unsupported"}
                      onChange={handleTogglePush}
                    />
                  )
                }
              />
              <KRow
                title="Mã dự phòng"
                sub={`Số mã: ${recoveryCodes.length}/10`}
                right={<PillButton onClick={generateRecoveryCodes}>Tạo mã</PillButton>}
              />
            </Card>
            {pushError && <p className="px-1 pt-2 text-[14px] font-semibold text-rose-500">{pushError}</p>}

            <Label>Thiết bị đang đăng nhập</Label>
            <Card>
              <KRow
                danger
                title={loadingForceLogout ? "Đang xử lý..." : "Đăng xuất mọi thiết bị khác"}
                sub="Giữ thiết bị này, thoát các thiết bị còn lại"
                onClick={handleLogoutAllDevices}
                disabled={loadingForceLogout}
                right={<IconLogoutAll size={22} />}
              />
            </Card>
            {forceLogoutSuccess && (
              <div className="mt-3 flex items-start gap-2.5 rounded-2xl bg-emerald-50 p-4 dark:bg-emerald-500/10">
                <IconCheck size={20} />
                <p className="text-[14px] leading-5 text-emerald-700 dark:text-emerald-300">
                  Đã đăng xuất tất cả thiết bị khác. Các thiết bị đó sẽ tự thoát trong vòng 2 phút.
                </p>
              </div>
            )}
          </>
        )}

        {/* ===================== QUYỀN RIÊNG TƯ ===================== */}
        {section === "privacy" && (
          <>
            <Label>Hiển thị trên hồ sơ</Label>
            <Card>
              <KRow
                title="Hiện người mình đang theo dõi"
                sub="Tắt đi thì người khác không xem được danh sách bạn đang theo dõi"
                right={
                  <Switch
                    label="Hiện người mình đang theo dõi"
                    checked={profile.show_following !== false}
                    onChange={(v) => updateNotifPref("show_following", v)}
                  />
                }
              />
              <KRow
                title="Hiện số dư hiện tại"
                sub="Tắt đi thì người khác xem hồ sơ sẽ không thấy số dư Coin của bạn"
                right={
                  <Switch
                    label="Hiện số dư hiện tại"
                    checked={profile.show_balance !== false}
                    onChange={(v) => updateNotifPref("show_balance", v)}
                  />
                }
              />
            </Card>
          </>
        )}

        {/* ===================== THÔNG BÁO ===================== */}
        {section === "notif" && (
          <>
            <Label>Thông báo nhận về</Label>
            <Card>
              {NOTIFS.map((n) => (
                <KRow
                  key={n.field}
                  title={n.title}
                  sub={n.sub}
                  right={
                    <Switch
                      label={n.title}
                      checked={!!profile[n.field]}
                      onChange={(v) => updateNotifPref(n.field, v)}
                    />
                  }
                />
              ))}
            </Card>
          </>
        )}

        {/* ===================== GIAO DIỆN ===================== */}
        {section === "theme" && (
          <>
            <Label>Giao diện</Label>
            <Card>
              <KRow title="Chế độ hiển thị">
                <span className="mt-4 grid grid-cols-3 gap-2">
                  {THEME_OPTIONS.map((o) => (
                    <button
                      key={o.key}
                      type="button"
                      onClick={() => setThemeMode(o.key)}
                      className={choice(themeMode === o.key)}
                    >
                      <o.icon size={20} />
                      {o.label}
                    </button>
                  ))}
                </span>
              </KRow>
              <KRow title="Màu giao diện">
                <span className="mt-4 grid grid-cols-3 gap-2">
                  {ACCENT_OPTIONS.map((o) => (
                    <button
                      key={o.key}
                      type="button"
                      onClick={() => setAccentColor(o.key)}
                      className={choice(accentColor === o.key)}
                    >
                      <span className={`h-4 w-4 rounded-full ${o.dot}`} />
                      {o.label}
                    </button>
                  ))}
                </span>
              </KRow>
            </Card>
          </>
        )}
      </main>
    </div>
  );
}
