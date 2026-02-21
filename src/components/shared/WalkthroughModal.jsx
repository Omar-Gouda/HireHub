import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  FiActivity,
  FiCheckSquare,
  FiCompass,
  FiSearch,
  FiUsers
} from "react-icons/fi";

const SLIDES = [
  {
    id: "discover",
    title: "Discover Your Workspace",
    body: "Use the left navigation to jump between Home, Resources, Jobs, Contacts, Leads, and Reporting.",
    icon: FiCompass
  },
  {
    id: "search",
    title: "Search Across Everything",
    body: "Use the global search bar at the top to find users and applicants instantly by name or email.",
    icon: FiSearch
  },
  {
    id: "resources",
    title: "Resource Pipeline",
    body: "Upload resumes, shortlist applicants, and manage submission statuses with role-based permissions.",
    icon: FiUsers
  },
  {
    id: "track",
    title: "Track Daily Progress",
    body: "Monitor dashboard KPIs, tasks, and activity links to stay aligned with your goals.",
    icon: FiActivity
  },
  {
    id: "finish",
    title: "You Are Ready",
    body: "Complete this walkthrough and start managing jobs and applicants in HireHub.",
    icon: FiCheckSquare
  }
];

export default function WalkthroughModal({ onClose }) {
  const [index, setIndex] = useState(0);
  const slide = SLIDES[index];
  const Icon = slide.icon;
  const isLast = index === SLIDES.length - 1;

  return (
    <div className="overlay">
      <motion.div
        className="modal walkthrough-modal"
        initial={{ opacity: 0, y: 20, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={slide.id}
            initial={{ opacity: 0, x: 18 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -18 }}
            transition={{ duration: 0.2 }}
            className="walkthrough-content"
          >
            <div className="walkthrough-image">
              <Icon />
            </div>
            <h3>{slide.title}</h3>
            <p>{slide.body}</p>
          </motion.div>
        </AnimatePresence>

        <div className="walkthrough-footer">
          <div className="dots">
            {SLIDES.map((item, itemIndex) => (
              <span
                key={item.id}
                className={`dot ${itemIndex === index ? "active" : ""}`}
              />
            ))}
          </div>
          <div className="actions">
            {index > 0 && (
              <button type="button" className="btn ghost" onClick={() => setIndex(index - 1)}>
                Back
              </button>
            )}
            {!isLast && (
              <button type="button" className="btn primary" onClick={() => setIndex(index + 1)}>
                Next
              </button>
            )}
            {isLast && (
              <button type="button" className="btn primary" onClick={onClose}>
                Finish
              </button>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
}
