import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { FiEdit2, FiPlus, FiTrash2 } from "react-icons/fi";
import { useApp } from "../../context/AppContext";
import {
  EMPLOYMENT_TYPES,
  JOB_STATUSES,
  WORK_MODELS,
  generateIdealApplicantSummary
} from "../../utils/constants";

const INITIAL_JOB = {
  title: "",
  company: "",
  organization: "",
  employmentType: "FTE",
  contractDuration: "",
  salaryMin: "",
  salaryMax: "",
  location: "",
  startDate: "",
  workModel: "Hybrid",
  mustHaveSkills: "",
  niceToHaveSkills: "",
  description: "",
  status: "Opened"
};

export default function JobsPage() {
  const {
    currentUser,
    visibleJobs,
    applicants,
    submissions,
    createJob,
    updateJob,
    deleteJob,
    updateJobStatus,
    canEditJob,
    canDeleteJob,
    canChangeJobStatus,
    updateSubmissionStatus,
    getAllowedSubmissionStatuses,
    canRemoveFromShortlist,
    removeFromShortlist,
    rateSubmission
  } = useApp();

  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [showForm, setShowForm] = useState(false);
  const [editingJobId, setEditingJobId] = useState(null);
  const [form, setForm] = useState(INITIAL_JOB);
  const [feedback, setFeedback] = useState("");

  const filteredJobs = useMemo(() => {
    return visibleJobs.filter((job) => {
      const text = `${job.id} ${job.title} ${job.description}`.toLowerCase();
      const matchesTerm = text.includes(query.toLowerCase().trim());
      const matchesStatus = statusFilter === "all" || job.status === statusFilter;
      return matchesTerm && matchesStatus;
    });
  }, [visibleJobs, query, statusFilter]);

  const applicantMap = useMemo(() => {
    const map = new Map();
    applicants.forEach((item) => map.set(item.id, item));
    return map;
  }, [applicants]);

  const idealApplicantPreview = useMemo(() => {
    return generateIdealApplicantSummary(form);
  }, [form]);

  const onFormChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => {
      const next = { ...prev, [name]: value };
      if (name === "employmentType" && value !== "Contract") {
        next.contractDuration = "";
      }
      return next;
    });
  };

  const resetForm = () => {
    setShowForm(false);
    setEditingJobId(null);
    setForm(INITIAL_JOB);
  };

  const submitJob = (event) => {
    event.preventDefault();
    const action = editingJobId ? updateJob(editingJobId, form) : createJob(form);
    if (!action.ok) {
      setFeedback(action.error);
      return;
    }
    setFeedback(editingJobId ? "Job updated successfully." : "Job created successfully.");
    resetForm();
  };

  const startEdit = (job) => {
    setEditingJobId(job.id);
    setForm({
      title: job.title,
      company: job.company,
      organization: job.organization,
      employmentType: job.employmentType || "FTE",
      contractDuration: job.contractDuration || "",
      salaryMin: job.salaryMin || "",
      salaryMax: job.salaryMax || "",
      location: job.location || "",
      startDate: job.startDate || "",
      workModel: job.workModel || "Hybrid",
      mustHaveSkills: job.mustHaveSkills || "",
      niceToHaveSkills: job.niceToHaveSkills || "",
      description: job.description || "",
      status: job.status
    });
    setShowForm(true);
  };

  return (
    <section className="content-grid">
      <div className="panel">
        <div className="row between">
          <h3>Jobs</h3>
          {(currentUser?.role === "admin" || currentUser?.role === "client") && (
            <button
              type="button"
              className="btn primary"
              onClick={() => setShowForm((prev) => !prev)}
            >
              <FiPlus />
              {showForm ? "Close Form" : "New Job"}
            </button>
          )}
        </div>
        <div className="filters-grid">
          <label>
            Search by Job ID / Name / Description
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search jobs..."
            />
          </label>
          <label>
            Job Status
            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
            >
              <option value="all">All statuses</option>
              {JOB_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </label>
        </div>
        {feedback && <p className="form-success">{feedback}</p>}
      </div>

      {showForm && (
        <motion.form
          className="panel form-grid"
          onSubmit={submitJob}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <h3>{editingJobId ? "Update Job" : "Create Job"}</h3>
          <label>
            Job Title *
            <input name="title" value={form.title} onChange={onFormChange} required />
          </label>
          <label>
            Company *
            <input name="company" value={form.company} onChange={onFormChange} required />
          </label>
          <label>
            Organization
            <input name="organization" value={form.organization} onChange={onFormChange} />
          </label>
          <label>
            Information (FTE / Contract)
            <select
              name="employmentType"
              value={form.employmentType}
              onChange={onFormChange}
            >
              {EMPLOYMENT_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </label>
          <label>
            Contract Length (if Contract)
            <input
              name="contractDuration"
              value={form.contractDuration}
              onChange={onFormChange}
              placeholder="Example: 6 months"
              disabled={form.employmentType !== "Contract"}
            />
          </label>
          <label>
            Base Salary
            <input name="salaryMin" value={form.salaryMin} onChange={onFormChange} />
          </label>
          <label>
            Max Salary
            <input name="salaryMax" value={form.salaryMax} onChange={onFormChange} />
          </label>
          <label>
            Location
            <input name="location" value={form.location} onChange={onFormChange} />
          </label>
          <label>
            Start Date
            <input type="date" name="startDate" value={form.startDate} onChange={onFormChange} />
          </label>
          <label>
            Work Model
            <select name="workModel" value={form.workModel} onChange={onFormChange}>
              {WORK_MODELS.map((model) => (
                <option key={model} value={model}>
                  {model}
                </option>
              ))}
            </select>
          </label>
          <label>
            Must Have Skills
            <textarea
              name="mustHaveSkills"
              value={form.mustHaveSkills}
              onChange={onFormChange}
              rows={2}
              placeholder="Comma separated skills"
            />
          </label>
          <label>
            Nice to Have Skills
            <textarea
              name="niceToHaveSkills"
              value={form.niceToHaveSkills}
              onChange={onFormChange}
              rows={2}
              placeholder="Comma separated skills"
            />
          </label>
          <label>
            Description
            <textarea
              name="description"
              value={form.description}
              onChange={onFormChange}
              rows={3}
            />
          </label>
          <label>
            Status
            <select name="status" value={form.status} onChange={onFormChange}>
              {JOB_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </label>
          <div className="panel soft-panel">
            <h4>Ideal Applicant (Auto-generated)</h4>
            <p>{idealApplicantPreview}</p>
          </div>
          <div className="row">
            <button type="submit" className="btn primary">
              {editingJobId ? "Save Updates" : "Create Job"}
            </button>
            {editingJobId && (
              <button type="button" className="btn ghost" onClick={resetForm}>
                Cancel
              </button>
            )}
          </div>
        </motion.form>
      )}

      <div className="jobs-grid">
        {filteredJobs.map((job) => {
          const related = submissions.filter((submission) => submission.jobId === job.id);
          return (
            <motion.article
              key={job.id}
              className="job-card"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <div className="job-head">
                <div>
                  <h4>
                    <Link className="job-title-link" to={`/jobs/${job.id}`}>
                      {job.title}
                    </Link>
                  </h4>
                  <p>
                    {job.company} | Owner: {job.ownerName}
                  </p>
                </div>
                <span className="badge">{job.status}</span>
              </div>
              <p>{job.description || "No description provided."}</p>
              <div className="job-meta">
                <span>{job.employmentType}</span>
                <span>
                  Salary: {job.salaryMin || "-"} - {job.salaryMax || "-"}
                </span>
                <span>{job.workModel || "-"}</span>
              </div>

              {canChangeJobStatus(job) && (
                <div className="row">
                  <select
                    value={job.status}
                    onChange={(event) => updateJobStatus(job.id, event.target.value)}
                  >
                    {JOB_STATUSES.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="row">
                {canEditJob(job) && (
                  <button type="button" className="btn ghost" onClick={() => startEdit(job)}>
                    <FiEdit2 />
                    Edit
                  </button>
                )}
                {canDeleteJob(job) && (
                  <button
                    type="button"
                    className="btn danger"
                    onClick={() => {
                      const response = deleteJob(job.id);
                      setFeedback(response.ok ? "Job removed." : response.error);
                    }}
                  >
                    <FiTrash2 />
                    Remove
                  </button>
                )}
              </div>

              <div className="submission-block">
                <h5>Candidate Submissions</h5>
                {related.length === 0 && <p className="empty-row">No submissions yet.</p>}
                {related.map((submission) => {
                  const applicant = applicantMap.get(submission.applicantId);
                  const allowedTargets = getAllowedSubmissionStatuses(submission);
                  const canRemove = canRemoveFromShortlist(submission);
                  return (
                    <div key={submission.id} className="submission-row">
                      <div>
                        <Link to={`/resources/${submission.applicantId}`}>
                          {applicant?.fullName || submission.applicantId}
                        </Link>
                        <small>Status: {submission.status}</small>
                      </div>
                      <div className="row">
                        {allowedTargets.length > 0 && (
                          <select
                            defaultValue=""
                            onChange={(event) =>
                              updateSubmissionStatus(submission.id, event.target.value)
                            }
                          >
                            <option value="" disabled>
                              Change status
                            </option>
                            {allowedTargets.map((status) => (
                              <option key={status} value={status}>
                                {status}
                              </option>
                            ))}
                          </select>
                        )}

                        {canRemove && (
                          <button
                            type="button"
                            className="btn danger"
                            onClick={() => {
                              const response = removeFromShortlist(submission.id);
                              setFeedback(response.ok ? "Returned to long list." : response.error);
                            }}
                          >
                            Remove from Shortlist
                          </button>
                        )}

                        {(currentUser?.role === "client" || currentUser?.role === "admin") && (
                          <button
                            type="button"
                            className="btn ghost"
                            onClick={() => {
                              const rating = Number(window.prompt("Rate this applicant (1-5):", "4"));
                              const notes = window.prompt(
                                "Review notes:",
                                submission.clientNotes || ""
                              );
                              if (rating >= 1 && rating <= 5) {
                                rateSubmission(submission.id, rating, notes || "");
                              }
                            }}
                          >
                            Rate
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </motion.article>
          );
        })}
        {filteredJobs.length === 0 && (
          <div className="panel empty-row">No jobs match your current search.</div>
        )}
      </div>
    </section>
  );
}
