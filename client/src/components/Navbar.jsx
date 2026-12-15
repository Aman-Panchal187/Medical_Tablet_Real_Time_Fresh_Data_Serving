import { NavLink } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';

export default function Navbar() {
  const { user, logout } = useAuth();
  return (
    <header className="navbar">
      <div className="brand">
        <span className="brand-icon">💊</span>
        <span>TabletInfo</span>
      </div>
      <nav className="nav-links">
        <NavLink to="/" end>Tablet search</NavLink>
        <NavLink to="/interactions">Drug interaction</NavLink>
        <NavLink to="/food-interactions">Food + drug</NavLink>
        <NavLink to="/feedback">Feedback</NavLink>
      </nav>
      <div className="nav-right">
        <span className="nav-user">{user?.name}</span>
        <button className="btn btn-ghost" onClick={logout}>
          Sign out
        </button>
      </div>
    </header>
  );
}
