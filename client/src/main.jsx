import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import "./install.js"; // 홈 화면 바로가기 신호를 일찍 받아 두기

createRoot(document.getElementById("root")).render(<App />);
