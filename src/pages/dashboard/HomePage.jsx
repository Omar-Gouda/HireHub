import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { FiCheck, FiPlus, FiTrash2 } from "react-icons/fi";
import { useApp } from "../../context/AppContext";

function buildCalendar() {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const days = new Date(year, month + 1, 0).getDate();

  const list = [];
  for (let i = 0; i < firstDay; i += 1) list.push(null);
  for (let day = 1; day <= days; day += 1) list.push(day);
  return list;
}

const DASHBOARD_KEYS = [
  { id: "leads", label: "Leads", detail: "Roles currently assigned to your lead queue." },
  {
    id: "shortlisted",
    label: "Applicants Shortlisted",
    detail: "Candidates marked as suitable and moved to shortlist."
  },
  {
    id: "interviewed",
    label: "Interviewed",
    detail: "Candidates currently in client interview stage."
  },
  { id: "assigned", label: "Assigned", detail: "Candidates successfully assigned to jobs." },
  { id: "rejected", label: "Rejected", detail: "Candidates closed out from active pipeline." }
];

export default function HomePage() {
  const { dashboardMetrics, todos, addTodo, toggleTodo, removeTodo, userActivities } = useApp();
  const [selectedCard, setSelectedCard] = useState("leads");
  const [todoInput, setTodoInput] = useState("");

  const calendarDays = useMemo(() => buildCalendar(), []);

  const submitTodo = (event) => {
    event.preventDefault();
    if (!todoInput.trim()) return;
    addTodo(todoInput);
    setTodoInput("");
  };

  const selectedCardConfig = DASHBOARD_KEYS.find((item) => item.id === selectedCard);

  return (
    <section className="content-grid">
      <div className="cards-grid">
        {DASHBOARD_KEYS.map((item, index) => (
          <motion.button
            type="button"
            key={item.id}
            className={`metric-card ${selectedCard === item.id ? "active" : ""}`}
            onClick={() => setSelectedCard(item.id)}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05 }}
          >
            <span>{item.label}</span>
            <strong>{dashboardMetrics[item.id]}</strong>
          </motion.button>
        ))}
      </div>

      <motion.div
        className="info-card"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <h3>{selectedCardConfig?.label}</h3>
        <p>{selectedCardConfig?.detail}</p>
        <p className="note">Current count: {dashboardMetrics[selectedCard]}</p>
      </motion.div>

      <div className="split-grid">
        <div className="panel">
          <h3>To-Do List</h3>
          <form className="todo-form" onSubmit={submitTodo}>
            <input
              value={todoInput}
              onChange={(event) => setTodoInput(event.target.value)}
              placeholder="Add next task"
            />
            <button type="submit" className="btn primary icon">
              <FiPlus />
            </button>
          </form>
          <ul className="todo-list">
            {todos.map((todo) => (
              <li key={todo.id} className={todo.done ? "done" : ""}>
                <button type="button" onClick={() => toggleTodo(todo.id)} className="todo-check">
                  <FiCheck />
                </button>
                <span>{todo.text}</span>
                <button
                  type="button"
                  className="todo-delete"
                  onClick={() => removeTodo(todo.id)}
                >
                  <FiTrash2 />
                </button>
              </li>
            ))}
            {todos.length === 0 && <li className="empty-row">No tasks yet.</li>}
          </ul>
        </div>

        <div className="panel">
          <h3>Calendar</h3>
          <div className="mini-calendar">
            {["S", "M", "T", "W", "T", "F", "S"].map((day) => (
              <span key={day} className="head">
                {day}
              </span>
            ))}
            {calendarDays.map((day, index) => (
              <span
                key={`${day ?? "empty"}-${index}`}
                className={`cell ${day === new Date().getDate() ? "today" : ""}`}
              >
                {day ?? ""}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="panel">
        <h3>Recent Activities</h3>
        <ul className="activity-list">
          {userActivities.map((activity) => (
            <li key={activity.id}>
              <Link to={activity.path}>{activity.title}</Link>
              <small>{new Date(activity.createdAt).toLocaleString()}</small>
            </li>
          ))}
          {userActivities.length === 0 && <li className="empty-row">No activities yet.</li>}
        </ul>
      </div>
    </section>
  );
}
