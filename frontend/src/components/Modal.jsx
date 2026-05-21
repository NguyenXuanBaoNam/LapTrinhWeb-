// Component modal dùng chung cho form thêm/sửa và hộp thoại xác nhận xóa.
import React, { useEffect } from "react";
import ReactDOM from "react-dom";

export default function Modal({ isOpen, onClose, title, children, footer }) {
  useEffect(() => {
    // Chỉ khóa scroll và gắn phím Escape khi modal đang mở.
    if (isOpen) {
      document.body.style.overflow = "hidden";

      const handleEsc = (e) => {
        if (e.key === "Escape") onClose();
      };

      window.addEventListener("keydown", handleEsc);

      return () => {
        document.body.style.overflow = "";
        window.removeEventListener("keydown", handleEsc);
      };
    }
  }, [isOpen, onClose]);

  // Không render gì khi modal đóng để DOM nhẹ và không bắt click/key ngoài ý muốn.
  if (!isOpen) return null;

  return ReactDOM.createPortal(
    // Click vào overlay bên ngoài hộp modal thì đóng; click bên trong modal không đóng.
    <div className="modal-overlay" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal">
        <div className="modal-header">
          <h3>{title}</h3>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>

        <div className="modal-body">{children}</div>


        {footer && <div className="modal-footer">{footer}</div>}
      </div>
    </div>,
    document.body
  );
}

// Modal xác nhận xóa dùng lại Modal gốc, chỉ cố định phần nội dung và nút nguy hiểm.
export function ConfirmModal({ isOpen, onClose, onConfirm, title, message, loading }) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title=" "
      footer={
        <>
          <button className="btn btn-ghost" onClick={onClose} disabled={loading}>Hủy</button>
          <button className="btn btn-danger" onClick={onConfirm} disabled={loading}>
            {loading ? "Đang xóa..." : "Xác nhận xóa"}
          </button>
        </>
      }
    >
      <div className="confirm-dialog">
        <div className="confirm-icon">🗑️</div>
        <h3>{title || "Xác nhận xóa?"}</h3>
        <p>{message || "Hành động này không thể hoàn tác."}</p>
      </div>
    </Modal>
  );
}
