import { useState } from "react";
import { FiMail, FiMessageCircle, FiPhone, FiTrash2 } from "react-icons/fi";
import { useApp } from "../../context/AppContext";

const INITIAL_CREATE = {
  fullName: "",
  role: "resource_manager",
  title: "",
  seniority: "Junior",
  organization: "HireHub",
  phone: "",
  password: "Welcome@1234"
};

function AdminUserRow({ user, roleOptions, roleLabels, seniorityOptions, onSave, onDelete }) {
  const [draft, setDraft] = useState({
    role: user.role,
    title: user.title,
    seniority: user.seniority || "Junior",
    email: user.email,
    organization: user.organization || "HireHub"
  });

  return (
    <tr>
      <td>{user.fullName}</td>
      <td>
        <select
          value={draft.role}
          onChange={(event) => setDraft((prev) => ({ ...prev, role: event.target.value }))}
        >
          {roleOptions.map((role) => (
            <option key={role} value={role}>
              {roleLabels[role]}
            </option>
          ))}
        </select>
      </td>
      <td>
        <input
          value={draft.title}
          onChange={(event) => setDraft((prev) => ({ ...prev, title: event.target.value }))}
        />
      </td>
      <td>
        <select
          value={draft.seniority}
          onChange={(event) =>
            setDraft((prev) => ({ ...prev, seniority: event.target.value }))
          }
        >
          {seniorityOptions.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
      </td>
      <td>
        <input
          value={draft.organization}
          onChange={(event) =>
            setDraft((prev) => ({ ...prev, organization: event.target.value }))
          }
        />
      </td>
      <td>
        <input
          value={draft.email}
          onChange={(event) => setDraft((prev) => ({ ...prev, email: event.target.value }))}
        />
      </td>
      <td>
        <button type="button" className="btn ghost" onClick={() => onSave(user, draft)}>
          Save
        </button>
        <button type="button" className="btn danger" onClick={() => onDelete(user.id)}>
          <FiTrash2 />
          Remove
        </button>
      </td>
    </tr>
  );
}

export default function ContactsPage() {
  const {
    users,
    roleOptions,
    roleLabels,
    seniorityOptions,
    canManageUsers,
    createUserByAdmin,
    updateUser,
    updateUserEmail,
    removeUser,
    openChatWithUser
  } = useApp();

  const [query, setQuery] = useState("");
  const [createForm, setCreateForm] = useState(INITIAL_CREATE);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const filteredUsers = users.filter((user) => {
    const text = `${user.fullName} ${user.email} ${user.title}`.toLowerCase();
    return text.includes(query.toLowerCase().trim());
  });

  const onCreateChange = (event) => {
    const { name, value } = event.target;
    setCreateForm((prev) => ({ ...prev, [name]: value }));
  };

  const createAccount = (event) => {
    event.preventDefault();
    setError("");
    setMessage("");
    const response = createUserByAdmin(createForm);
    if (!response.ok) {
      setError(response.error || "Unable to create account.");
      return;
    }
    setMessage(
      `Account created for ${response.user.fullName}. Generated email: ${response.user.email}`
    );
    setCreateForm(INITIAL_CREATE);
  };

  const saveUserRow = (user, draft) => {
    setError("");
    setMessage("");
    const profileResult = updateUser(user.id, {
      role: draft.role,
      title: draft.title,
      seniority: draft.seniority,
      organization: draft.organization
    });
    if (!profileResult.ok) {
      setError(profileResult.error);
      return;
    }
    if (draft.email !== user.email) {
      const emailResult = updateUserEmail(user.id, draft.email);
      if (!emailResult.ok) {
        setError(emailResult.error);
        return;
      }
    }
    setMessage(`Updated account for ${user.fullName}.`);
  };

  const deleteAccount = (userId) => {
    const response = removeUser(userId);
    if (!response.ok) {
      setError(response.error);
      return;
    }
    setMessage("User account removed.");
  };

  return (
    <section className="content-grid">
      <div className="panel">
        <h3>Contact Directory</h3>
        <label>
          Search contacts by name, email, or title
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search contacts..."
          />
        </label>
        <div className="contacts-grid">
          {filteredUsers.map((user) => (
            <article key={user.id} className="contact-card">
              <h4>{user.fullName}</h4>
              <p>{user.title}</p>
              <small>{user.organization}</small>
              <a href={`mailto:${user.email}`}>{user.email}</a>
              <div className="row">
                <a className="icon-btn" href={`mailto:${user.email}`} aria-label="Email user">
                  <FiMail />
                </a>
                <a className="icon-btn" href={`tel:${user.phone || ""}`} aria-label="Call user">
                  <FiPhone />
                </a>
                <button
                  type="button"
                  className="icon-btn"
                  aria-label="Chat user"
                  onClick={() => openChatWithUser(user.id)}
                >
                  <FiMessageCircle />
                </button>
              </div>
            </article>
          ))}
          {filteredUsers.length === 0 && <p className="empty-row">No users found.</p>}
        </div>
      </div>

      {canManageUsers && (
        <>
          <form className="panel form-grid" onSubmit={createAccount}>
            <h3>Admin: Create Account</h3>
            <label>
              Full Name
              <input
                name="fullName"
                value={createForm.fullName}
                onChange={onCreateChange}
                required
              />
            </label>
            <label>
              Role
              <select name="role" value={createForm.role} onChange={onCreateChange}>
                {roleOptions.map((role) => (
                  <option key={role} value={role}>
                    {roleLabels[role]}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Title
              <input name="title" value={createForm.title} onChange={onCreateChange} />
            </label>
            <label>
              Seniority
              <select
                name="seniority"
                value={createForm.seniority}
                onChange={onCreateChange}
              >
                {seniorityOptions.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Organization
              <input
                name="organization"
                value={createForm.organization}
                onChange={onCreateChange}
              />
            </label>
            <label>
              Phone
              <input name="phone" value={createForm.phone} onChange={onCreateChange} />
            </label>
            <label>
              Temporary Password
              <input
                name="password"
                value={createForm.password}
                onChange={onCreateChange}
                required
              />
            </label>
            {error && <p className="form-error">{error}</p>}
            {message && <p className="form-success">{message}</p>}
            <button type="submit" className="btn primary full">
              Create Account
            </button>
          </form>

          <div className="panel table-wrap">
            <h3>Admin: Manage Users</h3>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Role</th>
                  <th>Title</th>
                  <th>Seniority</th>
                  <th>Organization</th>
                  <th>Email</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <AdminUserRow
                    key={user.id}
                    user={user}
                    roleOptions={roleOptions}
                    roleLabels={roleLabels}
                    seniorityOptions={seniorityOptions}
                    onSave={saveUserRow}
                    onDelete={deleteAccount}
                  />
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
