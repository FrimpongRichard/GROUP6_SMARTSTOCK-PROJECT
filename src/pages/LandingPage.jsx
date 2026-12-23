import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowRight,
  Bell,
  Boxes,
  Menu,
  Moon,
  Sun,
  TrendingUp,
  X,
} from "lucide-react";
import "../App.css";

function Logo() {
  return (
    <div className="logo logo-light">
      <svg
        className="logo-symbol"
        viewBox="0 0 44 44"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M7 13.5L22 5L37 13.5V30.5L22 39L7 30.5V13.5Z"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        <path
          d="M7.5 14L22 22.5L36.5 14"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        <path
          d="M22 22.5V38.5"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <path
          d="M14 27V22M20 30V22M26 25V18"
          stroke="currentColor"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        <path
          d="M25 18H31V24"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span>SmartStock</span>
    </div>
  );
}

function ShopHeroVisual() {
  return (
    <div className="shop-visual">
      <div className="shop-photo">
        <img
          src="/images/shop-owner.webp"
          alt="Shop owner arranging products in her provision store"
        />
      </div>
      <motion.div
        className="shop-alert"
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.8 }}
      >
        <div className="shop-alert-icon">
          <Bell size={19} />
        </div>
        <div>
          <strong>Low stock alert</strong>
          <span>Milo 500g — only 3 left</span>
          <small>Restock before Friday</small>
        </div>
      </motion.div>
      <motion.div
        className="shop-sales"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1, delay: 0.3 }}
      >
        <span>Today's sales</span>
        <strong>GH₵ 1,240.00</strong>
        <small>
          <TrendingUp size={13} /> Sales overview
        </small>
      </motion.div>
    </div>
  );
}

const revealSettings = {
  initial: { opacity: 0, y: 35 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: false, amount: 0.2 },
  transition: { duration: 0.7, ease: "easeOut" },
};

