import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { FiAlertTriangle, FiUpload } from "react-icons/fi";
import { motion } from "framer-motion";
import { useApp } from "../../context/AppContext";
import { booleanResumeSearch } from "../../utils/search";
import { extractResumeText, inferApplicantProfile } from "../../utils/resumeParser";

const INITIAL_APPLICANT = {
  fullName: "",
  title: "",
  seniority: "",
  email: "",
  phone: "",
  linkedin: "",
  github: "",
  location: "",
  resumeText: "",
  workedWithUsBefore: false
};

export default function ResourcesPage() {
  const {
    applicants,
    createApplicant,
    uploadResumeToApplicant,
    canSetOffLimits,
    setApplicantOffLimits
  } = useApp();
  const [searchQuery, setSearchQuery] = useState("");
  const [titleFilter, setTitleFilter] = useState("all");
  const [workedFilter, setWorkedFilter] = useState("all");
  const [hideOffLimits, setHideOffLimits] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState(INITIAL_APPLICANT);
  const [resumeFile, setResumeFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const availableTitles = useMemo(() => {
    const unique = Array.from(new Set(applicants.map((item) => item.title).filter(Boolean)));
    return unique.sort((a, b) => a.localeCompare(b));
  }, [applicants]);

  const filteredApplicants = useMemo(() => {
    return applicants.filter((applicant) => {
      const matchesBoolean = booleanResumeSearch(
        `${applicant.resumeText} ${applicant.fullName} ${applicant.title}`,
        searchQuery
      );
      if (!matchesBoolean) return false;
      if (titleFilter !== "all" && applicant.title !== titleFilter) return false;
      if (workedFilter === "yes" && !applicant.workedWithUsBefore) return false;
      if (workedFilter === "no" && applicant.workedWithUsBefore) return false;
      if (hideOffLimits && applicant.offLimits) return false;
      return true;
    });
  }, [applicants, searchQuery, titleFilter, workedFilter, hideOffLimits]);

  const onFormChange = (event) => {
    const { name, value, type, checked } = event.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value
    }));
  };

  const createApplicantProfile = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");

    try {
      let finalPayload = { ...form };
      let parsedResume = null;

      if (resumeFile) {
        parsedResume = await extractResumeText(resumeFile);
        const auto = inferApplicantProfile(form.fullName, parsedResume.text || "");
        finalPayload = {
          ...finalPayload,
          fullName: form.fullName || auto.fullName,
          title: form.title || auto.title,
          email: form.email || auto.email,
          phone: form.phone || auto.phone,
          linkedin: form.linkedin || auto.linkedin,
          github: form.github || auto.github,
          resumeText: parsedResume.text || form.resumeText
        };
      }

      const response = createApplicant(finalPayload);
      if (!response.ok) {
        setError(response.error || "Unable to create applicant profile.");
        return;
      }

      if (parsedResume && resumeFile) {
        await uploadResumeToApplicant(response.applicant.id, {
          fileName: resumeFile.name,
          parser: parsedResume.parser,
          text: parsedResume.text,
          autofill: inferApplicantProfile(response.applicant.fullName, parsedResume.text || "")
        });
      }

      setForm(INITIAL_APPLICANT);
      setResumeFile(null);
      setShowCreate(false);
      setMessage("Applicant profile created successfully.");
    } catch (submissionError) {
      setError("Failed to process applicant profile. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="content-grid">
      <div className="panel">
        <div className="row between">
          <h3>Resources Search</h3>
          <button type="button" className="btn primary" onClick={() => setShowCreate((prev) => !prev)}>
            {showCreate ? "Close Form" : "Create Resource Profile"}
          </button>
        </div>

        <div className="filters-grid">
          <label>
            Boolean Resume Search
            <input
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder='Example: "react AND typescript NOT junior"'
            />
          </label>
          <label>
            Job Title Filter
            <select value={titleFilter} onChange={(event) => setTitleFilter(event.target.value)}>
              <option value="all">All Titles</option>
              {availableTitles.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>
          <label>
            Worked With Us Before
            <select value={workedFilter} onChange={(event) => setWorkedFilter(event.target.value)}>
              <option value="all">All</option>
              <option value="yes">Yes</option>
              <option value="no">No</option>
            </select>
          </label>
          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={hideOffLimits}
              onChange={(event) => setHideOffLimits(event.target.checked)}
            />
            Hide Off Limits applicants
          </label>
        </div>
        <p className="results-count">{filteredApplicants.length} result(s) found</p>
      </div>

      {showCreate && (
        <motion.form
          className="panel form-grid"
          onSubmit={createApplicantProfile}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <h3>Create Applicant Profile</h3>
          <label>
            Full Name
            <input
              name="fullName"
              value={form.fullName}
              onChange={onFormChange}
              required
            />
          </label>
          <label>
            Job Title
            <input name="title" value={form.title} onChange={onFormChange} />
          </label>
          <label>
            Seniority
            <input name="seniority" value={form.seniority} onChange={onFormChange} />
          </label>
          <label>
            Email
            <input name="email" type="email" value={form.email} onChange={onFormChange} />
          </label>
          <label>
            Phone
            <input name="phone" value={form.phone} onChange={onFormChange} />
          </label>
          <label>
            Location
            <input name="location" value={form.location} onChange={onFormChange} />
          </label>
          <label>
            LinkedIn
            <input name="linkedin" value={form.linkedin} onChange={onFormChange} />
          </label>
          <label>
            GitHub
            <input name="github" value={form.github} onChange={onFormChange} />
          </label>
          <label>
            Resume Text Copy
            <textarea
              name="resumeText"
              value={form.resumeText}
              onChange={onFormChange}
              rows={4}
            />
          </label>
          <label>
            Upload Resume (TXT/PDF/DOC/DOCX)
            <input
              type="file"
              onChange={(event) => setResumeFile(event.target.files?.[0] || null)}
              accept=".txt,.pdf,.doc,.docx"
            />
          </label>
          <label className="checkbox-row">
            <input
              type="checkbox"
              name="workedWithUsBefore"
              checked={form.workedWithUsBefore}
              onChange={onFormChange}
            />
            Worked with us before
          </label>
          {error && <p className="form-error">{error}</p>}
          {message && <p className="form-success">{message}</p>}
          <button type="submit" className="btn primary full" disabled={busy}>
            <FiUpload />
            {busy ? "Processing..." : "Save Applicant"}
          </button>
        </motion.form>
      )}

      <div className="panel table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Job Title</th>
              <th>Seniority</th>
              <th>Email</th>
              <th>Last Contact</th>
              <th>Profile Creation</th>
              <th>Flags</th>
            </tr>
          </thead>
          <tbody>
            {filteredApplicants.map((applicant) => (
              <tr key={applicant.id} className={applicant.offLimits ? "off-limits" : ""}>
                <td>
                  <Link to={`/resources/${applicant.id}`}>{applicant.fullName}</Link>
                </td>
                <td>{applicant.title || "-"}</td>
                <td>{applicant.seniority || "-"}</td>
                <td>{applicant.email || "-"}</td>
                <td>
                  {new Date(applicant.lastContactDate).toLocaleDateString()} /{" "}
                  {applicant.lastContactBy || "-"}
                </td>
                <td>
                  {new Date(applicant.profileCreatedDate).toLocaleDateString()} /{" "}
                  {applicant.profileCreatedBy || "-"}
                </td>
                <td>
                  {applicant.offLimits ? (
                    <span className="badge danger">
                      <FiAlertTriangle />
                      Off Limits
                    </span>
                  ) : (
                    <span className="badge ok">Open</span>
                  )}
                  {canSetOffLimits && (
                    <button
                      type="button"
                      className="link-btn"
                      onClick={() => {
                        const next = !applicant.offLimits;
                        const reason = next
                          ? window.prompt("Reason for Off Limits status:", applicant.offLimitsReason || "")
                          : "";
                        setApplicantOffLimits(applicant.id, next, reason || "");
                      }}
                    >
                      {applicant.offLimits ? "Clear" : "Flag"}
                    </button>
                  )}
                </td>
              </tr>
            ))}
            {filteredApplicants.length === 0 && (
              <tr>
                <td colSpan={7} className="empty-row">
                  No applicants match your filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
