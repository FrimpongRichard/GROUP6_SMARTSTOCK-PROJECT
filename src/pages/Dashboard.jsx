import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Package,
  ShoppingCart,
  Wallet,
  AlertTriangle,
  ArrowUpRight,
  TrendingUp,
  MoreHorizontal,
  Plus,
  ArrowRight,
  Boxes,
  Clock,
  Check,
  ChevronDown,
} from "lucide-react";
import "./Dashboard.css";

const stats = [
  {
    title: "Total Products",
    value: "248",
    change: "+12.5%",
    description: "Compared to last month",
    icon: Package,
    type: "green",
    positive: true,
    path: "/products",
  },
  {
    title: "Total Sales",
    value: "GH₵ 8,450",
    change: "+8.2%",
    description: "Compared to last month",
    icon: ShoppingCart,
    type: "purple",
    positive: true,
    path: "/sales",
  },
  {
    title: "Total Expenses",
    value: "GH₵ 2,180",
    change: "-3.4%",
    description: "Compared to last month",
    icon: Wallet,
    type: "orange",
    positive: true,
    path: "/expenses",
  },
  {
    title: "Low Stock Items",
    value: "08",
    change: "Needs attention",
    description: "Products running low",
    icon: AlertTriangle,
    type: "red",
    positive: false,
    path: "/inventory",
  },
];

const sales = [
  {
    name: "Wireless Headphones",
    category: "Electronics",
    amount: "GH₵ 450",
    status: "Completed",
    initial: "W",
  },
  {
    name: "Travel Backpack",
    category: "Accessories",
    amount: "GH₵ 280",
    status: "Completed",
    initial: "T",
  },
  {
    name: "Smart Watch",
    category: "Electronics",
    amount: "GH₵ 650",
    status: "Pending",
    initial: "S",
  },
  {
    name: "Bluetooth Speaker",
    category: "Electronics",
    amount: "GH₵ 320",
    status: "Completed",
    initial: "B",
  },
];

const lowStock = [
  { name: "Travel Backpack", category: "Accessories", stock: 4, threshold: 10 },
  { name: "USB-C Charger", category: "Electronics", stock: 6, threshold: 15 },
  { name: "Wireless Mouse", category: "Accessories", stock: 3, threshold: 12 },
];

const chartValues = [35, 48, 42, 65, 52, 75, 58, 83, 67, 90, 72, 96];
const dateOptions = [
  "Today",
  "Last 7 days",
  "Last 30 days",
  "Last 90 days",
  "This month",
  "Last month",
];

