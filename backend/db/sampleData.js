// Dữ liệu demo dùng chung cho lần khởi tạo database mới và lệnh `npm run seed`.
// File này tách riêng để init.js không quá dài và để có thể bơm lại dữ liệu mẫu khi cần.

const DEMO_ROOMS = [
  { name: "Phòng 101", floor: 1, area: 25, price: 3000000, status: "occupied", description: "Phòng tiêu chuẩn tầng 1, gần cổng, phù hợp 1-2 người" },
  { name: "Phòng 102", floor: 1, area: 25, price: 3000000, status: "available", description: "Phòng tiêu chuẩn tầng 1, có cửa sổ thoáng" },
  { name: "Phòng 103", floor: 1, area: 28, price: 3200000, status: "occupied", description: "Phòng góc tầng 1, nội thất cơ bản, có kệ bếp" },
  { name: "Phòng 104", floor: 1, area: 26, price: 3100000, status: "maintenance", description: "Đang sơn sửa lại tường và kiểm tra điện nước" },
  { name: "Phòng 105", floor: 1, area: 30, price: 3600000, status: "occupied", description: "Phòng rộng, có gác lửng, gần khu để xe" },
  { name: "Phòng 106", floor: 1, area: 24, price: 2900000, status: "available", description: "Phòng nhỏ gọn, chi phí tốt cho sinh viên" },

  { name: "Phòng 201", floor: 2, area: 30, price: 3500000, status: "occupied", description: "Phòng rộng tầng 2, có ban công phơi đồ" },
  { name: "Phòng 202", floor: 2, area: 30, price: 3500000, status: "available", description: "Phòng tầng 2, ánh sáng tự nhiên tốt" },
  { name: "Phòng 203", floor: 2, area: 32, price: 3800000, status: "occupied", description: "Phòng có ban công nhỏ, tủ bếp và máy nước nóng" },
  { name: "Phòng 204", floor: 2, area: 28, price: 3400000, status: "occupied", description: "Phòng yên tĩnh, phù hợp nhân viên văn phòng" },
  { name: "Phòng 205", floor: 2, area: 35, price: 4000000, status: "maintenance", description: "Đang thay lavabo và kiểm tra chống thấm" },
  { name: "Phòng 206", floor: 2, area: 27, price: 3300000, status: "available", description: "Phòng mới vệ sinh, có thể nhận khách ngay" },

  { name: "Phòng 301", floor: 3, area: 35, price: 4000000, status: "maintenance", description: "Phòng VIP tầng 3, đang bảo trì điều hòa" },
  { name: "Phòng 302", floor: 3, area: 34, price: 4100000, status: "occupied", description: "Phòng rộng, view thoáng, có cửa sổ lớn" },
  { name: "Phòng 303", floor: 3, area: 32, price: 3900000, status: "occupied", description: "Phòng đã trang bị máy lạnh và tủ quần áo" },
  { name: "Phòng 304", floor: 3, area: 31, price: 3800000, status: "available", description: "Phòng sạch, khu vực bếp riêng biệt" },
  { name: "Phòng 305", floor: 3, area: 36, price: 4300000, status: "occupied", description: "Phòng lớn, phù hợp cặp đôi hoặc gia đình nhỏ" },
  { name: "Phòng 306", floor: 3, area: 30, price: 3700000, status: "occupied", description: "Phòng tầng cao, ít tiếng ồn, có máy nước nóng" },

  { name: "Phòng 401", floor: 4, area: 38, price: 4800000, status: "occupied", description: "Phòng cao cấp, ban công rộng, nội thất đầy đủ" },
  { name: "Phòng 402", floor: 4, area: 34, price: 4200000, status: "available", description: "Phòng tầng 4, thoáng mát, có thang bộ riêng" },
  { name: "Phòng 403", floor: 4, area: 40, price: 5000000, status: "occupied", description: "Phòng studio cao cấp, phù hợp chuyên gia" },
  { name: "Phòng 404", floor: 4, area: 36, price: 4500000, status: "occupied", description: "Phòng rộng, có khu bếp riêng và ban công" },
  { name: "Phòng 405", floor: 4, area: 33, price: 4100000, status: "available", description: "Phòng mới dọn, sẵn sàng ký hợp đồng" },
  { name: "Phòng 406", floor: 4, area: 32, price: 3900000, status: "maintenance", description: "Đang kiểm tra lại hệ thống đèn và ổ cắm" },
];

