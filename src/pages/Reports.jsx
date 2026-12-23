import { useMemo, useState } from "react";
import {
  CircleDollarSign,
  TrendingUp,
  Wallet,
  PiggyBank,
  Download,
  Printer,
  BarChart3,
  Smartphone,
  Banknote,
  CreditCard,
} from "lucide-react";
import { useSmartStock } from "../context/useSmartStock";
import StatCard from "../components/management/StatCard";
import EmptyState from "../components/management/EmptyState";
import Toast from "../components/management/Toast";
import { useFeedback } from "../components/management/useFeedback";
import { PAYMENT_METHODS } from "../data/sampleData";
import {
  formatCedi,
  formatCompact,
  isMonthToDate,
  isPreviousMonthToDate,
  monthKey,
  monthLabel,
  percentChange,
  recentMonthKeys,
  todayISO,
} from "../utils/format";
import "./Management.css";
import "./Reports.css";

const PERIODS = [
  { value: "this-month", label: "This month", months: 1 },
  { value: "3-months", label: "Last 3 months", months: 3 },
  { value: "6-months", label: "Last 6 months", months: 6 },
];

const TREND_MONTHS = 6;

const DONUT_COLOURS = ["#5fc48a", "#a77be5", "#e0a85e", "#e0776d", "#5aa9d6", "#c9c35a", "#8fa396", "#d87fb8"];

const PAYMENT_ICONS = { "Mobile Money": Smartphone, Cash: Banknote, Card: CreditCard };

function summarise(sales, expenses) {
  const revenue = sales.reduce((sum, sale) => sum + sale.total, 0);
  const costOfGoods = sales.reduce((sum, sale) => sum + (sale.unitCost ?? 0) * sale.quantity, 0);
  const spent = expenses.reduce((sum, expense) => sum + expense.amount, 0);
  const grossProfit = revenue - costOfGoods;
  const netProfit = grossProfit - spent;
  return {
    revenue,
    costOfGoods,
    expenses: spent,
    grossProfit,
    netProfit,
    grossMargin: revenue ? (grossProfit / revenue) * 100 : 0,
    netMargin: revenue ? (netProfit / revenue) * 100 : 0,
  };
}

// Round the chart's top value up to a tidy number, e.g. 9,340 -> 10,000.
function niceMax(value) {
  if (value <= 0) return 1000;
  const step = 10 ** Math.floor(Math.log10(value));
  return Math.ceil(value / step) * step;
}

function changeProps(current, previous, lowerIsBetter = false) {
  const change = percentChange(current, previous);
  if (change === null) return { change: null, trend: "neutral" };
  const good = lowerIsBetter ? change <= 0 : change >= 0;
  return {
    change: `${change >= 0 ? "+" : ""}${change.toFixed(1)}%`,
    trend: good ? "positive" : "negative",
  };
}

