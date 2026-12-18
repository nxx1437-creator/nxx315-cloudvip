import { Navigate } from "react-router-dom";

// Lịch sử rút tiền đã được gộp vào khung Rút tiền (tab "Lịch sử").
// Giữ lại để link cũ /withdraw/history vẫn vào được.
export default function WithdrawHistory() {
  return <Navigate to="/withdraw?tab=history" replace />;
}