const DEMO_TENANTS = [
  { name: "Nguyễn Văn An", phone: "0901234567", email: "an.nguyen@email.com", id_card: "001234567890", roomName: "Phòng 101", start_date: "2024-01-01", deposit: 6000000, note: "Thanh toán đúng hạn, hợp đồng 12 tháng" },
  { name: "Lê Minh Khang", phone: "0902345678", email: "khang.le@email.com", id_card: "001234567892", roomName: "Phòng 103", start_date: "2025-05-15", deposit: 6400000, note: "Đăng ký ở 1 người, làm việc giờ hành chính" },
  { name: "Phạm Thu Hà", phone: "0903456789", email: "ha.pham@email.com", id_card: "001234567893", roomName: "Phòng 105", start_date: "2025-07-01", deposit: 7200000, note: "Có xe máy, đã nhận 2 chìa khóa" },
  { name: "Trần Thị Bình", phone: "0912345678", email: "binh.tran@email.com", id_card: "001234567891", roomName: "Phòng 201", start_date: "2024-02-01", deposit: 7000000, note: "Hợp đồng dài hạn, ưu tiên báo tiền điện trước ngày 5" },
  { name: "Hoàng Gia Bảo", phone: "0913456789", email: "bao.hoang@email.com", id_card: "001234567894", roomName: "Phòng 203", start_date: "2025-08-10", deposit: 7600000, note: "Có sử dụng máy lạnh thường xuyên" },
  { name: "Đặng Ngọc Mai", phone: "0914567890", email: "mai.dang@email.com", id_card: "001234567895", roomName: "Phòng 204", start_date: "2025-09-01", deposit: 6800000, note: "Thanh toán qua chuyển khoản" },
  { name: "Võ Quốc Huy", phone: "0921234567", email: "huy.vo@email.com", id_card: "001234567896", roomName: "Phòng 302", start_date: "2025-03-20", deposit: 8200000, note: "Đăng ký tạm trú đầy đủ" },
  { name: "Bùi Thanh Trúc", phone: "0922345678", email: "truc.bui@email.com", id_card: "001234567897", roomName: "Phòng 303", start_date: "2025-04-05", deposit: 7800000, note: "Ở 2 người, đã nộp thông tin người ở cùng" },
  { name: "Đỗ Minh Quân", phone: "0923456789", email: "quan.do@email.com", id_card: "001234567898", roomName: "Phòng 305", start_date: "2025-10-12", deposit: 8600000, note: "Có nhu cầu gia hạn thêm 6 tháng" },
  { name: "Huỳnh Kim Ngân", phone: "0924567890", email: "ngan.huynh@email.com", id_card: "001234567899", roomName: "Phòng 306", start_date: "2025-11-01", deposit: 7400000, note: "Ưu tiên gửi hóa đơn qua email" },
  { name: "Phan Anh Tuấn", phone: "0931234567", email: "tuan.phan@email.com", id_card: "001234567900", roomName: "Phòng 401", start_date: "2025-01-10", deposit: 9600000, note: "Khách thuê phòng cao cấp, đã đặt cọc 2 tháng" },
  { name: "Vũ Hải Yến", phone: "0932345678", email: "yen.vu@email.com", id_card: "001234567901", roomName: "Phòng 403", start_date: "2025-06-18", deposit: 10000000, note: "Làm việc tại nhà, điện sử dụng cao hơn trung bình" },
  { name: "Cao Đức Long", phone: "0933456789", email: "long.cao@email.com", id_card: "001234567902", roomName: "Phòng 404", start_date: "2025-12-01", deposit: 9000000, note: "Mới chuyển vào cuối năm 2025" },
];

const INVOICE_PERIODS = [
  { year: 2025, months: [9, 10, 11, 12] },
  { year: 2026, months: [1, 2, 3, 4] },
];

function upsertRoom(db, room) {
  const existing = db.prepare("SELECT * FROM rooms WHERE name = ?").get(room.name);

  if (existing) {
    db.prepare(
      "UPDATE rooms SET floor=?, area=?, price=?, status=?, description=? WHERE id=?"
    ).run(room.floor, room.area, room.price, room.status, room.description, existing.id);
    return { id: existing.id, inserted: false };
  }

  const result = db.prepare(
    "INSERT INTO rooms (name, floor, area, price, status, description) VALUES (?, ?, ?, ?, ?, ?)"
  ).run(room.name, room.floor, room.area, room.price, room.status, room.description);

  return { id: result.lastInsertRowid, inserted: true };
}

