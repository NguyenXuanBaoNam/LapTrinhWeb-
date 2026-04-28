import React, { useEffect, useState, useCallback } from "react";
import api from "../api/axios";
import Modal, { ConfirmModal } from "../components/Modal";
import { useToast } from "../components/Toast";

const fmt = (n) => new Intl.NumberFormat("vi-VN").format(Math.round(n || 0)) + " ₫";
const now = new Date();

const EMPTY_FORM = {
  room_id: "", tenant_id: "",
  month: now.getMonth() + 1, year: now.getFullYear(),
  electricity_old: "", electricity_new: "",
  water_old: "", water_new: "",
  electricity_price: 3500, water_price: 15000,
  other_fee: 0, note: "", status: "unpaid",
};

export default function Invoices() {
  const toast = useToast();
  const [invoices, setInvoices] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [tenants, setTenants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterMonth, setFilterMonth] = useState(now.getMonth() + 1);
  const [filterYear, setFilterYear] = useState(now.getFullYear());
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
      const params = new URLSearchParams();
      if (filterMonth) params.set("month", filterMonth);
      if (filterYear) params.set("year", filterYear);
      if (filterStatus) params.set("status", filterStatus);
      const [inv, r, t] = await Promise.all([
        api.get(`/invoices?${params}`),
        api.get("/rooms"),
        api.get("/tenants"),
      ]);
      setInvoices(inv.data.data);
      setRooms(r.data.data);
      setTenants(t.data.data);
    } catch (e) { toast(e.message, "error"); }
    finally { setLoading(false); }
  }, [filterMonth, filterYear, filterStatus]);

  useEffect(() => { load(); }, [load]);

  const calcTotal = (f, roomPrice) => {
    const elec = ((Number(f.electricity_new) || 0) - (Number(f.electricity_old) || 0)) * (Number(f.electricity_price) || 3500);
    const water = ((Number(f.water_new) || 0) - (Number(f.water_old) || 0)) * (Number(f.water_price) || 15000);
    const rent = Number(roomPrice) || 0;
    const other = Number(f.other_fee) || 0;
    return elec + water + rent + other;
  };

  const selectedRoom = rooms.find((r) => r.id === Number(form.room_id));
  const preview = calcTotal(form, selectedRoom?.price);
  const roomTenants = tenants.filter((t) => t.room_id === Number(form.room_id));

  const openAdd = () => { setEditing(null); setForm(EMPTY_FORM); setModalOpen(true); };
  const openEdit = (inv) => {
    setEditing(inv);
    setForm({
      room_id: inv.room_id, tenant_id: inv.tenant_id || "",
      month: inv.month, year: inv.year,
      electricity_old: inv.electricity_old, electricity_new: inv.electricity_new,
      water_old: inv.water_old, water_new: inv.water_new,
      electricity_price: inv.electricity_price, water_price: inv.water_price,
      other_fee: inv.other_fee, note: inv.note || "", status: inv.status,
    });
    setModalOpen(true);
  };
  const openDelete = (inv) => { setDeleting(inv); setConfirmOpen(true); };

  const handleSave = async () => {
    if (!form.room_id) return toast("Vui lòng chọn phòng", "error");
    if (!form.month || !form.year) return toast("Vui lòng nhập tháng/năm", "error");
    setSaving(true);
    try {
      const payload = { ...form };
      Object.keys(payload).forEach((k) => {
        if (["electricity_old","electricity_new","water_old","water_new","electricity_price","water_price","other_fee","month","year"].includes(k)) {
          payload[k] = Number(payload[k]) || 0;
        }
      });
      payload.tenant_id = payload.tenant_id || null;
      if (editing) {
        await api.put(`/invoices/${editing.id}`, payload);
        toast("Cập nhật hóa đơn thành công!", "success");
      } else {
        await api.post("/invoices", payload);
        toast("Tạo hóa đơn thành công!", "success");
      }
      setModalOpen(false);
      load();
    } catch (e) { toast(e.message, "error"); }
    finally { setSaving(false); }
  };

  const handleTogglePaid = async (inv) => {
    try {
      await api.put(`/invoices/${inv.id}`, { status: inv.status === "paid" ? "unpaid" : "paid" });
      toast(inv.status === "paid" ? "Đã đánh dấu chưa thanh toán" : "Đã thanh toán!", "success");
      load();
    } catch (e) { toast(e.message, "error"); }
  };

  const handleDelete = async () => {
    setDeleteLoading(true);
    try {
      await api.delete(`/invoices/${deleting.id}`);
      toast("Xóa hóa đơn thành công!", "success");
      setConfirmOpen(false);
      load();
    } catch (e) { toast(e.message, "error"); }
    finally { setDeleteLoading(false); }
  };

  const f = (k) => (e) => setForm((p) => ({ ...p, [k]: e.target.value }));

  const totalRevenue = invoices.reduce((s, i) => s + (i.total || 0), 0);
  const totalPaid = invoices.filter((i) => i.status === "paid").reduce((s, i) => s + (i.total || 0), 0);

  return (
    <div>
      <div className="page-header">
        <div className="page-title">
          <h2>🧾 Quản lý hóa đơn</h2>
          <p>Theo dõi và quản lý hóa đơn tiền thuê phòng</p>
        </div>
        <button className="btn btn-primary" onClick={openAdd}>+ Tạo hóa đơn</button>
      </div>

      <div className="stat-grid" style={{ gridTemplateColumns: "repeat(3,1fr)", marginBottom: "1.25rem" }}>
        <div className="stat-card blue">
          <div className="stat-icon blue">🧾</div>
          <div className="stat-info">
            <label>Tổng hóa đơn</label>
            <div className="value">{invoices.length}</div>
          </div>
        </div>
        <div className="stat-card green">
          <div className="stat-icon green">✅</div>
          <div className="stat-info">
            <label>Đã thanh toán</label>
            <div className="value" style={{ fontSize: "1rem" }}>{fmt(totalPaid)}</div>
          </div>
        </div>
        <div className="stat-card red">
          <div className="stat-icon red">⏳</div>
          <div className="stat-info">
            <label>Chưa thanh toán</label>
            <div className="value" style={{ fontSize: "1rem" }}>{fmt(totalRevenue - totalPaid)}</div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="toolbar">
          <select className="filter-select" value={filterMonth} onChange={(e) => setFilterMonth(e.target.value)}>
            <option value="">Tất cả tháng</option>
            {Array.from({length:12},(_,i)=><option key={i+1} value={i+1}>Tháng {i+1}</option>)}
          </select>
          <select className="filter-select" value={filterYear} onChange={(e) => setFilterYear(e.target.value)}>
            {[2023,2024,2025,2026].map(y=><option key={y} value={y}>{y}</option>)}
          </select>
          <select className="filter-select" value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
            <option value="">Tất cả trạng thái</option>
            <option value="unpaid">Chưa thanh toán</option>
            <option value="paid">Đã thanh toán</option>
          </select>
        </div>

        {loading ? (
          <div className="loading"><div className="spinner"></div></div>
        ) : invoices.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">🧾</div>
            <h3>Không có hóa đơn nào</h3>
            <p>Thử thay đổi bộ lọc hoặc tạo hóa đơn mới</p>
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="table">
              <thead>
                <tr>
                  <th>Phòng</th>
                  <th>Khách thuê</th>
                  <th>Tháng/Năm</th>
                  <th>Điện (kWh)</th>
                  <th>Nước (m³)</th>
                  <th>Tổng tiền</th>
                  <th>Trạng thái</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {invoices.map((inv) => (
                  <tr key={inv.id}>
                    <td><strong>{inv.room_name}</strong></td>
                    <td>{inv.tenant_name || <span style={{color:"var(--text3)"}}>—</span>}</td>
                    <td>Tháng {inv.month}/{inv.year}</td>
                    <td style={{fontSize:"0.8rem"}}>
                      {inv.electricity_old} → {inv.electricity_new}
                      <span style={{color:"var(--text3)",marginLeft:"0.3rem"}}>
                        ({inv.electricity_new - inv.electricity_old} kWh)
                      </span>
                    </td>
                    <td style={{fontSize:"0.8rem"}}>
                      {inv.water_old} → {inv.water_new}
                      <span style={{color:"var(--text3)",marginLeft:"0.3rem"}}>
                        ({inv.water_new - inv.water_old} m³)
                      </span>
                    </td>
                    <td style={{fontWeight:700,color:"var(--green)"}}>{fmt(inv.total)}</td>
                    <td>
                      <button
                        className={`badge ${inv.status === "paid" ? "badge-green" : "badge-red"}`}
                        style={{cursor:"pointer",border:"none"}}
                        onClick={() => handleTogglePaid(inv)}
                        title="Nhấn để đổi trạng thái"
                      >
                        {inv.status === "paid" ? "Đã thanh toán" : "Chưa thanh toán"}
                      </button>
                    </td>
                    <td>
                      <div style={{ display: "flex", gap: "0.4rem" }}>
                        <button className="btn btn-ghost btn-sm" onClick={() => openEdit(inv)}>✏️ Sửa</button>
                        <button className="btn btn-danger btn-sm" onClick={() => openDelete(inv)}>🗑️</button>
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
        title={editing ? "✏️ Chỉnh sửa hóa đơn" : "➕ Tạo hóa đơn"}
        footer={
          <>
            <button className="btn btn-ghost" onClick={() => setModalOpen(false)} disabled={saving}>Hủy</button>
            <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
              {saving ? "Đang lưu..." : editing ? "Cập nhật" : "Tạo hóa đơn"}
            </button>
          </>
        }
      >
        <div className="form-grid">
          <div className="form-group">
            <label>Phòng *</label>
            <select value={form.room_id} onChange={(e) => { f("room_id")(e); setForm(p=>({...p,tenant_id:"",room_id:e.target.value})); }} disabled={!!editing}>
              <option value="">-- Chọn phòng --</option>
              {rooms.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label>Khách thuê</label>
            <select value={form.tenant_id} onChange={f("tenant_id")}>
              <option value="">-- Chọn khách --</option>
              {roomTenants.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label>Tháng *</label>
            <select value={form.month} onChange={f("month")} disabled={!!editing}>
              {Array.from({length:12},(_,i)=><option key={i+1} value={i+1}>Tháng {i+1}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label>Năm *</label>
            <select value={form.year} onChange={f("year")} disabled={!!editing}>
              {[2023,2024,2025,2026].map(y=><option key={y} value={y}>{y}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label>Chỉ số điện cũ (kWh)</label>
            <input type="number" min="0" value={form.electricity_old} onChange={f("electricity_old")} />
          </div>
          <div className="form-group">
            <label>Chỉ số điện mới (kWh)</label>
            <input type="number" min="0" value={form.electricity_new} onChange={f("electricity_new")} />
          </div>
          <div className="form-group">
            <label>Chỉ số nước cũ (m³)</label>
            <input type="number" min="0" value={form.water_old} onChange={f("water_old")} />
          </div>
          <div className="form-group">
            <label>Chỉ số nước mới (m³)</label>
            <input type="number" min="0" value={form.water_new} onChange={f("water_new")} />
          </div>
          <div className="form-group">
            <label>Đơn giá điện (₫/kWh)</label>
            <input type="number" min="0" value={form.electricity_price} onChange={f("electricity_price")} />
          </div>
          <div className="form-group">
            <label>Đơn giá nước (₫/m³)</label>
            <input type="number" min="0" value={form.water_price} onChange={f("water_price")} />
          </div>
          <div className="form-group">
            <label>Phí khác (₫)</label>
            <input type="number" min="0" value={form.other_fee} onChange={f("other_fee")} />
          </div>
          <div className="form-group">
            <label>Trạng thái</label>
            <select value={form.status} onChange={f("status")}>
              <option value="unpaid">Chưa thanh toán</option>
              <option value="paid">Đã thanh toán</option>
            </select>
          </div>
          <div className="form-group span-2">
            <label>Ghi chú</label>
            <textarea placeholder="Ghi chú thêm..." value={form.note} onChange={f("note")} />
          </div>
        </div>
        {form.room_id && (
          <div style={{
            marginTop: "1rem", padding: "1rem", borderRadius: "10px",
            background: "var(--bg3)", border: "1px solid var(--border)"
          }}>
            <div style={{ fontSize: "0.78rem", color: "var(--text3)", marginBottom: "0.4rem" }}>📊 Dự tính tổng tiền:</div>
            <div style={{ fontSize: "1.3rem", fontWeight: 800, color: "var(--green)" }}>{fmt(preview)}</div>
            <div style={{ fontSize: "0.72rem", color: "var(--text3)", marginTop: "0.25rem" }}>
              Điện: {fmt(((Number(form.electricity_new)||0)-(Number(form.electricity_old)||0))*(Number(form.electricity_price)||3500))} •
              Nước: {fmt(((Number(form.water_new)||0)-(Number(form.water_old)||0))*(Number(form.water_price)||15000))} •
              Thuê: {fmt(selectedRoom?.price)} •
              Khác: {fmt(form.other_fee)}
            </div>
          </div>
        )}
      </Modal>

      <ConfirmModal
        isOpen={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={handleDelete}
        loading={deleteLoading}
        title="Xóa hóa đơn?"
        message="Hóa đơn sẽ bị xóa vĩnh viễn và không thể khôi phục."
      />
    </div>
  );
}
