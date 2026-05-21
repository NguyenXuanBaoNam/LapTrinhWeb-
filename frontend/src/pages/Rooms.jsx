// Trang quản lý phòng: hiển thị danh sách phòng, tìm kiếm/lọc, thêm/sửa/xóa phòng.
import React, { useEffect, useState, useCallback } from "react";
import api from "../api/axios";
import Modal, { ConfirmModal } from "../components/Modal";
import { useToast } from "../components/Toast";

// Map trạng thái backend sang nhãn tiếng Việt và class màu badge.
const STATUS_MAP = {
  available: { label: "Phòng trống", cls: "badge-yellow" },
  occupied: { label: "Đang thuê", cls: "badge-green" },
  maintenance: { label: "Bảo trì", cls: "badge-orange" },
};

// Helper định dạng tiền để dùng lại ở bảng.
const fmt = (n) => new Intl.NumberFormat("vi-VN").format(n || 0) + " ₫";

// Giá trị mặc định của form khi thêm phòng mới.
const EMPTY_FORM = { name: "", floor: 1, area: "", price: "", status: "available", description: "" };

export default function Rooms() {
  // Lấy hàm hiện toast từ ToastProvider.
  const toast = useToast();

  // Danh sách phòng từ backend.
  const [rooms, setRooms] = useState([]);
  // Trạng thái đang tải dữ liệu cho spinner.
  const [loading, setLoading] = useState(true);
  // Từ khóa tìm kiếm theo tên/mô tả phòng.
  const [search, setSearch] = useState("");
  // Bộ lọc trạng thái phòng; chuỗi rỗng nghĩa là tất cả.
  const [filterStatus, setFilterStatus] = useState("");
  // Điều khiển modal thêm/sửa.
  const [modalOpen, setModalOpen] = useState(false);
  // Điều khiển modal xác nhận xóa.
  const [confirmOpen, setConfirmOpen] = useState(false);
  // Nếu khác null thì form đang ở chế độ sửa phòng đó; null nghĩa là thêm mới.
  const [editing, setEditing] = useState(null);
  // Phòng đang chờ xóa trong ConfirmModal.
  const [deleting, setDeleting] = useState(null);
  // Dữ liệu form thêm/sửa phòng.
  const [form, setForm] = useState(EMPTY_FORM);
  // Loading riêng cho nút lưu để tránh bấm nhiều lần.
  const [saving, setSaving] = useState(false);
  // Loading riêng cho nút xác nhận xóa.
  const [deleteLoading, setDeleteLoading] = useState(false);

  // Tải danh sách phòng từ backend.
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get("/rooms");
      setRooms(res.data.data);
    } catch (e) {
      toast(e.message, "error");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  // Chạy load một lần khi vào trang, và chạy lại nếu hàm load thay đổi.
  useEffect(() => { load(); }, [load]);

  // Mở modal ở chế độ thêm mới.
  const openAdd = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  // Mở modal ở chế độ sửa và đổ dữ liệu phòng vào form.
  const openEdit = (room) => {
    setEditing(room);
    setForm({
      name: room.name,
      floor: room.floor,
      area: room.area,
      price: room.price,
      status: room.status,
      description: room.description || "",
    });
    setModalOpen(true);
  };

  // Lưu phòng cần xóa rồi mở hộp thoại xác nhận.
  const openDelete = (room) => {
    setDeleting(room);
    setConfirmOpen(true);
  };

  // Validate form và gọi API thêm/sửa phòng.
  const handleSave = async () => {
    if (!form.name.trim()) return toast("Vui lòng nhập tên phòng", "error");
    if (!form.price || form.price <= 0) return toast("Vui lòng nhập giá thuê hợp lệ", "error");

    setSaving(true);
    try {
      if (editing) {
        // Có `editing` nghĩa là cập nhật phòng hiện có.
        await api.put(`/rooms/${editing.id}`, form);
        toast("Cập nhật phòng thành công!", "success");
      } else {
        // Không có `editing` nghĩa là tạo phòng mới.
        await api.post("/rooms", form);
        toast("Thêm phòng thành công!", "success");
      }

      setModalOpen(false);
      // Tải lại danh sách để bảng nhận dữ liệu mới nhất từ backend.
      load();
    } catch (e) {
      toast(e.message, "error");
    } finally {
      setSaving(false);
    }
  };

  // Xóa phòng đang lưu trong state `deleting`.
  const handleDelete = async () => {
    setDeleteLoading(true);
    try {
      await api.delete(`/rooms/${deleting.id}`);
      toast("Xóa phòng thành công!", "success");
      setConfirmOpen(false);
      load();
    } catch (e) {
      toast(e.message, "error");
    } finally {
      setDeleteLoading(false);
    }
  };

  // Helper tạo onChange cho từng field, ví dụ f("name") sẽ cập nhật form.name.
  const f = (k) => (e) => setForm((p) => ({ ...p, [k]: e.target.value }));

  // Lọc ở frontend để thao tác nhanh, không cần gọi API mỗi lần gõ.
  const filtered = rooms.filter((r) => {
    const normalizedSearch = search.toLowerCase();
    const matchSearch =
      r.name.toLowerCase().includes(normalizedSearch) ||
      (r.description || "").toLowerCase().includes(normalizedSearch);
    const matchStatus = !filterStatus || r.status === filterStatus;
    return matchSearch && matchStatus;
  });

  return (
    <div>
      {/* Header trang và nút mở form thêm phòng. */}
      <div className="page-header">
        <div className="page-title">
          <h2>🏠 Quản lý phòng</h2>
          <p>Quản lý danh sách phòng cho thuê — {rooms.length} phòng tổng cộng</p>
        </div>
        <button className="btn btn-primary" onClick={openAdd}>+ Thêm phòng</button>
      </div>

      <div className="card">
        {/* Thanh tìm kiếm và lọc trạng thái. */}
        <div className="toolbar">
          <div className="search-box">
            <span className="search-icon">🔍</span>
            <input placeholder="Tìm theo tên phòng..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <select className="filter-select" value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
            <option value="">Tất cả trạng thái</option>
            <option value="available">Phòng trống</option>
            <option value="occupied">Đang thuê</option>
            <option value="maintenance">Bảo trì</option>
          </select>
        </div>

        {loading ? (
          // Spinner khi request /rooms chưa hoàn tất.
          <div className="loading"><div className="spinner"></div></div>
        ) : filtered.length === 0 ? (
          // Empty state khi không có dữ liệu hoặc không khớp bộ lọc.
          <div className="empty-state">
            <div className="empty-icon">🏠</div>
            <h3>Không tìm thấy phòng nào</h3>
            <p>Thử thay đổi bộ lọc hoặc thêm phòng mới</p>
          </div>
        ) : (
          // Bảng danh sách phòng sau khi lọc.
          <div className="table-wrapper">
            <table className="table">
              <thead>
                <tr>
                  <th>Tên phòng</th>
                  <th>Tầng</th>
                  <th>Diện tích</th>
                  <th>Giá thuê</th>
                  <th>Trạng thái</th>
                  <th>Mô tả</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((room) => (
                  <tr key={room.id}>
                    <td><strong>{room.name}</strong></td>
                    <td>Tầng {room.floor}</td>
                    <td>{room.area ? `${room.area} m²` : "—"}</td>
                    <td style={{ fontWeight: 700, color: "var(--green)" }}>{fmt(room.price)}</td>
                    <td>
                      <span className={`badge ${STATUS_MAP[room.status]?.cls}`}>
                        {STATUS_MAP[room.status]?.label}
                      </span>
                    </td>
                    <td style={{ color: "var(--text2)", maxWidth: "200px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {room.description || "—"}
                    </td>
                    <td>
                      <div style={{ display: "flex", gap: "0.4rem" }}>
                        <button className="btn btn-ghost btn-sm" onClick={() => openEdit(room)}>✏️ Sửa</button>
                        <button className="btn btn-danger btn-sm" onClick={() => openDelete(room)}>🗑️</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal thêm/sửa phòng dùng chung một form; title và nút submit đổi theo state editing. */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "✏️ Chỉnh sửa phòng" : "➕ Thêm phòng mới"}
        footer={
          <>
            <button className="btn btn-ghost" onClick={() => setModalOpen(false)} disabled={saving}>Hủy</button>
            <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
              {saving ? "Đang lưu..." : editing ? "Cập nhật" : "Thêm phòng"}
            </button>
          </>
        }
      >
        <div className="form-grid">
          <div className="form-group">
            <label>Tên phòng *</label>
            <input placeholder="VD: Phòng 101" value={form.name} onChange={f("name")} />
          </div>
          <div className="form-group">
            <label>Tầng</label>
            <input type="number" min="1" placeholder="1" value={form.floor} onChange={f("floor")} />
          </div>
          <div className="form-group">
            <label>Diện tích (m²)</label>
            <input type="number" min="0" placeholder="25" value={form.area} onChange={f("area")} />
          </div>
          <div className="form-group">
            <label>Giá thuê (₫/tháng) *</label>
            <input type="number" min="0" placeholder="3000000" value={form.price} onChange={f("price")} />
          </div>
          <div className="form-group">
            <label>Trạng thái</label>
            <select value={form.status} onChange={f("status")}>
              <option value="available">Phòng trống</option>
              <option value="occupied">Đang thuê</option>
              <option value="maintenance">Bảo trì</option>
            </select>
          </div>
          <div className="form-group span-2">
            <label>Mô tả</label>
            <textarea placeholder="Mô tả thêm về phòng..." value={form.description} onChange={f("description")} />
          </div>
        </div>
      </Modal>

      {/* Hộp thoại xác nhận để tránh xóa nhầm phòng. */}
      <ConfirmModal
        isOpen={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={handleDelete}
        loading={deleteLoading}
        title={`Xóa ${deleting?.name}?`}
        message="Hành động này sẽ xóa vĩnh viễn phòng và không thể khôi phục."
      />
    </div>
  );
}
