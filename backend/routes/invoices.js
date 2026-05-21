// Route quản lý hóa đơn: lọc danh sách, thống kê doanh thu, tạo/sửa/xóa hóa đơn.
const express = require("express");
// Router này được server.js gắn vào prefix `/api/invoices`.
const router = express.Router();

// Lấy database wrapper đã được server.js lưu ở `app.locals.db`.
const getDB = (req) => req.app.locals.db;

// Công thức SQL tính tổng tiền hóa đơn:
// tiền điện = (chỉ số mới - chỉ số cũ) * đơn giá điện
// tiền nước = (chỉ số mới - chỉ số cũ) * đơn giá nước
// tổng = tiền điện + tiền nước + giá thuê phòng + phí khác
const TOTAL_SQL = `
  (i.electricity_new - i.electricity_old) * i.electricity_price +
  (i.water_new - i.water_old) * i.water_price +
  r.price + i.other_fee
`;

// GET /api/invoices/stats/monthly
// Thống kê doanh thu theo tháng trong một năm. Route này phải đặt TRƯỚC `/:id`.
router.get("/stats/monthly", (req, res) => {
  try {
    const db = getDB(req);
    // Nếu frontend không truyền `year`, mặc định lấy năm hiện tại.
    const year = req.query.year || new Date().getFullYear();
    const stats = db.prepare(`
      SELECT i.month, i.year, COUNT(*) as invoice_count,
        SUM(${TOTAL_SQL}) as total_revenue,
        SUM(CASE WHEN i.status='paid' THEN ${TOTAL_SQL} ELSE 0 END) as paid_revenue
      FROM invoices i LEFT JOIN rooms r ON i.room_id = r.id
      WHERE i.year = ? GROUP BY i.month, i.year ORDER BY i.month
    `).all(year);

    res.json({ success: true, data: stats });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/invoices
// Lấy danh sách hóa đơn, có thể lọc theo month/year/status qua query string.
router.get("/", (req, res) => {
  try {
    const db = getDB(req);
    const { month, year, status } = req.query;

    // `WHERE 1=1` giúp nối thêm điều kiện lọc bằng `AND ...` dễ hơn.
    let sql = `
      SELECT i.*, r.name as room_name, t.name as tenant_name,
        (${TOTAL_SQL}) as total
      FROM invoices i
      LEFT JOIN rooms r ON i.room_id = r.id
      LEFT JOIN tenants t ON i.tenant_id = t.id
      WHERE 1=1
    `;
    const params = [];

    // Mỗi điều kiện thêm một dấu `?` và push giá trị vào params để tránh SQL injection.
    if (month) {
      sql += " AND i.month = ?";
      params.push(Number(month));
    }
    if (year) {
      sql += " AND i.year = ?";
      params.push(Number(year));
    }
    if (status) {
      sql += " AND i.status = ?";
      params.push(status);
    }

    // Sắp xếp hóa đơn mới trước; cùng tháng thì theo tên phòng.
    sql += " ORDER BY i.year DESC, i.month DESC, r.name";
    const invoices = db.prepare(sql).all(...params);

    res.json({ success: true, data: invoices });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/invoices/:id
// Lấy chi tiết một hóa đơn, kèm tên phòng, giá phòng, tên khách và tổng tiền.
router.get("/:id", (req, res) => {
  try {
    const db = getDB(req);
    const invoice = db.prepare(`
      SELECT i.*, r.name as room_name, r.price as room_price, t.name as tenant_name,
        (${TOTAL_SQL}) as total
      FROM invoices i
      LEFT JOIN rooms r ON i.room_id = r.id
      LEFT JOIN tenants t ON i.tenant_id = t.id
      WHERE i.id = ?
    `).get(req.params.id);

    if (!invoice) {
      return res.status(404).json({ success: false, message: "Không tìm thấy hóa đơn" });
    }

    res.json({ success: true, data: invoice });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/invoices
// Tạo hóa đơn mới cho một phòng/tháng/năm.
router.post("/", (req, res) => {
  try {
    const db = getDB(req);
    const {
      room_id,
      tenant_id,
      month,
      year,
      electricity_old,
      electricity_new,
      water_old,
      water_new,
      electricity_price,
      water_price,
      other_fee,
      note,
      status,
    } = req.body;

    if (!room_id || !month || !year) {
      return res.status(400).json({ success: false, message: "Phòng, tháng, năm là bắt buộc" });
    }

    // Mỗi phòng chỉ nên có một hóa đơn cho một tháng/năm.
    const dup = db.prepare("SELECT id FROM invoices WHERE room_id=? AND month=? AND year=?").get(room_id, month, year);
    if (dup) {
      return res.status(400).json({ success: false, message: `Phòng này đã có hóa đơn tháng ${month}/${year}` });
    }

    const result = db.prepare(`
      INSERT INTO invoices
        (room_id, tenant_id, month, year, electricity_old, electricity_new,
         water_old, water_new, electricity_price, water_price, other_fee, note, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      room_id,
      tenant_id || null,
      month,
      year,
      electricity_old || 0,
      electricity_new || 0,
      water_old || 0,
      water_new || 0,
      electricity_price || 3500,
      water_price || 15000,
      other_fee || 0,
      note || "",
      status || "unpaid"
    );

    // Trả lại hóa đơn vừa tạo, đã join room/tenant và tính sẵn total.
    const invoice = db.prepare(`
      SELECT i.*, r.name as room_name, t.name as tenant_name, (${TOTAL_SQL}) as total
      FROM invoices i LEFT JOIN rooms r ON i.room_id = r.id LEFT JOIN tenants t ON i.tenant_id = t.id
      WHERE i.id = ?
    `).get(result.lastInsertRowid);

    res.status(201).json({ success: true, data: invoice, message: "Tạo hóa đơn thành công" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PUT /api/invoices/:id
// Cập nhật các chỉ số/đơn giá/trạng thái của hóa đơn.
// Hiện tại không cho đổi room_id/month/year ở màn hình sửa để tránh đụng rule trùng hóa đơn.
router.put("/:id", (req, res) => {
  try {
    const db = getDB(req);

    const existing = db.prepare("SELECT * FROM invoices WHERE id = ?").get(req.params.id);
    if (!existing) {
      return res.status(404).json({ success: false, message: "Không tìm thấy hóa đơn" });
    }

    const {
      electricity_old,
      electricity_new,
      water_old,
      water_new,
      electricity_price,
      water_price,
      other_fee,
      note,
      status,
    } = req.body;

    db.prepare(`
      UPDATE invoices SET electricity_old=?, electricity_new=?, water_old=?, water_new=?,
        electricity_price=?, water_price=?, other_fee=?, note=?, status=? WHERE id=?
    `).run(
      electricity_old ?? existing.electricity_old,
      electricity_new ?? existing.electricity_new,
      water_old ?? existing.water_old,
      water_new ?? existing.water_new,
      electricity_price ?? existing.electricity_price,
      water_price ?? existing.water_price,
      other_fee ?? existing.other_fee,
      note ?? existing.note,
      status ?? existing.status,
      req.params.id
    );

    const updated = db.prepare(`
      SELECT i.*, r.name as room_name, r.price as room_price, t.name as tenant_name, (${TOTAL_SQL}) as total
      FROM invoices i LEFT JOIN rooms r ON i.room_id = r.id LEFT JOIN tenants t ON i.tenant_id = t.id
      WHERE i.id = ?
    `).get(req.params.id);

    res.json({ success: true, data: updated, message: "Cập nhật hóa đơn thành công" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE /api/invoices/:id
// Xóa hóa đơn theo id.
router.delete("/:id", (req, res) => {
  try {
    const db = getDB(req);

    const existing = db.prepare("SELECT * FROM invoices WHERE id = ?").get(req.params.id);
    if (!existing) {
      return res.status(404).json({ success: false, message: "Không tìm thấy hóa đơn" });
    }

    db.prepare("DELETE FROM invoices WHERE id = ?").run(req.params.id);
    res.json({ success: true, message: "Xóa hóa đơn thành công" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Xuất router để server.js mount vào `/api/invoices`.
module.exports = router;
