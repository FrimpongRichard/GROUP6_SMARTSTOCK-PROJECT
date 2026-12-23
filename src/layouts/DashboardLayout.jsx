import { useEffect, useRef, useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
  LayoutDashboard,
  Package,
  Boxes,
  ShoppingCart,
  Receipt,
  BarChart3,
  Settings,
  Bell,
  Search,
  Menu,
  X,
  LogOut,
  ChevronDown,
  Sun,
  Moon,
  UserRound,
  Building2,
  Check,
  AlertTriangle,
  CircleDollarSign,
  ClipboardList,
} from "lucide-react";
import "./DashboardLayout.css";

const navigation = [
  {
    title: "OVERVIEW",
    items: [{ name: "Dashboard", path: "/dashboard", icon: LayoutDashboard }],
  },
  {
    title: "MANAGEMENT",
    items: [
      { name: "Products", path: "/products", icon: Package },
      { name: "Inventory", path: "/inventory", icon: Boxes },
      { name: "Sales", path: "/sales", icon: ShoppingCart },
      { name: "Expenses", path: "/expenses", icon: Receipt },
    ],
  },
  {
    title: "INSIGHTS",
    items: [{ name: "Reports", path: "/reports", icon: BarChart3 }],
  },
];

const initialNotifications = [
  {
    id: 1,
    title: "Low stock needs attention",
    detail: "Some products are below their recommended stock level.",
    time: "Demo notification",
    read: false,
    icon: AlertTriangle,
  },
  {
    id: 2,
    title: "Review recent sales",
    detail: "Check your latest transactions in the Sales section.",
    time: "Demo notification",
    read: false,
    icon: CircleDollarSign,
  },
  {
    id: 3,
    title: "Inventory reminder",
    detail: "Keep your stock quantities up to date.",
    time: "Demo notification",
    read: true,
    icon: ClipboardList,
  },
];

