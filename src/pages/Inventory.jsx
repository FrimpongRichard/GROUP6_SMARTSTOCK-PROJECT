import { useMemo, useState } from "react";
import {
  Boxes,
  Wallet,
  AlertTriangle,
  PackageX,
  Search,
  SlidersHorizontal,
  ArrowDownLeft,
  ArrowUpRight,
  History,
} from "lucide-react";
import { useSmartStock } from "../context/useSmartStock";
import ManagementModal from "../components/management/ManagementModal";
import StatCard from "../components/management/StatCard";
import EmptyState from "../components/management/EmptyState";
import Toast from "../components/management/Toast";
import { useFeedback } from "../components/management/useFeedback";
import { STOCK_REASONS } from "../data/sampleData";
import { formatCedi, formatDate, getStockStatus, initialsOf, STOCK_STATUS } from "../utils/format";
import "./Management.css";
import "./Inventory.css";

const FILTERS = [
  { value: "all", label: "All items" },
  { value: "in", label: "In stock" },
  { value: "low", label: "Low stock" },
  { value: "out", label: "Out of stock" },
];

// How full the stock bar looks: 100% means 3x the reorder level or more.
function stockFill(product) {
  const target = Math.max(product.reorderLevel * 3, 1);
  return Math.min(100, Math.round((product.stock / target) * 100));
}

