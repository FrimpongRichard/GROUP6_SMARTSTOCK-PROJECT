import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
  ArrowRight,
  Boxes,
  Eye,
  EyeOff,
  Mail,
  LockKeyhole,
  UserRound,
  Store,
  Phone,
  Sun,
  Moon,
} from "lucide-react";
import "./Register.css";

function Register() {
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem("smartstock-theme") || "dark";
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [fullName, setFullName] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("error");

  useEffect(() => {
    localStorage.setItem("smartstock-theme", theme);

    const pageBackground = theme === "light" ? "#f4f8f4" : "#0b0c12";
    document.documentElement.style.backgroundColor = pageBackground;
    document.body.style.backgroundColor = pageBackground;
  }, [theme]);

  const toggleTheme = () => {
    setTheme((currentTheme) => (currentTheme === "dark" ? "light" : "dark"));
  };

  const { register } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setMessage("");

    if (
      !fullName.trim() ||
      !businessName.trim() ||
      !email.trim() ||
      !phone.trim() ||
      !password ||
      !confirmPassword
    ) {
      setMessageType("error");
      setMessage("Please complete all the fields.");
      return;
    }

    if (password.length < 8) {
      setMessageType("error");
      setMessage("Your password must contain at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setMessageType("error");
      setMessage("Your passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      await register({ email, password, fullName, businessName, phone });
      navigate("/dashboard");
    } catch (err) {
      setMessageType("error");
      setMessage(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="register-page" data-theme={theme}>
      <div className="register-glow register-glow-one" />
      <div className="register-glow register-glow-two" />

      <header className="register-header">
        <Link to="/" className="register-brand">
          <span className="register-brand-icon">
            <Boxes size={23} />
          </span>
          <span>SmartStock</span>
        </Link>

        <div className="register-header-actions">
          <button
            type="button"
            className="register-theme-toggle"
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

          <Link to="/" className="register-back-link">
            Back to website
          </Link>
        </div>
      </header>

      <main className="register-container">
        <section className="register-card">
          <div className="register-heading">
            <span className="register-eyebrow">
              GET STARTED WITH SMARTSTOCK
            </span>
            <h1>Create your account</h1>
            <p>Set up your account and take better control of your business.</p>
          </div>

          <form className="register-form" onSubmit={handleSubmit}>
            <div className="register-field">
              <label htmlFor="fullName">Full name</label>
              <div className="register-input-wrapper">
                <UserRound size={18} />
                <input
                  id="fullName"
                  type="text"
                  placeholder="Enter your full name"
                  value={fullName}
                  onChange={(event) => setFullName(event.target.value)}
                  autoComplete="name"
                />
              </div>
            </div>

            <div className="register-field">
              <label htmlFor="businessName">Business name</label>
              <div className="register-input-wrapper">
                <Store size={18} />
                <input
                  id="businessName"
                  type="text"
                  placeholder="Enter your business name"
                  value={businessName}
                  onChange={(event) => setBusinessName(event.target.value)}
                  autoComplete="organization"
                />
              </div>
            </div>

            <div className="register-field">
              <label htmlFor="registerEmail">Email address</label>
              <div className="register-input-wrapper">
                <Mail size={18} />
                <input
                  id="registerEmail"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  autoComplete="email"
                />
              </div>
            </div>

            <div className="register-field">
              <label htmlFor="phone">Phone number</label>
              <div className="register-input-wrapper">
                <Phone size={18} />
                <input
                  id="phone"
                  type="tel"
                  placeholder="e.g. 024 000 0000"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  autoComplete="tel"
                />
              </div>
            </div>

            <div className="register-field">
              <label htmlFor="registerPassword">Password</label>
              <div className="register-input-wrapper">
                <LockKeyhole size={18} />
                <input
                  id="registerPassword"
                  type={showPassword ? "text" : "password"}
                  placeholder="Create a password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  className="register-password-toggle"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <div className="register-field">
              <label htmlFor="confirmPassword">Confirm password</label>
              <div className="register-input-wrapper">
                <LockKeyhole size={18} />
                <input
                  id="confirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
                  placeholder="Enter your password again"
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  className="register-password-toggle"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  aria-label={
                    showConfirmPassword ? "Hide password" : "Show password"
                  }
                >
                  {showConfirmPassword ? (
                    <EyeOff size={18} />
                  ) : (
                    <Eye size={18} />
                  )}
                </button>
              </div>
            </div>

            {message && (
              <div className={`register-message ${messageType}`} role="alert">
                {message}
              </div>
            )}

            <button type="submit" className="register-submit" disabled={loading}>
              {loading ? "Creating account..." : "Create Account"}
              <ArrowRight size={18} />
            </button>
          </form>

          <p className="register-switch">
            Already have an account? <Link to="/login">Sign in</Link>
          </p>
        </section>

        <p className="register-footer">
          © 2026 SmartStock. Built for smarter business management.
        </p>
      </main>
    </div>
  );
}

export default Register;
