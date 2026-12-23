import { useMemo, useState } from "react";
import {
  CircleDollarSign,
  ReceiptText,
  ShoppingCart,
  Clock,
  Plus,
  Search,
  CircleCheck,
  Undo2,
  Smartphone,
  Banknote,
  CreditCard,
} from "lucide-react";
import { useSmartStock } from "../context/useSmartStock";
import ManagementModal from "../components/management/ManagementModal";
import StatCard from "../components/management/StatCard";
import EmptyState from "../components/management/EmptyState";
import Pagination from "../components/management/Pagination";
import Toast from "../components/management/Toast";
import { useFeedback } from "../components/management/useFeedback";
import { PAYMENT_METHODS, SALE_STATUSES } from "../data/sampleData";
import {
  formatCedi,
  formatDate,
  isInPeriod,
  isMonthToDate,
  isPreviousMonthToDate,
  percentChange,
  PERIOD_OPTIONS,
  todayISO,
} from "../utils/format";
import "./Management.css";
import "./Sales.css";

const PAGE_SIZE = 10;

const STATUS_TONES = { Completed: "green", Pending: "orange", Refunded: "grey" };

const PAYMENT_ICONS = {
  "Mobile Money": Smartphone,
  Cash: Banknote,
  Card: CreditCard,
};

