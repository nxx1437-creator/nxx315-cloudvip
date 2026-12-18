import React from "react";
import { useNavigate } from "react-router-dom";
import WithdrawModal from "../components/withdraw/WithdrawModal.jsx";

// Trang /withdraw: mở thẳng khung Rút tiền (đóng bằng nút X hoặc chạm vùng tối phía trên)
export default function Withdraw() {
  const navigate = useNavigate();
  const close = () => {
    if (window.history.length > 1) navigate(-1);
    else navigate("/store", { replace: true });
  };
  return (
    <div className="min-h-screen bg-slate-100">
      <WithdrawModal onClose={close} />
    </div>
  );
}
