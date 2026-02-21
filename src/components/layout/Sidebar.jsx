import { NavLink } from "react-router-dom";
import {
  FiBarChart2,
  FiBriefcase,
  FiGrid,
  FiMessageSquare,
  FiTag,
  FiTarget,
  FiUsers
} from "react-icons/fi";
import Logo from "../shared/Logo";
import { NAV_LINKS } from "../../utils/constants";

const ICONS = {
  Home: FiGrid,
  Resources: FiUsers,
  Jobs: FiBriefcase,
  Contacts: FiMessageSquare,
  Leads: FiTarget,
  Tickets: FiTag,
  Reporting: FiBarChart2
};

export default function Sidebar() {
  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <Logo />
      </div>

      <nav className="sidebar-nav">
        {NAV_LINKS.map((item) => {
          const Icon = ICONS[item.label];
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === "/"}
              className={({ isActive }) =>
                `nav-link ${isActive ? "active" : ""}`
              }
            >
              <Icon />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>
    </aside>
  );
}
