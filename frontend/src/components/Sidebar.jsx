// Sidebar hiển thị logo, menu điều hướng và footer phiên bản.
import React from "react";
// NavLink tự thêm trạng thái active dựa trên URL hiện tại.
import { NavLink } from "react-router-dom";

// Cấu hình menu để JSX bên dưới chỉ cần map ra link.
// `exact: true` dùng cho trang `/` để `/rooms` không làm Dashboard active nhầm.
const navItems = [
  { to: "/", icon: "📊", label: "Tổng quan", exact: true },
  { to: "/rooms", icon: "🏠", label: "Quản lý phòng" },
  { to: "/tenants", icon: "👥", label: "Khách thuê" },
  { to: "/invoices", icon: "🧾", label: "Hóa đơn" },
];

export default function Sidebar() {
  return (
    <aside className="sidebar">
      {/* Phần thương hiệu ở đầu sidebar. */}
      <div className="sidebar-logo">
        <span className="logo-icon">🏘️</span>
        <h1>Quản Lý<br/>Phòng Trọ</h1>
        <span>Hệ thống quản lý</span>
      </div>

      {/* Danh sách điều hướng chính. */}
      <nav className="sidebar-nav">
        <div className="nav-section-label">Menu chính</div>
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.exact}
            className={({ isActive }) => `nav-item${isActive ? " active" : ""}`}
          >
            <span className="nav-icon">{item.icon}</span>
            {item.label}
          </NavLink>
        ))}
      </nav>

      {/* Thông tin nhỏ ở đáy sidebar. */}
      <div className="sidebar-footer">
        <div>© 2024 PhòngTrọ Pro</div>
        <div style={{ marginTop: "0.2rem" }}>Phiên bản 1.0.0</div>
      </div>
    </aside>
  );
}
