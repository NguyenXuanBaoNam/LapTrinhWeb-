// Component gốc của frontend: khai báo layout chung, sidebar, toast và các route màn hình.
import React from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Sidebar from "./components/Sidebar";
import { ToastProvider } from "./components/Toast";
import Dashboard from "./pages/Dashboard";
import Rooms from "./pages/Rooms";
import Tenants from "./pages/Tenants";
import Invoices from "./pages/Invoices";

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <div className="layout">
          <Sidebar />
          <main className="main-content">
            <Routes>
              {/* Trang mặc định `/` hiển thị dashboard tổng quan. */}
              <Route path="/" element={<Dashboard />} />
              {/* Trang quản lý phòng. */}
              <Route path="/rooms" element={<Rooms />} />
              {/* Trang quản lý khách thuê. */}
              <Route path="/tenants" element={<Tenants />} />
              {/* Trang quản lý hóa đơn. */}
              <Route path="/invoices" element={<Invoices />} />
            </Routes>
          </main>
        </div>
      </ToastProvider>
    </BrowserRouter>
  );
}
