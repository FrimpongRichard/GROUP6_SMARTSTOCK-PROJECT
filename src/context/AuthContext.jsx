import { createContext, useContext, useState, useEffect } from "react";
import { api } from "../utils/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("smartstock-token");
    const saved = localStorage.getItem("smartstock-user");
    if (token && saved) {
      try { setUser(JSON.parse(saved)); } catch { /* ignore */ }
    }
    setLoading(false);
  }, []);

  const login = async (email, password) => {
    const data = await api.post("/auth/login", { email, password });
    localStorage.setItem("smartstock-token", data.session.access_token);
    localStorage.setItem("smartstock-user", JSON.stringify(data.user));
    setUser(data.user);
    return data;
  };

  const register = async ({ email, password, fullName, businessName, phone }) => {
    const data = await api.post("/auth/register", { email, password, businessName, fullName, phone });
    if (data.session) {
      localStorage.setItem("smartstock-token", data.session.access_token);
      localStorage.setItem("smartstock-user", JSON.stringify(data.user));
      setUser(data.user);
    }
    return data;
  };

  const logout = () => {
    localStorage.removeItem("smartstock-token");
    localStorage.removeItem("smartstock-user");
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be inside AuthProvider");
  return ctx;
}