function Reports() {
  const { sales, expenses } = useSmartStock();
  const [period, setPeriod] = useState("this-month");
  const [hoveredMonth, setHoveredMonth] = useState(null);
  const [feedback, showFeedback] = useFeedback();

  const completedSales = useMemo(() => sales.filter((sale) => sale.status === "Completed"), [sales]);

  const report = useMemo(() => {
    const selected = PERIODS.find((option) => option.value === period);
    const today = new Date();

    let inPeriod;
    let inPreviousPeriod;
    if (selected.value === "this-month") {
      // Month to date vs the same days last month, so the comparison is fair.
      inPeriod = (date) => isMonthToDate(date, today);
      inPreviousPeriod = (date) => isPreviousMonthToDate(date, today);
    } else {
      const months = recentMonthKeys(selected.months * 2, today);
      const current = new Set(months.slice(selected.months));
      const previous = new Set(months.slice(0, selected.months));
      inPeriod = (date) => current.has(monthKey(date));
      inPreviousPeriod = (date) => previous.has(monthKey(date));
    }

    const periodSales = completedSales.filter((sale) => inPeriod(sale.date));
    const periodExpenses = expenses.filter((expense) => inPeriod(expense.date));
    const current = summarise(periodSales, periodExpenses);
    const previous = summarise(
      completedSales.filter((sale) => inPreviousPeriod(sale.date)),
      expenses.filter((expense) => inPreviousPeriod(expense.date)),
    );

    // Best-selling products by revenue
    const productTotals = {};
    periodSales.forEach((sale) => {
      const entry = productTotals[sale.productName] || { name: sale.productName, revenue: 0, units: 0 };
      entry.revenue += sale.total;
      entry.units += sale.quantity;
      productTotals[sale.productName] = entry;
    });
    const topProducts = Object.values(productTotals)
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5);

    // Spending by category
    const categoryTotals = {};
    periodExpenses.forEach((expense) => {
      categoryTotals[expense.category] = (categoryTotals[expense.category] || 0) + expense.amount;
    });
    const expenseBreakdown = Object.entries(categoryTotals)
      .map(([name, amount]) => ({ name, amount }))
      .sort((a, b) => b.amount - a.amount)
      .map((item, index) => ({ ...item, colour: DONUT_COLOURS[index % DONUT_COLOURS.length] }));

    // Revenue by payment method
    const paymentBreakdown = PAYMENT_METHODS.map((method) => {
      const methodSales = periodSales.filter((sale) => sale.payment === method);
      return {
        method,
        count: methodSales.length,
        amount: methodSales.reduce((sum, sale) => sum + sale.total, 0),
      };
    });

    return {
      label: selected.label,
      current,
      previous,
      salesCount: periodSales.length,
      topProducts,
      expenseBreakdown,
      paymentBreakdown,
    };
  }, [period, completedSales, expenses]);

  const monthly = useMemo(
    () =>
      recentMonthKeys(TREND_MONTHS).map((key) => ({
        key,
        ...summarise(
          completedSales.filter((sale) => monthKey(sale.date) === key),
          expenses.filter((expense) => monthKey(expense.date) === key),
        ),
      })),
    [completedSales, expenses],
  );

  const monthlyTotals = summarise(
    completedSales.filter((sale) => monthly.some((month) => month.key === monthKey(sale.date))),
    expenses.filter((expense) => monthly.some((month) => month.key === monthKey(expense.date))),
  );

  const chartMax = niceMax(Math.max(...monthly.flatMap((month) => [month.revenue, month.expenses + month.costOfGoods])));
  const chartTicks = [1, 0.75, 0.5, 0.25, 0].map((fraction) => chartMax * fraction);

  const { current, previous } = report;
  const expenseTotal = report.expenseBreakdown.reduce((sum, item) => sum + item.amount, 0);
  const paymentTotal = report.paymentBreakdown.reduce((sum, item) => sum + item.amount, 0);
  const topRevenue = report.topProducts[0]?.revenue || 1;

  let donutStart = 0;
  const donutGradient = report.expenseBreakdown.length
    ? `conic-gradient(${report.expenseBreakdown
        .map((item) => {
          const end = donutStart + (item.amount / expenseTotal) * 360;
          const segment = `${item.colour} ${donutStart}deg ${end}deg`;
          donutStart = end;
          return segment;
        })
        .join(", ")})`
    : undefined;

  const exportCsv = () => {
    const header = ["Month", "Revenue (GHS)", "Cost of goods (GHS)", "Gross profit (GHS)", "Expenses (GHS)", "Net profit (GHS)", "Net margin (%)"];
    const row = (label, values) => [
      label,
      values.revenue.toFixed(2),
      values.costOfGoods.toFixed(2),
      values.grossProfit.toFixed(2),
      values.expenses.toFixed(2),
      values.netProfit.toFixed(2),
      values.netMargin.toFixed(1),
    ];
    const rows = [header, ...monthly.map((month) => row(monthLabel(month.key, true), month)), row("Total", monthlyTotals)];
    const csv = rows.map((cells) => cells.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")).join("\n");

    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `smartstock-report-${todayISO()}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    showFeedback("Monthly summary downloaded as a CSV file.");
  };

  const comparisonNote = period === "this-month" ? "vs same days last month" : "vs previous period";

  return (
    <div className="mgmt-page reports-page">
      <div className="mgmt-heading">
        <div>
          <span className="mgmt-eyebrow">INSIGHTS</span>
          <h1>Reports</h1>
          <p>See how your business is performing: sales, costs and profit.</p>
        </div>
        <div className="mgmt-heading-actions reports-actions">
          <select className="mgmt-select" aria-label="Report period" value={period} onChange={(event) => setPeriod(event.target.value)}>
            {PERIODS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <button type="button" className="mgmt-btn mgmt-btn-secondary" onClick={exportCsv}>
            <Download size={15} /> Export CSV
          </button>
          <button type="button" className="mgmt-btn mgmt-btn-secondary" onClick={() => window.print()}>
            <Printer size={15} /> Print
          </button>
        </div>
      </div>

      <div className="mgmt-demo-notice">
        <span />
        Demonstration data · Only completed sales count towards revenue
      </div>

      <section className="mgmt-stats">
        <StatCard
          icon={CircleDollarSign}
          tone="green"
          label="Revenue"
          value={formatCedi(current.revenue, 0)}
          {...changeProps(current.revenue, previous.revenue)}
          note={`${report.salesCount} completed sales`}
        />
        <StatCard
          icon={TrendingUp}
          tone="purple"
          label="Gross profit"
          value={formatCedi(current.grossProfit, 0)}
          {...changeProps(current.grossProfit, previous.grossProfit)}
          note={`${current.grossMargin.toFixed(1)}% margin`}
        />
        <StatCard
          icon={Wallet}
          tone="orange"
          label="Operating expenses"
          value={formatCedi(current.expenses, 0)}
          {...changeProps(current.expenses, previous.expenses, true)}
          note={comparisonNote}
        />
        <StatCard
          icon={PiggyBank}
          tone={current.netProfit >= 0 ? "green" : "red"}
          label="Net profit"
          value={formatCedi(current.netProfit, 0)}
          {...changeProps(current.netProfit, previous.netProfit)}
          note={`${current.netMargin.toFixed(1)}% of revenue`}
        />
      </section>

      <section className="mgmt-panel reports-trend">
        <div className="mgmt-panel-heading">
          <div>
            <h2>Revenue vs total costs</h2>
            <p>Last {TREND_MONTHS} months · costs include cost of goods sold and operating expenses</p>
          </div>
          <div className="reports-legend">
            <span>
              <i className="legend-swatch revenue" /> Revenue
            </span>
            <span>
              <i className="legend-swatch costs" /> Total costs
            </span>
          </div>
        </div>

        <div className="reports-chart">
          <div className="reports-chart-y" aria-hidden="true">
            {chartTicks.map((tick) => (
              <span key={tick}>{formatCompact(tick)}</span>
            ))}
          </div>
          <div className="reports-chart-area">
            <div className="reports-chart-guides" aria-hidden="true">
              {chartTicks.map((tick) => (
                <span key={tick} />
              ))}
            </div>
            <div className="reports-chart-groups">
              {monthly.map((month) => {
                const costs = month.costOfGoods + month.expenses;
                return (
                  <button
                    type="button"
                    key={month.key}
                    className="reports-chart-group"
                    onMouseEnter={() => setHoveredMonth(month.key)}
                    onMouseLeave={() => setHoveredMonth(null)}
                    onFocus={() => setHoveredMonth(month.key)}
                    onBlur={() => setHoveredMonth(null)}
                    aria-label={`${monthLabel(month.key, true)}: revenue ${formatCedi(month.revenue)}, total costs ${formatCedi(costs)}, net profit ${formatCedi(month.netProfit)}`}
                  >
                    <span className="reports-bar revenue" style={{ height: `${(month.revenue / chartMax) * 100}%` }} />
                    <span className="reports-bar costs" style={{ height: `${(costs / chartMax) * 100}%` }} />
                    {hoveredMonth === month.key && (
                      <span className="reports-tooltip">
                        <strong>{monthLabel(month.key, true)}</strong>
                        <span>Revenue: {formatCedi(month.revenue, 0)}</span>
                        <span>Costs: {formatCedi(costs, 0)}</span>
                        <span>Net profit: {formatCedi(month.netProfit, 0)}</span>
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
        <div className="reports-chart-x" aria-hidden="true">
          {monthly.map((month) => (
            <span key={month.key}>{monthLabel(month.key)}</span>
          ))}
        </div>
      </section>

      <div className="reports-grid">
        <section className="mgmt-panel">
          <div className="mgmt-panel-heading">
            <div>
              <h2>Best-selling products</h2>
              <p>By revenue · {report.label.toLowerCase()}</p>
            </div>
          </div>
          {report.topProducts.length === 0 ? (
            <EmptyState icon={BarChart3} title="No sales in this period" />
          ) : (
            <ol className="reports-rank">
              {report.topProducts.map((product, index) => (
                <li key={product.name}>
                  <span className="reports-rank-number">{index + 1}</span>
                  <div className="reports-rank-body">
                    <div className="reports-rank-row">
                      <strong>{product.name}</strong>
                      <span>{formatCedi(product.revenue, 0)}</span>
                    </div>
                    <div className="mgmt-progress" aria-hidden="true">
                      <span style={{ width: `${(product.revenue / topRevenue) * 100}%` }} />
                    </div>
                    <small>
                      {product.units} unit{product.units === 1 ? "" : "s"} sold
                    </small>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>

        <section className="mgmt-panel">
          <div className="mgmt-panel-heading">
            <div>
              <h2>Expense breakdown</h2>
              <p>Operating expenses · {report.label.toLowerCase()}</p>
            </div>
          </div>
          {report.expenseBreakdown.length === 0 ? (
            <EmptyState icon={Wallet} title="No expenses in this period" />
          ) : (
            <div className="reports-donut-wrap">
              <div className="reports-donut" style={{ background: donutGradient }} role="img" aria-label="Expense breakdown chart">
                <div className="reports-donut-centre">
                  <strong>{formatCedi(expenseTotal, 0)}</strong>
                  <span>Total spent</span>
                </div>
              </div>
              <ul className="reports-donut-legend">
                {report.expenseBreakdown.map((item) => (
                  <li key={item.name}>
                    <i style={{ background: item.colour }} />
                    <span>{item.name}</span>
                    <strong>{((item.amount / expenseTotal) * 100).toFixed(0)}%</strong>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        <section className="mgmt-panel">
          <div className="mgmt-panel-heading">
            <div>
              <h2>How customers pay</h2>
              <p>Share of revenue · {report.label.toLowerCase()}</p>
            </div>
          </div>
          {paymentTotal === 0 ? (
            <EmptyState icon={CircleDollarSign} title="No payments in this period" />
          ) : (
            <ul className="reports-payments">
              {report.paymentBreakdown.map((item) => {
                const Icon = PAYMENT_ICONS[item.method];
                const share = (item.amount / paymentTotal) * 100;
                return (
                  <li key={item.method}>
                    <span className="reports-payment-icon">
                      <Icon size={16} />
                    </span>
                    <div className="reports-rank-body">
                      <div className="reports-rank-row">
                        <strong>{item.method}</strong>
                        <span>{share.toFixed(0)}%</span>
                      </div>
                      <div className="mgmt-progress purple" aria-hidden="true">
                        <span style={{ width: `${share}%` }} />
                      </div>
                      <small>
                        {item.count} sales · {formatCedi(item.amount, 0)}
                      </small>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      <section className="mgmt-panel">
        <div className="mgmt-panel-heading">
          <div>
            <h2>Monthly profit and loss</h2>
            <p>Last {TREND_MONTHS} months · this is the data included in the CSV export</p>
          </div>
        </div>
        <div className="mgmt-table-wrap">
          <table className="mgmt-table reports-table">
            <thead>
              <tr>
                <th>Month</th>
                <th className="align-right">Revenue</th>
                <th className="align-right">Cost of goods</th>
                <th className="align-right">Gross profit</th>
                <th className="align-right">Expenses</th>
                <th className="align-right">Net profit</th>
                <th className="align-right">Net margin</th>
              </tr>
            </thead>
            <tbody>
              {[...monthly].reverse().map((month) => (
                <tr key={month.key}>
                  <td className="mgmt-nowrap">
                    <strong>{monthLabel(month.key, true)}</strong>
                    {month.key === monthKey(todayISO()) && <div className="mgmt-subtext">Month to date</div>}
                  </td>
                  <td className="align-right mgmt-nowrap">{formatCedi(month.revenue)}</td>
                  <td className="align-right mgmt-nowrap mgmt-muted">{formatCedi(month.costOfGoods)}</td>
                  <td className="align-right mgmt-nowrap">{formatCedi(month.grossProfit)}</td>
                  <td className="align-right mgmt-nowrap mgmt-muted">{formatCedi(month.expenses)}</td>
                  <td className={`align-right mgmt-nowrap mgmt-amount ${month.netProfit < 0 ? "reports-loss" : "reports-profit"}`}>
                    {formatCedi(month.netProfit)}
                  </td>
                  <td className="align-right mgmt-muted">{month.netMargin.toFixed(1)}%</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td>Total</td>
                <td className="align-right mgmt-nowrap">{formatCedi(monthlyTotals.revenue)}</td>
                <td className="align-right mgmt-nowrap">{formatCedi(monthlyTotals.costOfGoods)}</td>
                <td className="align-right mgmt-nowrap">{formatCedi(monthlyTotals.grossProfit)}</td>
                <td className="align-right mgmt-nowrap">{formatCedi(monthlyTotals.expenses)}</td>
                <td className={`align-right mgmt-nowrap ${monthlyTotals.netProfit < 0 ? "reports-loss" : "reports-profit"}`}>
                  {formatCedi(monthlyTotals.netProfit)}
                </td>
                <td className="align-right">{monthlyTotals.netMargin.toFixed(1)}%</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </section>

      <Toast feedback={feedback} />
    </div>
  );
}

export default Reports;
