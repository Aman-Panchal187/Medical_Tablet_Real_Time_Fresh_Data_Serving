import { useAuth } from '../auth/AuthContext.jsx';

export default function Navbar() {
  const { user, logout } = useAuth();
  return (
    <header className="navbar">
      <div className="brand">
        <span className="brand-icon">💊</span>
        <span>TabletInfo</span>
      </div>
      <div className="nav-right">
        <span className="nav-user">{user?.name}</span>
        <button className="btn btn-ghost" onClick={logout}>
          Sign out
        </button>
      </div>
    </header>
  );
}
