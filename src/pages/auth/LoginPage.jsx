import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import Logo from "../../components/shared/Logo";
import { useApp } from "../../context/AppContext";

export default function LoginPage() {
  const { login } = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({
    email: "",
    password: "",
    keepSignedIn: true
  });
  const [error, setError] = useState("");

  const onChange = (event) => {
    const { name, value, type, checked } = event.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value
    }));
  };

  const onSubmit = (event) => {
    event.preventDefault();
    const response = login(form.email, form.password, form.keepSignedIn);
    if (!response.ok) {
      setError(response.error);
      return;
    }
    navigate(location.state?.from || "/", { replace: true });
  };

  return (
    <div className="auth-page">
      <motion.div
        className="auth-panel"
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div className="auth-header">
          <Logo />
          <h1>Sign in to HireHub</h1>
          <p>Secure ATS workspace for authorized users only.</p>
        </div>

        <form onSubmit={onSubmit} className="auth-form">
          <label>
            Email
            <input
              name="email"
              type="email"
              value={form.email}
              onChange={onChange}
              placeholder="example@hirehub.com"
              required
            />
          </label>

          <label>
            Password
            <input
              name="password"
              type="password"
              value={form.password}
              onChange={onChange}
              placeholder="Enter your password"
              required
            />
          </label>

          <label className="checkbox-row">
            <input
              name="keepSignedIn"
              type="checkbox"
              checked={form.keepSignedIn}
              onChange={onChange}
            />
            Keep me signed in
          </label>

          {error && <p className="form-error">{error}</p>}

          <button type="submit" className="btn primary full">
            Sign In
          </button>
        </form>

        <p className="auth-footer-text">
          Not registered yet? <Link to="/register">Create your account</Link>
        </p>
      </motion.div>
    </div>
  );
}
