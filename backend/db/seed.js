// Chạy file này bằng `npm run seed` trong thư mục backend để bơm dữ liệu demo vào DB hiện tại.
const { initDB } = require("./init");
const { seedDemoData } = require("./sampleData");

initDB()
  .then((db) => {
    // `seedDemoData` được viết idempotent: chạy lại sẽ cập nhật demo hiện có và không tạo trùng hóa đơn.
    const counts = seedDemoData(db);
    console.log("✅ Hoàn tất seed dữ liệu demo:", counts);
  })
  .catch((err) => {
    console.error("❌ Seed dữ liệu demo thất bại:", err.message);
    process.exit(1);
  });