function Sales() {
  const { products, sales, recordSale, updateSaleStatus, settings } = useSmartStock();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("All");
  const [payment, setPayment] = useState("All");
  const [period, setPeriod] = useState("this-month");
  const [page, setPage] = useState(1);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(null);
  const [formError, setFormError] = useState("");
  const [refundSale, setRefundSale] = useState(null);
  const [feedback, showFeedback] = useFeedback();

  const stats = useMemo(() => {
    const completed = sales.filter((sale) => sale.status === "Completed");
    const thisMonth = completed.filter((sale) => isMonthToDate(sale.date));
    const lastMonth = completed.filter((sale) => isPreviousMonthToDate(sale.date));
    const revenue = thisMonth.reduce((sum, sale) => sum + sale.total, 0);
    const previousRevenue = lastMonth.reduce((sum, sale) => sum + sale.total, 0);
    const pending = sales.filter((sale) => sale.status === "Pending");

    return {
      revenue,
      revenueChange: percentChange(revenue, previousRevenue),
      transactions: thisMonth.length,
      transactionChange: percentChange(thisMonth.length, lastMonth.length),
      average: thisMonth.length ? revenue / thisMonth.length : 0,
      pendingCount: pending.length,
      pendingAmount: pending.reduce((sum, sale) => sum + sale.total, 0),
    };
  }, [sales]);

  const filteredSales = useMemo(() => {
    const query = search.trim().toLowerCase();
    return sales.filter(
      (sale) =>
        isInPeriod(sale.date, period) &&
        (status === "All" || sale.status === status) &&
        (payment === "All" || sale.payment === payment) &&
        (!query ||
          sale.invoice.toLowerCase().includes(query) ||
          sale.customer.toLowerCase().includes(query) ||
          sale.productName.toLowerCase().includes(query)),
    );
  }, [sales, search, status, payment, period]);

  const filteredTotal = filteredSales
    .filter((sale) => sale.status === "Completed")
    .reduce((sum, sale) => sum + sale.total, 0);

  const totalPages = Math.max(1, Math.ceil(filteredSales.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageSales = filteredSales.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  // Changing a filter goes back to the first page.
  const withPageReset = (setter) => (event) => {
    setter(event.target.value);
    setPage(1);
  };

  const availableProducts = products.filter((product) => product.stock > 0);

  const openForm = () => {
    setForm({
      productId: availableProducts[0]?.id ?? "",
      quantity: "1",
      customer: "",
      payment: PAYMENT_METHODS.includes(settings.defaultPayment)
        ? settings.defaultPayment
        : PAYMENT_METHODS[0],
      status: "Completed",
      date: todayISO(),
    });
    setFormError("");
    setFormOpen(true);
  };

  const selectedProduct = form && products.find((product) => product.id === Number(form.productId));
  const quantity = form ? Number(form.quantity) : 0;
  const saleTotal = selectedProduct && quantity > 0 ? selectedProduct.price * quantity : 0;

  const updateForm = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
    setFormError("");
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!selectedProduct) {
      setFormError("Choose the product you sold.");
      return;
    }
    if (!Number.isInteger(quantity) || quantity < 1) {
      setFormError("Quantity must be a whole number of at least 1.");
      return;
    }
    if (!form.date || form.date > todayISO()) {
      setFormError("Choose a sale date that isn't in the future.");
      return;
    }

    const result = recordSale({
      productId: selectedProduct.id,
      quantity,
      customer: form.customer,
      payment: form.payment,
      status: form.status,
      date: form.date,
    });
    if (!result.ok) {
      setFormError(result.error);
      return;
    }
    setFormOpen(false);
    setPage(1);
    showFeedback(`Sale ${result.invoice} recorded · ${formatCedi(saleTotal)}`);
  };

  const markCompleted = (sale) => {
    updateSaleStatus(sale.id, "Completed");
    showFeedback(`${sale.invoice} marked as paid.`);
  };

  const confirmRefund = () => {
    updateSaleStatus(refundSale.id, "Refunded");
    showFeedback(`${refundSale.invoice} refunded. ${refundSale.quantity} item(s) returned to stock.`);
    setRefundSale(null);
  };

  const changeLabel = (value) =>
    value === null ? null : `${value >= 0 ? "+" : ""}${value.toFixed(1)}%`;

  return (
    <div className="mgmt-page sales-page">
      <div className="mgmt-heading">
        <div>
          <span className="mgmt-eyebrow">MANAGEMENT</span>
          <h1>Sales</h1>
          <p>Record sales and follow up on payments from your customers.</p>
        </div>
        <div className="mgmt-heading-actions">
          <button
            type="button"
            className="mgmt-btn mgmt-btn-primary"
            onClick={openForm}
            disabled={!availableProducts.length}
            title={availableProducts.length ? undefined : "No products are in stock"}
          >
            <Plus size={16} />
            Record sale
          </button>
        </div>
      </div>

      <div className="mgmt-demo-notice">
        <span />
        Demonstration data · Recording a sale reduces stock in Inventory and updates Reports
      </div>

      <section className="mgmt-stats">
        <StatCard
          icon={CircleDollarSign}
          tone="green"
          label="Revenue this month"
          value={formatCedi(stats.revenue, 0)}
          change={changeLabel(stats.revenueChange)}
          trend={stats.revenueChange === null ? "neutral" : stats.revenueChange >= 0 ? "positive" : "negative"}
          note="vs same days last month"
        />
        <StatCard
          icon={ReceiptText}
          tone="purple"
          label="Transactions this month"
          value={stats.transactions}
          change={changeLabel(stats.transactionChange)}
          trend={stats.transactionChange === null ? "neutral" : stats.transactionChange >= 0 ? "positive" : "negative"}
          note="Completed sales"
        />
        <StatCard
          icon={ShoppingCart}
          tone="orange"
          label="Average sale"
          value={formatCedi(stats.average)}
          note="Per completed transaction"
        />
        <StatCard
          icon={Clock}
          tone="red"
          label="Awaiting payment"
          value={stats.pendingCount}
          change={stats.pendingCount ? formatCedi(stats.pendingAmount, 0) : "All paid"}
          trend={stats.pendingCount ? "attention" : "positive"}
          note={stats.pendingCount ? "outstanding" : undefined}
        />
      </section>

      <section className="mgmt-panel">
        <div className="mgmt-panel-heading">
          <div>
            <h2>Sales records</h2>
            <p>
              {filteredSales.length} sale{filteredSales.length === 1 ? "" : "s"} ·{" "}
              {formatCedi(filteredTotal)} completed
            </p>
          </div>
        </div>

        <div className="mgmt-toolbar">
          <div className="mgmt-search">
            <Search size={15} />
            <input
              type="search"
              placeholder="Search invoice, customer or product..."
              aria-label="Search sales"
              value={search}
              onChange={withPageReset(setSearch)}
            />
          </div>
          <select className="mgmt-select" aria-label="Filter by period" value={period} onChange={withPageReset(setPeriod)}>
            {PERIOD_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <select className="mgmt-select" aria-label="Filter by status" value={status} onChange={withPageReset(setStatus)}>
            <option value="All">All statuses</option>
            {SALE_STATUSES.map((option) => (
              <option key={option}>{option}</option>
            ))}
          </select>
          <select className="mgmt-select" aria-label="Filter by payment method" value={payment} onChange={withPageReset(setPayment)}>
            <option value="All">All payments</option>
            {PAYMENT_METHODS.map((option) => (
              <option key={option}>{option}</option>
            ))}
          </select>
        </div>

        {pageSales.length === 0 ? (
          <EmptyState
            icon={ReceiptText}
            title="No sales found"
            message="Try a different period, status or search term."
          />
        ) : (
          <>
            <div className="mgmt-table-wrap">
              <table className="mgmt-table sales-records-table">
                <thead>
                  <tr>
                    <th>Invoice</th>
                    <th>Customer</th>
                    <th>Product</th>
                    <th className="align-right">Qty</th>
                    <th className="align-right">Total</th>
                    <th>Payment</th>
                    <th>Status</th>
                    <th className="align-right">
                      <span className="visually-hidden">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {pageSales.map((sale) => {
                    const PaymentIcon = PAYMENT_ICONS[sale.payment];
                    return (
                      <tr key={sale.id} className={sale.status === "Refunded" ? "sale-refunded" : ""}>
                        <td>
                          <strong className="sale-invoice">{sale.invoice}</strong>
                          <div className="mgmt-subtext">{formatDate(sale.date)}</div>
                        </td>
                        <td className="mgmt-nowrap">{sale.customer}</td>
                        <td>
                          <span className="sale-product-name">{sale.productName}</span>
                          <div className="mgmt-subtext">{formatCedi(sale.unitPrice)} each</div>
                        </td>
                        <td className="align-right">{sale.quantity}</td>
                        <td className="align-right mgmt-amount">{formatCedi(sale.total)}</td>
                        <td>
                          <span className="sale-payment">
                            <PaymentIcon size={14} />
                            {sale.payment}
                          </span>
                        </td>
                        <td>
                          <span className={`mgmt-badge ${STATUS_TONES[sale.status]}`}>{sale.status}</span>
                        </td>
                        <td>
                          <div className="mgmt-row-actions">
                            {sale.status === "Pending" && (
                              <button
                                type="button"
                                className="mgmt-icon-btn"
                                onClick={() => markCompleted(sale)}
                                aria-label={`Mark ${sale.invoice} as paid`}
                                title="Mark as paid"
                              >
                                <CircleCheck size={15} />
                              </button>
                            )}
                            {sale.status !== "Refunded" && (
                              <button
                                type="button"
                                className="mgmt-icon-btn danger"
                                onClick={() => setRefundSale(sale)}
                                aria-label={`Refund ${sale.invoice}`}
                                title="Refund"
                              >
                                <Undo2 size={15} />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <Pagination
              page={currentPage}
              totalPages={totalPages}
              totalItems={filteredSales.length}
              pageSize={PAGE_SIZE}
              onPageChange={setPage}
              itemLabel="sales"
            />
          </>
        )}
      </section>

      {formOpen && form && (
        <ManagementModal
          title="Record a sale"
          description="The quantity sold is taken out of your stock automatically."
          onClose={() => setFormOpen(false)}
          footer={
            <>
              <button type="button" className="mgmt-btn mgmt-btn-secondary" onClick={() => setFormOpen(false)}>
                Cancel
              </button>
              <button type="submit" form="sale-form" className="mgmt-btn mgmt-btn-primary">
                Record sale
              </button>
            </>
          }
        >
          <form id="sale-form" className="mgmt-form-grid" onSubmit={handleSubmit} noValidate>
            {formError && <div className="mgmt-form-error mgmt-field full">{formError}</div>}

            <div className="mgmt-field full">
              <label htmlFor="sale-product">Product</label>
              <select id="sale-product" value={form.productId} onChange={(event) => updateForm("productId", event.target.value)}>
                {availableProducts.map((product) => (
                  <option key={product.id} value={product.id}>
                    {product.name} — {formatCedi(product.price)} ({product.stock} in stock)
                  </option>
                ))}
              </select>
            </div>

            <div className="mgmt-field">
              <label htmlFor="sale-quantity">Quantity</label>
              <input
                id="sale-quantity"
                type="number"
                min="1"
                max={selectedProduct?.stock}
                step="1"
                inputMode="numeric"
                value={form.quantity}
                onChange={(event) => updateForm("quantity", event.target.value)}
              />
              {selectedProduct && <span className="mgmt-field-hint">{selectedProduct.stock} available</span>}
            </div>

            <div className="mgmt-field">
              <label htmlFor="sale-date">Date</label>
              <input
                id="sale-date"
                type="date"
                max={todayISO()}
                value={form.date}
                onChange={(event) => updateForm("date", event.target.value)}
              />
            </div>

            <div className="mgmt-field full">
              <label htmlFor="sale-customer">
                Customer name <span>(optional)</span>
              </label>
              <input
                id="sale-customer"
                value={form.customer}
                onChange={(event) => updateForm("customer", event.target.value)}
                placeholder="Leave blank for a walk-in customer"
              />
            </div>

            <div className="mgmt-field">
              <label htmlFor="sale-payment">Payment method</label>
              <select id="sale-payment" value={form.payment} onChange={(event) => updateForm("payment", event.target.value)}>
                {PAYMENT_METHODS.map((option) => (
                  <option key={option}>{option}</option>
                ))}
              </select>
            </div>

            <div className="mgmt-field">
              <label htmlFor="sale-status">Payment status</label>
              <select id="sale-status" value={form.status} onChange={(event) => updateForm("status", event.target.value)}>
                <option value="Completed">Paid (completed)</option>
                <option value="Pending">Not yet paid (pending)</option>
              </select>
            </div>

            <div className="mgmt-summary-box mgmt-field full">
              <div>
                <span>Unit price</span>
                <strong>{selectedProduct ? formatCedi(selectedProduct.price) : "—"}</strong>
              </div>
              <div>
                <span>Quantity</span>
                <strong>{quantity > 0 ? quantity : "—"}</strong>
              </div>
              <div className="total">
                <span>Total</span>
                <strong>{formatCedi(saleTotal)}</strong>
              </div>
            </div>
          </form>
        </ManagementModal>
      )}

      {refundSale && (
        <ManagementModal
          size="small"
          title={`Refund ${refundSale.invoice}?`}
          onClose={() => setRefundSale(null)}
          footer={
            <>
              <button type="button" className="mgmt-btn mgmt-btn-secondary" onClick={() => setRefundSale(null)}>
                Keep sale
              </button>
              <button type="button" className="mgmt-btn mgmt-btn-danger" onClick={confirmRefund}>
                <Undo2 size={15} /> Refund
              </button>
            </>
          }
        >
          <p>
            <strong>{formatCedi(refundSale.total)}</strong> to {refundSale.customer} for{" "}
            {refundSale.quantity} × {refundSale.productName}. The items go back into stock and the
            sale no longer counts towards your revenue.
          </p>
        </ManagementModal>
      )}

      <Toast feedback={feedback} />
    </div>
  );
}

export default Sales;
