// Route quản lý khách thuê: lấy danh sách, thêm khách, đổi phòng, xóa khách.
const express = require("express");
// Router này được server.js gắn vào prefix `/api/tenants`.
const router = express.Router();

// Lấy database từ app.locals, nơi server.js đã gắn sau khi initDB hoàn tất.
const getDB = (req) => req.app.locals.db;

// GET /api/tenants
// Lấy danh sách khách thuê và join thêm tên/giá phòng để frontend không phải gọi nhiều API phụ.
router.get("/", (req, res) => {
  try {
    const db = getDB(req);
    const tenants = db.prepare(`
      SELECT t.*, r.name as room_name, r.price as room_price
      FROM tenants t LEFT JOIN rooms r ON t.room_id = r.id ORDER BY t.name
    `).all();

    res.json({ success: true, data: tenants });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/tenants/:id
// Lấy chi tiết một khách thuê theo id.
router.get("/:id", (req, res) => {
  try {
    const db = getDB(req);
    const tenant = db.prepare(`
      SELECT t.*, r.name as room_name FROM tenants t
      LEFT JOIN rooms r ON t.room_id = r.id WHERE t.id = ?
    `).get(req.params.id);

    if (!tenant) {
      return res.status(404).json({ success: false, message: "Không tìm thấy khách thuê" });
    }

    res.json({ success: true, data: tenant });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/tenants
// Thêm khách thuê mới; nếu chọn phòng thì tự chuyển phòng đó sang trạng thái occupied.
router.post("/", (req, res) => {
  try {
    const db = getDB(req);
    const { name, phone, email, id_card, room_id, start_date, deposit, note } = req.body;

    if (!name) {
      return res.status(400).json({ success: false, message: "Tên khách thuê là bắt buộc" });
    }

    if (room_id) {
      // Nếu có chọn phòng, kiểm tra phòng tồn tại và chưa có người thuê.
      const room = db.prepare("SELECT * FROM rooms WHERE id = ?").get(room_id);
      if (!room) {
        return res.status(400).json({ success: false, message: "Phòng không tồn tại" });
      }
      if (room.status === "occupied") {
        return res.status(400).json({ success: false, message: "Phòng này đã có người thuê" });
      }

      // Gắn khách vào phòng đồng nghĩa phòng không còn trống.
      db.prepare("UPDATE rooms SET status='occupied' WHERE id=?").run(room_id);
    }

    const result = db.prepare(
      "INSERT INTO tenants (name, phone, email, id_card, room_id, start_date, deposit, note) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
    ).run(
      name,
      phone || "",
      email || "",
      id_card || "",
      room_id || null,
      start_date || null,
      deposit || 0,
      note || ""
    );

    // Lấy lại khách vừa tạo, kèm room_name để frontend render ngay không cần tự join.
    const newTenant = db.prepare(`
      SELECT t.*, r.name as room_name FROM tenants t
      LEFT JOIN rooms r ON t.room_id = r.id WHERE t.id = ?
    `).get(result.lastInsertRowid);

    res.status(201).json({ success: true, data: newTenant, message: "Thêm khách thuê thành công" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PUT /api/tenants/:id
// Cập nhật khách thuê. Phần quan trọng nhất là xử lý khi khách đổi phòng.
router.put("/:id", (req, res) => {
  try {
    const db = getDB(req);
    const { name, phone, email, id_card, room_id, start_date, deposit, note } = req.body;

    const existing = db.prepare("SELECT * FROM tenants WHERE id = ?").get(req.params.id);
    if (!existing) {
      return res.status(404).json({ success: false, message: "Không tìm thấy khách thuê" });
    }

    // Nếu request có gửi `room_id` thì dùng giá trị mới; nếu không gửi thì giữ phòng cũ.
    // `room_id || null` biến chuỗi rỗng từ frontend thành null để hiểu là "chưa có phòng".
    const newRoomId = room_id !== undefined ? (room_id || null) : existing.room_id;

    // Chỉ cập nhật trạng thái phòng khi khách thật sự đổi sang phòng khác.
    if (String(newRoomId) !== String(existing.room_id)) {
      // Trả phòng cũ về trạng thái available vì khách không còn ở đó.
      if (existing.room_id) db.prepare("UPDATE rooms SET status='available' WHERE id=?").run(existing.room_id);

      if (newRoomId) {
        // Phòng mới phải tồn tại và chưa bị người khác chiếm.
        const newRoom = db.prepare("SELECT * FROM rooms WHERE id = ?").get(newRoomId);
        if (!newRoom) {
          return res.status(400).json({ success: false, message: "Phòng không tồn tại" });
        }
        if (newRoom.status === "occupied") {
          return res.status(400).json({ success: false, message: "Phòng này đã có người thuê" });
        }

        // Đánh dấu phòng mới là đã có khách.
        db.prepare("UPDATE rooms SET status='occupied' WHERE id=?").run(newRoomId);
      }
    }

    db.prepare(
      "UPDATE tenants SET name=?, phone=?, email=?, id_card=?, room_id=?, start_date=?, deposit=?, note=? WHERE id=?"
    ).run(
      name ?? existing.name,
      phone ?? existing.phone,
      email ?? existing.email,
      id_card ?? existing.id_card,
      newRoomId,
      start_date ?? existing.start_date,
      deposit ?? existing.deposit,
      note ?? existing.note,
      req.params.id
    );

    const updated = db.prepare(`
      SELECT t.*, r.name as room_name FROM tenants t
      LEFT JOIN rooms r ON t.room_id = r.id WHERE t.id = ?
    `).get(req.params.id);

    res.json({ success: true, data: updated, message: "Cập nhật thành công" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE /api/tenants/:id
// Xóa khách thuê; nếu khách đang có phòng thì trả phòng về trạng thái trống.
router.delete("/:id", (req, res) => {
  try {
    const db = getDB(req);

    const existing = db.prepare("SELECT * FROM tenants WHERE id = ?").get(req.params.id);
    if (!existing) {
      return res.status(404).json({ success: false, message: "Không tìm thấy khách thuê" });
    }

    // Khi xóa khách, phòng cũ không còn người thuê nên cho thuê lại được.
    if (existing.room_id) db.prepare("UPDATE rooms SET status='available' WHERE id=?").run(existing.room_id);

    db.prepare("DELETE FROM tenants WHERE id = ?").run(req.params.id);
    res.json({ success: true, message: "Xóa khách thuê thành công" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Xuất router để server.js mount vào `/api/tenants`.
module.exports = router;
