import { Navigate } from "react-router-dom";

// Trang rút về ngân hàng đã được gộp vào /withdraw (một khung duy nhất cho ví + ngân hàng).
// Giữ lại để link cũ /withdraw/bank vẫn vào được.
export default function WithdrawBank() {
  return <Navigate to="/withdraw" replace />;
}
