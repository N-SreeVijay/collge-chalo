import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { useEffect, useState } from "react";

import Register from "./pages/Register";
import VerifyOtp from "./pages/VerifyOtp";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Activity from "./pages/Activity";
import RAGPortal from "./pages/CollegeDetails";
import ProtectedRoute from "./components/ProtectedRoute";
import Welcome from "./pages/Welcome";
import Layout from "./components/Layout";
import college from "./pages/CollegeDetails";
import Course from "./pages/Course";

import { connectSocket } from "./services/sessionSocket";

function AppRoutes({ user, onLogout }) {
  const location = useLocation();

  useEffect(() => {
    const token = localStorage.getItem("access");

    if (token) {
      connectSocket(); // ✅ connects after login
    }
  }, [location.pathname]); // 🔥 THIS is the key fix

  // Pages that don't need the full layout (auth pages)
  const isAuthPage = ['/','/welcome', '/register', '/verify-otp', '/login'].includes(location.pathname);

  return (
    <>
      <Routes>
        <Route path="/" element={<Welcome />} />
        <Route path="/welcome" element={<Welcome />} />
        <Route path="/register" element={<Register />} />
        <Route path="/verify-otp" element={<VerifyOtp />} />
        <Route path="/login" element={<Login />} />
        <Route path="/courses" element={<Course />} />
        <Route path="/college" element={<RAGPortal />} />


        {/* Protected pages */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />

        <Route
          path="/activity"
          element={
            <ProtectedRoute>
              <Activity />
            </ProtectedRoute>
          }
        />
      </Routes>
    </>
  );
}

export default function App() {
  const [user, setUser] = useState(null);

  useEffect(() => {
    // Check if user is logged in
    const token = localStorage.getItem("access");
    if (token) {
      const userStr = localStorage.getItem("user");
      if (userStr) {
        setUser(JSON.parse(userStr));
      }
    }
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("access");
    localStorage.removeItem("refresh");
    localStorage.removeItem("user");
    setUser(null);
  };

  return (
    <BrowserRouter>
      <AppRoutes user={user} onLogout={handleLogout} />
    </BrowserRouter>
  );
}
