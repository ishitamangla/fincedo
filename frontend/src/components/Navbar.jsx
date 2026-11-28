import { useEffect, useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { notificationApi } from "../services/api";
import { homeFor } from "../utils/roles";

function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [unread, setUnread] = useState(0);
  const isAgent = user?.role === "agent";

  useEffect(() => {
    if (!user || isAgent) return;
    notificationApi.list(user.id).then((list) => setUnread(list.filter((n) => !n.read).length));
  }, [user, isAgent, location.pathname]);

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <NavLink to={homeFor(user)} className="brand">
          <span className="brand-mark">Fincedo</span> Bank
          {isAgent && <span className="role-tag">Agent</span>}
        </NavLink>

        <nav className="nav-links">
          {isAgent ? (
            <>
              <NavLink to="/agent" end>Applications Queue</NavLink>
              <NavLink to="/agent/tickets">Support Tickets</NavLink>
            </>
          ) : (
            <>
              <NavLink to="/dashboard">Products</NavLink>
              <NavLink to="/applications">My Applications</NavLink>
              <NavLink to="/notifications">
                Notifications {unread > 0 && <span className="count">{unread}</span>}
              </NavLink>
              <NavLink to="/support">Support</NavLink>
              <NavLink to="/profile">Profile</NavLink>
            </>
          )}
        </nav>

        <div className="nav-user">
          <span className="nav-name">{user?.name}</span>
          <button className="btn btn-outline btn-sm" onClick={handleLogout}>Logout</button>
        </div>
      </div>
    </header>
  );
}

export default Navbar;