function App() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [theme, setTheme] = useState(
    () => localStorage.getItem("smartstock-theme") || "dark",
  );

  useEffect(() => {
    localStorage.setItem("smartstock-theme", theme);

    const pageBackground = theme === "light" ? "#f4f8f4" : "#0b0c12";
    document.documentElement.style.backgroundColor = pageBackground;
    document.body.style.backgroundColor = pageBackground;
  }, [theme]);

  const closeMenu = () => setMenuOpen(false);
  const toggleTheme = () =>
    setTheme((current) => (current === "dark" ? "light" : "dark"));

  return (
    <main className="landing-page" id="home" data-theme={theme}>
      <div className="background-glow glow-one" />
      <div className="background-glow glow-two" />

      <header className="navbar">
        <a href="#home" aria-label="SmartStock home">
          <Logo />
        </a>
        <nav className="desktop-nav">
          <a href="#home">Home</a>
          <a href="#features">Features</a>
          <a href="#about">About</a>
        </nav>
        <div className="nav-actions">
          <button
            type="button"
            className="theme-toggle"
            onClick={toggleTheme}
            aria-label={
              theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
            }
            aria-pressed={theme === "light"}
            title={
              theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
            }
          >
            {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          <a href="/login" className="login-link">
            Login
          </a>
          <a href="/register" className="nav-button">
            Get Started <ArrowRight size={15} />
          </a>
        </div>
        <button
          className="mobile-menu"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label={menuOpen ? "Close navigation" : "Open navigation"}
          aria-expanded={menuOpen}
        >
          {menuOpen ? <X size={23} /> : <Menu size={23} />}
        </button>
      </header>

      <AnimatePresence>
        {menuOpen && (
          <motion.nav
            className="mobile-nav"
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.2 }}
          >
            <a href="#home" onClick={closeMenu}>
              Home
            </a>
            <a href="#features" onClick={closeMenu}>
              Features
            </a>
            <a href="#about" onClick={closeMenu}>
              About
            </a>
            <button
              type="button"
              className="theme-toggle-mobile"
              onClick={toggleTheme}
              aria-label={
                theme === "dark"
                  ? "Switch to light mode"
                  : "Switch to dark mode"
              }
              aria-pressed={theme === "light"}
            >
              {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
              {theme === "dark" ? "Light mode" : "Dark mode"}
            </button>
            <a href="/login" onClick={closeMenu}>
              Login
            </a>
            <a href="/register" onClick={closeMenu} className="mobile-start">
              Get Started <ArrowRight size={16} />
            </a>
          </motion.nav>
        )}
      </AnimatePresence>

      <section className="hero" id="hero">
        <motion.div
          className="hero-content"
          initial={{ opacity: 0, y: 25 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
        >
          <div className="hero-badge">
            <span /> INVENTORY MANAGEMENT, SIMPLIFIED
          </div>
          <h1>
            Better control.
            <br />
            <span>Better business.</span>
          </h1>
          <p className="hero-description">
            Take control of your inventory, track sales, manage expenses and
            make smarter business decisions — all in one place.
          </p>
          <div className="hero-buttons">
            <a href="/register" className="primary-button">
              Get Started <ArrowRight size={18} />
            </a>
            <a href="#features" className="text-button">
              Explore SmartStock
            </a>
          </div>
          <div className="hero-note">
            <div className="note-icon">
              <Boxes size={17} />
            </div>
            <span>Everything your business needs to stay organised.</span>
          </div>
        </motion.div>
        <ShopHeroVisual />
      </section>

      <motion.section
        className="features-section"
        id="features"
        {...revealSettings}
      >
        <motion.div
          className="feature-card"
          initial={{ opacity: 0, y: 25 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: false, amount: 0.2 }}
          transition={{ duration: 0.6 }}
        >
          <div className="feature-icon">
            <Bell size={23} />
          </div>
          <h3>Low-stock alerts</h3>
          <p>
            Know when your products are running low so you can restock before
            losing a sale.
          </p>
        </motion.div>
        <motion.div
          className="feature-card"
          initial={{ opacity: 0, y: 25 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: false, amount: 0.2 }}
          transition={{ duration: 0.6, delay: 0.12 }}
        >
          <div className="feature-icon">
            <TrendingUp size={23} />
          </div>
          <h3>Sales and expense tracking</h3>
          <p>
            Monitor your daily sales and expenses and understand how your
            business is performing.
          </p>
        </motion.div>
        <motion.div
          className="feature-card"
          initial={{ opacity: 0, y: 25 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: false, amount: 0.2 }}
          transition={{ duration: 0.6, delay: 0.24 }}
        >
          <div className="feature-icon">
            <Boxes size={23} />
          </div>
          <h3>Inventory management</h3>
          <p>
            Organise your products, monitor quantities and keep track of your
            available stock.
          </p>
        </motion.div>
      </motion.section>

      <motion.section className="about-section" id="about" {...revealSettings}>
        <motion.div
          className="about-content"
          initial={{ opacity: 0, x: -25 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: false, amount: 0.2 }}
          transition={{ duration: 0.7 }}
        >
          <span className="about-label">ABOUT SMARTSTOCK</span>
          <h2>
            Managing your business<span> should be simpler.</span>
          </h2>
          <p>
            SmartStock is an inventory and business management platform designed
            to help small business owners and student entrepreneurs manage their
            products, track sales, monitor expenses and make better business
            decisions.
          </p>
          <p>
            Whether you run a provision shop or sell products on campus,
            SmartStock helps you stay organised and understand how your business
            is performing.
          </p>
        </motion.div>
        <motion.div
          className="about-highlight"
          initial={{ opacity: 0, x: 25 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: false, amount: 0.2 }}
          transition={{ duration: 0.7, delay: 0.15 }}
        >
          <Boxes size={32} />
          <h3>Everything in one place.</h3>
          <p>
            Manage your inventory, sales and expenses without relying entirely
            on notebooks and manual records.
          </p>
        </motion.div>
      </motion.section>

      <footer className="hero-bottom-line">
        <span>BUILT FOR SMALL BUSINESSES AND STUDENT ENTREPRENEURS</span>
        <span>SMARTSTOCK © 2026</span>
      </footer>
    </main>
  );
}

export default App;
