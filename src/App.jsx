import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import LandingPage from "./pages/LandingPage";
import DashboardLayout from "./layouts/DashboardLayout";
import Dashboard from "./pages/Dashboard";
import Login from "./pages/Login";
import Register from "./pages/Register";

function ComingSoon({ title }) {
  return (
    <section className="management-placeholder">
      <span className="management-eyebrow">SMARTSTOCK MANAGEMENT</span>
      <h1>{title}</h1>
      <p>This section is being prepared.</p>
    </section>
  );
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        <Route element={<DashboardLayout />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/products" element={<ComingSoon title="Products" />} />
          <Route
            path="/inventory"
            element={<ComingSoon title="Inventory Management" />}
          />
          <Route path="/sales" element={<ComingSoon title="Sales" />} />
          <Route path="/expenses" element={<ComingSoon title="Expenses" />} />
          <Route path="/reports" element={<ComingSoon title="Reports" />} />
          <Route path="/settings" element={<ComingSoon title="Settings" />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
