import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useApp } from "../../context/AppContext";

export default function LeadsPage() {
  const { currentUser, submissions, jobs, applicants } = useApp();
  const [mode, setMode] = useState("active");

  const leadSubmissions = useMemo(() => {
    if (!currentUser) return [];
    if (currentUser.role === "admin") return submissions;
    return submissions.filter((submission) => submission.leadUserId === currentUser.id);
  }, [submissions, currentUser]);

  const grouped = useMemo(() => {
    const records = leadSubmissions.map((submission) => {
      const job = jobs.find((item) => item.id === submission.jobId);
      const applicant = applicants.find((item) => item.id === submission.applicantId);
      return { submission, job, applicant };
    });

    const active = records.filter(
      ({ submission }) => !["Assigned", "Rejected"].includes(submission.status)
    );
    const old = records.filter(({ submission }) =>
      ["Assigned", "Rejected"].includes(submission.status)
    );
    return { active, old };
  }, [leadSubmissions, jobs, applicants]);

  const rows = mode === "active" ? grouped.active : grouped.old;

  return (
    <section className="content-grid">
      <div className="panel">
        <div className="row between">
          <h3>Leads</h3>
          <div className="row">
            <button
              type="button"
              className={`btn ${mode === "active" ? "primary" : "ghost"}`}
              onClick={() => setMode("active")}
            >
              Active Leads
            </button>
            <button
              type="button"
              className={`btn ${mode === "old" ? "primary" : "ghost"}`}
              onClick={() => setMode("old")}
            >
              Old Leads
            </button>
          </div>
        </div>
      </div>

      <div className="panel table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Job</th>
              <th>Applicant</th>
              <th>Status</th>
              <th>Organization</th>
              <th>Updated</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ submission, job, applicant }) => (
              <tr key={submission.id}>
                <td>{job ? `${job.id} - ${job.title}` : submission.jobId}</td>
                <td>
                  <Link to={`/resources/${submission.applicantId}`}>
                    {applicant?.fullName || submission.applicantId}
                  </Link>
                </td>
                <td>{submission.status}</td>
                <td>{job?.organization || "-"}</td>
                <td>{new Date(submission.updatedAt).toLocaleDateString()}</td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={5} className="empty-row">
                  No lead records found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
