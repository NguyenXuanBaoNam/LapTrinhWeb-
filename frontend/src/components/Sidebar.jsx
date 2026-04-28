import React from "react";
import { NavLink, useLocation } from "react-router-dom";

const navItems = [
  { to: "/", icon: "📊", label: "Tổng quan", exact: true },
  { to: "/rooms", icon: "🏠", label: "Quản lý phòng" },
  { to: "/tenants", icon: "👥", label: "Khách thuê" },
  { to: "/invoices", icon: "🧾", label: "Hóa đơn" },
];

export default function Sidebar() {
  const location = useLocation();
  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <span className="logo-icon">🏘️</span>
        <h1>Quản Lý<br/>Phòng Trọ</h1>
        <span>Hệ thống quản lý</span>
      </div>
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
      <div className="sidebar-footer">
        <div>© 2024 PhòngTrọ Pro</div>
        <div style={{ marginTop: "0.2rem" }}>Phiên bản 1.0.0</div>
      </div>
    </aside>
  );
}
