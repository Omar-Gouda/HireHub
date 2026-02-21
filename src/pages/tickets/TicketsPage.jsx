import { useMemo, useState } from "react";
import { FiCheckCircle, FiSend } from "react-icons/fi";
import { useApp } from "../../context/AppContext";
import { ROLES, TICKET_STATUSES, TICKET_TYPES } from "../../utils/constants";

const INITIAL_FORM = {
  type: "email_change",
  subject: "",
  description: "",
  requestedEmail: "",
  requestedRole: "",
  requestedTitle: "",
  accessNote: ""
};

function TicketCard({
  ticket,
  deputyUsers,
  canAssignTickets,
  canHandleTicket,
  assignTicket,
  updateTicketStatus,
  addTicketActivityNote,
  setNotice
}) {
  const [deputyId, setDeputyId] = useState(ticket.assignedToUserId || "");

  const handleAssign = () => {
    const response = assignTicket(ticket.id, deputyId);
    setNotice(response.ok ? `Assigned ${ticket.id}.` : response.error);
  };

  const handleStatus = (status) => {
    if (status === "Closed") {
      const resolution = {};
      if (ticket.type === "email_change") {
        resolution.email = window.prompt(
          "Final approved email (@hirehub.com):",
          ticket.requestedChanges?.email || ""
        );
        if (!resolution.email) return;
      }
      if (ticket.type === "access_change") {
        resolution.role = window.prompt(
          `Final role (${ROLES.join(", ")}):`,
          ticket.requestedChanges?.role || ""
        );
        resolution.title = window.prompt(
          "Final title:",
          ticket.requestedChanges?.title || ""
        );
      }
      const comment = window.prompt("Resolution note:", "Resolved and applied.");
      const response = updateTicketStatus(ticket.id, status, comment || "", resolution);
      setNotice(response.ok ? `${ticket.id} moved to ${status}.` : response.error);
      return;
    }

    const note = window.prompt("Update note:", `Set ticket to ${status}`);
    const response = updateTicketStatus(ticket.id, status, note || "");
    setNotice(response.ok ? `${ticket.id} moved to ${status}.` : response.error);
  };

  const addUpdate = () => {
    const note = window.prompt("Add ticket activity note:");
    if (!note) return;
    const response = addTicketActivityNote(ticket.id, note);
    setNotice(response.ok ? "Ticket activity added." : response.error);
  };

  return (
    <article className="ticket-card">
      <div className="row between">
        <strong>{ticket.id}</strong>
        <span className="badge">{ticket.status}</span>
      </div>
      <h4>{ticket.subject}</h4>
      <p className="subtle">{ticket.description || "No description provided."}</p>
      <div className="ticket-meta">
        <span>
          Type: {TICKET_TYPES.find((item) => item.value === ticket.type)?.label || ticket.type}
        </span>
        <span>Requestor: {ticket.requestorName}</span>
        <span>Assigned: {ticket.assignedToName || "Unassigned"}</span>
      </div>

      {(ticket.type === "email_change" || ticket.type === "access_change") && (
        <div className="panel soft-panel">
          <h5>Requested Change</h5>
          {ticket.type === "email_change" && <p>Email: {ticket.requestedChanges?.email || "-"}</p>}
          {ticket.type === "access_change" && (
            <>
              <p>Role: {ticket.requestedChanges?.role || "-"}</p>
              <p>Title: {ticket.requestedChanges?.title || "-"}</p>
              <p>Access: {ticket.requestedChanges?.accessNote || "-"}</p>
            </>
          )}
        </div>
      )}

      {canAssignTickets && (
        <div className="row">
          <select value={deputyId} onChange={(event) => setDeputyId(event.target.value)}>
            <option value="">Assign to deputy</option>
            {deputyUsers.map((deputy) => (
              <option key={deputy.id} value={deputy.id}>
                {deputy.fullName}
              </option>
            ))}
          </select>
          <button type="button" className="btn ghost" onClick={handleAssign} disabled={!deputyId}>
            Assign
          </button>
        </div>
      )}

      <div className="row">
        {canHandleTicket(ticket) && ticket.status !== "In Progress" && (
          <button type="button" className="btn ghost" onClick={() => handleStatus("In Progress")}>
            In Progress
          </button>
        )}
        {canHandleTicket(ticket) && ticket.status !== "Closed" && (
          <button type="button" className="btn primary" onClick={() => handleStatus("Closed")}>
            <FiCheckCircle />
            Close
          </button>
        )}
        {canHandleTicket(ticket) && ticket.status !== "Rejected" && (
          <button type="button" className="btn danger" onClick={() => handleStatus("Rejected")}>
            Reject
          </button>
        )}
        {canHandleTicket(ticket) && (
          <button type="button" className="btn ghost" onClick={addUpdate}>
            Add Update
          </button>
        )}
      </div>

      <div className="ticket-activities">
        <h5>Activities</h5>
        <ul className="history-list">
          {(ticket.activities || []).slice(0, 8).map((activity) => (
            <li key={activity.id}>
              <strong>{activity.action}</strong>
              <span>
                {activity.actorName} | {new Date(activity.createdAt).toLocaleString()}
              </span>
              {activity.note && <p className="note-text">{activity.note}</p>}
            </li>
          ))}
          {(ticket.activities || []).length === 0 && (
            <li className="empty-row">No ticket activities yet.</li>
          )}
        </ul>
      </div>
    </article>
  );
}

