import { useState, useEffect, useCallback } from "react";
import { SmartStockContext } from "./SmartStockContext";
import { api } from "../utils/api";

function SmartStockProvider({ children }) {
  const [products, setProducts] = useState([]);
  const [sales, setSales] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [movements, setMovements] = useState([]);
  const [loading, setLoading] = useState(true);

  const defaultSettings = {
    businessName: "My Business",
    ownerName: "",
    businessType: "Retail shop",
    email: "",
    phone: "",
    address: "",
    defaultPayment: "Cash",
    lowStockAlerts: true,
    paymentReminders: true,
    weeklySummary: false,
    team: [{ id: 1, name: "You", email: "owner", role: "Owner" }],
  };
  const [settings, setSettings] = useState(defaultSettings);

  const fetchAll = useCallback(async () => {
    try {
      const [prodData, movData, expData, settingsData] = await Promise.all([
        api.get("/products").catch(() => []),
        api.get("/movements").catch(() => []),
        api.get("/expenses").then((r) => r.expenses || []).catch(() => []),
        api.get("/settings").then((r) => r.settings || {}).catch(() => ({})),
      ]);
      setProducts(prodData);
      setMovements(movData);
      setExpenses(expData);
      if (settingsData && Object.keys(settingsData).length) {
        setSettings((cur) => ({
          ...cur,
          businessName: settingsData.name || settingsData.business_name || cur.businessName,
          currency: settingsData.currency || "GHS",
          lowStockThreshold: settingsData.low_stock_threshold || 10,
          dateFormat: settingsData.date_format || "DD/MM/YYYY",
          theme: settingsData.theme || "dark",
        }));
      }
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const addProduct = async (product) => {
    try {
      const created = await api.post("/products", product);
      setProducts((cur) => [created, ...cur]);
      if (product.stock > 0) {
        setMovements((cur) => [
          { productId: created.id, productName: created.name, type: "in", quantity: product.stock, reason: "Opening stock", date: new Date().toISOString().slice(0, 10) },
          ...cur,
        ]);
      }
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  };

  const updateProduct = async (id, changes) => {
    try {
      const updated = await api.put(`/products/${id}`, { ...products.find((p) => p.id === id), ...changes });
      setProducts((cur) => cur.map((p) => (p.id === id ? updated : p)));
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  };

  const deleteProduct = async (id) => {
    try {
      await api.delete(`/products/${id}`);
      setProducts((cur) => cur.filter((p) => p.id !== id));
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  };

  const adjustStock = async ({ productId, type, quantity, reason, note }) => {
    try {
      await api.post("/movements", { productId, type, quantity, reason, note });
      const product = products.find((p) => p.id === productId);
      const change = type === "in" ? quantity : -quantity;
      setProducts((cur) => cur.map((p) => (p.id === productId ? { ...p, stock: p.stock + change } : p)));
      setMovements((cur) => [
        { productId, productName: product?.name, type, quantity, reason, date: new Date().toISOString().slice(0, 10) },
        ...cur,
      ]);
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  };

  const recordSale = async ({ productId, quantity, customer, payment, status, date }) => {
    const product = products.find((p) => p.id === productId);
    if (!product) return { ok: false, error: "Choose a product." };
    if (quantity > product.stock) return { ok: false, error: `Only ${product.stock} units in stock.` };

    try {
      await api.post("/movements", { productId, type: "out", quantity, reason: "Sale" });
      setProducts((cur) => cur.map((p) => (p.id === productId ? { ...p, stock: p.stock - quantity } : p)));

      const invoice = `INV-${Date.now().toString().slice(-6)}`;
      const sale = {
        id: Date.now(),
        invoice,
        date,
        customer: customer?.trim() || "Walk-in customer",
        productId,
        productName: product.name,
        category: product.category,
        quantity,
        unitPrice: product.price,
        unitCost: product.cost,
        total: product.price * quantity,
        payment,
        status,
      };
      setSales((cur) => [sale, ...cur]);
      return { ok: true, invoice };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  };

  const updateSaleStatus = (saleId, status) => {
    const sale = sales.find((s) => s.id === saleId);
    if (!sale || sale.status === status) return;
    setSales((cur) => cur.map((s) => (s.id === saleId ? { ...s, status } : s)));

    if (status === "Refunded") {
      const product = products.find((p) => p.id === sale.productId);
      if (product) {
        setProducts((cur) => cur.map((p) => (p.id === product.id ? { ...p, stock: p.stock + sale.quantity } : p)));
      }
    }
  };

  const addExpense = async (expense) => {
    try {
      const { expense: created } = await api.post("/expenses", expense);
      setExpenses((cur) => [created, ...cur]);
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  };

  const deleteExpense = async (id) => {
    try {
      await api.delete(`/expenses/${id}`);
      setExpenses((cur) => cur.filter((e) => e.id !== id));
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  };

  const updateSettings = async (newSettings) => {
    setSettings(newSettings);
    try {
      await api.put("/settings", {
        currency: newSettings.currency,
        lowStockThreshold: newSettings.lowStockThreshold,
        dateFormat: newSettings.dateFormat,
        theme: newSettings.theme,
      });
    } catch {
      // save locally even if backend fails
    }
  };

  const resetDemoData = () => {
    setSettings(defaultSettings);
  };

  const value = {
    products,
    sales,
    expenses,
    movements,
    settings,
    loading,
    addProduct,
    updateProduct,
    deleteProduct,
    adjustStock,
    recordSale,
    updateSaleStatus,
    addExpense,
    deleteExpense,
    updateSettings,
    resetDemoData,
  };

  return <SmartStockContext.Provider value={value}>{children}</SmartStockContext.Provider>;
}

export default SmartStockProvider;
