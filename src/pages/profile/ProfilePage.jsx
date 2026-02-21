import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { FiEdit2, FiSave } from "react-icons/fi";
import { useApp } from "../../context/AppContext";

export default function ProfilePage() {
  const { userId } = useParams();
  const {
    currentUser,
    getUserById,
    updateUser,
    requestEmailUpdate,
    canManageUsers
  } = useApp();

  const targetUser = userId ? getUserById(userId) : currentUser;
  const isSelf = targetUser?.id === currentUser?.id;

  const [editMode, setEditMode] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [form, setForm] = useState(null);
  const [confirmPassword, setConfirmPassword] = useState("");

  useEffect(() => {
    if (!targetUser) return;
    setForm({
      fullName: targetUser.fullName,
      preferredName: targetUser.preferredName || "",
      title: targetUser.title || "",
      email: targetUser.email || "",
      password: "",
      phone: targetUser.phone || "",
      organization: targetUser.organization || "HireHub",
      organizationLocation: targetUser.organizationLocation || "",
      country: targetUser.location?.country || "",
      state: targetUser.location?.state || "",
      city: targetUser.location?.city || "",
      linkedin: targetUser.linkedin || "",
      socialLinks: targetUser.socialLinks || "",
      profilePhoto: targetUser.profilePhoto || ""
    });
    setEditMode(false);
  }, [targetUser?.id]);

  if (!targetUser || !form) {
    return (
      <div className="panel">
        <h3>Profile not found</h3>
      </div>
    );
  }

  const canEdit = isSelf;
  const allowTitleEdit = canManageUsers && isSelf;

  const onChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const save = (event) => {
    event.preventDefault();
    setMessage("");
    setError("");

    if (form.password && form.password !== confirmPassword) {
      setError("Password and confirm password do not match.");
      return;
    }

    const response = updateUser(targetUser.id, {
      preferredName: form.preferredName,
      title: allowTitleEdit ? form.title : undefined,
      phone: form.phone,
      organization: form.organization,
      organizationLocation: form.organizationLocation,
      linkedin: form.linkedin,
      socialLinks: form.socialLinks,
      profilePhoto: form.profilePhoto,
      location: {
        country: form.country,
        state: form.state,
        city: form.city
      },
      ...(form.password ? { password: form.password } : {})
    });

    if (!response.ok) {
      setError(response.error || "Unable to update profile.");
      return;
    }
    setMessage("Profile updated successfully.");
    setEditMode(false);
    setConfirmPassword("");
  };

  return (
    <section className="content-grid">
      <form className="panel form-grid" onSubmit={save}>
        <div className="row between">
          <h3>{isSelf ? "My Profile" : "User Profile"}</h3>
          {canEdit && (
            <button
              type="button"
              className="btn ghost"
              onClick={() => setEditMode((prev) => !prev)}
            >
              <FiEdit2 />
              {editMode ? "Cancel" : "Edit"}
            </button>
          )}
        </div>

        <div className="profile-photo-preview">
          {form.profilePhoto ? (
            <img src={form.profilePhoto} alt={targetUser.fullName} />
          ) : (
            <span>{targetUser.fullName.charAt(0)}</span>
          )}
        </div>

        <label>
          Profile Photo URL
          <input
            name="profilePhoto"
            value={form.profilePhoto}
            onChange={onChange}
            disabled={!editMode || !canEdit}
          />
        </label>

        <label>
          Full Name
          <input value={form.fullName} disabled />
          <small>Name cannot be changed.</small>
        </label>

        <label>
          Preferred Name
          <input
            name="preferredName"
            value={form.preferredName}
            onChange={onChange}
            disabled={!editMode || !canEdit}
          />
        </label>

        <label>
          Title
          <input
            name="title"
            value={form.title}
            onChange={onChange}
            disabled={!editMode || !allowTitleEdit}
          />
          <small>Title is managed by admins.</small>
        </label>

        <label>
          Email
          <input value={form.email} disabled />
          <small>Email is managed by admins and stays under @hirehub.com.</small>
        </label>

        {isSelf && (
          <button
            type="button"
            className="btn ghost"
            onClick={() => {
              const requestMessage = window.prompt(
                "Write your email change request for admin:",
                "Please update my email address."
              );
              if (requestMessage) {
                requestEmailUpdate(requestMessage);
                setMessage("Email update request sent to admins.");
              }
            }}
          >
            Request Email Update
          </button>
        )}

        <label>
          New Password
          <input
            name="password"
            type="password"
            value={form.password}
            onChange={onChange}
            disabled={!editMode || !canEdit}
          />
          <small>Use letters, numbers, and symbols with at least 10 characters.</small>
        </label>

        <label>
          Confirm Password
          <input
            type="password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            disabled={!editMode || !canEdit}
          />
        </label>

        <label>
          Organization
          <input
            name="organization"
            value={form.organization}
            onChange={onChange}
            disabled={!editMode || !canEdit}
          />
        </label>

        <label>
          Phone
          <input
            name="phone"
            value={form.phone}
            onChange={onChange}
            disabled={!editMode || !canEdit}
          />
        </label>

        <label>
          Organization Location
          <input
            name="organizationLocation"
            value={form.organizationLocation}
            onChange={onChange}
            disabled={!editMode || !canEdit}
          />
        </label>

        <label>
          Country
          <input
            name="country"
            value={form.country}
            onChange={onChange}
            disabled={!editMode || !canEdit}
          />
        </label>
        <label>
          State / Gov / Province
          <input
            name="state"
            value={form.state}
            onChange={onChange}
            disabled={!editMode || !canEdit}
          />
        </label>
        <label>
          City
          <input
            name="city"
            value={form.city}
            onChange={onChange}
            disabled={!editMode || !canEdit}
          />
        </label>

        <label>
          LinkedIn
          <input
            name="linkedin"
            value={form.linkedin}
            onChange={onChange}
            disabled={!editMode || !canEdit}
          />
        </label>
        <label>
          Social Links
          <input
            name="socialLinks"
            value={form.socialLinks}
            onChange={onChange}
            disabled={!editMode || !canEdit}
          />
        </label>

        {error && <p className="form-error">{error}</p>}
        {message && <p className="form-success">{message}</p>}

        {editMode && canEdit && (
          <button type="submit" className="btn primary">
            <FiSave />
            Save Profile
          </button>
        )}
      </form>
    </section>
  );
}