export default function TicketsPage() {
  const {
    tickets,
    deputyUsers,
    createTicket,
    assignTicket,
    updateTicketStatus,
    addTicketActivityNote,
    canAssignTickets,
    canHandleTicket
  } = useApp();

  const [form, setForm] = useState(INITIAL_FORM);
  const [notice, setNotice] = useState("");

  const columns = useMemo(() => {
    const map = {};
    TICKET_STATUSES.forEach((status) => {
      map[status] = tickets.filter((ticket) => ticket.status === status);
    });
    return map;
  }, [tickets]);

  const onChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const onSubmit = (event) => {
    event.preventDefault();
    const response = createTicket({
      type: form.type,
      subject: form.subject,
      description: form.description,
      requestedChanges: {
        email: form.requestedEmail,
        role: form.requestedRole,
        title: form.requestedTitle,
        accessNote: form.accessNote
      }
    });
    if (!response.ok) {
      setNotice(response.error);
      return;
    }
    setNotice(`Ticket ${response.ticket.id} created.`);
    setForm(INITIAL_FORM);
  };

  return (
    <section className="content-grid">
      <form className="panel form-grid" onSubmit={onSubmit}>
        <h3>Create Ticket Request</h3>
        <label>
          Request Type
          <select name="type" value={form.type} onChange={onChange}>
            {TICKET_TYPES.map((type) => (
              <option key={type.value} value={type.value}>
                {type.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Subject
          <input
            name="subject"
            value={form.subject}
            onChange={onChange}
            placeholder="Short ticket subject"
            required
          />
        </label>
        <label>
          Description
          <textarea
            name="description"
            value={form.description}
            onChange={onChange}
            rows={3}
            placeholder="Add details for admin/deputy"
          />
        </label>

        {form.type === "email_change" && (
          <label>
            Requested Email (@hirehub.com)
            <input
              name="requestedEmail"
              value={form.requestedEmail}
              onChange={onChange}
              placeholder="example@hirehub.com"
            />
          </label>
        )}

        {form.type === "access_change" && (
          <>
            <label>
              Requested Role
              <select name="requestedRole" value={form.requestedRole} onChange={onChange}>
                <option value="">No role change</option>
                {ROLES.map((role) => (
                  <option key={role} value={role}>
                    {role}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Requested Title
              <input
                name="requestedTitle"
                value={form.requestedTitle}
                onChange={onChange}
                placeholder="Requested title"
              />
            </label>
            <label>
              Access Notes
              <textarea
                name="accessNote"
                value={form.accessNote}
                onChange={onChange}
                rows={2}
                placeholder="Describe required access"
              />
            </label>
          </>
        )}

        {notice && <p className="form-success">{notice}</p>}
        <button type="submit" className="btn primary full">
          <FiSend />
          Submit Ticket
        </button>
      </form>

      <div className="ticket-columns">
        {TICKET_STATUSES.map((status) => (
          <section key={status} className="ticket-column">
            <div className="row between">
              <h3>{status}</h3>
              <span className="badge">{columns[status].length}</span>
            </div>
            <div className="ticket-list">
              {columns[status].map((ticket) => (
                <TicketCard
                  key={ticket.id}
                  ticket={ticket}
                  deputyUsers={deputyUsers}
                  canAssignTickets={canAssignTickets}
                  canHandleTicket={canHandleTicket}
                  assignTicket={assignTicket}
                  updateTicketStatus={updateTicketStatus}
                  addTicketActivityNote={addTicketActivityNote}
                  setNotice={setNotice}
                />
              ))}
              {columns[status].length === 0 && (
                <div className="panel empty-row">No tickets in this status.</div>
              )}
            </div>
          </section>
        ))}
      </div>
    </section>
  );
}
