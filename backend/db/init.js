// `sql.js` là SQLite chạy trong bộ nhớ bằng WebAssembly.
// Vì database nằm trong RAM khi server chạy, code bên dưới phải tự ghi file sau mỗi lần thay đổi.
const initSqlJs = require("sql.js");
// `fs` dùng để kiểm tra, đọc và ghi file database trên ổ đĩa.
const fs = require("fs");
// `path` giúp ghép đường dẫn đúng trên cả Windows/macOS/Linux.
const path = require("path");
// Dữ liệu demo nhiều phòng/khách/hóa đơn để giao diện có nội dung chuyên nghiệp hơn.
const { seedDemoData } = require("./sampleData");

// File database được lưu cùng thư mục với file init.js: backend/db/phongtro.db.
const DB_PATH = path.join(__dirname, "phongtro.db");
// Giữ instance SQL.Database hiện tại để hàm `saveDB()` có thể export database ra file.
let _sqlJsDb = null;

// Ghi toàn bộ database trong RAM xuống file `.db`.
// Hàm này được gọi sau các câu lệnh làm thay đổi dữ liệu như INSERT/UPDATE/DELETE/CREATE TABLE.
function saveDB() {
  // Nếu database chưa được tạo thì không có gì để lưu.
  if (!_sqlJsDb) return;

  // `export()` trả về dữ liệu SQLite dạng Uint8Array.
  const data = _sqlJsDb.export();
  // Ghi dữ liệu ra file để lần sau khởi động server vẫn còn dữ liệu cũ.
  fs.writeFileSync(DB_PATH, Buffer.from(data));
}

// Tạo một wrapper nhỏ để API dùng gần giống thư viện `better-sqlite3`.
// Các route đang gọi `db.prepare(...).get/all/run`, nên wrapper này giúp route ngắn và dễ đọc.
function makeDB(sqlJsDb) {
  return {
    // Chạy SQL không cần trả kết quả dạng rows, ví dụ CREATE TABLE.
    exec(sql) {
      sqlJsDb.run(sql);
      saveDB();
    },

    // Chuẩn bị một câu SQL và trả về 3 cách chạy thường dùng: get, all, run.
    prepare(sql) {
      return {
        // Lấy tối đa 1 dòng kết quả. Dùng cho SELECT theo id hoặc SELECT COUNT.
        get(...params) {
          // Mỗi lần gọi tạo statement mới để không bị lẫn bind params giữa các request.
          const stmt = sqlJsDb.prepare(sql);
          // Các route có thể truyền params dạng rời hoặc mảng; `flat()` gom về một mảng phẳng.
          const flat = params.flat();

          // Chỉ bind khi thật sự có tham số `?` cần truyền vào SQL.
          if (flat.length > 0) stmt.bind(flat);

          // `step()` tiến tới dòng đầu tiên; nếu có dòng thì chuyển thành object theo tên cột.
          const result = stmt.step() ? stmt.getAsObject() : null;
          // Luôn giải phóng statement để tránh giữ tài nguyên trong WASM.
          stmt.free();
          return result;
        },

        // Lấy toàn bộ các dòng kết quả. Dùng cho danh sách phòng/khách/hóa đơn.
        all(...params) {
          const stmt = sqlJsDb.prepare(sql);
          const flat = params.flat();

          if (flat.length > 0) stmt.bind(flat);

          const rows = [];
          // Lặp đến khi SQLite không còn dòng nào.
          while (stmt.step()) rows.push(stmt.getAsObject());
          stmt.free();
          return rows;
        },

        // Chạy câu lệnh có thay đổi dữ liệu như INSERT/UPDATE/DELETE.
        run(...params) {
          const flat = params.flat();
          // Nếu không có params thì truyền `undefined`, còn có thì truyền mảng bind vào các dấu `?`.
          sqlJsDb.run(sql, flat.length > 0 ? flat : undefined);
          saveDB();

          // Lấy id mới nhất sau INSERT để route có thể SELECT lại bản ghi vừa tạo.
          const idRes = sqlJsDb.exec("SELECT last_insert_rowid() as id");
          const lastInsertRowid = idRes[0]?.values[0][0] ?? null;
          return { lastInsertRowid };
        },
      };
    },

    // Hàm tương thích nếu sau này cần gọi PRAGMA.
    // Hiện tại catch rỗng để app không chết vì một PRAGMA không được sql.js hỗ trợ.
    pragma(str) {
      try {
        sqlJsDb.run(`PRAGMA ${str}`);
      } catch (e) {}
    },
  };
}

// Hàm chính được `server.js` gọi trước khi mở cổng HTTP.
async function initDB() {
  // Khởi tạo engine sql.js; hàm này async vì sql.js cần tải WebAssembly.
  const SQL = await initSqlJs();

  if (fs.existsSync(DB_PATH)) {
    // Nếu file DB đã có, đọc file đó để giữ dữ liệu từ các lần chạy trước.
    const fileBuffer = fs.readFileSync(DB_PATH);
    _sqlJsDb = new SQL.Database(fileBuffer);
  } else {
    // Nếu chưa có file DB, tạo database rỗng trong RAM.
    _sqlJsDb = new SQL.Database();
  }

  // Bọc SQL.Database gốc bằng API đơn giản hơn cho phần route.
  const db = makeDB(_sqlJsDb);

  // Tạo 3 bảng chính nếu chưa tồn tại:
  // - rooms: thông tin phòng trọ.
  // - tenants: thông tin khách thuê, có thể gắn với room_id.
  // - invoices: hóa đơn tiền phòng/điện/nước theo tháng.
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

  // Nếu DB rỗng hoặc chỉ còn bộ dữ liệu demo rất cũ, tự bơm bộ dữ liệu mới nhiều hơn.
  // Điều kiện này giúp database mới nhìn đầy đủ ngay, nhưng không liên tục nhân bản dữ liệu.
  const roomCount = db.prepare("SELECT COUNT(*) as cnt FROM rooms").get().cnt;
  const invoiceCount = db.prepare("SELECT COUNT(*) as cnt FROM invoices").get().cnt;
  if (roomCount === 0 || (roomCount <= 5 && invoiceCount === 0)) {
    seedDemoData(db);
  }

  console.log("✅ Database khởi tạo thành công:", DB_PATH);
  // Trả db wrapper cho server.js để gắn vào `app.locals.db`.
  return db;
}

// Export hàm initDB để server.js có thể import bằng `require("./db/init")`.
module.exports = { initDB };
