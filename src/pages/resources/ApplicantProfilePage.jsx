import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { FiDownload, FiSave, FiUpload } from "react-icons/fi";
import { useApp } from "../../context/AppContext";
import { extractResumeText, inferApplicantProfile } from "../../utils/resumeParser";

export default function ApplicantProfilePage() {
  const { applicantId } = useParams();
  const {
    currentUser,
    jobs,
    submissions,
    getApplicantById,
    getUserById,
    updateApplicant,
    uploadResumeToApplicant,
    createSubmission,
    updateSubmissionStatus,
    removeFromShortlist,
    canRemoveFromShortlist,
    getAllowedSubmissionStatuses,
    rateSubmission,
    hasPermission,
    addApplicantNote,
    getApplicantNotes
  } = useApp();

  const applicant = getApplicantById(applicantId);
  const [editMode, setEditMode] = useState(false);
  const [form, setForm] = useState(null);
  const [resumeFile, setResumeFile] = useState(null);
  const [jobIdForSubmission, setJobIdForSubmission] = useState("");
  const [statusDraft, setStatusDraft] = useState({});
  const [newNote, setNewNote] = useState("");
  const [feedback, setFeedback] = useState("");

  const canEditApplicant =
    hasPermission("resources.edit") || hasPermission("resources.manage.all");
  const canUploadResume =
    hasPermission("resources.upload.resume") || hasPermission("resources.manage.all");
  const canCreateSubmission = hasPermission("submissions.create");

  useEffect(() => {
    if (applicant) {
      setForm({
        fullName: applicant.fullName,
        title: applicant.title,
        seniority: applicant.seniority,
        email: applicant.email,
        phone: applicant.phone,
        linkedin: applicant.linkedin,
        github: applicant.github,
        location: applicant.location,
        resumeText: applicant.resumeText
      });
    }
  }, [applicantId, applicant]);

  const relatedSubmissions = useMemo(
    () => submissions.filter((item) => item.applicantId === applicantId),
    [submissions, applicantId]
  );
  const applicantNotes = useMemo(() => getApplicantNotes(applicantId), [getApplicantNotes, applicantId]);

  if (!applicant || !form) {
    return (
      <div className="panel">
        <h3>Applicant not found</h3>
      </div>
    );
  }

  const saveProfile = (event) => {
    event.preventDefault();
    const response = updateApplicant(applicant.id, form);
    setFeedback(response.ok ? "Applicant profile updated." : response.error);
    if (response.ok) setEditMode(false);
  };

  const uploadResume = async (event) => {
    event.preventDefault();
    if (!resumeFile) return;
    const parsed = await extractResumeText(resumeFile);
    const autoFill = inferApplicantProfile(applicant.fullName, parsed.text || "");
    const response = uploadResumeToApplicant(applicant.id, {
      fileName: resumeFile.name,
      parser: parsed.parser,
      text: parsed.text,
      autofill: {
        email: form.email || autoFill.email,
        phone: form.phone || autoFill.phone,
        linkedin: form.linkedin || autoFill.linkedin,
        github: form.github || autoFill.github,
        title: form.title || autoFill.title
      }
    });
    setFeedback(response.ok ? "Resume uploaded and text extracted." : response.error);
    setResumeFile(null);
  };

  const downloadResume = () => {
    const blob = new Blob([applicant.resumeText || ""], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${applicant.fullName.replace(/\s+/g, "_").toLowerCase()}_resume.txt`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const createApplicantSubmission = () => {
    if (!jobIdForSubmission) return;
    const response = createSubmission({
      applicantId: applicant.id,
      jobId: jobIdForSubmission,
      leadUserId: currentUser?.id
    });
    setFeedback(
      response.ok
        ? "Applicant added to shortlist. Only marketing can move it to interview/rejected."
        : response.error
    );
  };

  const submitNote = (event) => {
    event.preventDefault();
    const response = addApplicantNote(applicant.id, newNote);
    if (!response.ok) {
      setFeedback(response.error);
      return;
    }
    setNewNote("");
    setFeedback("Note saved and notification sent.");
  };

  return (
    <section className="content-grid">
      {applicant.offLimits && (
        <div className="panel alert-panel">
          <strong>Off Limits Alert:</strong> {applicant.offLimitsReason}
        </div>
      )}

      <form className="panel form-grid" onSubmit={saveProfile}>
        <div className="row between">
          <h3>Applicant Profile</h3>
          {canEditApplicant && (
            <button
              type="button"
              className="btn ghost"
              onClick={() => setEditMode((prev) => !prev)}
            >
              {editMode ? "Cancel" : "Edit"}
            </button>
          )}
        </div>

        <label>
          Name
          <input
            value={form.fullName}
            disabled={!editMode}
            onChange={(event) => setForm((prev) => ({ ...prev, fullName: event.target.value }))}
          />
        </label>
        <label>
          Title
          <input
            value={form.title}
            disabled={!editMode}
            onChange={(event) => setForm((prev) => ({ ...prev, title: event.target.value }))}
          />
        </label>
        <label>
          Seniority
          <input
            value={form.seniority}
            disabled={!editMode}
            onChange={(event) => setForm((prev) => ({ ...prev, seniority: event.target.value }))}
          />
        </label>
        <label>
          Email
          <input
            value={form.email}
            disabled={!editMode}
            onChange={(event) => setForm((prev) => ({ ...prev, email: event.target.value }))}
          />
        </label>
        <label>
          Phone
          <input
            value={form.phone}
            disabled={!editMode}
            onChange={(event) => setForm((prev) => ({ ...prev, phone: event.target.value }))}
          />
        </label>
        <label>
          LinkedIn
          <input
            value={form.linkedin}
            disabled={!editMode}
            onChange={(event) => setForm((prev) => ({ ...prev, linkedin: event.target.value }))}
          />
        </label>
        <label>
          GitHub
          <input
            value={form.github}
            disabled={!editMode}
            onChange={(event) => setForm((prev) => ({ ...prev, github: event.target.value }))}
          />
        </label>
        <label>
          Location
          <input
            value={form.location}
            disabled={!editMode}
            onChange={(event) => setForm((prev) => ({ ...prev, location: event.target.value }))}
          />
        </label>

        {editMode && (
          <button type="submit" className="btn primary">
            <FiSave />
            Save Changes
          </button>
        )}
      </form>

      <div className="panel">
        <div className="row between">
          <h3>Resume Text Copy</h3>
          <button type="button" className="btn ghost" onClick={downloadResume}>
            <FiDownload />
            Download
          </button>
        </div>
        <pre className="resume-text">{applicant.resumeText || "No resume text available."}</pre>
        <h4>Resume History</h4>
        <ul className="history-list">
          {(applicant.resumeHistory || []).map((historyItem) => (
            <li key={historyItem.id}>
              <strong>{historyItem.fileName}</strong>
              <span>
                Uploaded {new Date(historyItem.uploadedAt).toLocaleString()} by{" "}
                {historyItem.uploadedBy}
              </span>
            </li>
          ))}
          {(!applicant.resumeHistory || applicant.resumeHistory.length === 0) && (
            <li className="empty-row">No previous resume versions.</li>
          )}
        </ul>
        {canUploadResume && (
          <form className="resume-upload-row" onSubmit={uploadResume}>
            <input
              type="file"
              accept=".txt,.pdf,.doc,.docx"
              onChange={(event) => setResumeFile(event.target.files?.[0] || null)}
            />
            <button type="submit" className="btn primary" disabled={!resumeFile}>
              <FiUpload />
              Upload New Resume
            </button>
          </form>
        )}
      </div>

      <div className="panel">
        <h3>Submission Pipeline</h3>
        {canCreateSubmission && (
          <div className="row">
            <select
              value={jobIdForSubmission}
              onChange={(event) => setJobIdForSubmission(event.target.value)}
            >
              <option value="">Select job for shortlist</option>
              {jobs.map((job) => (
                <option key={job.id} value={job.id}>
                  {job.id} - {job.title}
                </option>
              ))}
            </select>
            <button type="button" className="btn primary" onClick={createApplicantSubmission}>
              Add to Shortlist
            </button>
          </div>
        )}

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Job</th>
                <th>Status</th>
                <th>Lead</th>
                <th>Client Rating</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {relatedSubmissions.map((submission) => {
                const job = jobs.find((item) => item.id === submission.jobId);
                const lead = getUserById(submission.leadUserId);
                const allowedTargets = getAllowedSubmissionStatuses(submission);
                const canRemove = canRemoveFromShortlist(submission);
                return (
                  <tr key={submission.id}>
                    <td>
                      <Link to={`/jobs/${submission.jobId}`}>{job?.title || submission.jobId}</Link>
                    </td>
                    <td>{submission.status}</td>
                    <td>{lead?.fullName || submission.leadUserId}</td>
                    <td>{submission.clientRating || "-"}</td>
                    <td>
                      <div className="row">
                        {allowedTargets.length > 0 && (
                          <>
                            <select
                              value={statusDraft[submission.id] || allowedTargets[0]}
                              onChange={(event) =>
                                setStatusDraft((prev) => ({
                                  ...prev,
                                  [submission.id]: event.target.value
                                }))
                              }
                            >
                              {allowedTargets.map((status) => (
                                <option key={status} value={status}>
                                  {status}
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              className="btn ghost"
                              onClick={() =>
                                updateSubmissionStatus(
                                  submission.id,
                                  statusDraft[submission.id] || allowedTargets[0]
                                )
                              }
                            >
                              Update
                            </button>
                          </>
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
                              const rating = Number(window.prompt("Rate this submission (1-5):", "4"));
                              const notes = window.prompt("Notes:", submission.clientNotes || "");
                              if (rating >= 1 && rating <= 5) {
                                rateSubmission(submission.id, rating, notes || "");
                              }
                            }}
                          >
                            Rate
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {relatedSubmissions.length === 0 && (
                <tr>
                  <td colSpan={5} className="empty-row">
                    No submissions found for this applicant.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="panel">
        <h3>Resource Notes</h3>
        <form className="note-form" onSubmit={submitNote}>
          <textarea
            rows={3}
            value={newNote}
            onChange={(event) => setNewNote(event.target.value)}
            placeholder="Add note for this applicant..."
          />
          <button type="submit" className="btn primary">
            Add Note
          </button>
        </form>
        <ul className="history-list">
          {applicantNotes.map((note) => (
            <li key={note.id}>
              <strong>{note.authorName}</strong>
              <span>{new Date(note.createdAt).toLocaleString()}</span>
              <p className="note-text">{note.text}</p>
            </li>
          ))}
          {applicantNotes.length === 0 && <li className="empty-row">No notes yet.</li>}
        </ul>
      </div>

      {feedback && <p className="form-success">{feedback}</p>}
    </section>
  );
}
