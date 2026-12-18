import React from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import WithdrawModal from "../components/withdraw/WithdrawModal.jsx";

// Trang /withdraw: mở thẳng khung Rút tiền (đóng bằng nút X hoặc chạm vùng tối phía trên).
// /withdraw?tab=history mở sẵn tab Lịch sử.
export default function Withdraw() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const close = () => {
    if (window.history.length > 1) navigate(-1);
    else navigate("/store", { replace: true });
  };
  return (
    <div className="min-h-screen bg-slate-100">
      <WithdrawModal
        onClose={close}
        initialTab={params.get("tab") === "history" ? "history" : "withdraw"}
      />
    </div>
  );
}