function Inventory() {
  const { products, movements, adjustStock } = useSmartStock();
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [adjusting, setAdjusting] = useState(null);
  const [adjustment, setAdjustment] = useState({ type: "in", quantity: "", reason: STOCK_REASONS.in[0], note: "" });
  const [adjustError, setAdjustError] = useState("");
  const [feedback, showFeedback] = useFeedback();

  const counts = useMemo(() => {
    const result = { all: products.length, in: 0, low: 0, out: 0 };
    products.forEach((product) => {
      result[getStockStatus(product)] += 1;
    });
    return result;
  }, [products]);

  const totals = useMemo(
    () => ({
      units: products.reduce((sum, product) => sum + product.stock, 0),
      value: products.reduce((sum, product) => sum + product.stock * product.cost, 0),
      retailValue: products.reduce((sum, product) => sum + product.stock * product.price, 0),
    }),
    [products],
  );

  const visibleProducts = useMemo(() => {
    const query = search.trim().toLowerCase();
    const order = { out: 0, low: 1, in: 2 };
    return products
      .filter((product) => filter === "all" || getStockStatus(product) === filter)
      .filter(
        (product) =>
          !query ||
          product.name.toLowerCase().includes(query) ||
          product.sku.toLowerCase().includes(query),
      )
      .sort(
        (a, b) =>
          order[getStockStatus(a)] - order[getStockStatus(b)] || a.name.localeCompare(b.name),
      );
  }, [products, filter, search]);

  const openAdjust = (product, type = "in") => {
    setAdjusting(product);
    setAdjustment({ type, quantity: "", reason: STOCK_REASONS[type][0], note: "" });
    setAdjustError("");
  };

  const setAdjustType = (type) => {
    setAdjustment((current) => ({ ...current, type, reason: STOCK_REASONS[type][0] }));
    setAdjustError("");
  };

  const quantity = Number(adjustment.quantity);
  const validQuantity = adjustment.quantity !== "" && Number.isInteger(quantity) && quantity > 0;
  const newStock = adjusting
    ? adjusting.stock + (adjustment.type === "in" ? 1 : -1) * (validQuantity ? quantity : 0)
    : 0;

  const handleAdjust = (event) => {
    event.preventDefault();
    if (!validQuantity) {
      setAdjustError("Enter a whole number greater than zero.");
      return;
    }
    const result = adjustStock({
      productId: adjusting.id,
      type: adjustment.type,
      quantity,
      reason: adjustment.reason,
      note: adjustment.note.trim(),
    });
    if (!result.ok) {
      setAdjustError(result.error);
      return;
    }
    showFeedback(
      `${adjusting.name}: ${adjustment.type === "in" ? "added" : "removed"} ${quantity} unit${quantity === 1 ? "" : "s"}.`,
    );
    setAdjusting(null);
  };

  return (
    <div className="mgmt-page inventory-page">
      <div className="mgmt-heading">
        <div>
          <span className="mgmt-eyebrow">MANAGEMENT</span>
          <h1>Inventory</h1>
          <p>Keep an eye on stock levels and record what comes in and goes out.</p>
        </div>
      </div>

      <div className="mgmt-demo-notice">
        <span />
        Demonstration data · Recording a sale on the Sales page also reduces stock here
      </div>

      <section className="mgmt-stats">
        <StatCard icon={Boxes} tone="green" label="Units in stock" value={totals.units.toLocaleString()} note={`Across ${products.length} products`} />
        <StatCard icon={Wallet} tone="purple" label="Stock value" value={formatCedi(totals.value, 0)} note={`${formatCedi(totals.retailValue, 0)} at selling price`} />
        <StatCard
          icon={AlertTriangle}
          tone="orange"
          label="Low stock"
          value={counts.low}
          change={counts.low ? "Reorder soon" : "None"}
          trend={counts.low ? "attention" : "positive"}
        />
        <StatCard
          icon={PackageX}
          tone="red"
          label="Out of stock"
          value={counts.out}
          change={counts.out ? "Can't be sold" : "None"}
          trend={counts.out ? "negative" : "positive"}
        />
      </section>

      <div className="inventory-layout">
        <section className="mgmt-panel">
          <div className="mgmt-panel-heading">
            <div>
              <h2>Stock levels</h2>
              <p>Items that need attention are listed first.</p>
            </div>
          </div>

          <div className="mgmt-toolbar">
            <div className="mgmt-tabs" role="group" aria-label="Filter by stock status">
              {FILTERS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={filter === option.value}
                  onClick={() => setFilter(option.value)}
                >
                  {option.label}
                  <span>{counts[option.value]}</span>
                </button>
              ))}
            </div>
            <div className="mgmt-search">
              <Search size={15} />
              <input
                type="search"
                placeholder="Search products..."
                aria-label="Search inventory"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>
          </div>

          {visibleProducts.length === 0 ? (
            <EmptyState
              icon={Boxes}
              title="Nothing to show here"
              message={
                filter === "all"
                  ? "No products match your search."
                  : `You have no products marked "${STOCK_STATUS[filter].label.toLowerCase()}".`
              }
            />
          ) : (
            <div className="mgmt-table-wrap">
              <table className="mgmt-table inventory-table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Stock level</th>
                    <th className="align-right">On hand</th>
                    <th>Status</th>
                    <th className="align-right">
                      <span className="visually-hidden">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {visibleProducts.map((product) => {
                    const statusKey = getStockStatus(product);
                    const status = STOCK_STATUS[statusKey];
                    return (
                      <tr key={product.id}>
                        <td>
                          <div className="mgmt-cell-main">
                            <span className="mgmt-cell-icon">{initialsOf(product.name)}</span>
                            <div>
                              <strong>{product.name}</strong>
                              <small>
                                {product.sku} · {product.category}
                              </small>
                            </div>
                          </div>
                        </td>
                        <td className="inventory-level-cell">
                          <div
                            className={`mgmt-progress ${status.tone}`}
                            role="img"
                            aria-label={`${product.stock} in stock, reorder at ${product.reorderLevel}`}
                          >
                            <span style={{ width: `${stockFill(product)}%` }} />
                          </div>
                          <small>Reorder at {product.reorderLevel}</small>
                        </td>
                        <td className="align-right">
                          <strong className="inventory-qty">{product.stock}</strong>
                        </td>
                        <td>
                          <span className={`mgmt-badge ${status.tone}`}>{status.label}</span>
                        </td>
                        <td>
                          <div className="mgmt-row-actions">
                            <button
                              type="button"
                              className="mgmt-btn mgmt-btn-secondary inventory-adjust-btn"
                              onClick={() => openAdjust(product, statusKey === "in" ? "out" : "in")}
                            >
                              <SlidersHorizontal size={14} />
                              Adjust
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <aside className="mgmt-panel inventory-history">
          <div className="mgmt-panel-heading">
            <div>
              <h2>Recent stock movements</h2>
              <p>The latest stock coming in and going out</p>
            </div>
            <span className="inventory-history-icon">
              <History size={16} />
            </span>
          </div>

          {movements.length === 0 ? (
            <EmptyState icon={History} title="No movements yet" />
          ) : (
            <ul className="movement-list">
              {movements.slice(0, 8).map((movement) => (
                <li key={movement.id}>
                  <span className={`movement-icon ${movement.type}`}>
                    {movement.type === "in" ? <ArrowDownLeft size={15} /> : <ArrowUpRight size={15} />}
                  </span>
                  <div className="movement-copy">
                    <strong>{movement.productName}</strong>
                    <small>
                      {movement.reason} · {formatDate(movement.date)}
                    </small>
                  </div>
                  <span className={`movement-qty ${movement.type}`}>
                    {movement.type === "in" ? "+" : "−"}
                    {movement.quantity}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </aside>
      </div>

      {adjusting && (
        <ManagementModal
          title="Adjust stock"
          description={`${adjusting.name} · currently ${adjusting.stock} in stock`}
          onClose={() => setAdjusting(null)}
          footer={
            <>
              <button type="button" className="mgmt-btn mgmt-btn-secondary" onClick={() => setAdjusting(null)}>
                Cancel
              </button>
              <button type="submit" form="adjust-form" className="mgmt-btn mgmt-btn-primary">
                Save adjustment
              </button>
            </>
          }
        >
          <form id="adjust-form" className="mgmt-form-grid" onSubmit={handleAdjust} noValidate>
            {adjustError && <div className="mgmt-form-error mgmt-field full">{adjustError}</div>}

            <div className="mgmt-field full">
              <span className="inventory-field-label">Type of adjustment</span>
              <div className="mgmt-segmented" role="group" aria-label="Type of adjustment">
                <button type="button" aria-pressed={adjustment.type === "in"} onClick={() => setAdjustType("in")}>
                  <ArrowDownLeft size={15} /> Stock in
                </button>
                <button
                  type="button"
                  className="out"
                  aria-pressed={adjustment.type === "out"}
                  onClick={() => setAdjustType("out")}
                >
                  <ArrowUpRight size={15} /> Stock out
                </button>
              </div>
            </div>

            <div className="mgmt-field">
              <label htmlFor="adjust-quantity">Quantity</label>
              <input
                id="adjust-quantity"
                type="number"
                min="1"
                step="1"
                inputMode="numeric"
                value={adjustment.quantity}
                onChange={(event) => {
                  setAdjustment((current) => ({ ...current, quantity: event.target.value }));
                  setAdjustError("");
                }}
                placeholder="0"
              />
            </div>

            <div className="mgmt-field">
              <label htmlFor="adjust-reason">Reason</label>
              <select
                id="adjust-reason"
                value={adjustment.reason}
                onChange={(event) => setAdjustment((current) => ({ ...current, reason: event.target.value }))}
              >
                {STOCK_REASONS[adjustment.type].map((reason) => (
                  <option key={reason}>{reason}</option>
                ))}
              </select>
            </div>

            <div className="mgmt-field full">
              <label htmlFor="adjust-note">
                Note <span>(optional)</span>
              </label>
              <textarea
                id="adjust-note"
                value={adjustment.note}
                onChange={(event) => setAdjustment((current) => ({ ...current, note: event.target.value }))}
                placeholder="e.g. Delivered by Kantamanto supplier"
              />
            </div>

            <div className="mgmt-summary-box mgmt-field full">
              <div>
                <span>Current stock</span>
                <strong>{adjusting.stock}</strong>
              </div>
              <div className="total">
                <span>Stock after this change</span>
                <strong className={newStock < 0 ? "inventory-negative" : ""}>{newStock}</strong>
              </div>
            </div>
          </form>
        </ManagementModal>
      )}

      <Toast feedback={feedback} />
    </div>
  );
}

export default Inventory;
