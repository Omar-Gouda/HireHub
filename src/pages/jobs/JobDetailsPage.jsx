import { Link, useParams } from "react-router-dom";
import { useMemo } from "react";
import { useApp } from "../../context/AppContext";

function DetailItem({ label, value }) {
  return (
    <div className="job-detail-item">
      <span>{label}</span>
      <strong>{value || "-"}</strong>
    </div>
  );
}

export default function JobDetailsPage() {
  const { jobId } = useParams();
  const { visibleJobs, submissions, applicants } = useApp();

  const job = visibleJobs.find((item) => item.id === jobId);
  const relatedSubmissions = useMemo(() => {
    if (!job) return [];
    return submissions
      .filter((submission) => submission.jobId === job.id)
      .map((submission) => ({
        ...submission,
        applicant: applicants.find((item) => item.id === submission.applicantId)
      }));
  }, [job, submissions, applicants]);

  if (!job) {
    return (
      <div className="panel">
        <h3>Job not found</h3>
        <Link to="/jobs" className="btn ghost">
          Back to Jobs
        </Link>
      </div>
    );
  }

  return (
    <section className="content-grid">
      <div className="panel">
        <div className="row between">
          <div>
            <h3>{job.title}</h3>
            <p className="subtle">
              {job.company} • {job.id} • {job.status}
            </p>
          </div>
          <Link to="/jobs" className="btn ghost">
            Back to Jobs
          </Link>
        </div>

        <div className="job-details-grid">
          <DetailItem label="Information" value={job.employmentType} />
          <DetailItem label="Contract Length" value={job.contractDuration} />
          <DetailItem label="Base Salary" value={job.salaryMin} />
          <DetailItem label="Max Salary" value={job.salaryMax} />
          <DetailItem label="Location" value={job.location} />
          <DetailItem label="Start Date" value={job.startDate} />
          <DetailItem label="Work Model" value={job.workModel} />
          <DetailItem label="Must Have Skills" value={job.mustHaveSkills} />
          <DetailItem label="Nice to Have Skills" value={job.niceToHaveSkills} />
        </div>

        <div className="panel soft-panel">
          <h4>Ideal Applicant (Auto-generated)</h4>
          <p>{job.idealApplicant || "-"}</p>
        </div>
      </div>

      <div className="panel">
        <h3>Pipeline for This Job</h3>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Applicant</th>
                <th>Status</th>
                <th>Rating</th>
                <th>Lead</th>
              </tr>
            </thead>
            <tbody>
              {relatedSubmissions.map((submission) => (
                <tr key={submission.id}>
                  <td>
                    <Link to={`/resources/${submission.applicantId}`}>
                      {submission.applicant?.fullName || submission.applicantId}
                    </Link>
                  </td>
                  <td>{submission.status}</td>
                  <td>{submission.clientRating || "-"}</td>
                  <td>{submission.leadUserId}</td>
                </tr>
              ))}
              {relatedSubmissions.length === 0 && (
                <tr>
                  <td colSpan={4} className="empty-row">
                    No submissions linked to this job yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
