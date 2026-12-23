import { useMemo, useState } from "react";
import { Wallet, Tag, Receipt, Coins, Plus, Search, Trash2 } from "lucide-react";
import { useSmartStock } from "../context/useSmartStock";
import ManagementModal from "../components/management/ManagementModal";
import StatCard from "../components/management/StatCard";
import EmptyState from "../components/management/EmptyState";
import Pagination from "../components/management/Pagination";
import Toast from "../components/management/Toast";
import { useFeedback } from "../components/management/useFeedback";
import { EXPENSE_CATEGORIES, PAYMENT_METHODS } from "../data/sampleData";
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
import "./Expenses.css";

const PAGE_SIZE = 10;

// Badge colour for each expense category.
const CATEGORY_TONES = {
  Rent: "purple",
  Utilities: "orange",
  "Staff wages": "green",
  Transport: "red",
  Supplies: "green",
  Marketing: "purple",
  Maintenance: "orange",
  Other: "grey",
};

const emptyForm = () => ({
  description: "",
  category: EXPENSE_CATEGORIES[0],
  amount: "",
  date: todayISO(),
  paidTo: "",
  payment: PAYMENT_METHODS[0],
});

function Expenses() {
  const { expenses, addExpense, deleteExpense } = useSmartStock();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [period, setPeriod] = useState("this-month");
  const [page, setPage] = useState(1);
  const [form, setForm] = useState(null);
  const [errors, setErrors] = useState({});
  const [expenseToDelete, setExpenseToDelete] = useState(null);
  const [feedback, showFeedback] = useFeedback();

  const stats = useMemo(() => {
    const thisMonth = expenses.filter((expense) => isMonthToDate(expense.date));
    const lastMonth = expenses.filter((expense) => isPreviousMonthToDate(expense.date));
    const total = thisMonth.reduce((sum, expense) => sum + expense.amount, 0);
    const previousTotal = lastMonth.reduce((sum, expense) => sum + expense.amount, 0);

    const byCategory = {};
    thisMonth.forEach((expense) => {
      byCategory[expense.category] = (byCategory[expense.category] || 0) + expense.amount;
    });
    const breakdown = Object.entries(byCategory)
      .map(([name, amount]) => ({ name, amount }))
      .sort((a, b) => b.amount - a.amount);

    return {
      total,
      change: percentChange(total, previousTotal),
      count: thisMonth.length,
      breakdown,
      largest: breakdown[0],
    };
  }, [expenses]);

  const filteredExpenses = useMemo(() => {
    const query = search.trim().toLowerCase();
    return expenses.filter(
      (expense) =>
        isInPeriod(expense.date, period) &&
        (category === "All" || expense.category === category) &&
        (!query ||
          expense.description.toLowerCase().includes(query) ||
          expense.paidTo.toLowerCase().includes(query)),
    );
  }, [expenses, search, category, period]);

  const filteredTotal = filteredExpenses.reduce((sum, expense) => sum + expense.amount, 0);
  const totalPages = Math.max(1, Math.ceil(filteredExpenses.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageExpenses = filteredExpenses.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const withPageReset = (setter) => (event) => {
    setter(event.target.value);
    setPage(1);
  };

  const updateField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
    if (errors[field]) setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const formErrors = {};
    if (!form.description.trim()) formErrors.description = "Describe what the money was spent on.";
    if (form.amount === "" || Number(form.amount) <= 0) formErrors.amount = "Enter an amount greater than zero.";
    if (!form.date) formErrors.date = "Choose a date.";
    else if (form.date > todayISO()) formErrors.date = "The date can't be in the future.";

    if (Object.keys(formErrors).length) {
      setErrors(formErrors);
      return;
    }

    addExpense({
      description: form.description.trim(),
      category: form.category,
      amount: Math.round(Number(form.amount) * 100) / 100,
      date: form.date,
      paidTo: form.paidTo.trim(),
      payment: form.payment,
    });
    showFeedback(`${form.description.trim()} · ${formatCedi(Number(form.amount))} recorded.`);
    setForm(null);
    setPage(1);
  };

  const confirmDelete = () => {
    deleteExpense(expenseToDelete.id);
    showFeedback(`${expenseToDelete.description} was deleted.`);
    setExpenseToDelete(null);
  };

  const field = (name, label, input, optional = false) => (
    <div className={`mgmt-field ${name === "description" ? "full" : ""}`} data-invalid={Boolean(errors[name])}>
      <label htmlFor={`expense-${name}`}>
        {label} {optional && <span>(optional)</span>}
      </label>
      {input}
      {errors[name] && <span className="mgmt-field-error">{errors[name]}</span>}
    </div>
  );

  const changeTrend =
    stats.change === null ? "neutral" : stats.change <= 0 ? "positive" : "negative";

  return (
    <div className="mgmt-page expenses-page">
      <div className="mgmt-heading">
        <div>
          <span className="mgmt-eyebrow">MANAGEMENT</span>
          <h1>Expenses</h1>
          <p>Track what it costs to run your business, from rent to transport.</p>
        </div>
        <div className="mgmt-heading-actions">
          <button
            type="button"
            className="mgmt-btn mgmt-btn-primary"
            onClick={() => {
              setForm(emptyForm());
              setErrors({});
            }}
          >
            <Plus size={16} />
            Add expense
          </button>
        </div>
      </div>

      <div className="mgmt-demo-notice">
        <span />
        Demonstration data · Expenses you add here are included in Reports
      </div>

      <section className="mgmt-stats">
        <StatCard
          icon={Wallet}
          tone="orange"
          label="Spent this month"
          value={formatCedi(stats.total, 0)}
          change={stats.change === null ? null : `${stats.change >= 0 ? "+" : ""}${stats.change.toFixed(1)}%`}
          trend={changeTrend}
          note="vs same days last month"
        />
        <StatCard
          icon={Tag}
          tone="purple"
          label="Biggest category"
          value={stats.largest ? stats.largest.name : "—"}
          note={stats.largest ? `${formatCedi(stats.largest.amount, 0)} this month` : "No expenses yet"}
        />
        <StatCard icon={Receipt} tone="green" label="Expenses recorded" value={stats.count} note="This month" />
        <StatCard
          icon={Coins}
          tone="red"
          label="Average expense"
          value={formatCedi(stats.count ? stats.total / stats.count : 0)}
          note="This month"
        />
      </section>

      <div className="expenses-layout">
        <section className="mgmt-panel">
          <div className="mgmt-panel-heading">
            <div>
              <h2>Expense records</h2>
              <p>
                {filteredExpenses.length} record{filteredExpenses.length === 1 ? "" : "s"} · {formatCedi(filteredTotal)}
              </p>
            </div>
          </div>

          <div className="mgmt-toolbar">
            <div className="mgmt-search">
              <Search size={15} />
              <input
                type="search"
                placeholder="Search description or payee..."
                aria-label="Search expenses"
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
            <select className="mgmt-select" aria-label="Filter by category" value={category} onChange={withPageReset(setCategory)}>
              <option value="All">All categories</option>
              {EXPENSE_CATEGORIES.map((option) => (
                <option key={option}>{option}</option>
              ))}
            </select>
          </div>

          {pageExpenses.length === 0 ? (
            <EmptyState icon={Receipt} title="No expenses found" message="Try another period or category, or add a new expense." />
          ) : (
            <>
              <div className="mgmt-table-wrap">
                <table className="mgmt-table expenses-table">
                  <thead>
                    <tr>
                      <th>Expense</th>
                      <th>Category</th>
                      <th>Date</th>
                      <th>Payment</th>
                      <th className="align-right">Amount</th>
                      <th className="align-right">
                        <span className="visually-hidden">Actions</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {pageExpenses.map((expense) => (
                      <tr key={expense.id}>
                        <td>
                          <strong className="expense-title">{expense.description}</strong>
                          {expense.paidTo && <div className="mgmt-subtext">Paid to {expense.paidTo}</div>}
                        </td>
                        <td>
                          <span className={`mgmt-badge ${CATEGORY_TONES[expense.category] || "grey"}`}>{expense.category}</span>
                        </td>
                        <td className="mgmt-nowrap mgmt-muted">{formatDate(expense.date)}</td>
                        <td className="mgmt-nowrap mgmt-muted">{expense.payment}</td>
                        <td className="align-right mgmt-amount">{formatCedi(expense.amount)}</td>
                        <td>
                          <div className="mgmt-row-actions">
                            <button
                              type="button"
                              className="mgmt-icon-btn danger"
                              onClick={() => setExpenseToDelete(expense)}
                              aria-label={`Delete ${expense.description}`}
                              title="Delete"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pagination
                page={currentPage}
                totalPages={totalPages}
                totalItems={filteredExpenses.length}
                pageSize={PAGE_SIZE}
                onPageChange={setPage}
                itemLabel="expenses"
              />
            </>
          )}
        </section>

        <aside className="mgmt-panel">
          <div className="mgmt-panel-heading">
            <div>
              <h2>Where the money went</h2>
              <p>Spending by category this month</p>
            </div>
          </div>

          {stats.breakdown.length === 0 ? (
            <EmptyState icon={Wallet} title="No spending yet this month" />
          ) : (
            <ul className="expense-breakdown">
              {stats.breakdown.map((item) => {
                const share = (item.amount / stats.total) * 100;
                const tone = CATEGORY_TONES[item.name] || "grey";
                return (
                  <li key={item.name}>
                    <div className="expense-breakdown-row">
                      <span>{item.name}</span>
                      <strong>{formatCedi(item.amount, 0)}</strong>
                    </div>
                    <div className={`mgmt-progress ${tone}`} role="img" aria-label={`${share.toFixed(0)}% of this month's spending`}>
                      <span style={{ width: `${share}%` }} />
                    </div>
                    <small>{share.toFixed(0)}% of total</small>
                  </li>
                );
              })}
            </ul>
          )}
        </aside>
      </div>

      {form && (
        <ManagementModal
          title="Add an expense"
          description="Record money spent on running your business."
          onClose={() => setForm(null)}
          footer={
            <>
              <button type="button" className="mgmt-btn mgmt-btn-secondary" onClick={() => setForm(null)}>
                Cancel
              </button>
              <button type="submit" form="expense-form" className="mgmt-btn mgmt-btn-primary">
                Add expense
              </button>
            </>
          }
        >
          <form id="expense-form" className="mgmt-form-grid" onSubmit={handleSubmit} noValidate>
            {field(
              "description",
              "Description",
              <input
                id="expense-description"
                value={form.description}
                onChange={(event) => updateField("description", event.target.value)}
                placeholder="e.g. ECG prepaid electricity"
              />,
            )}
            {field(
              "category",
              "Category",
              <select id="expense-category" value={form.category} onChange={(event) => updateField("category", event.target.value)}>
                {EXPENSE_CATEGORIES.map((option) => (
                  <option key={option}>{option}</option>
                ))}
              </select>,
            )}
            {field(
              "amount",
              "Amount (GH₵)",
              <input
                id="expense-amount"
                type="number"
                min="0"
                step="0.01"
                inputMode="decimal"
                value={form.amount}
                onChange={(event) => updateField("amount", event.target.value)}
                placeholder="0.00"
              />,
            )}
            {field(
              "date",
              "Date",
              <input
                id="expense-date"
                type="date"
                max={todayISO()}
                value={form.date}
                onChange={(event) => updateField("date", event.target.value)}
              />,
            )}
            {field(
              "payment",
              "Paid with",
              <select id="expense-payment" value={form.payment} onChange={(event) => updateField("payment", event.target.value)}>
                {PAYMENT_METHODS.map((option) => (
                  <option key={option}>{option}</option>
                ))}
              </select>,
            )}
            <div className="mgmt-field full">
              <label htmlFor="expense-paidTo">
                Paid to <span>(optional)</span>
              </label>
              <input
                id="expense-paidTo"
                value={form.paidTo}
                onChange={(event) => updateField("paidTo", event.target.value)}
                placeholder="e.g. ECG, landlord, supplier"
              />
            </div>
          </form>
        </ManagementModal>
      )}

      {expenseToDelete && (
        <ManagementModal
          size="small"
          title="Delete expense?"
          onClose={() => setExpenseToDelete(null)}
          footer={
            <>
              <button type="button" className="mgmt-btn mgmt-btn-secondary" onClick={() => setExpenseToDelete(null)}>
                Cancel
              </button>
              <button type="button" className="mgmt-btn mgmt-btn-danger" onClick={confirmDelete}>
                <Trash2 size={15} /> Delete
              </button>
            </>
          }
        >
          <p>
            <strong>{expenseToDelete.description}</strong> ({formatCedi(expenseToDelete.amount)} on{" "}
            {formatDate(expenseToDelete.date)}) will be removed and will no longer appear in your reports.
          </p>
        </ManagementModal>
      )}

      <Toast feedback={feedback} />
    </div>
  );
}

export default Expenses;
