// Trang tổng quan: lấy dữ liệu thống kê và hiển thị các thẻ số liệu, trạng thái phòng, khách gần đây.
import React, { useEffect, useState } from "react";
import api from "../api/axios";

// Định dạng số tiền theo chuẩn Việt Nam, ví dụ 3000000 -> 3.000.000 ₫.
const fmt = (n) => new Intl.NumberFormat("vi-VN").format(n || 0) + " ₫";

export default function Dashboard() {
  // `stats` chứa tổng phòng, phòng trống, phòng đang thuê, bảo trì, doanh thu dự kiến.
  const [stats, setStats] = useState(null);
  // Chỉ lấy 5 khách đầu để hiển thị danh sách "gần đây".
  const [tenants, setTenants] = useState([]);
  // Loading giúp hiện spinner trong lúc chờ request chạy xong.
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Gọi song song 2 API vì thống kê phòng và danh sách khách không phụ thuộc nhau.
    Promise.all([
      api.get("/rooms/stats/summary"),
      api.get("/tenants"),
    ]).then(([s, t]) => {
      // Axios trả response ở `res.data`; backend bọc dữ liệu trong `data`.
      setStats(s.data.data);
      setTenants(t.data.data.slice(0, 5));
    }).finally(() => setLoading(false));
  }, []);

  // Khi chưa có dữ liệu, chỉ hiện spinner để tránh render số liệu null/undefined.
  if (loading) return <div className="loading"><div className="spinner"></div></div>;

  return (
    <div>
      {/* Header trang: tiêu đề và ngày hiện tại. */}
      <div className="page-header">
        <div className="page-title">
          <h2>📊 Tổng quan</h2>
          <p>Xin chào! Đây là báo cáo hoạt động hôm nay.</p>
        </div>
        <div style={{ fontSize: "0.8rem", color: "var(--text3)", background: "var(--card)", padding: "0.5rem 1rem", borderRadius: "8px", border: "1px solid var(--border)" }}>
          📅 {new Date().toLocaleDateString("vi-VN", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}
        </div>
      </div>

      {/* 4 thẻ số liệu chính lấy từ /rooms/stats/summary. */}
      <div className="stat-grid">
        <div className="stat-card blue">
          <div className="stat-icon blue">🏠</div>
          <div className="stat-info">
            <label>Tổng phòng</label>
            <div className="value">{stats?.total || 0}</div>
            <div className="sub">Tất cả phòng</div>
          </div>
        </div>
        <div className="stat-card green">
          <div className="stat-icon green">✅</div>
          <div className="stat-info">
            <label>Đang thuê</label>
            <div className="value">{stats?.occupied || 0}</div>
            <div className="sub">Phòng có khách</div>
          </div>
        </div>
        <div className="stat-card yellow">
          <div className="stat-icon yellow">🔓</div>
          <div className="stat-info">
            <label>Phòng trống</label>
            <div className="value">{stats?.available || 0}</div>
            <div className="sub">Sẵn sàng cho thuê</div>
          </div>
        </div>
        <div className="stat-card purple">
          <div className="stat-icon purple">💰</div>
          <div className="stat-info">
            <label>Doanh thu tháng</label>
            <div className="value" style={{ fontSize: "1.1rem" }}>{new Intl.NumberFormat("vi-VN",{notation:"compact"}).format(stats?.revenue||0)}₫</div>
            <div className="sub">Từ phòng đang thuê</div>
          </div>
        </div>
      </div>

      {/* Tóm tắt trạng thái phòng và thanh phần trăm lấp đầy. */}
      <div className="card" style={{ marginBottom: "1.25rem" }}>
        <h3 style={{ fontWeight: 700, fontSize: "0.95rem", marginBottom: "1rem" }}>🏠 Trạng thái phòng</h3>
        <div className="room-status-grid">
          <div className="room-status-item">
            <div className="count" style={{ color: "var(--green)" }}>{stats?.occupied || 0}</div>
            <div className="label">Đang thuê</div>
          </div>
          <div className="room-status-item">
            <div className="count" style={{ color: "var(--yellow)" }}>{stats?.available || 0}</div>
            <div className="label">Phòng trống</div>
          </div>
          <div className="room-status-item">
            <div className="count" style={{ color: "var(--orange)" }}>{stats?.maintenance || 0}</div>
            <div className="label">Bảo trì</div>
          </div>
          <div className="room-status-item">
            <div className="count" style={{ color: "var(--accent2)" }}>{stats?.total || 0}</div>
            <div className="label">Tổng cộng</div>
          </div>
        </div>
        <div style={{ marginTop: "1rem", padding: "0.75rem", background: "var(--bg3)", borderRadius: "8px" }}>
          <div style={{ fontSize: "0.72rem", color: "var(--text3)", marginBottom: "0.4rem" }}>Tỉ lệ lấp đầy</div>
          <div style={{ height: "8px", background: "var(--border)", borderRadius: "4px", overflow: "hidden" }}>
            <div style={{
              height: "100%", borderRadius: "4px",
              background: "linear-gradient(to right, var(--green), var(--accent))",
              width: stats?.total ? `${(stats.occupied / stats.total * 100).toFixed(0)}%` : "0%",
              transition: "width 0.8s ease"
            }}/>
          </div>
          <div style={{ fontSize: "0.78rem", fontWeight: 700, color: "var(--green)", marginTop: "0.4rem" }}>
            {stats?.total ? `${(stats.occupied / stats.total * 100).toFixed(0)}%` : "0%"}
          </div>
        </div>
      </div>

      {/* Danh sách 5 khách đầu tiên từ API tenants, dùng để nhìn nhanh người thuê gần đây. */}
      <div className="card">
        <h3 style={{ fontWeight: 700, fontSize: "0.95rem", marginBottom: "1rem" }}>👥 Khách thuê gần đây</h3>
        {tenants.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">👤</div>
            <h3>Chưa có khách thuê</h3>
          </div>
        ) : (
          <div className="recent-list">
            {tenants.map((t) => (
              <div key={t.id} className="recent-item">
                <div className="recent-avatar">{t.name.charAt(0)}</div>
                <div className="recent-info">
                  <div className="name">{t.name}</div>
                  <div className="room">{t.room_name || "Chưa có phòng"} • 📞 {t.phone || "—"}</div>
                </div>
                <div className="recent-price">{t.room_name ? fmt(t.room_price) : "—"}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
