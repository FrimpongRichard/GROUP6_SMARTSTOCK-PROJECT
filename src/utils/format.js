// Shared formatting and date helpers for the SmartStock management pages.

export function formatCedi(amount, decimals = 2) {
  const value = Number(amount) || 0;
  return `GH₵ ${value.toLocaleString("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;
}

// Short form used on chart axes, e.g. 8500 -> "8.5k"
export function formatCompact(amount) {
  if (amount >= 1000) {
    const thousands = amount / 1000;
    return `${Number.isInteger(thousands) ? thousands : thousands.toFixed(1)}k`;
  }
  return String(Math.round(amount));
}

export function toISODate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function todayISO() {
  return toISODate(new Date());
}

export function parseISODate(isoDate) {
  const [year, month, day] = isoDate.split("-").map(Number);
  return new Date(year, month - 1, day);
}

export function formatDate(isoDate) {
  return parseISODate(isoDate).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

// "2026-12-05" -> "2026-12"
export function monthKey(isoDate) {
  return isoDate.slice(0, 7);
}

export function monthLabel(key, withYear = false) {
  const [year, month] = key.split("-").map(Number);
  return new Date(year, month - 1, 1).toLocaleDateString("en-GB", {
    month: withYear ? "long" : "short",
    ...(withYear ? { year: "numeric" } : {}),
  });
}

// The last `count` month keys, oldest first, ending with the month of `today`.
export function recentMonthKeys(count, today = new Date()) {
  return Array.from({ length: count }, (_, index) => {
    const date = new Date(
      today.getFullYear(),
      today.getMonth() - (count - 1 - index),
      1,
    );
    return monthKey(toISODate(date));
  });
}

export function percentChange(current, previous) {
  if (!previous) return null;
  return ((current - previous) / previous) * 100;
}

// Period filters used by the Sales and Expenses tables.
export const PERIOD_OPTIONS = [
  { value: "this-month", label: "This month" },
  { value: "last-30", label: "Last 30 days" },
  { value: "last-90", label: "Last 90 days" },
  { value: "all", label: "All time" },
];

export function isInPeriod(isoDate, period, today = new Date()) {
  if (period === "all") return true;
  if (period === "this-month") {
    return monthKey(isoDate) === monthKey(toISODate(today));
  }
  const days = period === "last-30" ? 30 : 90;
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate() - days + 1);
  return parseISODate(isoDate) >= start;
}

// Month-to-date compared with the same days of the previous month.
export function isMonthToDate(isoDate, today = new Date()) {
  return monthKey(isoDate) === monthKey(toISODate(today));
}

export function isPreviousMonthToDate(isoDate, today = new Date()) {
  const previous = new Date(today.getFullYear(), today.getMonth() - 1, 1);
  const date = parseISODate(isoDate);
  return (
    monthKey(isoDate) === monthKey(toISODate(previous)) &&
    date.getDate() <= today.getDate()
  );
}

export const STOCK_STATUS = {
  in: { label: "In stock", tone: "green" },
  low: { label: "Low stock", tone: "orange" },
  out: { label: "Out of stock", tone: "red" },
};

export function getStockStatus(product) {
  if (product.stock <= 0) return "out";
  if (product.stock <= product.reorderLevel) return "low";
  return "in";
}

export function initialsOf(name) {
  return name.trim().charAt(0).toUpperCase() || "?";
}
