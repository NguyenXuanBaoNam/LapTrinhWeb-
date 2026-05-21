// Trang quản lý khách thuê: danh sách khách, tìm kiếm, thêm/sửa/xóa và gán phòng.
import React, { useEffect, useState, useCallback } from "react";
import api from "../api/axios";
import Modal, { ConfirmModal } from "../components/Modal";
import { useToast } from "../components/Toast";

// Helper định dạng tiền đặt cọc/giá phòng.
const fmt = (n) => new Intl.NumberFormat("vi-VN").format(n || 0) + " ₫";

// Form rỗng dùng khi bấm "Thêm khách thuê".
const EMPTY_FORM = { name: "", phone: "", email: "", id_card: "", room_id: "", start_date: "", deposit: "", note: "" };

export default function Tenants() {
  const toast = useToast();

  // Danh sách khách thuê từ /tenants.
  const [tenants, setTenants] = useState([]);
  // Danh sách phòng từ /rooms để dropdown chọn phòng thuê.
  const [rooms, setRooms] = useState([]);
  // Loading cho request ban đầu.
  const [loading, setLoading] = useState(true);
  // Từ khóa tìm theo tên, SĐT, email, CCCD, tên phòng.
  const [search, setSearch] = useState("");
  // Modal form thêm/sửa.
  const [modalOpen, setModalOpen] = useState(false);
  // Modal xác nhận xóa.
  const [confirmOpen, setConfirmOpen] = useState(false);
  // Khách đang sửa; null nghĩa là đang thêm mới.
  const [editing, setEditing] = useState(null);
  // Khách đang chờ xóa.
  const [deleting, setDeleting] = useState(null);
  // Dữ liệu form khách thuê.
  const [form, setForm] = useState(EMPTY_FORM);
  // Loading của nút lưu.
  const [saving, setSaving] = useState(false);
  // Loading của nút xác nhận xóa.
  const [deleteLoading, setDeleteLoading] = useState(false);

  // Tải song song khách thuê và phòng vì trang cần cả hai danh sách.
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [t, r] = await Promise.all([api.get("/tenants"), api.get("/rooms")]);
      setTenants(t.data.data);
      setRooms(r.data.data);
    } catch (e) {
      toast(e.message, "error");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  // Gọi load khi mở trang.
  useEffect(() => { load(); }, [load]);

  // Mở form thêm mới và reset toàn bộ input.
  const openAdd = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  // Mở form sửa, chuyển dữ liệu khách đang chọn vào form.
  const openEdit = (t) => {
    setEditing(t);
    setForm({
      name: t.name,
      phone: t.phone || "",
      email: t.email || "",
      id_card: t.id_card || "",
      room_id: t.room_id || "",
      start_date: t.start_date || "",
      deposit: t.deposit || "",
      note: t.note || "",
    });
    setModalOpen(true);
  };

  // Mở xác nhận xóa cho khách đang chọn.
  const openDelete = (t) => {
    setDeleting(t);
    setConfirmOpen(true);
  };

  // Validate và gửi API thêm/sửa khách thuê.
  const handleSave = async () => {
    if (!form.name.trim()) return toast("Vui lòng nhập tên khách thuê", "error");

    setSaving(true);
    try {
      // Backend muốn room_id null nếu chưa chọn phòng; deposit đổi sang number để tính toán đúng.
      const payload = { ...form, room_id: form.room_id || null, deposit: Number(form.deposit) || 0 };

      if (editing) {
        await api.put(`/tenants/${editing.id}`, payload);
        toast("Cập nhật khách thuê thành công!", "success");
      } else {
        await api.post("/tenants", payload);
        toast("Thêm khách thuê thành công!", "success");
      }

      setModalOpen(false);
      load();
    } catch (e) {
      toast(e.message, "error");
    } finally {
      setSaving(false);
    }
  };

  // Xóa khách thuê; backend sẽ tự trả phòng về trạng thái trống nếu khách có phòng.
  const handleDelete = async () => {
    setDeleteLoading(true);
    try {
      await api.delete(`/tenants/${deleting.id}`);
      toast("Xóa khách thuê thành công!", "success");
      setConfirmOpen(false);
      load();
    } catch (e) {
      toast(e.message, "error");
    } finally {
      setDeleteLoading(false);
    }
  };

  // Helper cập nhật form theo tên field.
  const f = (k) => (e) => setForm((p) => ({ ...p, [k]: e.target.value }));

  // Chỉ hiện phòng trống để tránh gán khách vào phòng đã có người.
  // Khi sửa khách, vẫn hiện phòng hiện tại của người đó để user không bị mất lựa chọn cũ.
  const availableRooms = rooms.filter((r) =>
    r.status === "available" || (editing && r.id === editing.room_id)
  );

  // Tìm kiếm trên nhiều cột bằng cách gom field vào mảng rồi kiểm tra some().
  const filtered = tenants.filter((t) =>
    [t.name, t.phone, t.email, t.id_card, t.room_name].some((v) =>
      (v || "").toLowerCase().includes(search.toLowerCase())
    )
  );

  return (
    <div>
      {/* Header trang và nút thêm khách. */}
      <div className="page-header">
        <div className="page-title">
          <h2>👥 Quản lý khách thuê</h2>
          <p>Danh sách khách đang thuê phòng — {tenants.length} khách</p>
        </div>
        <button className="btn btn-primary" onClick={openAdd}>+ Thêm khách thuê</button>
      </div>

      <div className="card">
        {/* Ô tìm kiếm danh sách khách. */}
        <div className="toolbar">
          <div className="search-box">
            <span className="search-icon">🔍</span>
            <input placeholder="Tìm theo tên, SĐT, CCCD..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
        </div>

        {loading ? (
          <div className="loading"><div className="spinner"></div></div>
        ) : filtered.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">👤</div>
            <h3>Chưa có khách thuê nào</h3>
            <p>Nhấn "Thêm khách thuê" để bắt đầu</p>
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="table">
              <thead>
                <tr>
                  <th>Họ tên</th>
                  <th>Số điện thoại</th>
                  <th>CCCD/CMND</th>
                  <th>Phòng</th>
                  <th>Ngày vào</th>
                  <th>Tiền đặt cọc</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((t) => (
                  <tr key={t.id}>
                    <td>
                      <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
                        {/* Avatar chữ cái đầu của tên khách thuê. */}
                        <div style={{
                          width: 32, height: 32, borderRadius: "50%",
                          background: "linear-gradient(135deg,var(--accent),var(--purple))",
                          display: "flex", alignItems: "center", justifyContent: "center",
                          fontSize: "0.85rem", fontWeight: 700, color: "#fff", flexShrink: 0
                        }}>{t.name.charAt(0)}</div>
                        <div>
                          <div style={{ fontWeight: 600 }}>{t.name}</div>
                          <div style={{ fontSize: "0.72rem", color: "var(--text3)" }}>{t.email || "—"}</div>
                        </div>
                      </div>
                    </td>
                    <td>{t.phone || "—"}</td>
                    <td style={{ fontFamily: "monospace", fontSize: "0.82rem" }}>{t.id_card || "—"}</td>
                    <td>
                      {t.room_name
                        ? <span className="badge badge-green">{t.room_name}</span>
                        : <span style={{ color: "var(--text3)" }}>Chưa có phòng</span>}
                    </td>
                    <td>{t.start_date ? new Date(t.start_date).toLocaleDateString("vi-VN") : "—"}</td>
                    <td style={{ color: "var(--yellow)", fontWeight: 600 }}>{t.deposit ? fmt(t.deposit) : "—"}</td>
                    <td>
                      <div style={{ display: "flex", gap: "0.4rem" }}>
                        <button className="btn btn-ghost btn-sm" onClick={() => openEdit(t)}>✏️ Sửa</button>
                        <button className="btn btn-danger btn-sm" onClick={() => openDelete(t)}>🗑️</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Form thêm/sửa khách thuê. */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "✏️ Chỉnh sửa khách thuê" : "➕ Thêm khách thuê"}
        footer={
          <>
            <button className="btn btn-ghost" onClick={() => setModalOpen(false)} disabled={saving}>Hủy</button>
            <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
              {saving ? "Đang lưu..." : editing ? "Cập nhật" : "Thêm khách"}
            </button>
          </>
        }
      >
        <div className="form-grid">
          <div className="form-group span-2">
            <label>Họ tên *</label>
            <input placeholder="Nguyễn Văn A" value={form.name} onChange={f("name")} />
          </div>
          <div className="form-group">
            <label>Số điện thoại</label>
            <input placeholder="0901234567" value={form.phone} onChange={f("phone")} />
          </div>
          <div className="form-group">
            <label>Email</label>
            <input type="email" placeholder="email@example.com" value={form.email} onChange={f("email")} />
          </div>
          <div className="form-group">
            <label>CCCD / CMND</label>
            <input placeholder="001234567890" value={form.id_card} onChange={f("id_card")} />
          </div>
          <div className="form-group">
            <label>Phòng thuê</label>
            <select value={form.room_id} onChange={f("room_id")}>
              <option value="">-- Chọn phòng --</option>
              {availableRooms.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name} — {new Intl.NumberFormat("vi-VN").format(r.price)}₫
                </option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label>Ngày bắt đầu thuê</label>
            <input type="date" value={form.start_date} onChange={f("start_date")} />
          </div>
          <div className="form-group">
            <label>Tiền đặt cọc (₫)</label>
            <input type="number" min="0" placeholder="6000000" value={form.deposit} onChange={f("deposit")} />
          </div>
          <div className="form-group span-2">
            <label>Ghi chú</label>
            <textarea placeholder="Ghi chú thêm..." value={form.note} onChange={f("note")} />
          </div>
        </div>
      </Modal>

      {/* Xác nhận xóa khách để tránh thao tác nhầm. */}
      <ConfirmModal
        isOpen={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={handleDelete}
        loading={deleteLoading}
        title={`Xóa khách thuê ${deleting?.name}?`}
        message="Phòng sẽ được trả về trạng thái trống. Hành động không thể hoàn tác."
      />
    </div>
  );
}
