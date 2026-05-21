// Tập trung cấu hình axios ở một nơi để các page không phải lặp baseURL/timeout/error handling.
import axios from "axios";

// Tạo instance axios riêng cho app quản lý phòng trọ.
const api = axios.create({
  // Frontend gọi `/api/...`; Vite proxy sẽ chuyển sang `http://localhost:5000/api/...` khi dev.
  baseURL: "/api",
  // Nếu backend không phản hồi sau 10 giây thì request tự fail để UI không chờ mãi.
  timeout: 10000,
  // Backend đang parse JSON bằng `express.json()`, nên gửi Content-Type này cho POST/PUT.
  headers: { "Content-Type": "application/json" },
});

// Interceptor xử lý mọi response/error trước khi trả về page component.
api.interceptors.response.use(
  // Response thành công giữ nguyên để page đọc `res.data`.
  (res) => res,
  (err) => {
    // Ưu tiên message backend trả về; nếu không có thì báo lỗi kết nối chung.
    const msg = err.response?.data?.message || "Lỗi kết nối server";
    // Đổi lỗi axios phức tạp thành Error đơn giản, page chỉ cần dùng `e.message`.
    return Promise.reject(new Error(msg));
  }
);

// Export instance đã cấu hình để dùng bằng `import api from "../api/axios"`.
export default api;
