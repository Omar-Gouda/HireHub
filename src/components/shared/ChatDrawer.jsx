import { useEffect, useMemo, useState } from "react";
import { FiSend, FiX } from "react-icons/fi";
import { useApp } from "../../context/AppContext";

export default function ChatDrawer() {
  const {
    users,
    currentUser,
    chatPanel,
    closeChatPanel,
    setChatTargetUser,
    getConversationWithUser,
    sendMessage
  } = useApp();
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState("");

  const contacts = useMemo(
    () => users.filter((user) => user.id !== currentUser?.id),
    [users, currentUser]
  );

  useEffect(() => {
    if (!chatPanel.isOpen) return;
    if (chatPanel.targetUserId) return;
    if (contacts.length > 0) {
      setChatTargetUser(contacts[0].id);
    }
  }, [chatPanel.isOpen, chatPanel.targetUserId, contacts, setChatTargetUser]);

  if (!chatPanel.isOpen) return null;

  const targetUser = contacts.find((user) => user.id === chatPanel.targetUserId) || null;
  const conversation = targetUser ? getConversationWithUser(targetUser.id) : [];

  const onSubmit = (event) => {
    event.preventDefault();
    if (!targetUser) return;
    const response = sendMessage(targetUser.id, message);
    if (!response.ok) {
      setStatus(response.error);
      return;
    }
    setStatus("Message sent.");
    setMessage("");
  };

  return (
    <div className="chat-drawer-overlay">
      <aside className="chat-drawer">
        <div className="row between">
          <h3>Team Chat</h3>
          <button type="button" className="icon-btn" onClick={closeChatPanel} aria-label="Close chat">
            <FiX />
          </button>
        </div>

        <div className="chat-layout">
          <div className="chat-users">
            {contacts.map((user) => (
              <button
                key={user.id}
                type="button"
                className={`chat-user-btn ${targetUser?.id === user.id ? "active" : ""}`}
                onClick={() => setChatTargetUser(user.id)}
              >
                <strong>{user.fullName}</strong>
                <small>{user.title}</small>
              </button>
            ))}
          </div>

          <div className="chat-thread-wrap">
            {targetUser ? (
              <>
                <div className="chat-thread-head">
                  <strong>{targetUser.fullName}</strong>
                  <span>{targetUser.email}</span>
                </div>
                <div className="chat-thread">
                  {conversation.map((item) => (
                    <div
                      key={item.id}
                      className={`chat-bubble ${item.fromUserId === currentUser.id ? "me" : "them"}`}
                    >
                      <p>{item.text}</p>
                      <small>{new Date(item.createdAt).toLocaleTimeString()}</small>
                    </div>
                  ))}
                  {conversation.length === 0 && (
                    <p className="empty-row">No messages yet. Start the conversation.</p>
                  )}
                </div>
                <form className="chat-compose" onSubmit={onSubmit}>
                  <input
                    value={message}
                    onChange={(event) => setMessage(event.target.value)}
                    placeholder={`Message ${targetUser.preferredName || targetUser.fullName}...`}
                  />
                  <button type="submit" className="btn primary">
                    <FiSend />
                  </button>
                </form>
                {status && <p className="form-success">{status}</p>}
              </>
            ) : (
              <p className="empty-row">No contacts available.</p>
            )}
          </div>
        </div>
      </aside>
    </div>
  );
}
