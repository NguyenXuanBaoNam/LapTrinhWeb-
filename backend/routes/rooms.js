// Route quản lý phòng trọ: danh sách, thống kê, thêm, sửa, xóa phòng.
const express = require("express");
// `router` gom các endpoint con rồi server.js gắn vào prefix `/api/rooms`.
const router = express.Router();

// Lấy database đã được server.js lưu vào app.locals sau khi initDB chạy xong.
const getDB = (req) => req.app.locals.db;

// GET /api/rooms
// Trả về tất cả phòng, kèm số lượng khách thuê đang gắn vào từng phòng.
router.get("/", (req, res) => {
  try {
    const db = getDB(req);
    const rooms = db.prepare(`
      SELECT r.*,
        (SELECT COUNT(*) FROM tenants t WHERE t.room_id = r.id) as tenant_count
      FROM rooms r ORDER BY r.name
    `).all();

    // Quy ước response của toàn bộ API: success + data/message.
    res.json({ success: true, data: rooms });
  } catch (err) {
    // Lỗi SQL hoặc lỗi runtime được trả về 500 để frontend hiển thị toast.
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/rooms/stats/summary
// Route thống kê phải đặt TRƯỚC `/:id`; nếu đặt sau, Express sẽ hiểu "stats" là id phòng.
router.get("/stats/summary", (req, res) => {
  try {
    const db = getDB(req);

    // Mỗi câu SELECT COUNT trả về một object dạng { cnt: số_lượng }.
    const total = db.prepare("SELECT COUNT(*) as cnt FROM rooms").get().cnt;
    const available = db.prepare("SELECT COUNT(*) as cnt FROM rooms WHERE status='available'").get().cnt;
    const occupied = db.prepare("SELECT COUNT(*) as cnt FROM rooms WHERE status='occupied'").get().cnt;
    const maintenance = db.prepare("SELECT COUNT(*) as cnt FROM rooms WHERE status='maintenance'").get().cnt;
    // Doanh thu dự kiến hiện tính bằng tổng giá thuê của các phòng đang có khách.
    const rev = db.prepare("SELECT COALESCE(SUM(price),0) as total FROM rooms WHERE status='occupied'").get().total;

    res.json({ success: true, data: { total, available, occupied, maintenance, revenue: rev } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/rooms/:id
// Lấy chi tiết một phòng theo id trên URL.
router.get("/:id", (req, res) => {
  try {
    const db = getDB(req);
    // Dấu `?` giúp bind params an toàn hơn so với nối chuỗi trực tiếp vào SQL.
    const room = db.prepare("SELECT * FROM rooms WHERE id = ?").get(req.params.id);

    if (!room) {
      return res.status(404).json({ success: false, message: "Không tìm thấy phòng" });
    }

    res.json({ success: true, data: room });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/rooms
// Thêm phòng mới từ dữ liệu frontend gửi trong req.body.
router.post("/", (req, res) => {
  try {
    const db = getDB(req);
    // Destructure các field cần dùng để code ngắn và tránh truyền thừa dữ liệu không mong muốn.
    const { name, floor, area, price, status, description } = req.body;

    // Tên phòng và giá thuê là tối thiểu để tạo phòng có ý nghĩa.
    if (!name || !price) {
      return res.status(400).json({ success: false, message: "Tên phòng và giá thuê là bắt buộc" });
    }

    const result = db.prepare(
      "INSERT INTO rooms (name, floor, area, price, status, description) VALUES (?, ?, ?, ?, ?, ?)"
    ).run(
      name,
      floor || 1,
      area || 0,
      price,
      status || "available",
      description || ""
    );

    // Sau khi INSERT, lấy lại bản ghi mới để frontend nhận đủ id/created_at/default value.
    const newRoom = db.prepare("SELECT * FROM rooms WHERE id = ?").get(result.lastInsertRowid);
    res.status(201).json({ success: true, data: newRoom, message: "Thêm phòng thành công" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PUT /api/rooms/:id
// Cập nhật thông tin phòng; field nào không gửi lên thì giữ nguyên giá trị cũ.
router.put("/:id", (req, res) => {
  try {
    const db = getDB(req);
    const { name, floor, area, price, status, description } = req.body;

    // Kiểm tra phòng tồn tại trước khi UPDATE để trả 404 rõ ràng.
    const existing = db.prepare("SELECT * FROM rooms WHERE id = ?").get(req.params.id);
    if (!existing) {
      return res.status(404).json({ success: false, message: "Không tìm thấy phòng" });
    }

    db.prepare(
      "UPDATE rooms SET name=?, floor=?, area=?, price=?, status=?, description=? WHERE id=?"
    ).run(
      // Toán tử `??` chỉ fallback khi giá trị là null/undefined, không ghi đè các giá trị hợp lệ như 0 hoặc chuỗi rỗng.
      name ?? existing.name,
      floor ?? existing.floor,
      area ?? existing.area,
      price ?? existing.price,
      status ?? existing.status,
      description ?? existing.description,
      req.params.id
    );

    // Lấy lại dữ liệu sau UPDATE để frontend render đúng dữ liệu mới nhất.
    const updated = db.prepare("SELECT * FROM rooms WHERE id = ?").get(req.params.id);
    res.json({ success: true, data: updated, message: "Cập nhật phòng thành công" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE /api/rooms/:id
// Xóa phòng nếu phòng không có khách thuê.
router.delete("/:id", (req, res) => {
  try {
    const db = getDB(req);

    const existing = db.prepare("SELECT * FROM rooms WHERE id = ?").get(req.params.id);
    if (!existing) {
      return res.status(404).json({ success: false, message: "Không tìm thấy phòng" });
    }

    // Không cho xóa phòng đang có khách để tránh tenant trỏ tới room_id không còn tồn tại.
    const tenantCount = db.prepare("SELECT COUNT(*) as cnt FROM tenants WHERE room_id = ?").get(req.params.id);
    if (tenantCount.cnt > 0) {
      return res.status(400).json({ success: false, message: "Không thể xóa phòng đang có khách thuê" });
    }

    db.prepare("DELETE FROM rooms WHERE id = ?").run(req.params.id);
    res.json({ success: true, message: "Xóa phòng thành công" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Xuất router để server.js mount vào `/api/rooms`.
module.exports = router;
