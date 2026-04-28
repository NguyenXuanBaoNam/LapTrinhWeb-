const express = require("express");
const cors = require("cors");
const { initDB } = require("./db/init");

const app = express();
const PORT = 5000;

app.use(cors({ origin: "http://localhost:5173", credentials: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Khởi động server sau khi DB sẵn sàng
initDB().then((db) => {
  // Gắn db vào app để routes dùng
  app.locals.db = db;

  app.use("/api/rooms",    require("./routes/rooms"));
  app.use("/api/tenants",  require("./routes/tenants"));
  app.use("/api/invoices", require("./routes/invoices"));

  app.get("/api/health", (req, res) => {
    res.json({ success: true, message: "Server đang chạy 🚀", time: new Date().toISOString() });
  });

  app.use((req, res) => {
    res.status(404).json({ success: false, message: `Route ${req.path} không tồn tại` });
  });

  app.use((err, req, res, next) => {
    console.error("❌ Lỗi server:", err.message);
    res.status(500).json({ success: false, message: "Lỗi server nội bộ" });
  });

  app.listen(PORT, () => {
    console.log(`\n🏠 Server Quản Lý Phòng Trọ đang chạy!`);
    console.log(`📡 API: http://localhost:${PORT}/api`);
    console.log(`🔍 Health: http://localhost:${PORT}/api/health\n`);
  });
}).catch((err) => {
  console.error("❌ Không khởi tạo được database:", err.message);
  process.exit(1);
});
