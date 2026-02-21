import { FiHexagon } from "react-icons/fi";

export default function Logo({ compact = false }) {
  return (
    <div className={`brand ${compact ? "compact" : ""}`}>
      <span className="brand-mark" aria-hidden="true">
        <FiHexagon />
      </span>
      {!compact && (
        <span className="brand-copy">
          <strong>HireHub</strong>
          <small>ATS Intelligence</small>
        </span>
      )}
    </div>
  );
}
