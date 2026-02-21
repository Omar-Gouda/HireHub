import { useState } from "react";
import { motion } from "framer-motion";
import { useApp } from "../../context/AppContext";

const INITIAL_FORM = {
  preferredName: "",
  phone: "",
  country: "",
  state: "",
  city: "",
  linkedin: "",
  socialLinks: "",
  organization: "",
  organizationLocation: ""
};

export default function FirstLoginModal() {
  const { currentUser, completeFirstLogin } = useApp();
  const [form, setForm] = useState({
    ...INITIAL_FORM,
    preferredName: currentUser?.preferredName || "",
    organization: currentUser?.organization || ""
  });
  const [error, setError] = useState("");

  const onChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const submit = (event) => {
    event.preventDefault();
    if (!form.preferredName.trim()) {
      setError("Preferred name is required.");
      return;
    }
    const response = completeFirstLogin({
      preferredName: form.preferredName.trim(),
      phone: form.phone.trim(),
      linkedin: form.linkedin.trim(),
      socialLinks: form.socialLinks.trim(),
      organization: form.organization.trim() || "HireHub",
      organizationLocation: form.organizationLocation.trim(),
      location: {
        country: form.country.trim(),
        state: form.state.trim(),
        city: form.city.trim()
      }
    });
    if (!response?.ok) {
      setError(response?.error || "Unable to complete first login profile.");
    }
  };

  return (
    <div className="overlay">
      <motion.div
        className="modal first-login-modal"
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div className="modal-hero" />
        <div className="modal-body">
          <h3>Complete Your Profile</h3>
          <p>
            Your account was created by an admin. Please complete profile details before
            entering HireHub.
          </p>

          <form className="form-grid" onSubmit={submit}>
            <label>
              Preferred Name
              <input
                name="preferredName"
                value={form.preferredName}
                onChange={onChange}
                required
              />
            </label>
            <label>
              Phone Number
              <input name="phone" value={form.phone} onChange={onChange} />
            </label>
            <label>
              Country
              <input name="country" value={form.country} onChange={onChange} />
            </label>
            <label>
              State / Gov / Province
              <input name="state" value={form.state} onChange={onChange} />
            </label>
            <label>
              City
              <input name="city" value={form.city} onChange={onChange} />
            </label>
            <label>
              LinkedIn
              <input name="linkedin" value={form.linkedin} onChange={onChange} />
            </label>
            <label>
              Social Links
              <input name="socialLinks" value={form.socialLinks} onChange={onChange} />
            </label>
            <label>
              Organization
              <input name="organization" value={form.organization} onChange={onChange} />
            </label>
            <label>
              Organization Location
              <input
                name="organizationLocation"
                value={form.organizationLocation}
                onChange={onChange}
              />
            </label>
            {error && <p className="form-error">{error}</p>}
            <button type="submit" className="btn primary full">
              Save and Continue
            </button>
          </form>
        </div>
      </motion.div>
    </div>
  );
}
