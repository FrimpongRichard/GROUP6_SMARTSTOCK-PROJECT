import { useMemo, useState } from "react";
import {
  Package,
  Layers,
  Wallet,
  AlertTriangle,
  Plus,
  Search,
  Pencil,
  Trash2,
  PackageX,
} from "lucide-react";
import { useSmartStock } from "../context/useSmartStock";
import ManagementModal from "../components/management/ManagementModal";
import StatCard from "../components/management/StatCard";
import EmptyState from "../components/management/EmptyState";
import Toast from "../components/management/Toast";
import { useFeedback } from "../components/management/useFeedback";
import { PRODUCT_CATEGORIES } from "../data/sampleData";
import { formatCedi, getStockStatus, initialsOf, STOCK_STATUS } from "../utils/format";
import "./Management.css";
import "./Products.css";

const SORT_OPTIONS = [
  { value: "name", label: "Name (A–Z)" },
  { value: "stock-low", label: "Stock (low first)" },
  { value: "price-high", label: "Price (high first)" },
  { value: "price-low", label: "Price (low first)" },
];

const emptyForm = {
  name: "",
  sku: "",
  category: PRODUCT_CATEGORIES[0],
  price: "",
  cost: "",
  stock: "",
  reorderLevel: "",
};

function suggestSku(category, products) {
  const prefix = category.slice(0, 2).toUpperCase();
  const next = products.reduce((max, product) => Math.max(max, product.id), 0) + 1;
  return `SS-${prefix}-${String(next).padStart(3, "0")}`;
}

function validateProduct(form, products, editingId) {
  const errors = {};
  const numberFields = {
    price: "selling price",
    cost: "cost price",
    stock: "quantity",
    reorderLevel: "reorder level",
  };

  if (!form.name.trim()) errors.name = "Enter the product name.";
  if (!form.sku.trim()) {
    errors.sku = "Enter a SKU or product code.";
  } else if (
    products.some(
      (product) =>
        product.id !== editingId &&
        product.sku.toLowerCase() === form.sku.trim().toLowerCase(),
    )
  ) {
    errors.sku = "Another product already uses this SKU.";
  }

  Object.entries(numberFields).forEach(([field, label]) => {
    const value = form[field];
    if (value === "" || Number.isNaN(Number(value))) {
      errors[field] = `Enter the ${label}.`;
    } else if (Number(value) < 0) {
      errors[field] = "This can't be negative.";
    } else if ((field === "stock" || field === "reorderLevel") && !Number.isInteger(Number(value))) {
      errors[field] = "Use a whole number.";
    }
  });

  return errors;
}

