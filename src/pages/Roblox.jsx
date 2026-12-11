import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

import { supabase } from "../lib/supabaseClient.js";
import TopHeader from "../components/TopHeader.jsx";
import BottomNav from "../components/BottomNav.jsx";
import { PageShell, Panel } from "../components/pay/DimensionKit.jsx";
import useProfile from "../hooks/useProfile.js";
import PaymentSection from "../components/RobloxPayment.jsx";
import RobloxPassFlow from "../components/RobloxPassFlow.jsx";
import RobloxPlusFlow from "../components/RobloxPlusFlow.jsx";
import RobloxHub from "../components/RobloxHub.jsx";
import RobloxPackageList from "../components/RobloxPackageList.jsx";
import RecentTopups from "../components/store/RecentTopups.jsx";
import { AccountStep } from "../components/RobloxSteps.jsx";
import { useI18n } from "../i18n/index.js";
import {
  PACKAGES,
  GAME_INFO,
  ROBLOX_CATEGORIES,
  DRAFT_KEY,
  LAST_USERNAME_KEY,
} from "../lib/robloxData.js";

// Chỉ lấy những đơn Roblox cho dải "vừa nạp" của trang này
const isRobloxRow = (r) =>
  r.kind === "pass" || /roblox|robux/i.test(`${r.label || ""} ${r.detail || ""}`);

function loadDraft() {
  try {
    return JSON.parse(sessionStorage.getItem(DRAFT_KEY) || "{}");
  } catch {
    return {};
  }
}

function lastUsername() {
  try {
    return localStorage.getItem(LAST_USERNAME_KEY) || "";
  } catch {
    return "";
  }
}

