const initSqlJs = require("sql.js");
const fs = require("fs");
const path = require("path");

const DB_PATH = path.join(__dirname, "phongtro.db");
let _sqlJsDb = null;

function saveDB() {
  if (!_sqlJsDb) return;
  const data = _sqlJsDb.export();
  fs.writeFileSync(DB_PATH, Buffer.from(data));
}

function makeDB(sqlJsDb) {
  return {
    exec(sql) {
      sqlJsDb.run(sql);
      saveDB();
    },
    prepare(sql) {
      return {
        get(...params) {
          const stmt = sqlJsDb.prepare(sql);
          const flat = params.flat();
          if (flat.length > 0) stmt.bind(flat);
          const result = stmt.step() ? stmt.getAsObject() : null;
          stmt.free();
          return result;
        },
        all(...params) {
          const stmt = sqlJsDb.prepare(sql);
          const flat = params.flat();
          if (flat.length > 0) stmt.bind(flat);
          const rows = [];
          while (stmt.step()) rows.push(stmt.getAsObject());
          stmt.free();
          return rows;
        },
        run(...params) {
          const flat = params.flat();
          sqlJsDb.run(sql, flat.length > 0 ? flat : undefined);
          saveDB();
          const idRes = sqlJsDb.exec("SELECT last_insert_rowid() as id");
          const lastInsertRowid = idRes[0]?.values[0][0] ?? null;
          return { lastInsertRowid };
        },
      };
    },
    pragma(str) {
      try { sqlJsDb.run(`PRAGMA ${str}`); } catch(e) {}
    },
  };
}

async function initDB() {
  const SQL = await initSqlJs();
  if (fs.existsSync(DB_PATH)) {
    const fileBuffer = fs.readFileSync(DB_PATH);
    _sqlJsDb = new SQL.Database(fileBuffer);
  } else {
    _sqlJsDb = new SQL.Database();
  }

  const db = makeDB(_sqlJsDb);

  db.exec(`
    CREATE TABLE IF NOT EXISTS rooms (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      floor INTEGER DEFAULT 1,
      area REAL DEFAULT 0,
      price REAL NOT NULL,
      status TEXT DEFAULT 'available',
      description TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS tenants (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      phone TEXT,
      email TEXT,
      id_card TEXT,
      room_id INTEGER,
      start_date TEXT,
      deposit REAL DEFAULT 0,
      note TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS invoices (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      room_id INTEGER NOT NULL,
      tenant_id INTEGER,
      month INTEGER NOT NULL,
      year INTEGER NOT NULL,
      electricity_old REAL DEFAULT 0,
      electricity_new REAL DEFAULT 0,
      water_old REAL DEFAULT 0,
      water_new REAL DEFAULT 0,
      electricity_price REAL DEFAULT 3500,
      water_price REAL DEFAULT 15000,
      other_fee REAL DEFAULT 0,
      note TEXT,
      status TEXT DEFAULT 'unpaid',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  const roomCount = db.prepare("SELECT COUNT(*) as cnt FROM rooms").get();
  if (!roomCount || roomCount.cnt === 0) {
    const ins = db.prepare("INSERT INTO rooms (name, floor, area, price, status, description) VALUES (?, ?, ?, ?, ?, ?)");
    ins.run("Phòng 101", 1, 25, 3000000, "occupied", "Phòng tiêu chuẩn tầng 1");
    ins.run("Phòng 102", 1, 25, 3000000, "available", "Phòng tiêu chuẩn tầng 1");
    ins.run("Phòng 201", 2, 30, 3500000, "occupied", "Phòng rộng tầng 2, ban công");
    ins.run("Phòng 202", 2, 30, 3500000, "available", "Phòng rộng tầng 2");
    ins.run("Phòng 301", 3, 35, 4000000, "maintenance", "Phòng VIP tầng 3, đang sửa");

    const insTenant = db.prepare("INSERT INTO tenants (name, phone, email, id_card, room_id, start_date, deposit) VALUES (?, ?, ?, ?, ?, ?, ?)");
    insTenant.run("Nguyễn Văn An", "0901234567", "an.nguyen@email.com", "001234567890", 1, "2024-01-01", 6000000);
    insTenant.run("Trần Thị Bình", "0912345678", "binh.tran@email.com", "001234567891", 3, "2024-02-01", 7000000);
    console.log("✅ Đã tạo dữ liệu mẫu");
  }

  console.log("✅ Database khởi tạo thành công:", DB_PATH);
  return db;
}

module.exports = { initDB };
