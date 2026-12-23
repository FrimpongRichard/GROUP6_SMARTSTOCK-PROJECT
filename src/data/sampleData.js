// Demonstration data for SmartStock.
// Everything here lives in memory only and resets when the page reloads.
// When the backend is ready, replace these with API calls in SmartStockProvider.

import { toISODate } from "../utils/format";

export const PRODUCT_CATEGORIES = ["Electronics", "Accessories", "Cables", "Other"];

export const PAYMENT_METHODS = ["Mobile Money", "Cash", "Card"];

export const SALE_STATUSES = ["Completed", "Pending", "Refunded"];

export const EXPENSE_CATEGORIES = [
  "Rent",
  "Utilities",
  "Staff wages",
  "Transport",
  "Supplies",
  "Marketing",
  "Maintenance",
  "Other",
];

export const STOCK_REASONS = {
  in: ["Restock from supplier", "Customer return", "Stock count correction"],
  out: ["Damaged item", "Lost or missing", "Stock count correction", "Personal use"],
};

export const initialProducts = [
  { id: 1, name: "Wireless Headphones", sku: "SS-EL-001", category: "Electronics", price: 450, cost: 320, stock: 24, reorderLevel: 10 },
  { id: 2, name: "Travel Backpack", sku: "SS-AC-002", category: "Accessories", price: 280, cost: 180, stock: 4, reorderLevel: 10 },
  { id: 3, name: "Smart Watch", sku: "SS-EL-003", category: "Electronics", price: 650, cost: 480, stock: 15, reorderLevel: 8 },
  { id: 4, name: "Bluetooth Speaker", sku: "SS-EL-004", category: "Electronics", price: 320, cost: 210, stock: 31, reorderLevel: 10 },
  { id: 5, name: "USB-C Charger", sku: "SS-EL-005", category: "Electronics", price: 95, cost: 55, stock: 6, reorderLevel: 15 },
  { id: 6, name: "Wireless Mouse", sku: "SS-AC-006", category: "Accessories", price: 120, cost: 70, stock: 3, reorderLevel: 12 },
  { id: 7, name: "Laptop Sleeve", sku: "SS-AC-007", category: "Accessories", price: 150, cost: 90, stock: 0, reorderLevel: 6 },
  { id: 8, name: "Power Bank 20000mAh", sku: "SS-EL-008", category: "Electronics", price: 380, cost: 260, stock: 18, reorderLevel: 8 },
  { id: 9, name: "Phone Case", sku: "SS-AC-009", category: "Accessories", price: 60, cost: 25, stock: 52, reorderLevel: 20 },
  { id: 10, name: "HDMI Cable 2m", sku: "SS-CB-010", category: "Cables", price: 70, cost: 35, stock: 0, reorderLevel: 10 },
  { id: 11, name: "Lightning Cable 1m", sku: "SS-CB-011", category: "Cables", price: 55, cost: 25, stock: 40, reorderLevel: 15 },
  { id: 12, name: "Extension Board", sku: "SS-OT-012", category: "Other", price: 140, cost: 85, stock: 9, reorderLevel: 6 },
];

const CUSTOMERS = [
  "Ama Mensah",
  "Kwame Asante",
  "Efua Boateng",
  "Kofi Owusu",
  "Akosua Darko",
  "Yaw Appiah",
  "Abena Osei",
  "Kojo Frimpong",
  "Esi Addo",
  "Nana Agyeman",
  "Walk-in customer",
  "Walk-in customer",
];

