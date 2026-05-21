// File entry point của React: trình duyệt chạy file này đầu tiên sau khi Vite load module.
import React from "react";
// ReactDOM tạo root render React vào DOM thật.
import ReactDOM from "react-dom/client";
// App là component gốc chứa router, sidebar và các page.
import App from "./App.jsx";
// CSS global cho toàn bộ ứng dụng.
import "./index.css";

// Lấy thẻ <div id="root"></div> trong index.html và render App vào đó.
ReactDOM.createRoot(document.getElementById("root")).render(
  // StrictMode giúp React cảnh báo sớm một số pattern không an toàn trong lúc dev.
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
