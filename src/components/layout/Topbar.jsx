import { Link, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  FiBell,
  FiLogOut,
  FiMessageCircle,
  FiMoon,
  FiSearch,
  FiSun,
  FiUser
} from "react-icons/fi";
import { useMemo, useState } from "react";
import { useApp } from "../../context/AppContext";

export default function Topbar() {
  const {
    currentUser,
    searchAcrossDatabase,
    submissions,
    jobs,
    logout,
    theme,
    toggleTheme,
    notifications,
    unreadNotificationsCount,
    unreadMessagesCount,
    markNotificationRead,
    markAllNotificationsRead,
    openChatWithUser
  } = useApp();
  const [query, setQuery] = useState("");
  const [showNotifications, setShowNotifications] = useState(false);
  const navigate = useNavigate();

  const results = useMemo(() => searchAcrossDatabase(query), [query, searchAcrossDatabase]);

  const applicantDescription = (applicantId) => {
    const latest = submissions.find((item) => item.applicantId === applicantId);
    if (!latest) return "No recent assignment";
    const job = jobs.find((jobItem) => jobItem.id === latest.jobId);
    return job?.title ? `Last assignment: ${job.title}` : "No recent assignment";
  };

  const closeResults = () => setQuery("");

  return (
    <header className="topbar">
      <div className="topbar-greeting">
        <h2>Welcome back, {currentUser?.preferredName || currentUser?.fullName}</h2>
        <p>
          {new Date().toLocaleDateString(undefined, {
            weekday: "long",
            month: "long",
            day: "numeric"
          })}
        </p>
      </div>

      <div className="topbar-search-wrap">
        <label htmlFor="global-search" className="search-input">
          <FiSearch />
          <input
            id="global-search"
            type="text"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search users or applicants by name or email..."
          />
        </label>

        <AnimatePresence>
          {query.trim() && (
            <motion.div
              className="search-results"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
            >
              {results.users.length === 0 && results.applicants.length === 0 && (
                <p className="search-empty">No records found for this search.</p>
              )}

              {results.users.length > 0 && (
                <div className="search-group">
                  <h4>Users</h4>
                  {results.users.slice(0, 5).map((user) => (
                    <Link
                      key={user.id}
                      to={`/profile/${user.id}`}
                      onClick={closeResults}
                      className="search-item"
                    >
                      <strong>{user.fullName}</strong>
                      <span>{user.email}</span>
                    </Link>
                  ))}
                </div>
              )}

              {results.applicants.length > 0 && (
                <div className="search-group">
                  <h4>Applicants</h4>
                  {results.applicants.slice(0, 5).map((applicant) => (
                    <Link
                      key={applicant.id}
                      to={`/resources/${applicant.id}`}
                      onClick={closeResults}
                      className="search-item"
                    >
                      <strong>{applicant.fullName}</strong>
                      <span>{applicantDescription(applicant.id)}</span>
                    </Link>
                  ))}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="topbar-actions">
        <button
          type="button"
          className="icon-btn has-count"
          aria-label="Open chat"
          onClick={() => openChatWithUser(null)}
        >
          <FiMessageCircle />
          {unreadMessagesCount > 0 && <span className="count-pill">{unreadMessagesCount}</span>}
        </button>

        <div className="notification-wrap">
          <button
            type="button"
            className="icon-btn has-count"
            aria-label="Notifications"
            onClick={() => setShowNotifications((prev) => !prev)}
          >
            <FiBell />
            {unreadNotificationsCount > 0 && (
              <span className="count-pill">{unreadNotificationsCount}</span>
            )}
          </button>

          <AnimatePresence>
            {showNotifications && (
              <motion.div
                className="notification-menu"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 8 }}
              >
                <div className="row between">
                  <strong>Notifications</strong>
                  <button type="button" className="link-btn" onClick={markAllNotificationsRead}>
                    Mark all as read
                  </button>
                </div>
                <div className="notification-list">
                  {notifications.slice(0, 12).map((notification) => (
                    <button
                      key={notification.id}
                      type="button"
                      className={`notification-item ${notification.read ? "" : "unread"}`}
                      onClick={() => {
                        markNotificationRead(notification.id);
                        if (notification.path) navigate(notification.path);
                        setShowNotifications(false);
                      }}
                    >
                      <strong>{notification.title}</strong>
                      <span>{notification.message}</span>
                      <small>{new Date(notification.createdAt).toLocaleString()}</small>
                    </button>
                  ))}
                  {notifications.length === 0 && (
                    <p className="empty-row">No notifications.</p>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <button
          type="button"
          className="icon-btn"
          aria-label="Toggle theme"
          onClick={toggleTheme}
        >
          {theme === "light" ? <FiMoon /> : <FiSun />}
        </button>
        <button
          type="button"
          className="avatar-btn"
          onClick={() => navigate("/profile")}
          aria-label="Profile"
        >
          <FiUser />
        </button>
        <button
          type="button"
          className="icon-btn danger"
          onClick={logout}
          aria-label="Sign out"
        >
          <FiLogOut />
        </button>
      </div>
    </header>
  );
}