function upsertTenant(db, tenant, roomId) {
  const existing = db.prepare("SELECT * FROM tenants WHERE id_card = ?").get(tenant.id_card);

  if (existing) {
    db.prepare(
      "UPDATE tenants SET name=?, phone=?, email=?, room_id=?, start_date=?, deposit=?, note=? WHERE id=?"
    ).run(
      tenant.name,
      tenant.phone,
      tenant.email,
      roomId,
      tenant.start_date,
      tenant.deposit,
      tenant.note,
      existing.id
    );
    return { id: existing.id, inserted: false };
  }

  const result = db.prepare(
    "INSERT INTO tenants (name, phone, email, id_card, room_id, start_date, deposit, note) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
  ).run(
    tenant.name,
    tenant.phone,
    tenant.email,
    tenant.id_card,
    roomId,
    tenant.start_date,
    tenant.deposit,
    tenant.note
  );

  return { id: result.lastInsertRowid, inserted: true };
}

function createInvoicePayload(index, month, year) {
  const yearOffset = year - 2025;
  const electricityOld = 90 + index * 13 + month * 8 + yearOffset * 80;
  const electricityUsage = 45 + ((index * 7 + month * 5) % 42);
  const waterOld = 18 + index * 4 + month * 3 + yearOffset * 25;
  const waterUsage = 7 + ((index + month) % 7);
  const isPaid = year < 2026 || month < 4 || index % 3 === 0;

  return {
    electricity_old: electricityOld,
    electricity_new: electricityOld + electricityUsage,
    water_old: waterOld,
    water_new: waterOld + waterUsage,
    electricity_price: 3800,
    water_price: 18000,
    other_fee: 80000 + (index % 5) * 30000,
    note: month === 4 && year === 2026 ? "Hóa đơn demo tháng hiện tại" : "Hóa đơn demo đã đối soát",
    status: isPaid ? "paid" : "unpaid",
  };
}

function insertInvoiceIfMissing(db, roomId, tenantId, month, year, payload) {
  const existing = db.prepare(
    "SELECT id FROM invoices WHERE room_id=? AND month=? AND year=?"
  ).get(roomId, month, year);

  if (existing) return false;

  db.prepare(`
    INSERT INTO invoices
      (room_id, tenant_id, month, year, electricity_old, electricity_new,
       water_old, water_new, electricity_price, water_price, other_fee, note, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    roomId,
    tenantId,
    month,
    year,
    payload.electricity_old,
    payload.electricity_new,
    payload.water_old,
    payload.water_new,
    payload.electricity_price,
    payload.water_price,
    payload.other_fee,
    payload.note,
    payload.status
  );

  return true;
}

function seedDemoData(db, options = {}) {
  const log = options.log !== false;
  const counts = {
    roomsInserted: 0,
    roomsUpdated: 0,
    tenantsInserted: 0,
    tenantsUpdated: 0,
    invoicesInserted: 0,
  };

  const roomIdsByName = new Map();

  DEMO_ROOMS.forEach((room) => {
    const result = upsertRoom(db, room);
    roomIdsByName.set(room.name, result.id);
    if (result.inserted) counts.roomsInserted += 1;
    else counts.roomsUpdated += 1;
  });

  DEMO_TENANTS.forEach((tenant) => {
    const roomId = roomIdsByName.get(tenant.roomName);
    if (!roomId) return;

    const result = upsertTenant(db, tenant, roomId);
    if (result.inserted) counts.tenantsInserted += 1;
    else counts.tenantsUpdated += 1;

    db.prepare("UPDATE rooms SET status='occupied' WHERE id=?").run(roomId);
  });

  DEMO_TENANTS.forEach((tenant, index) => {
    const roomId = roomIdsByName.get(tenant.roomName);
    const savedTenant = db.prepare("SELECT id FROM tenants WHERE id_card = ?").get(tenant.id_card);

    if (!roomId || !savedTenant) return;

    INVOICE_PERIODS.forEach(({ year, months }) => {
      months.forEach((month) => {
        const payload = createInvoicePayload(index, month, year);
        const inserted = insertInvoiceIfMissing(db, roomId, savedTenant.id, month, year, payload);
        if (inserted) counts.invoicesInserted += 1;
      });
    });
  });

  if (log) {
    console.log(
      `✅ Demo seed: +${counts.roomsInserted} phòng, cập nhật ${counts.roomsUpdated} phòng, ` +
      `+${counts.tenantsInserted} khách, cập nhật ${counts.tenantsUpdated} khách, ` +
      `+${counts.invoicesInserted} hóa đơn`
    );
  }

  return counts;
}

module.exports = {
  DEMO_ROOMS,
  DEMO_TENANTS,
  seedDemoData,
};
