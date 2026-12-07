import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

import { supabase } from "../lib/supabaseClient.js";
import TopHeader from "../components/TopHeader.jsx";
import BottomNav from "../components/BottomNav.jsx";
import QuickTopUp from "../components/pay/QuickTopUp.jsx";
import { PACKAGES, FREEFIRE_LOGO } from "../lib/freefireData.js";
import { GAMES, getImageUrl } from "../lib/storeData.js";

const FF_PATH = "/store/free-fire";

const NOTES = [
  "Điền chính xác UID Free Fire — Kim Cương sẽ được nạp trực tiếp vào tài khoản bạn khai báo.",
  "Nạp nhầm tài khoản do khai báo sai thông tin sẽ KHÔNG được hoàn Coin.",
  "Bấm \"Xác Nhận Nạp Game\" là hệ thống tạo đơn và trừ Coin trong ví ngay.",
];

export default function FreeFire() {
  const navigate = useNavigate();

  const [selectedPackage, setSelectedPackage] = useState(null);
  const [uid, setUid] = useState("");
  const [agreedTerms, setAgreedTerms] = useState(false);

  const [profile, setProfile] = useState(null);
  const [confirming, setConfirming] = useState(false);
  const busyRef = useRef(false);

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from("profiles")
        .select("coins")
        .eq("id", user.id)
        .single();

      if (error) throw error;
      setProfile(data);
    } catch (error) {
      console.error("Load coins error:", error);
    }
  };

  // Danh sách game trong ô "Chọn game"
  const games = useMemo(() => {
    const list = GAMES.map((g) => ({
      name: g.name,
      logo: getImageUrl(g.logo),
      path: g.path,
    }));
    if (!list.some((g) => g.path === "/store/pubg-mobile")) {
      list.push({
        name: "PUBG Mobile VN",
        logo: getImageUrl("pubg-mobile-vn.png"),
        path: "/store/pubg-mobile",
      });
    }
    return list;
  }, []);

  const packages = useMemo(
    () =>
      PACKAGES.map((p) => ({
        id: p.id,
        title: `${p.diamond.toLocaleString("vi-VN")} Kim Cương`,
        cost: p.amount,
        soldOut: p.soldOut,
        raw: p,
      })),
    []
  );

  const handleConfirm = async () => {
    if (busyRef.current) return;

    if (!selectedPackage) return alert("Vui lòng chọn gói Kim Cương.");
    if (!uid.trim()) return alert("Vui lòng nhập UID Free Fire.");

    const coinBalance = Number(profile?.coins || 0);
    const need = Number(selectedPackage.amount || 0);
    if (coinBalance < need) {
      return alert(
        `Không đủ Coin.\n\nCần: ${need.toLocaleString(
          "vi-VN"
        )} Coin\nBạn có: ${coinBalance.toLocaleString("vi-VN")} Coin`
      );
    }

    busyRef.current = true;
    setConfirming(true);

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session?.access_token) {
        alert("Bạn chưa đăng nhập.");
        return;
      }

      // 1) Tạo đơn
      const { data, error } = await supabase.functions.invoke(
        "create-freefire-order",
        {
          body: {
            uid: uid.trim(),
            package_id: selectedPackage.id,
            payment_method: "coin",
          },
        }
      );

      if (error) {
        let errorMessage = "Không thể tạo đơn hàng.";
        try {
          if (error.context && typeof error.context.json === "function") {
            const errorBody = await error.context.json();
            if (errorBody?.error) errorMessage = errorBody.error;
          } else if (error.message && !error.message.includes("non-2xx")) {
            errorMessage = error.message;
          }
        } catch (parseErr) {
          console.warn("Cannot parse error body:", parseErr);
        }
        throw new Error(errorMessage);
      }
      const order = data?.order;
      if (!order?.id) throw new Error("Không nhận được đơn hàng.");

      // Giá thật do máy chủ quyết định: kiểm tra lại số dư theo giá đó
      const requiredCoins = Number(order.amount || 0);
      if (coinBalance < requiredCoins) {
        throw new Error(
          `Không đủ Coin.\n\nCần: ${requiredCoins.toLocaleString(
            "vi-VN"
          )} Coin\nBạn có: ${coinBalance.toLocaleString("vi-VN")} Coin`
        );
      }

      // 2) Trừ Coin
      const { data: paymentResult, error: paymentError } = await supabase.rpc(
        "pay_freefire_order_with_coins",
        { p_order_id: order.id }
      );

      if (paymentError) throw new Error(paymentError.message);

      if (!paymentResult?.success) {
        const err = paymentResult?.error || "";
        if (err === "INSUFFICIENT_COINS")
          throw new Error("Không đủ Coin để thanh toán.");
        if (err === "ORDER_NOT_FOUND")
          throw new Error("Không tìm thấy đơn hàng.");
        if (err === "NOT_YOUR_ORDER")
          throw new Error("Bạn không có quyền thanh toán đơn này.");
        if (err === "ORDER_NOT_PENDING")
          throw new Error("Đơn hàng đã được thanh toán.");
        throw new Error("Thanh toán thất bại: " + err);
      }

      navigate(`/thanh-toan-thanh-cong/${order.id}`, {
        replace: true,
        state: {
          game: "Free Fire",
          logo: FREEFIRE_LOGO,
          packageLabel: `${Number(
            selectedPackage?.diamond ?? order.ff_diamond ?? 0
          ).toLocaleString("vi-VN")} Kim Cương`,
          accountLabel: "UID Free Fire",
          accountValue: order.ff_uid || uid,
          amount: requiredCoins,
          orderCode: order.order_code,
          remainingCoins: paymentResult.remaining_coins,
          paidAt: new Date().toISOString(),
        },
      });
    } catch (error) {
      console.error("Free Fire top-up:", error);
      alert(error?.message || "Không thể nạp. Hãy thử lại sau.");
      loadProfile();
    } finally {
      busyRef.current = false;
      setConfirming(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#07080d]">
      <TopHeader />

      <main className="mx-auto w-full max-w-3xl px-4 pb-32 pt-5 sm:pt-6">
        <QuickTopUp
          current={{ name: "Free Fire", logo: getImageUrl("free-fire.png") }}
          games={games}
          onSelectGame={(g) => {
            if (g.path !== FF_PATH) navigate(g.path);
          }}
          uidLabel="ID người chơi (UID)"
          uidPlaceholder="Nhập UID Free Fire..."
          uidHint="Kiểm tra kỹ UID — nạp nhầm tài khoản sẽ không được hoàn Coin."
          uidInputMode="numeric"
          uid={uid}
          setUid={setUid}
          packages={packages}
          selectedId={selectedPackage?.id}
          onSelectPackage={(p) => setSelectedPackage(p.raw)}
          balance={profile ? Number(profile.coins || 0) : null}
          summaryGame="Free Fire"
          notes={NOTES}
          agreed={agreedTerms}
          setAgreed={setAgreedTerms}
          confirming={confirming}
          onConfirm={handleConfirm}
        />
      </main>

      <BottomNav />
    </div>
  );
}
