# 🏘️ Quản Lý Phòng Trọ

Ứng dụng quản lý phòng trọ đầy đủ với Backend Node.js + Frontend React + Database SQLite.

---

## 🚀 Hướng dẫn cài đặt và chạy

### Yêu cầu hệ thống
- **Node.js** >= 18.x (tải tại https://nodejs.org)
- **VS Code** (khuyến nghị)

---

### Bước 1: Cài đặt Backend

Mở terminal trong VS Code, chạy lần lượt:

```bash
cd backend
npm install
```

Khởi động Backend:
```bash
npm run dev
```

✅ Server chạy tại: **http://localhost:5000**

---

### Bước 2: Cài đặt Frontend

Mở **terminal mới** trong VS Code (nhấn `Ctrl+Shift+\`` hoặc click dấu `+` trong terminal):

```bash
cd frontend
npm install
```

Khởi động Frontend:
```bash
npm run dev
```

✅ Website chạy tại: **http://localhost:5173**

---

### Bước 3: Mở trình duyệt

Truy cập: **http://localhost:5173**

---

## 📁 Cấu trúc dự án

```
phongtro/
├── backend/               ← Node.js + Express API
│   ├── db/
│   │   ├── init.js       ← Khởi tạo SQLite database
│   │   └── phongtro.sqlite  ← File database (tự tạo khi chạy)
│   ├── routes/
│   │   ├── rooms.js      ← API quản lý phòng
│   │   ├── tenants.js    ← API quản lý khách thuê
│   │   └── invoices.js   ← API quản lý hóa đơn
│   ├── server.js         ← Entry point
│   └── package.json
├── frontend/              ← React + Vite
│   ├── src/
│   │   ├── api/          ← Axios config
│   │   ├── components/   ← Sidebar, Modal, Toast
│   │   ├── pages/        ← Dashboard, Rooms, Tenants, Invoices
│   │   ├── App.jsx       ← Router chính
│   │   ├── index.css     ← CSS toàn bộ app
│   │   └── main.jsx      ← Entry point React
│   ├── vite.config.js
│   └── package.json
└── README.md
```

---

## ✨ Tính năng

| Chức năng | Mô tả |
|-----------|-------|
| 📊 **Dashboard** | Tổng quan: số phòng, doanh thu, biểu đồ tháng |
| 🏠 **Quản lý phòng** | Thêm/Sửa/Xóa phòng, lọc theo trạng thái |
| 👥 **Khách thuê** | Thêm/Sửa/Xóa khách, gán phòng tự động |
| 🧾 **Hóa đơn** | Tạo/Sửa/Xóa hóa đơn, tính tiền điện/nước tự động |

---

## 🛠️ API Endpoints

### Phòng
- `GET    /api/rooms`          - Lấy danh sách phòng
- `POST   /api/rooms`          - Thêm phòng mới
- `PUT    /api/rooms/:id`      - Cập nhật phòng
- `DELETE /api/rooms/:id`      - Xóa phòng
- `GET    /api/rooms/stats/summary` - Thống kê phòng

### Khách thuê
- `GET    /api/tenants`        - Danh sách khách
- `POST   /api/tenants`        - Thêm khách
- `PUT    /api/tenants/:id`    - Cập nhật khách
- `DELETE /api/tenants/:id`    - Xóa khách (tự trả phòng)

### Hóa đơn
- `GET    /api/invoices`       - Danh sách hóa đơn (có filter)
- `POST   /api/invoices`       - Tạo hóa đơn
- `PUT    /api/invoices/:id`   - Cập nhật hóa đơn
- `DELETE /api/invoices/:id`   - Xóa hóa đơn
- `GET    /api/invoices/stats/monthly` - Thống kê theo tháng

---

## ❓ Lỗi thường gặp

**Lỗi `npm install` thất bại trên Windows với `better-sqlite3`:**
```bash
npm install --build-from-source
```
Hoặc cài Visual Studio Build Tools: https://visualstudio.microsoft.com/visual-cpp-build-tools/

**Lỗi port đã được sử dụng:**
- Backend: thay `PORT = 5000` trong `server.js`
- Frontend: thay `port: 5173` trong `vite.config.js` và cập nhật lại trong `server.js` cors origin

**Database không tạo được:**
- Đảm bảo thư mục `backend/db/` tồn tại
- Chạy backend từ thư mục `backend/`