// Small seeded random generator so the sample data is the same on every load.
function createRandom(seed) {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pick(list, random) {
  return list[Math.floor(random() * list.length)];
}

// Six months of sales ending today, newest first.
export function createSampleSales(today = new Date()) {
  const random = createRandom(2026);
  const records = [];

  for (let offset = 5; offset >= 0; offset -= 1) {
    const year = today.getFullYear();
    const month = today.getMonth() - offset;
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const lastDay = offset === 0 ? today.getDate() : daysInMonth;
    const count =
      offset === 0 ? Math.max(3, Math.round(lastDay * 1.15)) : 32 + Math.floor(random() * 8);

    for (let index = 0; index < count; index += 1) {
      const day = 1 + Math.floor(random() * lastDay);
      const product = pick(initialProducts, random);
      const quantity = random() < 0.75 ? 1 : 2 + Math.floor(random() * 2);
      const paymentRoll = random();
      const payment =
        paymentRoll < 0.48 ? "Mobile Money" : paymentRoll < 0.84 ? "Cash" : "Card";
      const isRecent = offset === 0 && day >= lastDay - 3;
      const statusRoll = random();
      const status =
        isRecent && statusRoll < 0.35
          ? "Pending"
          : statusRoll > 0.97
            ? "Refunded"
            : "Completed";

      records.push({
        date: toISODate(new Date(year, month, day)),
        customer: pick(CUSTOMERS, random),
        productId: product.id,
        productName: product.name,
        category: product.category,
        quantity,
        unitPrice: product.price,
        unitCost: product.cost,
        total: product.price * quantity,
        payment,
        status,
      });
    }
  }

  records.sort((a, b) => a.date.localeCompare(b.date));

  return records
    .map((record, index) => ({
      ...record,
      id: index + 1,
      invoice: `INV-${1001 + index}`,
    }))
    .reverse();
}

// Six months of business expenses ending today, newest first.
export function createSampleExpenses(today = new Date()) {
  const random = createRandom(317);
  const records = [];

  for (let offset = 5; offset >= 0; offset -= 1) {
    const year = today.getFullYear();
    const month = today.getMonth() - offset;
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const lastDay = offset === 0 ? today.getDate() : daysInMonth;

    const add = (day, description, category, amount, paidTo, payment) => {
      if (day > lastDay) return;
      records.push({
        date: toISODate(new Date(year, month, day)),
        description,
        category,
        amount: Math.round(amount),
        paidTo,
        payment,
      });
    };

    add(1, "Shop rent", "Rent", 900, "Landlord", "Mobile Money");
    add(5, "ECG prepaid electricity", "Utilities", 280 + random() * 120, "ECG", "Mobile Money");
    add(9, "Water bill", "Utilities", 70 + random() * 40, "Ghana Water", "Mobile Money");
    add(12, "Packaging bags and receipt books", "Supplies", 120 + random() * 100, "Makola supplier", "Cash");
    add(3 + Math.floor(random() * 8), "Delivery trips", "Transport", 40 + random() * 50, "Bolt / taxi", "Cash");
    add(14 + Math.floor(random() * 8), "Delivery trips", "Transport", 40 + random() * 50, "Bolt / taxi", "Cash");
    add(26, "Shop assistant wages", "Staff wages", 600, "Shop assistant", "Mobile Money");

    if (offset % 2 === 0) {
      add(16, "Social media adverts", "Marketing", 150 + random() * 100, "Instagram / Facebook", "Card");
    }
    if (random() < 0.4) {
      add(19, "Shop repairs", "Maintenance", 100 + random() * 120, "Local artisan", "Cash");
    }
  }

  records.sort((a, b) => a.date.localeCompare(b.date));

  return records.map((record, index) => ({ ...record, id: index + 1 })).reverse();
}

// A few recent stock movements so the Inventory history isn't empty.
export function createSampleMovements(today = new Date()) {
  const daysAgo = (days) =>
    toISODate(new Date(today.getFullYear(), today.getMonth(), today.getDate() - days));

  return [
    { id: 5, productId: 9, productName: "Phone Case", type: "in", quantity: 30, reason: "Restock from supplier", date: daysAgo(1) },
    { id: 4, productId: 7, productName: "Laptop Sleeve", type: "out", quantity: 2, reason: "Damaged item", date: daysAgo(2) },
    { id: 3, productId: 4, productName: "Bluetooth Speaker", type: "in", quantity: 12, reason: "Restock from supplier", date: daysAgo(4) },
    { id: 2, productId: 11, productName: "Lightning Cable 1m", type: "in", quantity: 25, reason: "Restock from supplier", date: daysAgo(6) },
    { id: 1, productId: 1, productName: "Wireless Headphones", type: "in", quantity: 1, reason: "Customer return", date: daysAgo(8) },
  ];
}

// Default business settings. Saved changes are kept in localStorage.
export const DEFAULT_SETTINGS = {
  businessName: "My Business",
  ownerName: "Business Owner",
  email: "",
  phone: "",
  address: "",
  businessType: "Retail shop",
  defaultPayment: "Mobile Money",
  lowStockAlerts: true,
  paymentReminders: true,
  weeklySummary: false,
  team: [
    { id: 1, name: "Business Owner", email: "owner@example.com", role: "Owner" },
  ],
};
