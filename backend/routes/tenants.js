const express = require("express");
const router = express.Router();

const getDB = (req) => req.app.locals.db;

// GET tất cả khách thuê
router.get("/", (req, res) => {
  try {
    const db = getDB(req);
    const tenants = db.prepare(`
      SELECT t.*, r.name as room_name, r.price as room_price
      FROM tenants t LEFT JOIN rooms r ON t.room_id = r.id ORDER BY t.name
    `).all();
    res.json({ success: true, data: tenants });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// GET một khách thuê
router.get("/:id", (req, res) => {
  try {
    const db = getDB(req);
    const tenant = db.prepare(`
      SELECT t.*, r.name as room_name FROM tenants t
      LEFT JOIN rooms r ON t.room_id = r.id WHERE t.id = ?
    `).get(req.params.id);
    if (!tenant) return res.status(404).json({ success: false, message: "Không tìm thấy khách thuê" });
    res.json({ success: true, data: tenant });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// POST thêm khách thuê
router.post("/", (req, res) => {
  try {
    const db = getDB(req);
    const { name, phone, email, id_card, room_id, start_date, deposit, note } = req.body;
    if (!name) return res.status(400).json({ success: false, message: "Tên khách thuê là bắt buộc" });

    if (room_id) {
      const room = db.prepare("SELECT * FROM rooms WHERE id = ?").get(room_id);
      if (!room) return res.status(400).json({ success: false, message: "Phòng không tồn tại" });
      if (room.status === "occupied") return res.status(400).json({ success: false, message: "Phòng này đã có người thuê" });
      db.prepare("UPDATE rooms SET status='occupied' WHERE id=?").run(room_id);
    }

    const result = db.prepare(
      "INSERT INTO tenants (name, phone, email, id_card, room_id, start_date, deposit, note) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
    ).run(name, phone || "", email || "", id_card || "", room_id || null, start_date || null, deposit || 0, note || "");

    const newTenant = db.prepare(`
      SELECT t.*, r.name as room_name FROM tenants t
      LEFT JOIN rooms r ON t.room_id = r.id WHERE t.id = ?
    `).get(result.lastInsertRowid);
    res.status(201).json({ success: true, data: newTenant, message: "Thêm khách thuê thành công" });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// PUT sửa khách thuê
router.put("/:id", (req, res) => {
  try {
    const db = getDB(req);
    const { name, phone, email, id_card, room_id, start_date, deposit, note } = req.body;
    const existing = db.prepare("SELECT * FROM tenants WHERE id = ?").get(req.params.id);
    if (!existing) return res.status(404).json({ success: false, message: "Không tìm thấy khách thuê" });

    const newRoomId = room_id !== undefined ? (room_id || null) : existing.room_id;

    if (String(newRoomId) !== String(existing.room_id)) {
      if (existing.room_id) db.prepare("UPDATE rooms SET status='available' WHERE id=?").run(existing.room_id);
      if (newRoomId) {
        const newRoom = db.prepare("SELECT * FROM rooms WHERE id = ?").get(newRoomId);
        if (!newRoom) return res.status(400).json({ success: false, message: "Phòng không tồn tại" });
        if (newRoom.status === "occupied") return res.status(400).json({ success: false, message: "Phòng này đã có người thuê" });
        db.prepare("UPDATE rooms SET status='occupied' WHERE id=?").run(newRoomId);
      }
    }

    db.prepare(
      "UPDATE tenants SET name=?, phone=?, email=?, id_card=?, room_id=?, start_date=?, deposit=?, note=? WHERE id=?"
    ).run(
      name ?? existing.name, phone ?? existing.phone, email ?? existing.email,
      id_card ?? existing.id_card, newRoomId,
      start_date ?? existing.start_date, deposit ?? existing.deposit,
      note ?? existing.note, req.params.id
    );

    const updated = db.prepare(`
      SELECT t.*, r.name as room_name FROM tenants t
      LEFT JOIN rooms r ON t.room_id = r.id WHERE t.id = ?
    `).get(req.params.id);
    res.json({ success: true, data: updated, message: "Cập nhật thành công" });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// DELETE xóa khách thuê
router.delete("/:id", (req, res) => {
  try {
    const db = getDB(req);
    const existing = db.prepare("SELECT * FROM tenants WHERE id = ?").get(req.params.id);
    if (!existing) return res.status(404).json({ success: false, message: "Không tìm thấy khách thuê" });
    if (existing.room_id) db.prepare("UPDATE rooms SET status='available' WHERE id=?").run(existing.room_id);
    db.prepare("DELETE FROM tenants WHERE id = ?").run(req.params.id);
    res.json({ success: true, message: "Xóa khách thuê thành công" });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

module.exports = router;
