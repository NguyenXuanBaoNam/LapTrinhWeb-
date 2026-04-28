const express = require("express");
const router = express.Router();

const getDB = (req) => req.app.locals.db;

// GET tất cả phòng
router.get("/", (req, res) => {
  try {
    const db = getDB(req);
    const rooms = db.prepare(`
      SELECT r.*,
        (SELECT COUNT(*) FROM tenants t WHERE t.room_id = r.id) as tenant_count
      FROM rooms r ORDER BY r.name
    `).all();
    res.json({ success: true, data: rooms });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// GET thống kê (phải đặt TRƯỚC /:id)
router.get("/stats/summary", (req, res) => {
  try {
    const db = getDB(req);
    const total      = db.prepare("SELECT COUNT(*) as cnt FROM rooms").get().cnt;
    const available  = db.prepare("SELECT COUNT(*) as cnt FROM rooms WHERE status='available'").get().cnt;
    const occupied   = db.prepare("SELECT COUNT(*) as cnt FROM rooms WHERE status='occupied'").get().cnt;
    const maintenance= db.prepare("SELECT COUNT(*) as cnt FROM rooms WHERE status='maintenance'").get().cnt;
    const rev        = db.prepare("SELECT COALESCE(SUM(price),0) as total FROM rooms WHERE status='occupied'").get().total;
    res.json({ success: true, data: { total, available, occupied, maintenance, revenue: rev } });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// GET một phòng
router.get("/:id", (req, res) => {
  try {
    const db = getDB(req);
    const room = db.prepare("SELECT * FROM rooms WHERE id = ?").get(req.params.id);
    if (!room) return res.status(404).json({ success: false, message: "Không tìm thấy phòng" });
    res.json({ success: true, data: room });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// POST thêm phòng
router.post("/", (req, res) => {
  try {
    const db = getDB(req);
    const { name, floor, area, price, status, description } = req.body;
    if (!name || !price) return res.status(400).json({ success: false, message: "Tên phòng và giá thuê là bắt buộc" });
    const result = db.prepare(
      "INSERT INTO rooms (name, floor, area, price, status, description) VALUES (?, ?, ?, ?, ?, ?)"
    ).run(name, floor || 1, area || 0, price, status || "available", description || "");
    const newRoom = db.prepare("SELECT * FROM rooms WHERE id = ?").get(result.lastInsertRowid);
    res.status(201).json({ success: true, data: newRoom, message: "Thêm phòng thành công" });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// PUT sửa phòng
router.put("/:id", (req, res) => {
  try {
    const db = getDB(req);
    const { name, floor, area, price, status, description } = req.body;
    const existing = db.prepare("SELECT * FROM rooms WHERE id = ?").get(req.params.id);
    if (!existing) return res.status(404).json({ success: false, message: "Không tìm thấy phòng" });
    db.prepare(
      "UPDATE rooms SET name=?, floor=?, area=?, price=?, status=?, description=? WHERE id=?"
    ).run(
      name ?? existing.name, floor ?? existing.floor, area ?? existing.area,
      price ?? existing.price, status ?? existing.status, description ?? existing.description,
      req.params.id
    );
    const updated = db.prepare("SELECT * FROM rooms WHERE id = ?").get(req.params.id);
    res.json({ success: true, data: updated, message: "Cập nhật phòng thành công" });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// DELETE xóa phòng
router.delete("/:id", (req, res) => {
  try {
    const db = getDB(req);
    const existing = db.prepare("SELECT * FROM rooms WHERE id = ?").get(req.params.id);
    if (!existing) return res.status(404).json({ success: false, message: "Không tìm thấy phòng" });
    const tenantCount = db.prepare("SELECT COUNT(*) as cnt FROM tenants WHERE room_id = ?").get(req.params.id);
    if (tenantCount.cnt > 0) return res.status(400).json({ success: false, message: "Không thể xóa phòng đang có khách thuê" });
    db.prepare("DELETE FROM rooms WHERE id = ?").run(req.params.id);
    res.json({ success: true, message: "Xóa phòng thành công" });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

module.exports = router;
