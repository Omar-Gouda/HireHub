import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import Logo from "../../components/shared/Logo";
import { useApp } from "../../context/AppContext";
import { generateUniqueEmail } from "../../utils/email";

const INITIAL_FORM = {
  fullName: "",
  password: "",
  confirmPassword: "",
  phone: "",
  country: "",
  state: "",
  city: "",
  linkedin: "",
  socialLinks: "",
  seniority: "Junior",
  organization: "HireHub"
};

export default function RegisterPage() {
  const { registerUser, users, seniorityOptions } = useApp();
  const [form, setForm] = useState(INITIAL_FORM);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const generatedEmail = useMemo(
    () => generateUniqueEmail(form.fullName, users.map((user) => user.email)),
    [form.fullName, users]
  );

  const onChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({
      ...prev,
      [name]: value
    }));
  };

  const onSubmit = (event) => {
    event.preventDefault();
    const response = registerUser({ ...form, email: generatedEmail });
    if (!response.ok) {
      setError(response.error);
      return;
    }
    navigate("/", { replace: true });
  };

  return (
    <div className="auth-page">
      <motion.div
        className="auth-panel wide"
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div className="auth-header">
          <Logo />
          <h1>Create your HireHub account</h1>
          <p>Modern ATS workspace registration with secure profile setup.</p>
        </div>

        <form onSubmit={onSubmit} className="auth-form register-grid">
          <label>
            Full Name
            <input
              name="fullName"
              value={form.fullName}
              onChange={onChange}
              placeholder="Full legal name"
              required
            />
          </label>

          <label>
            Email (Auto-generated)
            <input value={generatedEmail} readOnly />
          </label>

          <label>
            Password
            <input
              name="password"
              type="password"
              value={form.password}
              onChange={onChange}
              required
            />
            <small>
              Use at least 10 characters with letters, numbers, and symbols.
            </small>
          </label>

          <label>
            Confirm Password
            <input
              name="confirmPassword"
              type="password"
              value={form.confirmPassword}
              onChange={onChange}
              required
            />
          </label>

          <label>
            Phone Number
            <input name="phone" value={form.phone} onChange={onChange} />
          </label>

          <label>
            Role
            <input value="Resource Manager (Default)" readOnly />
            <small>Account access starts as Resource Manager by default.</small>
          </label>

          <label>
            Organization
            <input name="organization" value={form.organization} onChange={onChange} />
          </label>

          <label>
            Seniority
            <select name="seniority" value={form.seniority} onChange={onChange}>
              {seniorityOptions.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>

          <label>
            Country
            <input name="country" value={form.country} onChange={onChange} required />
          </label>

          <label>
            State / Gov / Province
            <input name="state" value={form.state} onChange={onChange} required />
          </label>

          <label>
            City
            <input name="city" value={form.city} onChange={onChange} required />
          </label>

          <label>
            LinkedIn (Optional)
            <input name="linkedin" value={form.linkedin} onChange={onChange} />
          </label>

          <label>
            Social Links (Optional)
            <input name="socialLinks" value={form.socialLinks} onChange={onChange} />
          </label>

          {error && <p className="form-error">{error}</p>}

          <button type="submit" className="btn primary full">
            Register
          </button>
        </form>

        <p className="auth-footer-text">
          Already registered? <Link to="/login">Go to login</Link>
        </p>
      </motion.div>
    </div>
  );
}
