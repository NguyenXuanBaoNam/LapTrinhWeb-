import React, { useEffect, useState, useCallback } from "react";
import api from "../api/axios";
import Modal, { ConfirmModal } from "../components/Modal";
import { useToast } from "../components/Toast";

const STATUS_MAP = {
  available: { label: "Phòng trống", cls: "badge-yellow" },
  occupied: { label: "Đang thuê", cls: "badge-green" },
  maintenance: { label: "Bảo trì", cls: "badge-orange" },
};
const fmt = (n) => new Intl.NumberFormat("vi-VN").format(n || 0) + " ₫";

const EMPTY_FORM = { name: "", floor: 1, area: "", price: "", status: "available", description: "" };

export default function Rooms() {
  const toast = useToast();
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get("/rooms");
      setRooms(res.data.data);
    } catch (e) { toast(e.message, "error"); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const openAdd = () => { setEditing(null); setForm(EMPTY_FORM); setModalOpen(true); };
  const openEdit = (room) => {
    setEditing(room);
    setForm({ name: room.name, floor: room.floor, area: room.area, price: room.price, status: room.status, description: room.description || "" });
    setModalOpen(true);
  };
  const openDelete = (room) => { setDeleting(room); setConfirmOpen(true); };

  const handleSave = async () => {
    if (!form.name.trim()) return toast("Vui lòng nhập tên phòng", "error");
    if (!form.price || form.price <= 0) return toast("Vui lòng nhập giá thuê hợp lệ", "error");
    setSaving(true);
    try {
      if (editing) {
        await api.put(`/rooms/${editing.id}`, form);
        toast("Cập nhật phòng thành công!", "success");
      } else {
        await api.post("/rooms", form);
        toast("Thêm phòng thành công!", "success");
      }
      setModalOpen(false);
      load();
    } catch (e) { toast(e.message, "error"); }
    finally { setSaving(false); }
  };

  const handleDelete = async () => {
    setDeleteLoading(true);
    try {
      await api.delete(`/rooms/${deleting.id}`);
      toast("Xóa phòng thành công!", "success");
      setConfirmOpen(false);
      load();
    } catch (e) { toast(e.message, "error"); }
    finally { setDeleteLoading(false); }
  };

  const f = (k) => (e) => setForm((p) => ({ ...p, [k]: e.target.value }));

  const filtered = rooms.filter((r) => {
    const matchSearch = r.name.toLowerCase().includes(search.toLowerCase()) || (r.description || "").toLowerCase().includes(search.toLowerCase());
    const matchStatus = !filterStatus || r.status === filterStatus;
    return matchSearch && matchStatus;
  });

  return (
    <div>
      <div className="page-header">
        <div className="page-title">
          <h2>🏠 Quản lý phòng</h2>
          <p>Quản lý danh sách phòng cho thuê — {rooms.length} phòng tổng cộng</p>
        </div>
        <button className="btn btn-primary" onClick={openAdd}>+ Thêm phòng</button>
      </div>

      <div className="card">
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
          <div className="loading"><div className="spinner"></div></div>
        ) : filtered.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">🏠</div>
            <h3>Không tìm thấy phòng nào</h3>
            <p>Thử thay đổi bộ lọc hoặc thêm phòng mới</p>
          </div>
        ) : (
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