function Dashboard() {
  const navigate = useNavigate();
  const [dateRange, setDateRange] = useState("Last 30 days");
  const [dateOpen, setDateOpen] = useState(false);
  const [cardMenu, setCardMenu] = useState(null);
  const [salesMenuOpen, setSalesMenuOpen] = useState(false);
  const [chartVisible, setChartVisible] = useState(false);
  const [chartPoint, setChartPoint] = useState(null);
  const [feedback, setFeedback] = useState("");
  const dateRef = useRef(null);
  const chartRef = useRef(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setChartVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "100px" },
    );
    if (chartRef.current) observer.observe(chartRef.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const closeMenus = (event) => {
      if (dateRef.current && !dateRef.current.contains(event.target))
        setDateOpen(false);
    };
    const closeOnEscape = (event) => {
      if (event.key === "Escape") {
        setDateOpen(false);
        setCardMenu(null);
        setSalesMenuOpen(false);
      }
    };
    document.addEventListener("pointerdown", closeMenus);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeMenus);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, []);

  const showFeedback = (message) => {
    setFeedback(message);
    window.setTimeout(() => setFeedback(""), 2600);
  };

  return (
    <div className="dashboard-page">
      <div className="page-heading">
        <div>
          <span className="page-eyebrow">OVERVIEW</span>
          <h1>Dashboard</h1>
          <p>Here's what's happening with your business today.</p>
        </div>

        <div className="dashboard-date-wrap" ref={dateRef}>
          <button
            className="dashboard-date"
            type="button"
            aria-expanded={dateOpen}
            onClick={() => setDateOpen((open) => !open)}
          >
            <Clock size={15} />
            {dateRange}
            <ChevronDown size={13} />
          </button>
          {dateOpen && (
            <div className="dashboard-popover date-popover">
              {dateOptions.map((option) => (
                <button
                  key={option}
                  type="button"
                  aria-pressed={dateRange === option}
                  onClick={() => {
                    setDateRange(option);
                    setDateOpen(false);
                  }}
                >
                  {option}
                  {dateRange === option && <Check size={14} />}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="dashboard-demo-notice">
        <span />
        Demonstration dashboard · All figures are sample data
      </div>

      <section className="dashboard-stats">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div className="overview-card" key={stat.title}>
              <div className="overview-card-top">
                <div className={`overview-icon ${stat.type}`}>
                  <Icon size={19} />
                </div>
                <div className="dashboard-menu-wrap">
                  <button
                    type="button"
                    aria-label={`More options for ${stat.title}`}
                    aria-expanded={cardMenu === stat.title}
                    onClick={() =>
                      setCardMenu((current) =>
                        current === stat.title ? null : stat.title,
                      )
                    }
                  >
                    <MoreHorizontal size={19} />
                  </button>
                  {cardMenu === stat.title && (
                    <div className="dashboard-popover dashboard-card-menu">
                      <button
                        type="button"
                        onClick={() => {
                          navigate(stat.path);
                          setCardMenu(null);
                        }}
                      >
                        Open {stat.title}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          showFeedback("These figures are demonstration data.");
                          setCardMenu(null);
                        }}
                      >
                        About this figure
                      </button>
                    </div>
                  )}
                </div>
              </div>
              <span className="overview-title">{stat.title}</span>
              <strong className="overview-value">{stat.value}</strong>
              <div className="overview-footer">
                <span className={stat.positive ? "positive" : "attention"}>
                  {stat.positive ? (
                    <ArrowUpRight size={13} />
                  ) : (
                    <AlertTriangle size={13} />
                  )}
                  {stat.change}
                </span>
                <small>{stat.description}</small>
              </div>
            </div>
          );
        })}
      </section>

      <section className="dashboard-middle">
        <div className="dashboard-panel sales-panel">
          <div className="panel-heading">
            <div>
              <h2>Sales Overview</h2>
              <p>Track your business sales performance</p>
            </div>
            <div className="dashboard-menu-wrap sales-panel-menu-wrap">
              <button
                className="panel-menu"
                type="button"
                aria-label="Sales overview options"
                aria-expanded={salesMenuOpen}
                onClick={() => setSalesMenuOpen((open) => !open)}
              >
                <MoreHorizontal size={19} />
              </button>
              {salesMenuOpen && (
                <div className="dashboard-popover dashboard-card-menu sales-overview-menu">
                  <button
                    type="button"
                    onClick={() => {
                      navigate("/sales");
                      setSalesMenuOpen(false);
                    }}
                  >
                    View sales records
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      navigate("/reports");
                      setSalesMenuOpen(false);
                    }}
                  >
                    View sales reports
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      showFeedback("Sales overview figures are sample data.");
                      setSalesMenuOpen(false);
                    }}
                  >
                    About this chart
                  </button>
                </div>
              )}
            </div>
          </div>
          <div className="sales-summary">
            <div>
              <span>Total Revenue</span>
              <strong>GH₵ 8,450.00</strong>
            </div>
            <div className="revenue-growth">
              <TrendingUp size={15} />
              8.2%
            </div>
          </div>
          <div className="sales-chart dashboard-chart-lazy" ref={chartRef}>
            <div className="chart-y-labels">
              <span>10k</span>
              <span>7.5k</span>
              <span>5k</span>
              <span>2.5k</span>
              <span>0</span>
            </div>
            <div className="sales-chart-area">
              {chartVisible ? (
                <>
                  <div className="sales-chart-guides">
                    {Array.from({ length: 5 }).map((_, index) => (
                      <span key={index} />
                    ))}
                  </div>
                  <div className="sales-chart-bars">
                    {chartValues.map((value, index) => (
                      <button
                        className="chart-bar-button"
                        type="button"
                        key={index}
                        aria-label={`Demo sales chart point ${index + 1}: ${value} percent`}
                        onMouseEnter={() => setChartPoint(index)}
                        onMouseLeave={() => setChartPoint(null)}
                        onFocus={() => setChartPoint(index)}
                        onBlur={() => setChartPoint(null)}
                      >
                        <span
                          className="sales-chart-bar"
                          style={{ height: `${value}%` }}
                        />
                        {chartPoint === index && (
                          <span className="chart-tooltip">
                            Period {index + 1}: {value}%
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                </>
              ) : (
                <div className="dashboard-chart-placeholder">
                  Chart loads as you scroll into view
                </div>
              )}
            </div>
          </div>
          <div className="chart-x-labels">
            <span>Week 1</span>
            <span>Week 2</span>
            <span>Week 3</span>
            <span>Week 4</span>
          </div>
        </div>

        <div className="dashboard-panel inventory-panel">
          <div className="panel-heading">
            <div>
              <h2>Inventory Summary</h2>
              <p>Current stock distribution</p>
            </div>
            <button
              className="panel-menu"
              type="button"
              aria-label="Inventory options"
              onClick={() => navigate("/inventory")}
            >
              <MoreHorizontal size={19} />
            </button>
          </div>
          <div className="inventory-visual">
            <div className="inventory-donut">
              <div className="donut-center">
                <strong>248</strong>
                <span>Products</span>
              </div>
            </div>
          </div>
          <div className="inventory-legend">
            <div>
              <span className="legend-dot available" />
              <span>In stock</span>
              <strong>198</strong>
            </div>
            <div>
              <span className="legend-dot low-stock" />
              <span>Low stock</span>
              <strong>32</strong>
            </div>
            <div>
              <span className="legend-dot out-stock" />
              <span>Out of stock</span>
              <strong>18</strong>
            </div>
          </div>
        </div>
      </section>

      <section className="dashboard-bottom">
        <div className="dashboard-panel recent-panel">
          <div className="panel-heading">
            <div>
              <h2>Recent Sales</h2>
              <p>Your latest business transactions</p>
            </div>
            <button
              className="view-all"
              type="button"
              onClick={() => navigate("/sales")}
            >
              View all <ArrowRight size={14} />
            </button>
          </div>
          <div className="sales-table-wrapper">
            <table className="sales-table">
              <thead>
                <tr>
                  <th>PRODUCT</th>
                  <th>AMOUNT</th>
                  <th>STATUS</th>
                </tr>
              </thead>
              <tbody>
                {sales.map((sale) => (
                  <tr key={sale.name}>
                    <td>
                      <div className="sale-product">
                        <div className="sale-product-icon">{sale.initial}</div>
                        <div>
                          <strong>{sale.name}</strong>
                          <small>{sale.category}</small>
                        </div>
                      </div>
                    </td>
                    <td className="sale-amount">{sale.amount}</td>
                    <td>
                      <span
                        className={`sale-status ${sale.status.toLowerCase()}`}
                      >
                        {sale.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="dashboard-panel low-stock-panel">
          <div className="panel-heading">
            <div>
              <h2>Low Stock Alerts</h2>
              <p>Products that need attention</p>
            </div>
            <div className="alert-heading-icon">
              <AlertTriangle size={17} />
            </div>
          </div>
          <div className="low-stock-list">
            {lowStock.map((product) => (
              <div className="low-stock-item" key={product.name}>
                <div className="low-stock-product-icon">
                  <Boxes size={17} />
                </div>
                <div className="low-stock-product">
                  <strong>{product.name}</strong>
                  <small>{product.category}</small>
                </div>
                <div className="stock-quantity">
                  <strong>{product.stock}</strong>
                  <small>of {product.threshold}</small>
                </div>
              </div>
            ))}
          </div>
          <button
            className="low-stock-action"
            type="button"
            onClick={() => navigate("/inventory")}
          >
            View inventory <ArrowRight size={14} />
          </button>
        </div>
      </section>

      <section className="dashboard-quick-actions">
        <div>
          <h2>Quick Actions</h2>
          <p>Manage your business faster.</p>
        </div>
        <div className="quick-action-buttons">
          <button type="button" onClick={() => navigate("/products")}>
            <Plus size={16} />
            Add Product
          </button>
          <button type="button" onClick={() => navigate("/sales")}>
            <ShoppingCart size={16} />
            Record Sale
          </button>
          <button type="button" onClick={() => navigate("/inventory")}>
            <Package size={16} />
            Update Stock
          </button>
        </div>
      </section>

      {feedback && (
        <div className="dashboard-inline-feedback" role="status">
          {feedback}
        </div>
      )}
    </div>
  );
}

export default Dashboard;