function DashboardLayout() {
  const { user, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [theme, setTheme] = useState(
    () => localStorage.getItem("smartstock-theme") || "dark",
  );
  const [activePopover, setActivePopover] = useState(null);
  const [notifications, setNotifications] = useState(initialNotifications);
  const [searchValue, setSearchValue] = useState("");
  const searchRef = useRef(null);
  const layoutRef = useRef(null);
  const navigate = useNavigate();

  const unreadCount = notifications.filter((item) => !item.read).length;

  useEffect(() => {
    localStorage.setItem("smartstock-theme", theme);
    const pageBackground = theme === "light" ? "#f4f8f4" : "#101411";
    document.documentElement.style.backgroundColor = pageBackground;
    document.body.style.backgroundColor = pageBackground;
  }, [theme]);

  useEffect(() => {
    const handlePointerDown = (event) => {
      if (layoutRef.current && !layoutRef.current.contains(event.target)) {
        setActivePopover(null);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setActivePopover(null);
        setSidebarOpen(false);
      }
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const togglePopover = (name) => {
    setActivePopover((current) => (current === name ? null : name));
  };

  const markAllRead = () => {
    setNotifications((current) =>
      current.map((item) => ({ ...item, read: true })),
    );
  };

  const markNotificationRead = (id) => {
    setNotifications((current) =>
      current.map((item) => (item.id === id ? { ...item, read: true } : item)),
    );
  };

  const handleSearch = (event) => {
    event.preventDefault();
    const query = searchValue.trim().toLowerCase();
    const match = navigation
      .flatMap((group) => group.items)
      .find((item) => item.name.toLowerCase().includes(query));
    if (match) {
      navigate(match.path);
      setSearchValue("");
      setActivePopover(null);
    }
  };

  const toggleTheme = () =>
    setTheme((current) => (current === "dark" ? "light" : "dark"));

  return (
    <div className="app-layout" data-theme={theme} ref={layoutRef}>
      <aside className={`app-sidebar ${sidebarOpen ? "sidebar-open" : ""}`}>
        <div className="app-brand">
          <div className="brand-mark">
            <Boxes size={23} />
          </div>
          <span>SmartStock</span>
          <button
            className="sidebar-close"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close navigation"
          >
            <X size={20} />
          </button>
        </div>

        <div className="workspace-menu-anchor">
          <button
            type="button"
            className="workspace-switcher"
            aria-expanded={activePopover === "workspace"}
            onClick={() => togglePopover("workspace")}
          >
            <div className="workspace-avatar">S</div>
            <div className="workspace-info">
              <strong>My Business</strong>
              <small>Business workspace</small>
            </div>
            <ChevronDown size={15} />
          </button>

          {activePopover === "workspace" && (
            <div className="topbar-popover workspace-popover">
              <div className="topbar-popover-heading">
                <strong>My Business</strong>
                <small>Current workspace · Demo</small>
              </div>
              <div className="workspace-current">
                <span className="workspace-current-mark">S</span>
                <span>
                  <strong>My Business</strong>
                  <small>Active workspace</small>
                </span>
                <Check size={15} />
              </div>
              <button
                type="button"
                onClick={() => {
                  navigate("/settings");
                  setActivePopover(null);
                  setSidebarOpen(false);
                }}
              >
                <Building2 size={15} /> Manage business
              </button>
              <div className="popover-muted">
                You can add workspace switching when your account supports
                multiple businesses.
              </div>
            </div>
          )}
        </div>

        <nav className="sidebar-navigation">
          {navigation.map((group) => (
            <div className="nav-group" key={group.title}>
              <span className="nav-group-title">{group.title}</span>
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    end
                    onClick={() => setSidebarOpen(false)}
                    className={({ isActive }) =>
                      `sidebar-link ${isActive ? "active" : ""}`
                    }
                  >
                    <Icon size={18} />
                    <span>{item.name}</span>
                  </NavLink>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <NavLink
            to="/settings"
            className={({ isActive }) =>
              `sidebar-link ${isActive ? "active" : ""}`
            }
            onClick={() => setSidebarOpen(false)}
          >
            <Settings size={18} />
            <span>Settings</span>
          </NavLink>
          <button className="sidebar-user" onClick={() => { logout(); navigate("/login"); }} style={{ cursor: "pointer", border: "none", background: "none", width: "100%", textAlign: "left" }}>
            <div className="user-avatar">{user?.email?.[0]?.toUpperCase() || "U"}</div>
            <div className="user-details">
              <strong>{user?.email || "User"}</strong>
              <small>Sign out</small>
            </div>
            <LogOut size={17} />
          </button>
        </div>
      </aside>

      {sidebarOpen && (
        <button
          className="sidebar-overlay"
          aria-label="Close navigation"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <div className="app-main">
        <header className="app-topbar">
          <button
            className="sidebar-toggle"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open navigation"
          >
            <Menu size={21} />
          </button>

          <form className="topbar-search" onSubmit={handleSearch}>
            <Search size={17} />
            <input
              ref={searchRef}
              type="search"
              placeholder="Search pages..."
              aria-label="Search pages"
              value={searchValue}
              onChange={(event) => setSearchValue(event.target.value)}
            />
            <span>Ctrl K</span>
          </form>

          <div className="topbar-actions">
            <button
              type="button"
              className="topbar-theme-toggle"
              onClick={toggleTheme}
              aria-label={
                theme === "dark"
                  ? "Switch to light mode"
                  : "Switch to dark mode"
              }
              aria-pressed={theme === "light"}
              title={
                theme === "dark"
                  ? "Switch to light mode"
                  : "Switch to dark mode"
              }
            >
              {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
            </button>

            <div className="topbar-menu-anchor">
              <button
                type="button"
                className="notification-button"
                aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ""}`}
                aria-expanded={activePopover === "notifications"}
                onClick={() => togglePopover("notifications")}
              >
                <Bell size={19} />
                {unreadCount > 0 && (
                  <span className="notification-count">{unreadCount}</span>
                )}
              </button>
              {activePopover === "notifications" && (
                <div className="topbar-popover notification-popover">
                  <div className="notification-header">
                    <strong>Notifications</strong>
                    {unreadCount > 0 && (
                      <button type="button" onClick={markAllRead}>
                        Mark all as read
                      </button>
                    )}
                  </div>
                  {notifications.length === 0 ? (
                    <div className="notification-empty">
                      You're all caught up.
                    </div>
                  ) : (
                    notifications.map((item) => {
                      const Icon = item.icon;
                      return (
                        <button
                          className="notification-item"
                          type="button"
                          key={item.id}
                          onClick={() => markNotificationRead(item.id)}
                        >
                          <span
                            className={`notification-indicator ${item.read ? "read" : ""}`}
                          />
                          <span className="notification-copy">
                            <strong>{item.title}</strong>
                            <small>{item.detail}</small>
                            <small>
                              {item.time}
                              {item.read
                                ? " · Read"
                                : " · Click to mark as read"}
                            </small>
                          </span>
                          <Icon size={15} />
                        </button>
                      );
                    })
                  )}
                </div>
              )}
            </div>

            <div className="topbar-divider" />

            <div className="topbar-menu-anchor">
              <button
                type="button"
                className="topbar-profile"
                aria-expanded={activePopover === "profile"}
                onClick={() => togglePopover("profile")}
              >
                <div className="user-avatar">U</div>
                <div className="topbar-user-info">
                  <strong>Business Owner</strong>
                  <small>Administrator</small>
                </div>
                <ChevronDown size={15} />
              </button>
              {activePopover === "profile" && (
                <div className="topbar-popover profile-popover">
                  <div className="topbar-popover-heading">
                    <strong>Business Owner</strong>
                    <small>Administrator · Demo account</small>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      navigate("/settings");
                      setActivePopover(null);
                    }}
                  >
                    <UserRound size={15} /> Account & business settings
                  </button>
                  <div className="popover-muted">
                    Manage your account and business details from Settings.
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="app-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default DashboardLayout;