export default function Roblox() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const { profile } = useProfile();

  // Khôi phục lựa chọn dở dang (khi tải lại trang) + nhớ username lần trước
  const [draft] = useState(loadDraft);

  // Vào thẳng một mục từ "Gói dành cho bạn":
  //   /store/roblox?tab=pass&pkg=pass-10  hoặc  /store/roblox?cat=vng|card (VNG nay nằm trong mục chính hãng)
  const query = new URLSearchParams(window.location.search);
  const [category, setCategory] = useState(() => {
    if (query.get("tab") === "pass") return "pass";
    const c = query.get("cat");
    if (c === "plus") return "plus";
    return c === "vng" || c === "card" ? "card" : "";
  }); // "" (3 mục) | pass | plus | card
  const [step, setStep] = useState("package"); // package | account | payment
  const [selectedId, setSelectedId] = useState(draft.packageId || "");
  const [username, setUsername] = useState(draft.username || lastUsername());
  const [robloxUser, setRobloxUser] = useState(null);
  const [receiveMethod, setReceiveMethod] = useState(draft.receiveMethod || "");
  const [contactValue, setContactValue] = useState(draft.contactValue || "");
  const [agreed, setAgreed] = useState(false);

  const [order, setOrder] = useState(null);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");

  const selectedPackage = PACKAGES.find((p) => p.id === selectedId) || null;
  const isCard = selectedPackage?.method === "Card Robux";
  const coins = Number(profile?.coins || 0);
  const catInfo = ROBLOX_CATEGORIES.find((c) => c.id === category) || null;

  // Lưu nháp
  useEffect(() => {
    try {
      sessionStorage.setItem(
        DRAFT_KEY,
        JSON.stringify({
          packageId: selectedId,
          username,
          receiveMethod,
          contactValue,
        })
      );
    } catch {}
  }, [selectedId, username, receiveMethod, contactValue]);

  // Đổi bước hoặc đổi mục thì cuộn lên đầu
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [step, category]);

  const goStep = (next) => {
    setError("");
    setStep(next);
  };

  const pickCategory = (id) => {
    setStep("package");
    setError("");
    setCategory(id);
  };

  const goBack = () => {
    if (!category) return navigate("/store");
    if (category === "pass" || category === "plus") return setCategory("");
    if (step === "account") return goStep("package");
    if (step === "payment") return goStep("account");
    setCategory("");
  };

  const createOrder = async () => {
    setError("");

    if (!selectedPackage) return setError(t("rb.err.needPkg"));
    if (!robloxUser) return setError(t("rb.err.needCheck"));

    if (isCard) {
      if (!receiveMethod) return setError(t("rb.err.needMethod"));
      const contact = contactValue.trim();
      if (!contact)
        return setError(
          receiveMethod === "zalo"
            ? t("rb.err.needContactZalo")
            : t("rb.err.needContactEmail")
        );
      if (
        receiveMethod === "zalo" &&
        !/^(0|\+84)[0-9]{9,10}$/.test(contact.replace(/\s/g, ""))
      )
        return setError(t("rb.err.badPhone"));
      if (receiveMethod === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact))
        return setError(t("rb.err.badEmail"));
    }

    // Quay lại từ bước thanh toán mà không đổi gì -> dùng lại đơn cũ, không tạo đơn trùng
    if (
      order &&
      order.status === "pending" &&
      order.package_id === selectedPackage.id &&
      Number(order.roblox_user_id) === Number(robloxUser.id) &&
      (order.contact_value || "") === (isCard ? contactValue.trim() : "")
    ) {
      goStep("payment");
      return;
    }

    setCreating(true);
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session?.access_token) throw new Error(t("rb.err.session"));

      const body = {
        roblox_user_id: robloxUser.id,
        roblox_username: robloxUser.username,
        roblox_display_name: robloxUser.displayName,
        package_id: selectedPackage.id,
      };
      if (isCard) {
        body.receive_method = receiveMethod;
        body.contact_value = contactValue.trim();
      }

      const response = await fetch(
        "https://rwglwovohbyqmbbzdvdj.supabase.co/functions/v1/create-roblox-order",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session.access_token}`,
            apikey: import.meta.env.VITE_SUPABASE_ANON_KEY,
          },
          body: JSON.stringify(body),
        }
      );

      const data = await response.json();
      if (!response.ok) throw new Error(data?.error || t("rb.err.create"));

      setOrder(data.order);
      goStep("payment");
    } catch (e) {
      setError(e.message || t("rb.err.create"));
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="min-h-screen bg-white">
      <PageShell>
        <TopHeader />

        <main className="mx-auto w-full max-w-3xl px-4 py-5 sm:py-6">
          {/* Tiêu đề */}
          <Panel className="mb-4 flex items-center gap-3 p-3.5">
            <button
              type="button"
              onClick={goBack}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-900 transition hover:bg-gray-100"
              aria-label="Back"
            >
              <ArrowLeft size={18} />
            </button>
            <img
              src={GAME_INFO.icon}
              alt=""
              className="h-11 w-11 shrink-0 rounded-[14px] border border-gray-200 object-cover"
            />
            <div className="min-w-0 flex-1">
              <h1 className="truncate text-[20px] leading-tight tracking-[-0.035em] text-gray-900">
                {category ? t("rb.title") : "Trang nạp Roblox"}
              </h1>
              <p className="truncate text-[13px] text-gray-500">
                {catInfo
                  ? `${catInfo.title} · ${GAME_INFO.server}`
                  : "Chọn hình thức nạp bên dưới"}
              </p>
            </div>
          </Panel>

          {/* Dải "vừa nạp" chạy ngang: chỉ hiện những người vừa nạp Roblox */}
          <div className="mb-4">
            <RecentTopups filter={isRobloxRow} />
          </div>

          {!category && <RobloxHub onPick={pickCategory} />}

          {category === "pass" && (
            <RobloxPassFlow
              coins={coins}
              initialPkgId={query.get("pkg") || ""}
              onEarn={() => navigate("/tasks")}
            />
          )}

          {category === "plus" && (
            <RobloxPlusFlow coins={coins} onEarn={() => navigate("/tasks")} />
          )}

          {category === "card" && (
            <>
              {step === "package" && (
                <RobloxPackageList
                  methods={catInfo.methods}
                  title={catInfo.title}
                  selected={selectedPackage}
                  onSelect={(pkg) => setSelectedId(pkg.id)}
                  onNext={() => goStep("account")}
                  coins={coins}
                />
              )}

              {step === "account" && (
                <AccountStep
                  pkg={selectedPackage}
                  username={username}
                  setUsername={setUsername}
                  robloxUser={robloxUser}
                  setRobloxUser={setRobloxUser}
                  receiveMethod={receiveMethod}
                  setReceiveMethod={setReceiveMethod}
                  contactValue={contactValue}
                  setContactValue={setContactValue}
                  agreed={agreed}
                  setAgreed={setAgreed}
                  onBack={() => goStep("package")}
                  onCreate={createOrder}
                  creating={creating}
                  error={error}
                  setError={setError}
                />
              )}

              {step === "payment" && (
                <PaymentSection
                  order={order}
                  onBack={() => goStep("account")}
                  onPaid={(updated) => setOrder(updated)}
                  onEarn={() => navigate("/tasks")}
                />
              )}
            </>
          )}
        </main>

        <BottomNav />
      </PageShell>
    </div>
  );
}
