// Nạp Express để tạo HTTP server và khai báo các API endpoint.
const express = require("express");
// Nạp CORS để frontend chạy ở port 5173 có thể gọi API backend ở port 5000.
const cors = require("cors");
// Nạp hàm tự viết dùng để mở/tạo database SQLite trước khi server nhận request.
const { initDB } = require("./db/init");

// Tạo một ứng dụng Express. Biến `app` là nơi gắn middleware, route và biến dùng chung.
const app = express();
// Backend lắng nghe cố định ở port 5000; frontend Vite proxy request `/api` về port này.
const PORT = 5000;

// Cho phép frontend `http://localhost:5173` gọi API; `credentials` bật hỗ trợ cookie/auth nếu sau này cần.
app.use(cors({ origin: "http://localhost:5173", credentials: true }));
// Parse body JSON để `req.body` có dữ liệu khi frontend gửi POST/PUT dạng JSON.
app.use(express.json());
// Parse body dạng form URL-encoded; `extended: true` cho phép object lồng nhau nếu có.
app.use(express.urlencoded({ extended: true }));

// Khởi động server sau khi DB sẵn sàng.
// Nếu không chờ `initDB()`, route có thể chạy khi `app.locals.db` chưa tồn tại.
initDB().then((db) => {
  // Gắn database vào `app.locals` để các file route lấy lại bằng `req.app.locals.db`.
  app.locals.db = db;

  // Mọi request bắt đầu bằng `/api/rooms` sẽ được xử lý trong `routes/rooms.js`.
  app.use("/api/rooms", require("./routes/rooms"));
  // Mọi request bắt đầu bằng `/api/tenants` sẽ được xử lý trong `routes/tenants.js`.
  app.use("/api/tenants", require("./routes/tenants"));
  // Mọi request bắt đầu bằng `/api/invoices` sẽ được xử lý trong `routes/invoices.js`.
  app.use("/api/invoices", require("./routes/invoices"));

  // Endpoint kiểm tra nhanh backend còn sống hay không, hữu ích khi debug kết nối frontend/backend.
  app.get("/api/health", (req, res) => {
    res.json({ success: true, message: "Server đang chạy 🚀", time: new Date().toISOString() });
  });

  // Middleware 404 đặt sau tất cả route: nếu chưa route nào trả lời thì đường dẫn không tồn tại.
  app.use((req, res) => {
    res.status(404).json({ success: false, message: `Route ${req.path} không tồn tại` });
  });

  // Middleware bắt lỗi tổng quát của Express.
  // Hàm có 4 tham số `(err, req, res, next)` để Express nhận diện đây là error handler.
  app.use((err, req, res, next) => {
    console.error("❌ Lỗi server:", err.message);
    res.status(500).json({ success: false, message: "Lỗi server nội bộ" });
  });

  // Bắt đầu mở cổng HTTP sau khi route và middleware đã được đăng ký xong.
  app.listen(PORT, () => {
    console.log(`\n🏠 Server Quản Lý Phòng Trọ đang chạy!`);
    console.log(`📡 API: http://localhost:${PORT}/api`);
    console.log(`🔍 Health: http://localhost:${PORT}/api/health\n`);
  });
}).catch((err) => {
  // Nếu database không mở/tạo được thì dừng process, vì API không thể hoạt động thiếu DB.
  console.error("❌ Không khởi tạo được database:", err.message);
  process.exit(1);
});