function Products() {
  const { products, addProduct, updateProduct, deleteProduct } = useSmartStock();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [sort, setSort] = useState("name");
  const [formMode, setFormMode] = useState(null); // null | "add" | "edit"
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [productToDelete, setProductToDelete] = useState(null);
  const [feedback, showFeedback] = useFeedback();

  const stats = useMemo(() => {
    const categories = new Set(products.map((product) => product.category));
    const stockValue = products.reduce((sum, product) => sum + product.cost * product.stock, 0);
    const needsAttention = products.filter((product) => getStockStatus(product) !== "in").length;
    return { categories: categories.size, stockValue, needsAttention };
  }, [products]);

  const visibleProducts = useMemo(() => {
    const query = search.trim().toLowerCase();
    const filtered = products.filter((product) => {
      const matchesSearch =
        !query ||
        product.name.toLowerCase().includes(query) ||
        product.sku.toLowerCase().includes(query);
      const matchesCategory = category === "All" || product.category === category;
      return matchesSearch && matchesCategory;
    });

    return [...filtered].sort((a, b) => {
      if (sort === "stock-low") return a.stock - b.stock;
      if (sort === "price-high") return b.price - a.price;
      if (sort === "price-low") return a.price - b.price;
      return a.name.localeCompare(b.name);
    });
  }, [products, search, category, sort]);

  const openAddForm = () => {
    setForm({ ...emptyForm, sku: suggestSku(emptyForm.category, products) });
    setErrors({});
    setEditingId(null);
    setFormMode("add");
  };

  const openEditForm = (product) => {
    setForm({
      name: product.name,
      sku: product.sku,
      category: product.category,
      price: String(product.price),
      cost: String(product.cost),
      stock: String(product.stock),
      reorderLevel: String(product.reorderLevel),
    });
    setErrors({});
    setEditingId(product.id);
    setFormMode("edit");
  };

  const closeForm = () => {
    setFormMode(null);
    setEditingId(null);
  };

  const updateField = (field, value) => {
    setForm((current) => {
      const next = { ...current, [field]: value };
      // Keep the suggested SKU in step with the category until the user types their own.
      if (
        field === "category" &&
        formMode === "add" &&
        current.sku === suggestSku(current.category, products)
      ) {
        next.sku = suggestSku(value, products);
      }
      return next;
    });
    if (errors[field]) setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const formErrors = validateProduct(form, products, editingId);
    if (Object.keys(formErrors).length) {
      setErrors(formErrors);
      return;
    }

    const product = {
      name: form.name.trim(),
      sku: form.sku.trim().toUpperCase(),
      category: form.category,
      price: Number(form.price),
      cost: Number(form.cost),
      stock: Number(form.stock),
      reorderLevel: Number(form.reorderLevel),
    };

    if (formMode === "edit") {
      updateProduct(editingId, product);
      showFeedback(`${product.name} was updated.`);
    } else {
      addProduct(product);
      showFeedback(`${product.name} was added to your products.`);
    }
    closeForm();
  };

  const confirmDelete = () => {
    deleteProduct(productToDelete.id);
    showFeedback(`${productToDelete.name} was removed.`);
    setProductToDelete(null);
  };

  const unitProfit = Number(form.price) - Number(form.cost);
  const showMargin = form.price !== "" && form.cost !== "" && Number(form.price) > 0;

  const renderField = (field, label, input, hint) => (
    <div className={`mgmt-field ${field === "name" ? "full" : ""}`} data-invalid={Boolean(errors[field])}>
      <label htmlFor={`product-${field}`}>{label}</label>
      {input}
      {errors[field] ? (
        <span className="mgmt-field-error">{errors[field]}</span>
      ) : (
        hint && <span className="mgmt-field-hint">{hint}</span>
      )}
    </div>
  );

  return (
    <div className="mgmt-page products-page">
      <div className="mgmt-heading">
        <div>
          <span className="mgmt-eyebrow">MANAGEMENT</span>
          <h1>Products</h1>
          <p>Add, edit and organise everything your business sells.</p>
        </div>
        <div className="mgmt-heading-actions">
          <button type="button" className="mgmt-btn mgmt-btn-primary" onClick={openAddForm}>
            <Plus size={16} />
            Add product
          </button>
        </div>
      </div>

      <div className="mgmt-demo-notice">
        <span />
        Demonstration data · Changes are kept until you refresh the page
      </div>

      <section className="mgmt-stats">
        <StatCard icon={Package} tone="green" label="Total products" value={products.length} note="Items in your catalogue" />
        <StatCard icon={Layers} tone="purple" label="Categories" value={stats.categories} note="Product groups" />
        <StatCard icon={Wallet} tone="orange" label="Stock value" value={formatCedi(stats.stockValue, 0)} note="At cost price" />
        <StatCard
          icon={AlertTriangle}
          tone="red"
          label="Need restocking"
          value={stats.needsAttention}
          change={stats.needsAttention ? "Low or out of stock" : "All stocked"}
          trend={stats.needsAttention ? "attention" : "positive"}
        />
      </section>

      <section className="mgmt-panel">
        <div className="mgmt-panel-heading">
          <div>
            <h2>Product catalogue</h2>
            <p>
              {visibleProducts.length} of {products.length} products shown
            </p>
          </div>
        </div>

        <div className="mgmt-toolbar">
          <div className="mgmt-search">
            <Search size={15} />
            <input
              type="search"
              placeholder="Search by name or SKU..."
              aria-label="Search products"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
          <select
            className="mgmt-select"
            aria-label="Filter by category"
            value={category}
            onChange={(event) => setCategory(event.target.value)}
          >
            <option value="All">All categories</option>
            {PRODUCT_CATEGORIES.map((option) => (
              <option key={option}>{option}</option>
            ))}
          </select>
          <select
            className="mgmt-select"
            aria-label="Sort products"
            value={sort}
            onChange={(event) => setSort(event.target.value)}
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        {visibleProducts.length === 0 ? (
          <EmptyState
            icon={PackageX}
            title={products.length ? "No products match your search" : "No products yet"}
            message={
              products.length
                ? "Try a different name, SKU or category."
                : "Add your first product to start tracking stock and sales."
            }
            action={
              !products.length && (
                <button type="button" className="mgmt-btn mgmt-btn-primary" onClick={openAddForm}>
                  <Plus size={16} /> Add product
                </button>
              )
            }
          />
        ) : (
          <div className="mgmt-table-wrap">
            <table className="mgmt-table products-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Category</th>
                  <th className="align-right">Selling price</th>
                  <th className="align-right">Cost price</th>
                  <th className="align-right">In stock</th>
                  <th>Status</th>
                  <th className="align-right">
                    <span className="visually-hidden">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {visibleProducts.map((product) => {
                  const status = STOCK_STATUS[getStockStatus(product)];
                  return (
                    <tr key={product.id}>
                      <td>
                        <div className="mgmt-cell-main">
                          <span className="mgmt-cell-icon">{initialsOf(product.name)}</span>
                          <div>
                            <strong>{product.name}</strong>
                            <small>{product.sku}</small>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className="product-category">{product.category}</span>
                      </td>
                      <td className="align-right mgmt-amount">{formatCedi(product.price)}</td>
                      <td className="align-right mgmt-muted mgmt-nowrap">{formatCedi(product.cost)}</td>
                      <td className="align-right">
                        <strong>{product.stock}</strong>
                        <div className="mgmt-subtext">min {product.reorderLevel}</div>
                      </td>
                      <td>
                        <span className={`mgmt-badge ${status.tone}`}>{status.label}</span>
                      </td>
                      <td>
                        <div className="mgmt-row-actions">
                          <button
                            type="button"
                            className="mgmt-icon-btn"
                            onClick={() => openEditForm(product)}
                            aria-label={`Edit ${product.name}`}
                            title="Edit"
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            type="button"
                            className="mgmt-icon-btn danger"
                            onClick={() => setProductToDelete(product)}
                            aria-label={`Delete ${product.name}`}
                            title="Delete"
                          >
                            <Trash2 size={15} />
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

      {formMode && (
        <ManagementModal
          title={formMode === "edit" ? "Edit product" : "Add a new product"}
          description={
            formMode === "edit"
              ? "Update the details for this product."
              : "Fill in the details below. Prices are in Ghana cedis."
          }
          onClose={closeForm}
          footer={
            <>
              <button type="button" className="mgmt-btn mgmt-btn-secondary" onClick={closeForm}>
                Cancel
              </button>
              <button type="submit" form="product-form" className="mgmt-btn mgmt-btn-primary">
                {formMode === "edit" ? "Save changes" : "Add product"}
              </button>
            </>
          }
        >
          <form id="product-form" className="mgmt-form-grid" onSubmit={handleSubmit} noValidate>
            {renderField(
              "name",
              "Product name",
              <input
                id="product-name"
                value={form.name}
                onChange={(event) => updateField("name", event.target.value)}
                placeholder="e.g. Bluetooth Speaker"
              />,
            )}
            {renderField(
              "sku",
              "SKU / product code",
              <input
                id="product-sku"
                value={form.sku}
                onChange={(event) => updateField("sku", event.target.value)}
                placeholder="SS-EL-013"
              />,
            )}
            {renderField(
              "category",
              "Category",
              <select
                id="product-category"
                value={form.category}
                onChange={(event) => updateField("category", event.target.value)}
              >
                {PRODUCT_CATEGORIES.map((option) => (
                  <option key={option}>{option}</option>
                ))}
              </select>,
            )}
            {renderField(
              "price",
              "Selling price (GH₵)",
              <input
                id="product-price"
                type="number"
                min="0"
                step="0.01"
                inputMode="decimal"
                value={form.price}
                onChange={(event) => updateField("price", event.target.value)}
                placeholder="0.00"
              />,
            )}
            {renderField(
              "cost",
              "Cost price (GH₵)",
              <input
                id="product-cost"
                type="number"
                min="0"
                step="0.01"
                inputMode="decimal"
                value={form.cost}
                onChange={(event) => updateField("cost", event.target.value)}
                placeholder="0.00"
              />,
              "What you paid the supplier",
            )}
            {renderField(
              "stock",
              formMode === "edit" ? "Quantity in stock" : "Opening stock",
              <input
                id="product-stock"
                type="number"
                min="0"
                step="1"
                inputMode="numeric"
                value={form.stock}
                onChange={(event) => updateField("stock", event.target.value)}
                placeholder="0"
              />,
            )}
            {renderField(
              "reorderLevel",
              "Reorder level",
              <input
                id="product-reorderLevel"
                type="number"
                min="0"
                step="1"
                inputMode="numeric"
                value={form.reorderLevel}
                onChange={(event) => updateField("reorderLevel", event.target.value)}
                placeholder="e.g. 10"
              />,
              "Warn me when stock falls to this",
            )}

            {showMargin && (
              <div className="mgmt-summary-box mgmt-field full">
                <div>
                  <span>Profit per unit</span>
                  <strong className={unitProfit < 0 ? "product-loss" : ""}>
                    {formatCedi(unitProfit)}
                  </strong>
                </div>
                <div>
                  <span>Profit margin</span>
                  <strong className={unitProfit < 0 ? "product-loss" : ""}>
                    {((unitProfit / Number(form.price)) * 100).toFixed(1)}%
                  </strong>
                </div>
                {unitProfit < 0 && (
                  <small className="product-loss">
                    The selling price is lower than the cost price, so each sale makes a loss.
                  </small>
                )}
              </div>
            )}
          </form>
        </ManagementModal>
      )}

      {productToDelete && (
        <ManagementModal
          size="small"
          title="Delete product?"
          onClose={() => setProductToDelete(null)}
          footer={
            <>
              <button type="button" className="mgmt-btn mgmt-btn-secondary" onClick={() => setProductToDelete(null)}>
                Cancel
              </button>
              <button type="button" className="mgmt-btn mgmt-btn-danger" onClick={confirmDelete}>
                <Trash2 size={15} /> Delete
              </button>
            </>
          }
        >
          <p>
            <strong>{productToDelete.name}</strong> ({productToDelete.sku}) will be removed from
            your catalogue. Past sales records will stay in your Sales history.
          </p>
        </ManagementModal>
      )}

      <Toast feedback={feedback} />
    </div>
  );
}

export default Products;
