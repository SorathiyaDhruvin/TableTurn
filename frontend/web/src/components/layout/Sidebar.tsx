
import { NavLink } from "react-router-dom";
import { Utensils, FileUp } from "lucide-react";
import "../../index.css";

const links = [
  { name: "Menu Management", path: "/menu", icon: Utensils },
  { name: "Import Menu", path: "/menu-import", icon: FileUp },
];

export default function Sidebar() {
  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        Table<span>Turn</span>
      </div>

      <nav className="sidebar-nav">
        {links.map(({ name, path, icon: Icon }) => (
          <NavLink
            key={path}
            to={path}
            className={({ isActive }) =>
              `sidebar-link ${isActive ? "active" : ""}`
            }
          >
            <Icon size={19} />
            {name}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}
