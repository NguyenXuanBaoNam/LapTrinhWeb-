// File cấu hình Vite cho frontend React.
import { defineConfig } from "vite";
// Plugin React giúp Vite hiểu JSX, Fast Refresh và các tối ưu cho React.
import react from "@vitejs/plugin-react";

export default defineConfig({
  // Kích hoạt plugin React.
  plugins: [react()],
  server: {
    // Frontend dev server chạy tại http://localhost:5173.
    port: 5173,
    proxy: {
      // Mọi request bắt đầu bằng /api từ frontend sẽ được chuyển sang backend.
      "/api": {
        // Backend Express chạy ở port 5000.
        target: "http://localhost:5000",
        // Đổi origin header để backend nhận request như đến từ target.
        changeOrigin: true,
      },
    },
  },
});
