import { useMemo, useState } from "react";
import { FiDownload, FiFileText } from "react-icons/fi";
import { useApp } from "../../context/AppContext";

const MONTH_ORDER = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December"
];

function sortMonths(a, b) {
  return MONTH_ORDER.indexOf(a) - MONTH_ORDER.indexOf(b);
}

export default function ReportingPage() {
  const { currentUser, reports, allReports, reportArchive, createReport } = useApp();
  const [message, setMessage] = useState("");

  const latest = reports[0] || null;
  const metrics = {
    shortlisted: latest?.shortlisted || 0,
    submitted: latest?.submitted || 0,
    interviewed: latest?.interviewed || 0,
    assigned: latest?.assigned || 0,
    rejected: latest?.rejected || 0,
    conversion: latest?.conversion || 0
  };

  const scopeLabel =
    currentUser?.role === "admin"
      ? "Admin scope: all users reports"
      : "User scope: your own reports";

  const archiveGroups = useMemo(() => {
    return Object.entries(reportArchive.grouped || {})
      .sort((a, b) => Number(b[0]) - Number(a[0]))
      .map(([year, months]) => ({
        year,
        months: Object.entries(months)
          .sort((a, b) => sortMonths(a[0], b[0]))
          .map(([month, days]) => ({
            month,
            days: Object.entries(days)
              .sort((a, b) => Number(b[0]) - Number(a[0]))
              .map(([day, items]) => ({ day, items }))
          }))
      }));
  }, [reportArchive.grouped]);

  const downloadJson = (report) => {
    const blob = new Blob([JSON.stringify(report, null, 2)], {
      type: "application/json;charset=utf-8"
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `hirehub-report-${report.id}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const onGenerate = () => {
    const response = createReport();
    if (!response.ok) {
      setMessage(response.error);
      return;
    }
    setMessage(
      currentUser?.role === "admin"
        ? `Admin report generated. Extracted ${response.report.extractedReports.length} team report(s).`
        : "Your report was generated and archived for today."
    );
  };

  return (
    <section className="content-grid">
      <div className="panel">
        <div className="row between">
          <div>
            <h3>Reporting</h3>
            <p className="subtle">{scopeLabel}</p>
          </div>
          <button type="button" className="btn primary" onClick={onGenerate}>
            <FiFileText />
            Generate Report
          </button>
        </div>
        {message && <p className="form-success">{message}</p>}

        <div className="cards-grid compact">
          <article className="metric-card">
            <span>Shortlisted</span>
            <strong>{metrics.shortlisted}</strong>
          </article>
          <article className="metric-card">
            <span>Submitted</span>
            <strong>{metrics.submitted}</strong>
          </article>
          <article className="metric-card">
            <span>Interviewed</span>
            <strong>{metrics.interviewed}</strong>
          </article>
          <article className="metric-card">
            <span>Assigned</span>
            <strong>{metrics.assigned}</strong>
          </article>
          <article className="metric-card">
            <span>Rejected</span>
            <strong>{metrics.rejected}</strong>
          </article>
          <article className="metric-card">
            <span>Conversion</span>
            <strong>{metrics.conversion}%</strong>
          </article>
        </div>
      </div>

      <div className="panel table-wrap">
        <h3>Today Reports</h3>
        <table className="data-table">
          <thead>
            <tr>
              <th>Created</th>
              <th>By</th>
              <th>Submitted</th>
              <th>Assigned</th>
              <th>Conversion</th>
              <th>Extracted</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {reportArchive.today.map((report) => (
              <tr key={report.id}>
                <td>{new Date(report.createdAt).toLocaleString()}</td>
                <td>{report.createdBy}</td>
                <td>{report.submitted}</td>
                <td>{report.assigned}</td>
                <td>{report.conversion}%</td>
                <td>{report.extractedReports?.length || 0}</td>
                <td>
                  <button type="button" className="btn ghost" onClick={() => downloadJson(report)}>
                    <FiDownload />
                    Export
                  </button>
                </td>
              </tr>
            ))}
            {reportArchive.today.length === 0 && (
              <tr>
                <td colSpan={7} className="empty-row">
                  No reports generated today.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {currentUser?.role === "admin" && (
        <div className="panel">
          <h3>All Users Report Feed</h3>
          <p className="subtle">{allReports.length} total report(s) in system</p>
        </div>
      )}

      <div className="panel">
        <h3>Daily Archive (Year / Month / Day)</h3>
        <div className="archive-root">
          {archiveGroups.map((yearGroup) => (
            <article key={yearGroup.year} className="archive-year-card">
              <h4>{yearGroup.year}</h4>
              <div className="archive-months">
                {yearGroup.months.map((monthGroup) => (
                  <section key={`${yearGroup.year}-${monthGroup.month}`} className="archive-month-card">
                    <h5>{monthGroup.month}</h5>
                    <div className="archive-days">
                      {monthGroup.days.map((dayGroup) => (
                        <div
                          key={`${yearGroup.year}-${monthGroup.month}-${dayGroup.day}`}
                          className="archive-day-card"
                        >
                          <strong>Day {dayGroup.day}</strong>
                          <span>{dayGroup.items.length} report(s)</span>
                        </div>
                      ))}
                    </div>
                  </section>
                ))}
              </div>
            </article>
          ))}
          {archiveGroups.length === 0 && (
            <p className="empty-row">No archived days yet. Old reports will appear here automatically.</p>
          )}
        </div>
      </div>
    </section>
  );
}
