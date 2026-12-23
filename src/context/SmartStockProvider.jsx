import { useEffect, useState } from "react";
import { SmartStockContext } from "./SmartStockContext";
import {
  initialProducts,
  createSampleSales,
  createSampleExpenses,
  createSampleMovements,
  DEFAULT_SETTINGS,
} from "../data/sampleData";
import { todayISO } from "../utils/format";

const SETTINGS_KEY = "smartstock-settings";

function loadSettings() {
  try {
    const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY) || "null");
    return { ...DEFAULT_SETTINGS, ...(saved || {}) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

const nextId = (list) => list.reduce((max, item) => Math.max(max, item.id), 0) + 1;

// In-memory store shared by Products, Inventory, Sales, Expenses and Reports.
// Each action below is where a backend API call would go later.
function SmartStockProvider({ children }) {
  const [products, setProducts] = useState(initialProducts);
  const [sales, setSales] = useState(() => createSampleSales());
  const [expenses, setExpenses] = useState(() => createSampleExpenses());
  const [movements, setMovements] = useState(() => createSampleMovements());
  const [settings, setSettings] = useState(loadSettings);

  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // Storage can be full or blocked; the settings still work for this visit.
    }
  }, [settings]);

  const updateSettings = (changes) => {
    setSettings((current) => ({ ...current, ...changes }));
  };

  // Puts the sample products, sales, expenses and stock history back to their starting state.
  const resetDemoData = () => {
    setProducts(initialProducts);
    setSales(createSampleSales());
    setExpenses(createSampleExpenses());
    setMovements(createSampleMovements());
  };

  const logMovement = (movement) => {
    setMovements((current) => [
      { ...movement, id: nextId(current), date: movement.date || todayISO() },
      ...current,
    ]);
  };

  /* ---------- Products ---------- */

  const addProduct = (product) => {
    const id = nextId(products);
    setProducts((current) => [{ ...product, id }, ...current]);
    if (product.stock > 0) {
      logMovement({
        productId: id,
        productName: product.name,
        type: "in",
        quantity: product.stock,
        reason: "Opening stock",
      });
    }
  };

  const updateProduct = (id, changes) => {
    setProducts((current) =>
      current.map((product) => (product.id === id ? { ...product, ...changes } : product)),
    );
  };

  const deleteProduct = (id) => {
    setProducts((current) => current.filter((product) => product.id !== id));
  };

  /* ---------- Inventory ---------- */

  const adjustStock = ({ productId, type, quantity, reason, note }) => {
    const product = products.find((item) => item.id === productId);
    if (!product) return { ok: false, error: "Product not found." };
    if (type === "out" && quantity > product.stock) {
      return { ok: false, error: `Only ${product.stock} units are available.` };
    }

    const change = type === "in" ? quantity : -quantity;
    updateProduct(productId, { stock: product.stock + change });
    logMovement({ productId, productName: product.name, type, quantity, reason, note });
    return { ok: true };
  };

  /* ---------- Sales ---------- */

  const recordSale = ({ productId, quantity, customer, payment, status, date }) => {
    const product = products.find((item) => item.id === productId);
    if (!product) return { ok: false, error: "Choose a product." };
    if (quantity > product.stock) {
      return { ok: false, error: `Only ${product.stock} units are in stock.` };
    }

    const id = nextId(sales);
    const invoiceNumber =
      sales.reduce((max, sale) => Math.max(max, Number(sale.invoice.slice(4))), 1000) + 1;
    const invoice = `INV-${invoiceNumber}`;

    setSales((current) => [
      {
        id,
        invoice,
        date,
        customer: customer.trim() || "Walk-in customer",
        productId,
        productName: product.name,
        category: product.category,
        quantity,
        unitPrice: product.price,
        unitCost: product.cost,
        total: product.price * quantity,
        payment,
        status,
      },
      ...current,
    ]);
    updateProduct(productId, { stock: product.stock - quantity });
    logMovement({
      productId,
      productName: product.name,
      type: "out",
      quantity,
      reason: `Sale ${invoice}`,
    });
    return { ok: true, invoice };
  };

  const updateSaleStatus = (saleId, status) => {
    const sale = sales.find((item) => item.id === saleId);
    if (!sale || sale.status === status) return;

    setSales((current) =>
      current.map((item) => (item.id === saleId ? { ...item, status } : item)),
    );

    // A refund puts the items back on the shelf.
    if (status === "Refunded") {
      const product = products.find((item) => item.id === sale.productId);
      if (product) {
        updateProduct(product.id, { stock: product.stock + sale.quantity });
        logMovement({
          productId: product.id,
          productName: product.name,
          type: "in",
          quantity: sale.quantity,
          reason: `Refund ${sale.invoice}`,
        });
      }
    }
  };

  /* ---------- Expenses ---------- */

  const addExpense = (expense) => {
    setExpenses((current) => [{ ...expense, id: nextId(current) }, ...current]);
  };

  const deleteExpense = (id) => {
    setExpenses((current) => current.filter((expense) => expense.id !== id));
  };

  const value = {
    products,
    sales,
    expenses,
    movements,
    addProduct,
    updateProduct,
    deleteProduct,
    adjustStock,
    recordSale,
    updateSaleStatus,
    addExpense,
    deleteExpense,
    settings,
    updateSettings,
    resetDemoData,
  };

  return <SmartStockContext.Provider value={value}>{children}</SmartStockContext.Provider>;
}

export default SmartStockProvider;
